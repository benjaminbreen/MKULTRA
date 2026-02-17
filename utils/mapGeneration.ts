
import { LocalMapData, TileType, MapEntity } from '../types';
import { stringToSeed } from './characterGenerator';

const SEED_OFFSET = 12345;

const pseudoRandom = (seed: number) => {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
};

export const generateLocalMap = (nodeId: string, locationName: string, isOutdoors: boolean = false, role: 'CIVILIAN' | 'OPERATIVE' = 'CIVILIAN'): LocalMapData => {
  const seed = stringToSeed(nodeId + locationName + SEED_OFFSET + (isOutdoors ? 999 : 0));
  const w = 16;
  const h = 10;
  
  // Initialize empty grid
  const tiles: TileType[][] = Array(h).fill(null).map(() => Array(w).fill('FLOOR'));
  const entities: MapEntity[] = [];

  // Determine Theme
  let theme: LocalMapData['theme'] = 'STREET';
  if (!isOutdoors) {
      if (nodeId === 'vesuvio' || nodeId === 'black_cat') theme = 'BAR';
      if (nodeId === 'city_lights') theme = 'STORE';
      if (nodeId === 'pad') theme = 'APARTMENT';
      if (nodeId === 'warehouse') theme = 'WAREHOUSE';
      if (nodeId === 'chinatown') theme = 'ALLEY';
  } else {
      theme = 'STREET';
  }

  // --- GENERATION LOGIC ---

  if (theme === 'STREET') {
      // 1954 Generic Street
      for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
              if (y < 2) tiles[y][x] = 'WALL'; // Building Facade
              else if (y < 4) tiles[y][x] = 'SIDEWALK';
              else tiles[y][x] = 'STREET';
          }
      }
      tiles[1][Math.floor(w/2)] = 'DOOR';
      tiles[2][2] = 'STREET_LAMP';
      tiles[2][w-3] = 'STREET_LAMP';
      // Phone booth on sidewalk
      tiles[2][Math.floor(w/2) + 3] = 'PHONE_BOOTH';

      // Pedestrians — Neal Cassady roams Telegraph Hill streets
      for (let i = 0; i < 3; i++) {
          const px = Math.floor(pseudoRandom(seed + i) * (w - 2)) + 1;
          const py = Math.floor(pseudoRandom(seed + i + 50) * 3) + 3;
          if (i === 0 && nodeId === 'telegraph') {
              entities.push({ id: 'neal_cassady', x: px, y: py, type: 'NPC', visualSeed: 0, label: 'Neal Cassady', anchorX: px, anchorY: py, wanderRadius: 2, role: 'named' });
          } else {
              entities.push({
                  id: `pedestrian_${i}`,
                  x: px,
                  y: py,
                  type: 'NPC',
                  visualSeed: seed + i * 100,
                  label: 'Stranger',
                  anchorX: px, anchorY: py, wanderRadius: 4, role: 'pedestrian'
              });
          }
      }
      entities.push({ id: 'player', x: Math.floor(w/2), y: 4, type: 'PLAYER', visualSeed: 0 });

  } else if (theme === 'ALLEY') {
      // Chinatown Alley (Narrow, cluttered)
      for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
              if (y < 2 || y > h-3) tiles[y][x] = 'WALL';
              else tiles[y][x] = 'STREET';

              if (y > 2 && y < h-3 && pseudoRandom(seed + x * y) > 0.8) {
                  tiles[y][x] = 'TRASH';
              }
          }
      }
      tiles[2][2] = 'STREET_LAMP';
      tiles[2][w-2] = 'STREET_LAMP';

      entities.push({ id: 'player', x: 2, y: 5, type: 'PLAYER', visualSeed: 0 });

  } else if (theme === 'WAREHOUSE') {
      // Large open space with crates and a locked back office
      for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
              if (y === 0 || y === h - 1 || x === 0 || x === w - 1) tiles[y][x] = 'WALL';
              else tiles[y][x] = 'FLOOR';
          }
      }
      tiles[h-1][Math.floor(w/2)] = 'DOOR';

      // Back office wall (y=3) with locked door
      for (let x = 1; x < w - 1; x++) tiles[3][x] = 'WALL';
      tiles[3][Math.floor(w/2)] = 'LOCKED_DOOR'; // Locked office entrance

      // Crates in the main warehouse area (y=4 to y=8)
      for (let i = 0; i < 10; i++) {
          const cx = Math.floor(pseudoRandom(seed + i) * (w - 4)) + 2;
          const cy = Math.floor(pseudoRandom(seed + i + 100) * 4) + 5; // y=5-8
          if (tiles[cy][cx] === 'FLOOR') tiles[cy][cx] = 'CRATE';
      }

      // Back office furniture (y=1-2)
      tiles[1][3] = 'TABLE';     // Desk
      tiles[1][4] = 'TABLE';     // Desk continued
      tiles[2][w-3] = 'BOOKSHELF'; // Filing cabinet

      entities.push({ id: 'player', x: Math.floor(w/2), y: h-2, type: 'PLAYER', visualSeed: 0 });
      entities.push({ id: 'guard', x: Math.floor(w/2), y: 5, type: 'NPC', visualSeed: seed + 999, label: 'Guard', anchorX: Math.floor(w/2), anchorY: 5, wanderRadius: 3, role: 'named' });

  } else {
      // --- STANDARD INTERIOR ---
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (y === 0 || y === h - 1 || x === 0 || x === w - 1) {
                if (y === h - 1 && x === Math.floor(w / 2)) {
                    tiles[y][x] = 'DOOR'; 
                } else {
                    tiles[y][x] = 'WALL';
                }
            } else {
                tiles[y][x] = 'FLOOR';
            }
        }
      }

      if (theme === 'BAR') {
        tiles[1][1] = 'JUKEBOX';
        // Add Corner Lamps
        tiles[1][w-2] = 'STREET_LAMP'; // Reuse lamp asset for floor lamp
        tiles[h-2][1] = 'STREET_LAMP';
        // Piano in far corner
        tiles[h-2][w-2] = 'PIANO';
        // Windows in top wall
        tiles[0][4] = 'WINDOW';
        tiles[0][8] = 'WINDOW';
        tiles[0][11] = 'WINDOW';

        for (let x = 3; x < w - 4; x++) {
           tiles[2][x] = 'BAR';
           if (pseudoRandom(seed + x) > 0.6) {
               entities.push({
                   id: `patron_${x}`,
                   x,
                   y: 3,
                   type: 'NPC',
                   visualSeed: seed + x * 99,
                   label: 'Patron',
                   anchorX: x, anchorY: 3, wanderRadius: 2, role: 'patron'
               });
           }
        }
        // Named NPCs at specific bars — IDs match KNOWN_NPCS registry
        if (nodeId === 'vesuvio') {
            entities.push({ id: 'henri_lenoir', x: Math.floor(w/2), y: 1, type: 'NPC', visualSeed: 0, label: 'Henri Lenoir', anchorX: Math.floor(w/2), anchorY: 1, wanderRadius: 0, role: 'bartender' });
            // Morgan Hall sitting at a table — large wander radius so he can follow the player
            entities.push({ id: 'morgan_hall', x: 4, y: 5, type: 'NPC', visualSeed: 0, label: 'Morgan Hall', anchorX: 4, anchorY: 5, wanderRadius: 10, role: 'named' });
        } else if (nodeId === 'black_cat') {
            entities.push({ id: 'jose_sarria', x: Math.floor(w/2), y: 1, type: 'NPC', visualSeed: 0, label: 'José Sarria', anchorX: Math.floor(w/2), anchorY: 1, wanderRadius: 0, role: 'bartender' });
        } else {
            entities.push({ id: 'bartender', x: Math.floor(w/2), y: 1, type: 'NPC', visualSeed: seed + 555, label: 'Bartender', anchorX: Math.floor(w/2), anchorY: 1, wanderRadius: 0, role: 'bartender' });
        }
        for (let y = 5; y < h - 2; y += 3) {
            for (let x = 2; x < w - 2; x += 4) {
                if (pseudoRandom(seed + x + y) > 0.2) tiles[y][x] = 'TABLE';
            }
        }
      }

      if (theme === 'STORE') {
        for (let x = 2; x < w - 2; x += 3) {
            for (let y = 2; y < h - 2; y++) {
                if (y !== 5) tiles[y][x] = 'BOOKSHELF';
            }
        }
        // Ferlinghetti at City Lights — ID matches KNOWN_NPCS registry
        entities.push({ id: 'ferlinghetti', x: w - 2, y: h - 2, type: 'NPC', visualSeed: 0, label: 'Ferlinghetti', anchorX: w - 2, anchorY: h - 2, wanderRadius: 2, role: 'named' });
      }

      if (theme === 'APARTMENT') {
        // 225 Chestnut St — the real CIA safehouse. A furnished parlor with a bar,
        // Toulouse-Lautrec prints, and a two-way mirror into the observation room.

        // --- DIVIDING WALL (the "two-way mirror" wall) ---
        for (let y = 0; y < 7; y++) tiles[y][6] = 'WALL';
        // Two-way mirror section in the dividing wall
        tiles[3][6] = 'MIRROR';
        tiles[4][6] = 'MIRROR';
        tiles[5][6] = 'MIRROR';
        tiles[7][6] = 'LOCKED_DOOR'; // Locked passage to observation room

        // --- LEFT: THE PARLOR (x=1-5) — where victims are entertained & dosed ---
        tiles[1][1] = 'STREET_LAMP'; // Floor lamp, moody lighting
        tiles[1][3] = 'BAR';         // Drink mixing area — the spiking happens here
        tiles[1][4] = 'BAR';         // Drinks continued
        tiles[3][2] = 'TABLE';       // Seating area
        tiles[3][3] = 'TABLE';       // Seating area
        tiles[5][1] = 'JUKEBOX';     // Record player — jazz and mood music
        tiles[5][4] = 'TABLE';       // More seating
        // Oriental rug in parlor
        tiles[4][2] = 'RUG';
        tiles[4][3] = 'RUG';
        tiles[7][2] = 'TABLE';       // Coffee table near passage

        // --- RIGHT: OBSERVATION BOOTH (x=7-14) — White watches through the mirror ---
        tiles[1][8] = 'BOOKSHELF';   // Dossiers and recording logs
        tiles[1][9] = 'BOOKSHELF';   // More files
        tiles[3][8] = 'TABLE';       // Recording equipment
        tiles[3][9] = 'TABLE';       // Notebooks, tape reels
        tiles[1][13] = 'STREET_LAMP'; // Dim lamp in observation room
        tiles[5][10] = 'BOOKSHELF';  // Filing cabinet (reusing bookshelf)
        tiles[7][12] = 'TABLE';      // Chair / desk

        // --- ENTRY ---
        // Move parlor door to left side so civilian enters the trap room
        tiles[h-1][Math.floor(w/2)] = 'WALL'; // Close the default center door
        tiles[h-1][3] = 'DOOR';               // Parlor entrance
        tiles[h-1][12] = 'DOOR';              // Back entrance (observation wing)

        // --- NPCs ---
        if (role === 'OPERATIVE') {
          // Operative: player is behind the mirror in the observation booth
          // Subject Red is in the parlor, Gloria is the confederate near the bar
          entities.push({ id: 'subject_red', x: 3, y: 4, type: 'NPC', visualSeed: 42, label: 'Subject Red', anchorX: 3, anchorY: 4, wanderRadius: 3, role: 'named' });
          entities.push({ id: 'gloria', x: 2, y: 2, type: 'NPC', visualSeed: 7, label: 'Gloria', anchorX: 2, anchorY: 2, wanderRadius: 2, role: 'named' });
        } else {
          // Civilian: Morgan Hall is the host — alone. The empty apartment is the threat.
          entities.push({ id: 'morgan_hall', x: 3, y: 4, type: 'NPC', visualSeed: 0, label: 'Morgan Hall', anchorX: 3, anchorY: 4, wanderRadius: 12, role: 'named' });
        }
      }

      // Apartment: operative spawns in observation booth (right side), civilian in parlor (left)
      const spawnX = theme === 'APARTMENT'
        ? (role === 'OPERATIVE' ? 9 : 3)
        : Math.floor(w / 2);
      const spawnY = theme === 'APARTMENT' && role === 'OPERATIVE' ? 4 : h - 2;
      entities.push({ id: 'player', x: spawnX, y: spawnY, type: 'PLAYER', visualSeed: 0 });
  }

  return { width: w, height: h, tiles, entities, theme, isOutdoors };
};
