
import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../context/GameContext';
import { generateLocalMap } from '../utils/mapGeneration';
import { LocalMapData, TileType, NPC } from '../types';
import { PixelSprite } from './PixelSprite';
import { stringToSeed, generateVisualFeatures } from '../utils/characterGenerator';
import { KNOWN_NPCS, LOCATION_IMAGES, STREET_IMAGES, DEFAULT_STREET_IMAGE, MAP_NODES } from '../constants';

// Quick lookup: nodeId → description for observed target on re-entry
const MAP_NODE_DESCS: Record<string, string> = Object.fromEntries(
  MAP_NODES.map(n => [n.id, n.description])
);
import { peekForDocument, checkForDocument, getDiscoveryNarrative } from '../utils/documentDiscovery';
import { getNPCApproachText, getNPCDepartText, getZoneTransitionText, getTripHallucinationText } from '../utils/spatialTemplates';
import { getZoneAtPosition, getZoneEntryText, buildLookAroundText } from '../utils/zoneDefinitions';

export const LocalMap: React.FC<{ onAction?: (actionText: string) => void }> = ({ onAction }) => {
  const { state, dispatch } = useGame();
  const { location } = state;
  const isCiv = state.role === 'CIVILIAN';
  const trip = isCiv ? (state.stats.trippiness || 0) : 0;

  // Deterministic hash for trip distortions — stable per tile position
  const tripHash = (x: number, y: number, seed: number = 0) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 43758.5453) * 43758.5453;
    return n - Math.floor(n);
  };

  const TRIP_SIGNS = ['VOID', 'HELP', 'EYES', 'GONE', 'FEAR', 'MELT', 'WAKE', 'DOOR', 'THEM', 'RUN'];

  // Local state for Indoor/Outdoor toggling
  const [isOutdoors, setIsOutdoors] = useState(false);
  const [playerPos, setPlayerPos] = useState<{x: number, y: number} | null>(null);

  // NPC wandering positions — keyed by entity id
  const [npcPositions, setNpcPositions] = useState<Map<string, {x: number, y: number}>>(new Map());

  // Door transition animation
  const [doorTransition, setDoorTransition] = useState<'none' | 'out' | 'in'>('none');
  const doorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // NPC hover tooltip (portal-based to avoid lighting tint/clipping)
  const [hoveredNPC, setHoveredNPC] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Tooltip data for known NPCs — name, age, short role
  const NPC_TOOLTIP: Record<string, { age: number; role: string }> = {
    morgan_hall:   { age: 46, role: 'Government man' },
    henri_lenoir:  { age: 52, role: 'Bar owner' },
    ferlinghetti:  { age: 35, role: 'Poet & bookseller' },
    jose_sarria:   { age: 31, role: 'Performer' },
    neal_cassady:  { age: 28, role: 'Drifter' },
    gloria:        { age: 25, role: 'Hostess' },
    guard:         { age: 34, role: 'Dock worker' },
    subject_red:   { age: 27, role: 'Subject' },
  };

  // --- ZOOM & PAN STATE ---
  const [zoom, setZoom] = useState(2.2);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Stable ref for action callback (avoids adding to useCallback deps)
  const onActionRef = useRef(onAction);
  onActionRef.current = onAction;

  // Stable ref for playerPos — allows NPC wandering interval to read latest position
  // without being in its dependency array (prevents interval thrashing on every move)
  const playerPosRef = useRef(playerPos);
  playerPosRef.current = playerPos;

  // --- SPATIAL EVENT TRACKING ---
  const prevNearbyNPCsRef = useRef<Set<string>>(new Set());
  const prevIsOutdoorsRef = useRef(false);
  const prevZoneRef = useRef<string | null>(null);
  const lastEventTimesRef = useRef<Record<string, number>>({});
  const moveCountRef = useRef(0);

  // Reset logic when moving to a new node globally
  useEffect(() => {
    setIsOutdoors(false);
    setZoom(2.2);
    setPan({ x: 0, y: 0 });
    // Reset spatial tracking for new location
    prevNearbyNPCsRef.current = new Set();
    prevIsOutdoorsRef.current = false;
    prevZoneRef.current = null;
    lastEventTimesRef.current = {};
    moveCountRef.current = 0;
    // Cancel any in-flight door transition timers
    if (doorTimerRef.current) { clearTimeout(doorTimerRef.current); doorTimerRef.current = null; }
    setDoorTransition('none');
  }, [location.nodeId]);

  // Generate map data, then patch any unlocked doors
  const mapData: LocalMapData = useMemo(() => {
    const data = generateLocalMap(location.nodeId || 'unknown', location.locationName, isOutdoors, state.role);
    // Convert unlocked LOCKED_DOORs back to regular DOORs
    for (let y = 0; y < data.height; y++) {
      for (let x = 0; x < data.width; x++) {
        if (data.tiles[y][x] === 'LOCKED_DOOR') {
          const key = `${location.nodeId}:${x}:${y}`;
          if (state.unlockedDoors.includes(key)) {
            data.tiles[y][x] = 'DOOR';
          }
        }
      }
    }
    return data;
  }, [location.nodeId, location.locationName, isOutdoors, state.unlockedDoors, state.role]);

  // --- DOCUMENT ENTITY ---
  const availableDoc = useMemo(() => peekForDocument(state), [
    state.location.nodeId, state.phase, state.role,
    state.inventory.length
  ]);

  const docEntityPos = useMemo(() => {
    if (!availableDoc) return null;
    const candidates: Array<{x: number; y: number; score: number}> = [];
    for (let y = 1; y < mapData.height - 1; y++) {
      for (let x = 1; x < mapData.width - 1; x++) {
        if (mapData.tiles[y][x] !== 'FLOOR') continue;
        if (mapData.entities.some(e => e.x === x && e.y === y)) continue;
        let score = 0;
        const adj: number[][] = [[0,-1],[0,1],[-1,0],[1,0]];
        for (const [dx, dy] of adj) {
          const nx = x + dx, ny = y + dy;
          if (ny < 0 || ny >= mapData.height || nx < 0 || nx >= mapData.width) continue;
          const t = mapData.tiles[ny][nx];
          if (t === 'BOOKSHELF') score += 3;
          if (t === 'TABLE') score += 2;
          if (t === 'CRATE') score += 2;
          if (t === 'BAR') score += 1;
        }
        candidates.push({ x, y, score });
      }
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.score - a.score || (stringToSeed(`${a.x}-${a.y}`) % 100) - (stringToSeed(`${b.x}-${b.y}`) % 100));
    return { x: candidates[0].x, y: candidates[0].y };
  }, [availableDoc, state.location.nodeId, mapData]);

  // Initialize player + NPC positions on map generation
  useEffect(() => {
    const start = mapData.entities.find(e => e.type === 'PLAYER');
    if (start) {
        setPlayerPos({ x: start.x, y: start.y });
    }
    const initial = new Map<string, {x: number, y: number}>();
    for (const e of mapData.entities) {
      if (e.type === 'NPC') initial.set(e.id, { x: e.x, y: e.y });
    }
    setNpcPositions(initial);
  }, [mapData]);

  // Camera offset derived from player position (computed inline in viewBox below)
  // No useEffect — avoids one-frame lag that causes sliding.

  // --- BFS PATHFINDING ---
  // Returns the first step toward `goal` from `start`, avoiding blocked tiles and occupied cells.
  // Returns null if no path exists or already adjacent.
  const bfsNextStep = useCallback((
    start: {x: number; y: number},
    goal: {x: number; y: number},
    blocked: Set<string>, // "x,y" keys for occupied cells (other NPCs, player)
    tiles: TileType[][],
    w: number, h: number,
  ): {x: number; y: number} | null => {
    const IMPASSABLE: TileType[] = ['WALL', 'BAR', 'BOOKSHELF', 'TABLE', 'JUKEBOX', 'STREET_LAMP', 'CRATE', 'TRASH', 'LOCKED_DOOR', 'WINDOW', 'PIANO', 'MIRROR', 'PHONE_BOOTH', 'DOOR'];
    const DIRS: [number, number][] = [[0,-1],[0,1],[-1,0],[1,0]];
    const key = (x: number, y: number) => `${x},${y}`;

    // Already adjacent — no movement needed
    const dist = Math.abs(start.x - goal.x) + Math.abs(start.y - goal.y);
    if (dist <= 1) return null;

    const visited = new Set<string>();
    // Queue entries: [x, y, firstStepX, firstStepY]
    const queue: [number, number, number, number][] = [];

    visited.add(key(start.x, start.y));
    for (const [dx, dy] of DIRS) {
      const nx = start.x + dx;
      const ny = start.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (IMPASSABLE.includes(tiles[ny][nx])) continue;
      if (blocked.has(key(nx, ny))) continue;
      const k = key(nx, ny);
      if (visited.has(k)) continue;
      visited.add(k);
      // If this first step IS the goal, return it immediately
      if (nx === goal.x && ny === goal.y) return { x: nx, y: ny };
      queue.push([nx, ny, nx, ny]);
    }

    // BFS with depth limit to avoid expensive searches on large maps
    let depth = 0;
    const MAX_DEPTH = 200;
    while (queue.length > 0 && depth < MAX_DEPTH) {
      depth++;
      const [cx, cy, fx, fy] = queue.shift()!;
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        if (IMPASSABLE.includes(tiles[ny][nx])) continue;
        const k = key(nx, ny);
        if (visited.has(k)) continue;
        visited.add(k);
        if (nx === goal.x && ny === goal.y) return { x: fx, y: fy };
        // Don't path through occupied cells (but goal itself is ok)
        if (blocked.has(k)) continue;
        queue.push([nx, ny, fx, fy]);
      }
    }
    return null; // No path found
  }, []);

  // --- NPC IDLE WANDERING WITH BFS PATHING ---
  useEffect(() => {
    if (!state.gameActive) return;
    const BLOCKED: TileType[] = ['WALL', 'BAR', 'BOOKSHELF', 'TABLE', 'JUKEBOX', 'STREET_LAMP', 'CRATE', 'TRASH', 'LOCKED_DOOR', 'WINDOW', 'PIANO', 'MIRROR', 'PHONE_BOOTH', 'DOOR'];
    const DIRS: [number, number][] = [[0,-1],[0,1],[-1,0],[1,0]];

    // Random direction picker (for non-pathing NPCs)
    const randomDir = (): [number, number] => DIRS[Math.floor(Math.random() * 4)];

    const interval = setInterval(() => {
      setNpcPositions(prev => {
        let changed = false;
        const next = new Map(prev);
        const pp = playerPosRef.current; // read latest via ref — no dep thrashing

        // Build occupancy set for collision avoidance
        const occupied = new Set<string>();
        if (pp) occupied.add(`${pp.x},${pp.y}`);
        for (const [, p] of next) occupied.add(`${p.x},${p.y}`);

        for (const entity of mapData.entities) {
          if (entity.type !== 'NPC' || !entity.wanderRadius || entity.wanderRadius <= 0) continue;
          const pos = next.get(entity.id);
          if (!pos) continue;

          // --- Phase-aware behavior for named NPCs ---
          let moveChance = 0.3; // Base 30% chance per tick
          let target: {x: number; y: number} | null = null;
          let useBFS = false;

          if (entity.role === 'named') {
            const isMorgan = entity.id === 'morgan_hall';
            const isGloria = entity.id === 'gloria';
            const phase = state.phase;

            if (isMorgan) {
              if (phase === 'THE_LURE') {
                moveChance = 0.7;
                target = pp;
                useBFS = true;
              } else if (phase === 'THE_CLIMAX') {
                moveChance = 0.15;
                const anchorX = entity.anchorX ?? entity.x;
                const anchorY = entity.anchorY ?? entity.y;
                target = { x: anchorX, y: anchorY };
                useBFS = false;
              } else if (phase === 'ESCAPE') {
                moveChance = 0.85;
                target = pp;
                useBFS = true;
              } else {
                moveChance = 0.4;
                target = pp;
                useBFS = true;
              }
            } else if (isGloria) {
              if (phase === 'THE_CLIMAX' || phase === 'ESCAPE') {
                moveChance = 0.5;
                target = pp;
                useBFS = true;
              } else {
                moveChance = 0.25;
                target = pp;
              }
            } else {
              // Other named NPCs — gentle drift toward player when nearby
              if (pp) {
                const dist = Math.abs(pos.x - pp.x) + Math.abs(pos.y - pp.y);
                if (dist <= 6 && dist > 1) {
                  target = pp;
                  moveChance = 0.3;
                }
              }
            }
          } else if (entity.role === 'bartender') {
            const anchorX = entity.anchorX ?? entity.x;
            const anchorY = entity.anchorY ?? entity.y;
            if (pos.x !== anchorX || pos.y !== anchorY) {
              target = { x: anchorX, y: anchorY };
              moveChance = 0.5;
            } else {
              continue;
            }
          } else if (entity.role === 'patron') {
            moveChance = 0.15;
            const anchorX = entity.anchorX ?? entity.x;
            const anchorY = entity.anchorY ?? entity.y;
            const distFromAnchor = Math.abs(pos.x - anchorX) + Math.abs(pos.y - anchorY);
            if (distFromAnchor > 1) {
              target = { x: anchorX, y: anchorY };
            }
          }

          if (Math.random() > moveChance) continue;

          // --- Compute next position ---
          let nx: number, ny: number;

          if (useBFS && target && pp) {
            occupied.delete(`${pos.x},${pos.y}`);
            const step = bfsNextStep(pos, target, occupied, mapData.tiles, mapData.width, mapData.height);
            occupied.add(`${pos.x},${pos.y}`);
            if (step) {
              nx = step.x;
              ny = step.y;
            } else {
              const dir = randomDir();
              nx = pos.x + dir[0];
              ny = pos.y + dir[1];
            }
          } else if (target) {
            const weights = DIRS.map(([dx, dy]) => {
              const currentDist = Math.abs(pos.x - target!.x) + Math.abs(pos.y - target!.y);
              const newDist = Math.abs(pos.x + dx - target!.x) + Math.abs(pos.y + dy - target!.y);
              return newDist < currentDist ? 3 : newDist === currentDist ? 1 : 0.3;
            });
            const total = weights.reduce((a, b) => a + b, 0);
            let r = Math.random() * total;
            let chosenIdx = 3;
            for (let i = 0; i < DIRS.length; i++) {
              r -= weights[i];
              if (r <= 0) { chosenIdx = i; break; }
            }
            nx = pos.x + DIRS[chosenIdx][0];
            ny = pos.y + DIRS[chosenIdx][1];
          } else {
            const dir = randomDir();
            nx = pos.x + dir[0];
            ny = pos.y + dir[1];
          }

          // --- Validation ---
          if (nx < 0 || ny < 0 || nx >= mapData.width || ny >= mapData.height) continue;
          if (BLOCKED.includes(mapData.tiles[ny][nx])) continue;
          const anchorX = entity.anchorX ?? entity.x;
          const anchorY = entity.anchorY ?? entity.y;
          if (Math.abs(nx - anchorX) + Math.abs(ny - anchorY) > entity.wanderRadius) continue;
          if (pp && nx === pp.x && ny === pp.y) continue;
          if (occupied.has(`${nx},${ny}`) && !(pos.x === nx && pos.y === ny)) continue;

          occupied.delete(`${pos.x},${pos.y}`);
          occupied.add(`${nx},${ny}`);
          next.set(entity.id, { x: nx, y: ny });
          changed = true;
        }
        return changed ? next : prev;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [mapData, state.gameActive, state.phase, bfsNextStep]);

  // --- SPATIAL EVENT DETECTION ---
  // Fires on player movement. Computes nearby NPCs, detects proximity changes
  // and zone transitions. Dispatches template-based AMBIENT/HALLUCINATION logs.
  // Skip the first fire (mount) to avoid noisy approach events at spawn.
  const spatialInitRef = useRef(false);
  const lastSpatialHintRef = useRef('');

  useEffect(() => {
    if (!playerPos || !state.gameActive) return;

    // Skip initial mount — don't fire events before the player has moved
    if (!spatialInitRef.current) {
      spatialInitRef.current = true;
      // Still compute initial nearby set so first real move can detect changes
      for (const entity of mapData.entities) {
        if (entity.type !== 'NPC') continue;
        const nPos = npcPositions.get(entity.id) || { x: entity.x, y: entity.y };
        const dist = Math.abs(nPos.x - playerPos.x) + Math.abs(nPos.y - playerPos.y);
        if (dist <= 3) prevNearbyNPCsRef.current.add(entity.id);
      }
      prevIsOutdoorsRef.current = isOutdoors;
      return;
    }

    moveCountRef.current++;
    const now = Date.now();

    // Cooldown helper: returns true if enough time has passed for this event key
    const canFire = (key: string, cooldownMs: number): boolean => {
      const last = lastEventTimesRef.current[key] || 0;
      if (now - last < cooldownMs) return false;
      lastEventTimesRef.current[key] = now;
      return true;
    };

    // --- Compute nearby NPCs (Manhattan distance <= 3) using wandered positions ---
    const nearbyNPCIds = new Set<string>();
    for (const entity of mapData.entities) {
      if (entity.type !== 'NPC') continue;
      const nPos = npcPositions.get(entity.id) || { x: entity.x, y: entity.y };
      const dist = Math.abs(nPos.x - playerPos.x) + Math.abs(nPos.y - playerPos.y);
      if (dist <= 3) nearbyNPCIds.add(entity.id);
    }

    const prevNearby = prevNearbyNPCsRef.current;

    // --- NPC approach events (30s cooldown per NPC) ---
    for (const npcId of nearbyNPCIds) {
      if (!prevNearby.has(npcId) && canFire(`npc-approach-${npcId}`, 30000)) {
        dispatch({ type: 'ADD_LOG', payload: {
          id: `ambient-${now}-${npcId}`,
          text: getNPCApproachText(npcId, state.phase),
          type: 'AMBIENT',
          timestamp: state.stats.time,
        }});
      }
    }

    // --- NPC departure events (30s cooldown per NPC) ---
    for (const npcId of prevNearby) {
      if (!nearbyNPCIds.has(npcId) && canFire(`npc-depart-${npcId}`, 30000)) {
        dispatch({ type: 'ADD_LOG', payload: {
          id: `ambient-depart-${now}-${npcId}`,
          text: getNPCDepartText(npcId),
          type: 'AMBIENT',
          timestamp: state.stats.time,
        }});
      }
    }

    prevNearbyNPCsRef.current = nearbyNPCIds;

    // --- Zone transition events (20s cooldown) ---
    if (isOutdoors !== prevIsOutdoorsRef.current) {
      if (canFire('zone-transition', 20000)) {
        dispatch({ type: 'ADD_LOG', payload: {
          id: `ambient-zone-${now}`,
          text: getZoneTransitionText(isOutdoors, location.nodeId || 'default'),
          type: 'AMBIENT',
          timestamp: state.stats.time,
        }});
      }
      prevIsOutdoorsRef.current = isOutdoors;
    }

    // --- Named zone entry events (25s cooldown per zone) ---
    const currentZone = getZoneAtPosition(location.nodeId || '', playerPos.x, playerPos.y);
    const currentZoneId = currentZone?.id || null;
    if (currentZoneId && currentZoneId !== prevZoneRef.current) {
      if (canFire(`zone-entry-${currentZoneId}`, 25000)) {
        dispatch({ type: 'ADD_LOG', payload: {
          id: `ambient-zone-named-${now}-${currentZoneId}`,
          text: getZoneEntryText(currentZone!),
          type: 'AMBIENT',
          timestamp: state.stats.time,
        }});
      }
    }
    prevZoneRef.current = currentZoneId;

    // --- Trip hallucinations (random chance on movement, 8s cooldown) ---
    if (isCiv && trip >= 50 && moveCountRef.current % 4 === 0) {
      // Higher trip = higher chance: 15% at 50, up to 40% at 100
      const chance = 0.15 + ((trip - 50) / 50) * 0.25;
      if (Math.random() < chance && canFire('trip-hallucination', 8000)) {
        dispatch({ type: 'ADD_LOG', payload: {
          id: `hallucination-${now}`,
          text: getTripHallucinationText(trip, Array.from(nearbyNPCIds)),
          type: 'HALLUCINATION',
          timestamp: state.stats.time,
        }});
      }
    }

    // --- Update spatial hint for AI context (zone-aware) ---
    const nearbyNames = Array.from(nearbyNPCIds)
      .map(id => KNOWN_NPCS[id]?.name || id)
      .join(', ');
    const zoneHint = currentZone
      ? `In ${currentZone.hintFragment} at ${location.locationName}`
      : `${isOutdoors ? 'Outside' : 'Inside'} ${location.locationName}`;
    const hint = `${zoneHint}.${nearbyNames ? ` Near: ${nearbyNames}.` : ''}`;
    if (hint !== lastSpatialHintRef.current) {
      lastSpatialHintRef.current = hint;
      dispatch({ type: 'SET_SPATIAL_HINT', payload: hint });
    }

  }, [playerPos, isOutdoors]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- DOCUMENT PICKUP HELPER ---
  const pickUpDocument = useCallback(() => {
    const foundDoc = checkForDocument(state);
    if (!foundDoc) return;
    dispatch({ type: 'ADD_ITEM', payload: foundDoc });
    const narrative = getDiscoveryNarrative(foundDoc.documentId!, state.role);
    dispatch({ type: 'ADD_LOG', payload: {
      id: `doc-found-${Date.now()}`,
      text: `DOCUMENT FOUND: ${foundDoc.name}`,
      type: 'ITEM_FOUND',
      timestamp: state.stats.time
    }});
    dispatch({ type: 'ADD_LOG', payload: {
      id: `doc-narrative-${Date.now()}`,
      text: narrative,
      type: 'NARRATIVE',
      timestamp: state.stats.time
    }});
    dispatch({ type: 'SET_INSPECT_ITEM', payload: foundDoc.id });
  }, [state, dispatch]);

  // --- INTERACTION LOGIC (SPACEBAR) ---
  const handleInteract = useCallback(() => {
    if (!playerPos || !state.gameActive || state.activeModal !== 'NONE') return;

    const { x, y } = playerPos;

    // 1. Check for NPCs (Neighbors)
    const neighbors = [
        { dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 }
    ];

    for (const offset of neighbors) {
        const nx = x + offset.dx;
        const ny = y + offset.dy;
        const npc = mapData.entities.find(e => {
            if (e.type !== 'NPC') return false;
            const nPos = npcPositions.get(e.id) || { x: e.x, y: e.y };
            return nPos.x === nx && nPos.y === ny;
        });
        if (npc) {
            // Check registry for known named NPCs first
            const known = KNOWN_NPCS[npc.id];
            const npcData: NPC = known
                ? { ...known }
                : {
                    id: npc.id,
                    name: npc.label || 'Stranger',
                    description: 'A person of interest.',
                    visualFeatures: generateVisualFeatures(npc.visualSeed || 0, 'Male')
                };
            dispatch({ type: 'SET_ACTIVE_NPC', payload: npcData });
            dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: `You approach ${npcData.name}.`, type: 'SYSTEM', timestamp: state.stats.time }});
            return;
        }
    }

    // 2. Check for Document Entity (Adjacent or Standing On)
    if (docEntityPos) {
      const onDoc = x === docEntityPos.x && y === docEntityPos.y;
      const adjacentToDoc = !onDoc && neighbors.some(
        offset => x + offset.dx === docEntityPos.x && y + offset.dy === docEntityPos.y
      );
      if (onDoc || adjacentToDoc) {
        pickUpDocument();
        return;
      }
    }

    // 3. Check for locked doors (Neighbors)
    for (const offset of neighbors) {
        const nx = x + offset.dx;
        const ny = y + offset.dy;
        if (nx < 0 || ny < 0 || nx >= mapData.width || ny >= mapData.height) continue;
        if (mapData.tiles[ny][nx] === 'LOCKED_DOOR') {
            dispatch({ type: 'SET_PENDING_LOCKPICK', payload: { nodeId: location.nodeId || '', x: nx, y: ny } });
            dispatch({ type: 'SET_MODAL', payload: 'LOCKPICK' });
            dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: "A locked door. You examine the mechanism...", type: 'SYSTEM', timestamp: state.stats.time }});
            return;
        }
    }

    // 4. Observe Objects (Neighbors)
    for (const offset of neighbors) {
        const nx = x + offset.dx;
        const ny = y + offset.dy;
        if (nx < 0 || ny < 0 || nx >= mapData.width || ny >= mapData.height) continue;

        const tile = mapData.tiles[ny][nx];

        if (tile === 'JUKEBOX') {
            const isPad = location.nodeId === 'pad';
            if (isPad) {
              // Pad jukebox — unsettling, increases trippiness
              dispatch({ type: 'UPDATE_STATS', payload: { trippiness: Math.min(100, (state.stats.trippiness || 0) + 5), time: state.stats.time + 3 } });
              dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: 'The record player crackles. The jazz slows, warps. The notes bend wrong. You feel the music inside your skull.', type: 'NARRATIVE', timestamp: state.stats.time }});
            } else {
              // Regular bar jukebox — calming
              dispatch({ type: 'UPDATE_STATS', payload: { paranoia: Math.max(0, (state.stats.paranoia || 0) - 5), time: state.stats.time + 3 } });
              dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: 'You feed the Wurlitzer a nickel. Chet Baker fills the room. Your shoulders drop an inch.', type: 'NARRATIVE', timestamp: state.stats.time }});
            }
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
              name: isPad ? 'Hi-Fi Record Player' : 'Wurlitzer 1015',
              description: isPad ? 'A Magnavox console playing cool jazz. The needle skips occasionally. Toulouse-Lautrec prints hang above it.' : 'Neon lights humming with the ghosts of jazz standards.'
            }});
            return;
        }
        if (tile === 'BOOKSHELF') {
            const isPad = location.nodeId === 'pad';
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
              name: isPad ? 'Filing Cabinet' : 'Beat Poetry Collection',
              description: isPad ? 'Manila folders with typed labels. Subject numbers, not names. The drawer is locked.' : 'Spines cracked, smelling of cheap tobacco and revolution.'
            }});
            dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: isPad ? "Examining filing cabinet..." : "Browsing Bookshelf...", type: 'SYSTEM', timestamp: state.stats.time }});
            return;
        }
        if (tile === 'BAR') {
            const isPad = location.nodeId === 'pad';
            if (isPad && state.role === 'OPERATIVE') {
              // Operative at the pad bar — open DOSAGE minigame
              dispatch({ type: 'SET_MODAL', payload: 'DOSAGE' });
              dispatch({ type: 'ADD_LOG', payload: { id: `bar-dosage-${Date.now()}`, text: 'You examine the portable bar. The LSD-25 solution is ready for preparation.', type: 'SYSTEM', timestamp: state.stats.time }});
              dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
                name: 'Portable Bar \u2014 LSD-25 Mixing Station',
                description: 'Bourbon, gin, and an unmarked brown bottle of Sandoz LSD-25 solution. Eyedropper, graduated cylinder, and mixing notes in White\'s handwriting. Dosage must be precise.'
              }});
              return;
            } else if (isPad) {
              // Civilian spiked drink — stat effects + LLM handles narrative
              dispatch({ type: 'UPDATE_STATS', payload: { trippiness: Math.min(100, (state.stats.trippiness || 0) + 8), stamina: Math.max(0, (state.stats.stamina || 50) + 3), time: state.stats.time + 5 } });
              onActionRef.current?.('I take a drink from the bar. The bourbon tastes sweet, chemical. Something is wrong with it.');
            } else {
              // Regular bar — small stamina boost
              dispatch({ type: 'UPDATE_STATS', payload: { stamina: Math.min(100, (state.stats.stamina || 50) + 5), time: state.stats.time + 5 } });
              dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: 'You order a drink. The bartender pours without a word. The whiskey burns clean.', type: 'NARRATIVE', timestamp: state.stats.time }});
            }
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
              name: isPad ? 'Drinks Cart' : 'The Bar',
              description: isPad ? 'Bourbon, gin, and bottles with no labels. One glass has already been poured for you. It catches the lamplight wrong.' : 'Sticky with gin and secrets.'
            }});
            return;
        }
        if (tile === 'PIANO') {
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
              name: 'Upright Piano',
              description: 'A battered upright, its keys yellowed with age and smoke. Someone has left a half-finished drink on top. A few keys stick when you press them.'
            }});
            dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: "Examining piano...", type: 'SYSTEM', timestamp: state.stats.time }});
            return;
        }
        if (tile === 'MIRROR') {
            const isPad = location.nodeId === 'pad';
            if (state.role === 'OPERATIVE' && playerPos && playerPos.x > 6) {
              // Operative looking THROUGH the two-way mirror into the parlor
              const t = state.stats.time;
              const mirrorDesc = t < 30
                ? 'sitting nervously, accepting a drink from Gloria. His hands are steady but his eyes keep darting to the door.'
                : t < 90
                ? 'becoming visibly agitated. Pupils dilated. Hands trembling. He keeps touching his face.'
                : t < 180
                ? 'in full crisis. Pacing, talking to the walls. Gloria is struggling to maintain control. He tried to pull the Toulouse-Lautrec print off the wall.'
                : t < 300
                ? 'slumped in a chair, staring at nothing. Occasionally muttering. Gloria is keeping her distance.'
                : 'coming down. Confused, exhausted. The LSD is wearing off. He looks like a man who has seen something terrible.';
              dispatch({ type: 'SET_OBSERVED_TARGET', payload: {
                type: 'LOCATION',
                name: 'Two-Way Mirror — Parlor View',
                description: `Through the one-way glass you can see the parlor. Subject Red is ${mirrorDesc}`
              }});
              dispatch({ type: 'ADD_LOG', payload: {
                id: `mirror-obs-${Date.now()}`, type: 'AMBIENT', timestamp: state.stats.time,
                text: 'You peer through the two-way mirror into the parlor.'
              }});
            } else {
              // Civilian side — sees a decorative mirror
              dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
                name: isPad ? 'Two-Way Mirror' : 'Mirror',
                description: isPad ? 'The glass has a faint dark depth to it. Your reflection seems... delayed. Something watches from behind.' : 'A large mirror in a heavy frame. Your reflection stares back, looking more tired than you feel.'
              }});
              dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: isPad ? "Something about this mirror..." : "Examining mirror...", type: 'SYSTEM', timestamp: state.stats.time }});
            }
            return;
        }
        if (tile === 'WINDOW') {
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
              name: 'Window',
              description: 'Four panes of dark glass. The street outside is a smear of fog and distant neon. Your breath fogs the cold surface.'
            }});
            return;
        }
        if (tile === 'PHONE_BOOTH') {
            dispatch({ type: 'SET_MODAL', payload: 'PAYPHONE' });
            dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: "You step into the phone booth and lift the receiver. Dial tone.", type: 'SYSTEM', timestamp: state.stats.time }});
            return;
        }
        if (tile === 'CRATE') {
            const isPad = location.nodeId === 'pad';
            dispatch({ type: 'UPDATE_STATS', payload: { time: state.stats.time + 3 } });
            if (isPad) {
              // Let LLM handle the narrative — just trigger the action
              onActionRef.current?.('I search through a crate of supplies in the safehouse. It contains medical supplies — syringes, rubber tubing, small glass vials.');
            } else {
              dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: 'You rummage through the crate. Nothing useful — just old newspapers and packing straw.', type: 'NARRATIVE', timestamp: state.stats.time }});
            }
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
              name: isPad ? 'Supply Crate' : 'Wooden Crate',
              description: isPad ? 'Unmarked wooden crate. Inside: pharmaceutical supplies. The vials have no commercial labels, only alphanumeric codes.' : 'A battered shipping crate. Smells of sawdust and salt air.'
            }});
            return;
        }
        if (tile === 'TRASH') {
            dispatch({ type: 'UPDATE_STATS', payload: { time: state.stats.time + 2 } });
            const isPad = location.nodeId === 'pad';
            if (isPad) {
              onActionRef.current?.('I search through a waste bin in the safehouse. Crumpled carbon paper, a torn photograph, cigarette butts.');
            } else {
              dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: 'You sift through the garbage. A crumpled racing form, orange peels, a broken bottle.', type: 'NARRATIVE', timestamp: state.stats.time }});
            }
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
              name: isPad ? 'Waste Bin' : 'Trash Can',
              description: isPad ? 'Office waste. Carbon paper fragments, torn documents, cigarette ash.' : 'City detritus. Nothing worth keeping.'
            }});
            return;
        }
        if (tile === 'TABLE') {
            const isPad = location.nodeId === 'pad';
            if (isPad && state.role === 'OPERATIVE' && x > 6) {
              // Operative in observation booth — open WIRETAP minigame
              dispatch({ type: 'SET_MODAL', payload: 'WIRETAP' });
              dispatch({ type: 'ADD_LOG', payload: { id: `table-wiretap-${Date.now()}`, text: 'You adjust the directional microphones and tune the Ampex recorder.', type: 'SYSTEM', timestamp: state.stats.time }});
              dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
                name: 'Recording Equipment \u2014 Ampex 601',
                description: 'A portable Ampex 601 reel-to-reel tape recorder, two directional microphones aimed through the wall, and a set of headphones. The reels are turning slowly, capturing everything from the parlor next door.'
              }});
              return;
            } else if (isPad) {
              dispatch({ type: 'UPDATE_STATS', payload: { time: state.stats.time + 3 } });
              onActionRef.current?.('I examine the table in the safehouse apartment. There are scratches in the wood — tally marks.');
            } else {
              dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
                name: 'Cocktail Table',
                description: 'Rings from a hundred glasses. A half-smoked cigarette still burns in the ashtray.'
              }});
              dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: "Examining the table...", type: 'SYSTEM', timestamp: state.stats.time }});
            }
            return;
        }
        if (tile === 'RUG') {
            const isPad = location.nodeId === 'pad';
            if (isPad) {
              dispatch({ type: 'UPDATE_STATS', payload: { time: state.stats.time + 3 } });
              dispatch({ type: 'ADD_LOG', payload: { id: Date.now().toString(), text: 'You lift the corner of the rug. Underneath: scratch marks in the hardwood, and faint letters carved with a fingernail — HELP ME.', type: 'NARRATIVE', timestamp: state.stats.time }});
            } else {
              dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'OBJECT',
                name: 'Persian Rug',
                description: 'Threadbare in the middle, faded at the edges. It has seen better decades.'
              }});
            }
            return;
        }
    }

    // Fallback: Observe Room — scan nearby tiles and NPCs for a richer description
    const lookText = buildLookAroundText(
      location.nodeId || '',
      x, y,
      mapData.tiles,
      mapData.entities,
      mapData.width,
      mapData.height,
    );
    dispatch({ type: 'SET_OBSERVED_TARGET', payload: { type: 'LOCATION', name: location.locationName, description: lookText }});
  }, [playerPos, state.gameActive, state.activeModal, mapData, dispatch, state.stats.time, location.locationName, location.nodeId, docEntityPos, pickUpDocument, npcPositions]);

  // Movement Logic
  const handleMove = useCallback((dx: number, dy: number) => {
    if (!playerPos || doorTransition !== 'none') return;
    const newX = playerPos.x + dx;
    const newY = playerPos.y + dy;

    // Transition Logic
    if (isOutdoors && (newX < 0 || newX >= mapData.width)) {
        dispatch({ type: 'SET_VIEW_MODE', payload: 'CITY' });
        return;
    }

    if (newX < 0 || newX >= mapData.width || newY < 0 || newY >= mapData.height) return;

    const targetTile = mapData.tiles[newY][newX];
    if (['WALL', 'BAR', 'BOOKSHELF', 'TABLE', 'JUKEBOX', 'STREET_LAMP', 'CRATE', 'TRASH', 'LOCKED_DOOR', 'WINDOW', 'PIANO', 'MIRROR', 'PHONE_BOOTH'].includes(targetTile)) return;

    if (targetTile === 'DOOR') {
        // Animated door transition: fade out → toggle → fade in
        // Use ref-tracked timers to allow cleanup on unmount
        setDoorTransition('out');
        doorTimerRef.current = setTimeout(() => {
          const goingOutside = !isOutdoors;
          if (isOutdoors) setIsOutdoors(false);
          else setIsOutdoors(true);

          // Update observed target with correct location image
          const nodeId = location.nodeId || '';
          if (goingOutside) {
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: {
              type: 'LOCATION',
              name: `Outside ${location.locationName}`,
              description: 'The street outside. Fog and distant neon.',
              image: STREET_IMAGES[nodeId] || DEFAULT_STREET_IMAGE,
            }});
          } else {
            dispatch({ type: 'SET_OBSERVED_TARGET', payload: {
              type: 'LOCATION',
              name: location.locationName,
              description: MAP_NODE_DESCS[nodeId] || 'You step inside.',
              image: LOCATION_IMAGES[nodeId],
            }});
          }

          setDoorTransition('in');
          doorTimerRef.current = setTimeout(() => setDoorTransition('none'), 400);
        }, 300);
        return;
    }

    // NPC collision — block movement and trigger dialogue
    const npcAtTarget = mapData.entities.find(e => {
        if (e.type !== 'NPC') return false;
        const nPos = npcPositions.get(e.id) || { x: e.x, y: e.y };
        return nPos.x === newX && nPos.y === newY;
    });
    if (npcAtTarget) {
        const known = KNOWN_NPCS[npcAtTarget.id];
        const npcData: NPC = known
            ? { ...known }
            : {
                id: npcAtTarget.id,
                name: npcAtTarget.label || 'Stranger',
                description: 'A person of interest.',
                visualFeatures: generateVisualFeatures(npcAtTarget.visualSeed || 0, 'Male')
            };
        dispatch({ type: 'SET_ACTIVE_NPC', payload: npcData });
        // Trigger AI dialogue via parent callback
        onActionRef.current?.(`You approach ${npcData.name}.`);
        return;
    }

    setPlayerPos({ x: newX, y: newY });
  }, [playerPos, isOutdoors, mapData, dispatch, doorTransition, npcPositions]);

  // Stable refs for keyboard handler to avoid re-registering listener
  const handleMoveRef = useRef(handleMove);
  handleMoveRef.current = handleMove;
  const handleInteractRef = useRef(handleInteract);
  handleInteractRef.current = handleInteract;

  // Keyboard Support — registers once, reads latest handlers via refs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.target as HTMLElement).tagName === 'INPUT') return;

        switch(e.key) {
            case 'ArrowUp': case 'w': handleMoveRef.current(0, -1); break;
            case 'ArrowDown': case 's': handleMoveRef.current(0, 1); break;
            case 'ArrowLeft': case 'a': handleMoveRef.current(-1, 0); break;
            case 'ArrowRight': case 'd': handleMoveRef.current(1, 0); break;
            case ' ': e.preventDefault(); handleInteractRef.current(); break;
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);


  // --- MOUSE ZOOM/PAN HANDLERS ---
  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    const delta = -e.deltaY * 0.001;
    setZoom(z => Math.min(3, Math.max(0.5, z + delta)));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    
    // Adjust pan based on zoom level to keep feeling consistent
    setPan(p => ({ x: p.x - (dx / zoom), y: p.y - (dy / zoom) }));
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };


  // --- INTERACTABLE TILE POSITIONS (for [SPACE] hints) ---
  const INTERACTABLE_TILES: TileType[] = ['JUKEBOX', 'BAR', 'BOOKSHELF', 'TABLE', 'CRATE', 'TRASH', 'PIANO', 'MIRROR', 'PHONE_BOOTH', 'LOCKED_DOOR', 'RUG', 'WINDOW'];
  const interactableNear = useMemo(() => {
    if (!playerPos) return [];
    const results: Array<{ x: number; y: number; tile: TileType }> = [];
    const dirs = [{ dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 }];
    for (const { dx, dy } of dirs) {
      const nx = playerPos.x + dx;
      const ny = playerPos.y + dy;
      if (nx < 0 || ny < 0 || nx >= mapData.width || ny >= mapData.height) continue;
      const tile = mapData.tiles[ny][nx];
      if (INTERACTABLE_TILES.includes(tile)) {
        results.push({ x: nx, y: ny, tile });
      }
    }
    // Also check for adjacent NPCs
    for (const entity of mapData.entities) {
      if (entity.type !== 'NPC') continue;
      const nPos = npcPositions.get(entity.id) || { x: entity.x, y: entity.y };
      const dist = Math.abs(nPos.x - playerPos.x) + Math.abs(nPos.y - playerPos.y);
      if (dist === 1) {
        results.push({ x: nPos.x, y: nPos.y, tile: 'FLOOR' as TileType }); // NPC marker
      }
    }
    return results;
  }, [playerPos, mapData, npcPositions]);

  // --- RENDERING CONSTANTS ---
  const TILE_SIZE = 40;
  const vWidth = mapData.width * TILE_SIZE;
  const vHeight = mapData.height * TILE_SIZE;

  // ViewBox Calculation
  // Center on player position (if available) + manual drag offset
  const vbW = vWidth / zoom;
  const vbH = vHeight / zoom;
  const playerCenterX = playerPos ? playerPos.x * TILE_SIZE + TILE_SIZE / 2 : vWidth / 2;
  const playerCenterY = playerPos ? playerPos.y * TILE_SIZE + TILE_SIZE / 2 : vHeight / 2;
  const vbX = playerCenterX - vbW / 2 + pan.x;
  const vbY = playerCenterY - vbH / 2 + pan.y;

  const maskId = `fow-mask-${isOutdoors ? 'out' : 'in'}-${playerPos?.x || 0}-${playerPos?.y || 0}`;

  const renderTile = (type: TileType, x: number, y: number) => {
    const posX = x * TILE_SIZE;
    const posY = y * TILE_SIZE;

    // --- TRIP: Phantom tiles (80+) — visual only, collision uses real `type` ---
    let visualType = type;
    if (trip >= 80) {
      const h = tripHash(x, y);
      if (type === 'FLOOR' && h > 0.92) visualType = 'DOOR';
      if (type === 'WALL' && h > 0.95) visualType = 'FLOOR';
      if (type === 'MIRROR' && h > 0.93) visualType = 'FLOOR';
    }

    // Base floor layer (every tile gets a floor underneath)
    let content = null;
    if (type === 'STREET') content = <use href="#floor-asphalt" x={posX} y={posY} />;
    else if (type === 'SIDEWALK') content = <use href="#floor-sidewalk" x={posX} y={posY} />;
    else content = <use href={`#floor-${mapData.theme === 'STREET' ? 'stone' : 'wood'}`} x={posX} y={posY} />;

    // Object/wall layer — uses visualType so phantoms render differently
    if (visualType === 'WALL') content = <use href="#wall-brick" x={posX} y={posY - 10} />;
    if (visualType === 'BAR') content = <use href="#obj-bar" x={posX} y={posY - 5} />;
    if (visualType === 'TABLE') content = <use href="#obj-table" x={posX} y={posY} />;
    if (visualType === 'BOOKSHELF') content = <use href="#obj-shelf" x={posX} y={posY - 15} />;
    if (visualType === 'JUKEBOX') content = <use href="#obj-jukebox" x={posX} y={posY - 10} />;
    if (visualType === 'DOOR') content = <use href="#obj-door" x={posX} y={posY - 10} />;
    if (visualType === 'LOCKED_DOOR') content = (
      <g>
        <use href="#obj-door" x={posX} y={posY - 10} />
        {/* Lock indicator — small keyhole circle */}
        <circle cx={posX + 24} cy={posY + 2} r={3} fill="#8b0000" opacity={0.8} />
        <circle cx={posX + 24} cy={posY + 2} r={1.5} fill="#1a1a1a" />
      </g>
    );
    if (visualType === 'STREET_LAMP') {
      const flickerDelay = `${(tripHash(x, y, 77) * 8).toFixed(1)}s`;
      content = <g className="animate-lamp-flicker" style={{ animationDelay: flickerDelay }}><use href="#obj-lamp" x={posX} y={posY - 20} /></g>;
    }
    if (visualType === 'CRATE') content = <use href="#obj-crate" x={posX} y={posY} />;
    if (visualType === 'TRASH') content = <use href="#obj-trash" x={posX} y={posY} />;
    if (visualType === 'WINDOW') content = <use href="#obj-window" x={posX} y={posY - 10} />;
    if (visualType === 'PIANO') content = <use href="#obj-piano" x={posX} y={posY} />;
    if (visualType === 'MIRROR') content = <use href="#obj-mirror" x={posX} y={posY - 10} />;
    if (visualType === 'PHONE_BOOTH') content = <use href="#obj-phonebooth" x={posX} y={posY} />;
    if (visualType === 'RUG') {
      // RUG renders floor + rug overlay (walkable)
      const floorBase = <use href={`#floor-${mapData.theme === 'STREET' ? 'stone' : 'wood'}`} x={posX} y={posY} />;
      content = <>{floorBase}<use href="#obj-rug" x={posX} y={posY} /></>;
    }

    // --- Floor variation: ~10% of floor tiles get a subtle darker tint ---
    let floorVariation = null;
    if ((visualType === 'FLOOR' || visualType === 'SIDEWALK') && tripHash(x, y, 42) < 0.1) {
      floorVariation = <rect x={posX} y={posY} width={TILE_SIZE} height={TILE_SIZE} fill="rgba(0,0,0,0.05)" pointerEvents="none" />;
    }

    // --- TRIP: Color bleed (60+) ---
    let overlay = null;
    if (trip >= 60) {
      const intensity = Math.min(1, (trip - 60) / 40); // 0→1 from trip 60→100
      const h = tripHash(x, y, 1);
      let color = 'transparent';

      if (visualType === 'FLOOR') color = `rgba(128, 0, 255, ${(0.15 * intensity).toFixed(3)})`;
      else if (visualType === 'WALL') color = `rgba(180, 0, 0, ${(0.25 * intensity).toFixed(3)})`;
      else if (type === 'STREET') color = `rgba(80, 0, 180, ${(0.12 * intensity).toFixed(3)})`;
      else if (type === 'SIDEWALK') color = `rgba(200, 50, 100, ${(0.15 * intensity).toFixed(3)})`;
      else if (visualType === 'BAR') color = `rgba(0, 200, 200, ${(0.2 * intensity).toFixed(3)})`;

      // ~15% of tiles get a wild random hue shift
      if (h > 0.85) {
        const hue = Math.floor(h * 360);
        color = `hsla(${hue}, 80%, 50%, ${(0.25 * intensity).toFixed(3)})`;
      }

      overlay = <rect x={posX} y={posY} width={TILE_SIZE} height={TILE_SIZE} fill={color} pointerEvents="none" />;
    }

    return (
        <g key={`${x}-${y}`}>
           {content}
           {floorVariation}
           {overlay}
        </g>
    );
  };

  return (
    <div 
        ref={containerRef}
        className={`
          relative w-full max-w-3xl mx-auto h-48 md:h-64 rounded-lg overflow-hidden border-4 shadow-2xl select-none bg-[#1a1a20] cursor-move
          ${isCiv ? 'border-stone-500' : 'border-emerald-900'}
        `}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
    >
        
        {/* UI OVERLAY */}
        <div className="absolute top-2 right-2 z-50 flex gap-2">
            <div className="flex flex-col gap-1">
                <button 
                    onClick={() => setZoom(z => Math.min(3, z + 0.2))}
                    className="w-8 h-8 bg-black/50 text-white font-bold border border-white/20 hover:bg-black/80 flex items-center justify-center rounded"
                >+</button>
                <button 
                    onClick={() => setZoom(z => Math.max(0.5, z - 0.2))}
                    className="w-8 h-8 bg-black/50 text-white font-bold border border-white/20 hover:bg-black/80 flex items-center justify-center rounded"
                >-</button>
            </div>
            
            <button 
                onClick={() => dispatch({ type: 'SET_VIEW_MODE', payload: 'CITY' })}
                className={`
                    px-3 py-1 text-xs font-bold uppercase tracking-widest border shadow-lg transition-all h-8
                    ${isCiv ? 'bg-paper-bg text-stone-900 border-stone-900 hover:bg-white' : 'bg-black text-emerald-500 border-emerald-500 hover:bg-emerald-900'}
                `}
            >
                CITY MAP
            </button>
        </div>

        <div className="absolute bottom-2 right-2 z-50 text-[10px] text-white/50 bg-black/50 px-2 rounded pointer-events-none">
             SPACE: INTERACT
        </div>

        {/* --- SVG SCENE --- */}
        <svg
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            className={`w-full h-full ${doorTransition === 'out' ? 'door-transition-out' : doorTransition === 'in' ? 'door-transition-in' : ''}`}
            preserveAspectRatio="xMidYMid meet"
        >
            <defs>
                <radialGradient id="grad-fog-hole">
                    <stop offset="0%" stopColor="black" stopOpacity="1" />
                    <stop offset="50%" stopColor="black" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="black" stopOpacity="0" />
                </radialGradient>

                <mask id={maskId}>
                    <rect x={-500} y={-500} width={vWidth + 1000} height={vHeight + 1000} fill="white" />
                    {playerPos && (
                        <circle cx={playerPos.x * TILE_SIZE + 20} cy={playerPos.y * TILE_SIZE + 20} r="140" fill="url(#grad-fog-hole)" />
                    )}
                    {mapData.tiles.map((row, y) => row.map((tile, x) => {
                        if (tile === 'STREET_LAMP') return <circle key={`mk-l-${x}-${y}`} cx={x*TILE_SIZE+20} cy={y*TILE_SIZE+10} r="130" fill="url(#grad-fog-hole)" />
                        if (tile === 'JUKEBOX') return <circle key={`mk-j-${x}-${y}`} cx={x*TILE_SIZE+20} cy={y*TILE_SIZE+20} r="100" fill="url(#grad-fog-hole)" />
                        return null;
                    }))}
                    {mapData.theme === 'BAR' && !isOutdoors && (
                         <circle cx={mapData.width * TILE_SIZE / 2} cy="20" r="180" fill="url(#grad-fog-hole)" />
                    )}
                </mask>

                <filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="lamp-glow" x="-100%" y="-100%" width="300%" height="300%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
                    <feColorMatrix in="blur" type="matrix" values="1 0 0 0 1  0 1 0 0 0.9  0 0 1 0 0.6  0 0 0 1 0" />
                    <feBlend in="SourceGraphic" mode="screen" />
                </filter>
                <filter id="shadow-cast">
                     <feDropShadow dx="0" dy="3" stdDeviation="2" floodColor="black" floodOpacity="0.6" />
                </filter>
                <radialGradient id="light-source-warm">
                    <stop offset="0%" stopColor="#ffb74d" stopOpacity="0.9" /> 
                    <stop offset="60%" stopColor="#e65100" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#000" stopOpacity="0" /> 
                </radialGradient>
                <radialGradient id="light-source-neon-pink">
                    <stop offset="0%" stopColor="#ff4081" stopOpacity="0.8" />
                    <stop offset="50%" stopColor="#d81b60" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#000" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="light-source-neon-blue">
                    <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.8" />
                    <stop offset="60%" stopColor="#01579b" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#000" stopOpacity="0" />
                </radialGradient>
                <pattern id="pat-wood" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse">
                    <path d="M0,0 L10,0 M5,0 L5,10" stroke="#5d4037" strokeWidth="0.5" opacity="0.5"/>
                </pattern>
                <pattern id="pat-brick" x="0" y="0" width="10" height="5" patternUnits="userSpaceOnUse">
                    <path d="M0,5 L10,5 M5,0 L5,5" stroke="#3e2723" strokeWidth="0.5" fill="none"/>
                </pattern>
                <pattern id="pat-pave" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                     <rect width="20" height="20" fill="#78909c" />
                     <path d="M0,0 L20,0 M0,0 L0,20" stroke="#546e7a" strokeWidth="1" />
                </pattern>
                <g id="floor-wood"><rect width={TILE_SIZE} height={TILE_SIZE} fill="#8d6e63" /><rect width={TILE_SIZE} height={TILE_SIZE} fill="url(#pat-wood)" opacity="0.3" /></g>
                <g id="floor-stone"><rect width={TILE_SIZE} height={TILE_SIZE} fill="#546e7a" /><rect width={TILE_SIZE} height={TILE_SIZE} fill="none" stroke="#37474f" strokeWidth="1" strokeDasharray="2 2" /></g>
                <g id="floor-asphalt"><rect width={TILE_SIZE} height={TILE_SIZE} fill="#333" /><circle cx="20" cy="20" r="1" fill="#444" /></g>
                <g id="floor-sidewalk"><rect width={TILE_SIZE} height={TILE_SIZE} fill="url(#pat-pave)" /></g>
                <g id="wall-brick" filter="url(#shadow-cast)">
                    <rect y="10" width={TILE_SIZE} height={TILE_SIZE} fill="#5d4037" />
                    <rect y="10" width={TILE_SIZE} height={TILE_SIZE} fill="url(#pat-brick)" opacity="0.5" />
                    <rect width={TILE_SIZE} height="10" fill="#3e2723" />
                </g>
                <g id="obj-door">
                    <rect x="2" y="-10" width={TILE_SIZE-4} height={TILE_SIZE+10} fill="#3e2723" />
                    <rect x="6" y="0" width={TILE_SIZE-12} height={TILE_SIZE-5} fill="#5d4037" />
                    <circle cx="8" cy="20" r="2" fill="#ffca28" />
                </g>
                <g id="obj-lamp">
                    <rect x="18" y="10" width="4" height="30" fill="#222" />
                    <path d="M10,10 L30,10 L25,0 L15,0 Z" fill="#222" />
                    <circle cx="20" cy="8" r="5" fill="#fff7e6" filter="url(#lamp-glow)" />
                </g>
                <g id="obj-jukebox" filter="url(#shadow-cast)">
                    <path d="M5,0 Q20,-10 35,0 L35,35 L5,35 Z" fill="#222" />
                    <path d="M10,5 Q20,-5 30,5" stroke="#ff00ff" strokeWidth="2" fill="none" filter="url(#neon-glow)" className="animate-neon-jukebox" />
                    <rect x="8" y="10" width="24" height="20" fill="#111" stroke="#444" strokeWidth="0.5" />
                    <circle cx="20" cy="25" r="3" fill="#00ffff" filter="url(#neon-glow)" opacity="0.8" />
                </g>
                <g id="obj-bar" filter="url(#shadow-cast)">
                    <path d={`M0,10 L${TILE_SIZE},10 L${TILE_SIZE},${TILE_SIZE} L0,${TILE_SIZE} Z`} fill="#4e342e" />
                    <path d={`M0,0 L${TILE_SIZE},0 L${TILE_SIZE},10 L0,10 Z`} fill="#6d4c41" />
                    {/* Bottles on bar top */}
                    <rect x="5" y="2" width="3" height="7" fill="#2e7d32" rx="1" />
                    <rect x="10" y="3" width="3" height="6" fill="#8b0000" rx="1" />
                    <rect x="15" y="1" width="3" height="8" fill="#1565c0" rx="1" />
                    {/* Glass */}
                    <rect x="28" y="4" width="4" height="5" fill="rgba(200,220,255,0.4)" rx="0.5" />
                    <rect x="28" y="3" width="4" height="1" fill="rgba(255,255,255,0.3)" />
                </g>
                <g id="obj-table" filter="url(#shadow-cast)">
                    <circle cx={TILE_SIZE/2} cy={TILE_SIZE/2} r={14} fill="#5d4037" stroke="#3e2723" strokeWidth="2" />
                    {/* Ashtray */}
                    <circle cx={TILE_SIZE/2+5} cy={TILE_SIZE/2-3} r="3" fill="#78909c" stroke="#546e7a" strokeWidth="0.5" />
                    <line x1={TILE_SIZE/2+3} y1={TILE_SIZE/2-5} x2={TILE_SIZE/2+8} y2={TILE_SIZE/2-7} stroke="#bbb" strokeWidth="0.8" />
                    {/* Glass */}
                    <rect x={TILE_SIZE/2-8} y={TILE_SIZE/2-2} width="3" height="4" fill="rgba(200,220,255,0.35)" rx="0.5" />
                </g>
                <g id="obj-shelf" filter="url(#shadow-cast)">
                    <rect y="15" width={TILE_SIZE} height={TILE_SIZE-15} fill="#4e342e" />
                    <rect y="0" width={TILE_SIZE} height="15" fill="#3e2723" />
                    {/* Book spines */}
                    <rect x="2" y="18" width="4" height="12" fill="#ef5350" />
                    <rect x="7" y="17" width="3" height="13" fill="#1a237e" />
                    <rect x="11" y="18" width="4" height="12" fill="#2e7d32" />
                    <rect x="16" y="17" width="3" height="13" fill="#c6a700" />
                    <rect x="20" y="18" width="4" height="12" fill="#6a1b9a" />
                    <rect x="25" y="17" width="3" height="13" fill="#5d4037" />
                    <rect x="29" y="18" width="4" height="12" fill="#222" />
                    <rect x="34" y="17" width="3" height="13" fill="#546e7a" />
                </g>
                <g id="obj-crate" filter="url(#shadow-cast)">
                    <rect x="4" y="8" width={TILE_SIZE-8} height={TILE_SIZE-8} fill="#8d6e63" stroke="#5d4037" strokeWidth="1.5" />
                    <line x1="4" y1={TILE_SIZE/2+4} x2={TILE_SIZE-4} y2={TILE_SIZE/2+4} stroke="#5d4037" strokeWidth="1" />
                    <line x1={TILE_SIZE/2} y1="8" x2={TILE_SIZE/2} y2={TILE_SIZE} stroke="#5d4037" strokeWidth="1" />
                    {/* Stenciled FRAGILE text hint */}
                    <rect x="8" y="14" width="16" height="4" fill="rgba(80,50,30,0.3)" rx="0.5" />
                </g>
                <g id="obj-trash">
                    <ellipse cx={TILE_SIZE/2} cy={TILE_SIZE/2+4} rx="10" ry="8" fill="#455a64" stroke="#37474f" strokeWidth="1" />
                    <path d={`M${TILE_SIZE/2-6},${TILE_SIZE/2-2} Q${TILE_SIZE/2},${TILE_SIZE/2-8} ${TILE_SIZE/2+6},${TILE_SIZE/2-2}`} fill="#546e7a" stroke="#37474f" strokeWidth="0.5" />
                    <line x1={TILE_SIZE/2-2} y1={TILE_SIZE/2-4} x2={TILE_SIZE/2+4} y2={TILE_SIZE/2-10} stroke="#78909c" strokeWidth="1.5" />
                </g>
                {/* --- NEW DECORATIVE TILE SPRITES --- */}
                <g id="obj-window" filter="url(#shadow-cast)">
                    {/* Wall base */}
                    <rect y="10" width={TILE_SIZE} height={TILE_SIZE} fill="#5d4037" />
                    <rect y="10" width={TILE_SIZE} height={TILE_SIZE} fill="url(#pat-brick)" opacity="0.5" />
                    <rect width={TILE_SIZE} height="10" fill="#3e2723" />
                    {/* Glass insert — 4 panes */}
                    <rect x="6" y="12" width="28" height="22" fill="#1a237e" opacity="0.7" stroke="#3e2723" strokeWidth="1.5" />
                    <line x1="20" y1="12" x2="20" y2="34" stroke="#3e2723" strokeWidth="1.5" />
                    <line x1="6" y1="23" x2="34" y2="23" stroke="#3e2723" strokeWidth="1.5" />
                    {/* Faint reflection */}
                    <line x1="8" y1="14" x2="12" y2="21" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                </g>
                <g id="obj-rug">
                    {/* Dark red rectangle with ornamental border */}
                    <rect x="2" y="6" width={TILE_SIZE-4} height={TILE_SIZE-12} fill="#8b1a1a" rx="1" />
                    <rect x="4" y="8" width={TILE_SIZE-8} height={TILE_SIZE-16} fill="none" stroke="#c6a700" strokeWidth="0.8" rx="1" />
                    <rect x="6" y="10" width={TILE_SIZE-12} height={TILE_SIZE-20} fill="none" stroke="#c6a700" strokeWidth="0.4" opacity="0.5" />
                    {/* Center diamond motif */}
                    <path d={`M${TILE_SIZE/2},12 L${TILE_SIZE/2+6},${TILE_SIZE/2-3} L${TILE_SIZE/2},${TILE_SIZE-12} L${TILE_SIZE/2-6},${TILE_SIZE/2-3} Z`} fill="none" stroke="#c6a700" strokeWidth="0.6" opacity="0.6" />
                </g>
                <g id="obj-piano" filter="url(#shadow-cast)">
                    {/* Black upright body */}
                    <rect x="2" y="2" width={TILE_SIZE-4} height={TILE_SIZE-6} fill="#111" stroke="#333" strokeWidth="1" rx="2" />
                    {/* Top panel */}
                    <rect x="4" y="4" width={TILE_SIZE-8} height="10" fill="#1a1a1a" />
                    {/* Music stand hint */}
                    <rect x="10" y="6" width="20" height="6" fill="#222" stroke="#444" strokeWidth="0.5" />
                    {/* White keys row */}
                    <rect x="4" y={TILE_SIZE-12} width={TILE_SIZE-8} height="6" fill="#f5f0e1" stroke="#ccc" strokeWidth="0.5" />
                    {/* Black keys */}
                    <rect x="8" y={TILE_SIZE-12} width="3" height="4" fill="#111" />
                    <rect x="14" y={TILE_SIZE-12} width="3" height="4" fill="#111" />
                    <rect x="22" y={TILE_SIZE-12} width="3" height="4" fill="#111" />
                    <rect x="28" y={TILE_SIZE-12} width="3" height="4" fill="#111" />
                </g>
                <g id="obj-mirror" filter="url(#shadow-cast)">
                    {/* Wall base */}
                    <rect y="10" width={TILE_SIZE} height={TILE_SIZE} fill="#5d4037" />
                    <rect y="10" width={TILE_SIZE} height={TILE_SIZE} fill="url(#pat-brick)" opacity="0.5" />
                    <rect width={TILE_SIZE} height="10" fill="#3e2723" />
                    {/* Mirror pane */}
                    <rect x="5" y="12" width="30" height="24" fill="#2a3a4a" stroke="#555" strokeWidth="1.5" />
                    {/* Reflective shimmer */}
                    <rect x="7" y="14" width="8" height="20" fill="rgba(255,255,255,0.06)" />
                    <line x1="9" y1="15" x2="13" y2="32" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                </g>
                <g id="obj-phonebooth" filter="url(#shadow-cast)">
                    {/* Red booth */}
                    <rect x="6" y="0" width={TILE_SIZE-12} height={TILE_SIZE-2} fill="#b71c1c" stroke="#7f0000" strokeWidth="1" rx="2" />
                    {/* Roof */}
                    <rect x="4" y="0" width={TILE_SIZE-8} height="5" fill="#d32f2f" rx="1" />
                    {/* Dark glass panels */}
                    <rect x="9" y="8" width="10" height="22" fill="#1a237e" opacity="0.5" stroke="#333" strokeWidth="0.5" />
                    <rect x="21" y="8" width="10" height="22" fill="#1a237e" opacity="0.5" stroke="#333" strokeWidth="0.5" />
                    {/* Phone receiver hint */}
                    <circle cx={TILE_SIZE/2} cy="18" r="2" fill="#222" />
                </g>
                {/* Document/folder sprite */}
                <g id="obj-document">
                    {/* Paper sheet */}
                    <rect x="10" y="8" width="20" height="26" fill="#f5f0e1" stroke="#8b7355" strokeWidth="1" rx="1" />
                    {/* Dog-ear fold */}
                    <path d="M24,8 L30,14 L24,14 Z" fill="#e8e0d0" stroke="#8b7355" strokeWidth="0.5" />
                    {/* Text lines */}
                    <line x1="13" y1="16" x2="27" y2="16" stroke="#666" strokeWidth="0.8" />
                    <line x1="13" y1="19" x2="25" y2="19" stroke="#666" strokeWidth="0.8" />
                    <line x1="13" y1="22" x2="27" y2="22" stroke="#666" strokeWidth="0.8" />
                    <line x1="13" y1="25" x2="20" y2="25" stroke="#666" strokeWidth="0.8" />
                    {/* Red "classified" mark */}
                    <rect x="12" y="10" width="10" height="3" fill="rgba(180,20,20,0.6)" rx="0.5" />
                </g>
                {/* Named NPC indicator glow */}
                <radialGradient id="named-npc-glow">
                    <stop offset="0%" stopColor="#ffb74d" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#ffb74d" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="morgan-glow">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                </radialGradient>
                <filter id="doc-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
                    <feColorMatrix in="blur" type="matrix" values="1 0.8 0 0 0.2  0.8 0.7 0 0 0.1  0 0 0 0 0  0 0 0 0.8 0" />
                    <feBlend in="SourceGraphic" mode="screen" />
                </filter>
            </defs>

            {mapData.tiles.map((row, y) => 
                row.map((tile, x) => renderTile(tile, x, y))
            )}

            {mapData.theme === 'BAR' && !isOutdoors && (
                <g transform={`translate(${mapData.width * TILE_SIZE / 2 - 20}, 5)`}>
                    <text x="20" y="20" fontSize="16" fill={trip >= 60 ? `hsl(${(trip * 7) % 360}, 100%, 70%)` : "#0ff"} textAnchor="middle" filter="url(#neon-glow)" fontFamily="sans-serif" fontWeight="bold">{trip >= 60 ? TRIP_SIGNS[Math.floor(trip / 5) % TRIP_SIGNS.length] : 'JAZZ'}</text>
                </g>
            )}

            {mapData.entities.map(e => {
                const nPos = npcPositions.get(e.id);
                const x = (e.type === 'PLAYER' && playerPos) ? playerPos.x : (nPos ? nPos.x : e.x);
                const y = (e.type === 'PLAYER' && playerPos) ? playerPos.y : (nPos ? nPos.y : e.y);
                const isSmoker = e.type === 'NPC' && ((e.visualSeed || 0) % 10 > 7);
                const isNamed = e.type === 'NPC' && e.role === 'named';
                const isMorgan = e.id === 'morgan_hall';
                return (
                    <g
                      key={e.id}
                      transform={`translate(${x * TILE_SIZE + 10}, ${y * TILE_SIZE - 5})`}
                      className={e.type === 'NPC' ? 'transition-all duration-200' : ''}
                      onMouseEnter={e.type === 'NPC' ? (evt: React.MouseEvent) => {
                        setHoveredNPC(e.id);
                        setTooltipPos({ x: evt.clientX, y: evt.clientY });
                      } : undefined}
                      onMouseMove={e.type === 'NPC' ? (evt: React.MouseEvent) => {
                        setTooltipPos({ x: evt.clientX, y: evt.clientY });
                      } : undefined}
                      onMouseLeave={e.type === 'NPC' ? () => setHoveredNPC(null) : undefined}
                      style={e.type === 'NPC' ? { cursor: 'pointer' } : undefined}
                    >
                        {/* Invisible hit area for hover detection */}
                        {e.type === 'NPC' && (
                            <rect x="-2" y="-8" width="24" height="42" fill="transparent" />
                        )}
                        {/* Named NPC ground glow — subtle ring under feet */}
                        {isNamed && (
                            <ellipse
                                cx="10" cy="28"
                                rx="12" ry="5"
                                fill={`url(#${isMorgan ? 'morgan-glow' : 'named-npc-glow'})`}
                                className="animate-pulse"
                            />
                        )}
                        <foreignObject width="20" height="30">
                            <PixelSprite
                                type={e.type as any}
                                seed={e.visualSeed || 0}
                                className="w-full h-full"
                                isPlayer={e.type === 'PLAYER'}
                            />
                        </foreignObject>
                        {e.type === 'PLAYER' && (
                            <path d="M10,-2 L7,-7 L13,-7 Z" fill={isCiv ? "#ef4444" : "#10b981"} className="animate-float" />
                        )}
                        {/* Named NPC name label (small, above sprite) */}
                        {isNamed && (
                            <text
                                x="10" y="-6"
                                textAnchor="middle"
                                fontSize="5"
                                fontFamily="'DM Mono', monospace"
                                fill={isMorgan ? '#fca5a5' : '#fcd34d'}
                                opacity="0.8"
                                letterSpacing="0.3"
                            >
                                {(KNOWN_NPCS[e.id]?.name || e.label || '').split(' ')[0]}
                            </text>
                        )}
                        {/* Cigarette smoke wisp for smoking NPCs */}
                        {isSmoker && (
                            <circle cx="14" cy="-2" r="2" fill="rgba(180,180,180,0.3)" className="animate-smoke" />
                        )}
                    </g>
                );
            })}

            {/* Document Entity (if available) */}
            {docEntityPos && availableDoc && (
                <g
                    transform={`translate(${docEntityPos.x * TILE_SIZE}, ${docEntityPos.y * TILE_SIZE})`}
                    className="cursor-pointer"
                    onClick={pickUpDocument}
                >
                    {/* Glow effect underneath */}
                    <use href="#obj-document" filter="url(#doc-glow)" opacity="0.5" />
                    {/* Actual sprite */}
                    <use href="#obj-document" className="doc-map-pulse" />
                    {/* Interaction hint */}
                    <text
                        x={TILE_SIZE / 2}
                        y={-2}
                        textAnchor="middle"
                        fontSize="6"
                        fill={isCiv ? '#f5f0e1' : '#39ff14'}
                        fontFamily="monospace"
                        className="animate-pulse"
                        opacity="0.8"
                    >
                        [SPACE]
                    </text>
                </g>
            )}

            <g style={{ mixBlendMode: 'screen' }} pointerEvents="none">
                {mapData.tiles.map((row, y) => row.map((tile, x) => {
                    if (tile === 'STREET_LAMP') {
                         return <circle key={`l-${x}-${y}`} cx={x*TILE_SIZE+20} cy={y*TILE_SIZE+10} r="130" fill="url(#light-source-warm)" />
                    }
                    if (tile === 'JUKEBOX') {
                         return <circle key={`j-${x}-${y}`} cx={x*TILE_SIZE+20} cy={y*TILE_SIZE+20} r="100" fill="url(#light-source-neon-pink)" />
                    }
                    return null;
                }))}
                {mapData.theme === 'BAR' && !isOutdoors && (
                    <circle cx={mapData.width * TILE_SIZE / 2} cy="20" r="180" fill="url(#light-source-neon-blue)" />
                )}
            </g>

            {/* --- PER-THEME ATMOSPHERE OVERLAY --- */}
            {!isOutdoors && (
              <g pointerEvents="none">
                {mapData.theme === 'BAR' && (
                  <>
                    <rect x="0" y="0" width={vWidth} height={vHeight} fill="rgba(255,160,50,0.06)" />
                    {/* Smoke haze — oscillating opacity */}
                    <rect x="0" y="0" width={vWidth} height={vHeight} fill="rgba(180,170,150,0.03)">
                      <animate attributeName="opacity" values="0.03;0.06;0.03" dur="8s" repeatCount="indefinite" />
                    </rect>
                  </>
                )}
                {mapData.theme === 'APARTMENT' && (
                  <rect x="0" y="0" width={vWidth} height={vHeight} fill="rgba(100,120,180,0.05)" />
                )}
                {mapData.theme === 'STORE' && (
                  <rect x="0" y="0" width={vWidth} height={vHeight} fill="rgba(200,170,100,0.04)" />
                )}
                {mapData.theme === 'WAREHOUSE' && (
                  <rect x="0" y="0" width={vWidth} height={vHeight} fill="rgba(100,130,160,0.06)" />
                )}
                {mapData.theme === 'ALLEY' && (
                  <rect x="0" y="0" width={vWidth} height={vHeight} fill="rgba(80,50,120,0.05)" />
                )}
              </g>
            )}
            {isOutdoors && mapData.theme === 'STREET' && (
              <rect x="0" y={4 * TILE_SIZE} width={vWidth} height={vHeight - 4 * TILE_SIZE} fill="rgba(100,120,180,0.04)" pointerEvents="none" />
            )}

            {isCiv && (
                <rect
                    x={-500} y={-500} width={vWidth + 1000} height={vHeight + 1000}
                    fill="#02020a"
                    opacity={isOutdoors ? "0.4" : "0.75"}
                    mask={`url(#${maskId})`}
                    pointerEvents="none"
                />
            )}

            {/* [SPACE] interaction hints above nearby interactable objects */}
            {interactableNear.length > 0 && state.gameActive && (
              <g pointerEvents="none">
                {interactableNear.map(({ x: ix, y: iy }) => (
                  <text
                    key={`hint-${ix}-${iy}`}
                    x={ix * TILE_SIZE + TILE_SIZE / 2}
                    y={iy * TILE_SIZE - 3}
                    textAnchor="middle"
                    fontSize="5.5"
                    fill={isCiv ? 'rgba(245,240,225,0.7)' : 'rgba(57,255,20,0.7)'}
                    fontFamily="'DM Mono', monospace"
                    fontWeight="bold"
                    className="animate-pulse"
                  >
                    [SPACE]
                  </text>
                ))}
              </g>
            )}
        </svg>

        <div className="absolute bottom-2 left-2 text-[10px] text-white/50 bg-black/50 px-2 rounded pointer-events-none">
            {isOutdoors ? "STREET VIEW" : location.locationName.toUpperCase()}
        </div>

        {/* Portal-based NPC tooltip — renders outside the SVG to avoid lighting tint/clipping */}
        {hoveredNPC && (() => {
          const known = KNOWN_NPCS[hoveredNPC];
          const tip = NPC_TOOLTIP[hoveredNPC];
          const entity = mapData.entities.find(e => e.id === hoveredNPC);
          const name = known?.name || entity?.label || 'Stranger';
          const line2 = tip
            ? `${tip.age} \u00b7 ${tip.role}`
            : (entity?.role === 'patron' ? 'Patron' : entity?.role === 'pedestrian' ? 'Passerby' : '');
          return createPortal(
            <div
              style={{
                position: 'fixed',
                left: tooltipPos.x,
                top: tooltipPos.y - 8,
                transform: 'translate(-50%, -100%)',
                zIndex: 9999,
                pointerEvents: 'none',
              }}
              className="px-3 py-1.5 rounded bg-[rgba(15,15,20,0.94)] border border-white/10 shadow-lg"
            >
              <div className="text-[11px] font-bold text-[#f4f1ea] font-mono tracking-wide text-center whitespace-nowrap">{name}</div>
              {line2 && (
                <div className="text-[9px] text-[rgba(200,190,170,0.7)] font-mono text-center whitespace-nowrap">{line2}</div>
              )}
            </div>,
            document.body
          );
        })()}
    </div>
  );
};
