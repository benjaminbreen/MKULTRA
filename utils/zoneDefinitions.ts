/**
 * Named zones within each location map.
 * Zones fire atmospheric AMBIENT logs on entry and enrich the AI spatial hint.
 * All bounds are inclusive tile coordinates on the 16x10 grid.
 */

import { TileType, MapEntity } from '../types';
import { pickRandom } from './spatialTemplates';
import { KNOWN_NPCS } from '../constants';

export interface ZoneDefinition {
  id: string;
  name: string;
  bounds: { x1: number; y1: number; x2: number; y2: number };
  entryTexts: string[];
  hintFragment: string;
}

// --- ZONE DATA PER LOCATION ---

const ZONES: Record<string, ZoneDefinition[]> = {
  pad: [
    {
      id: 'parlor',
      name: 'The Parlor',
      bounds: { x1: 1, y1: 1, x2: 5, y2: 8 },
      entryTexts: [
        'The parlor is warm and dim — a floor lamp casts amber light across Toulouse-Lautrec prints. Jazz drifts from the hi-fi.',
        'You step into the parlor. Soft music, low light, the clink of ice in a glass. Everything designed to put you at ease.',
        'The parlor smells like bourbon and cigarette smoke. Someone has set out fresh glasses on the drinks cart.',
        'Lamplight pools on the hardwood. The parlor feels lived-in, intimate — and somehow wrong.',
      ],
      hintFragment: 'the parlor — drinks cart, floor lamp, Toulouse-Lautrec prints, hi-fi record player',
    },
    {
      id: 'observation_booth',
      name: 'The Observation Booth',
      bounds: { x1: 7, y1: 1, x2: 14, y2: 8 },
      entryTexts: [
        'The observation booth is cold and clinical. Filing cabinets line the wall. Through the two-way mirror, the parlor glows.',
        'You enter the observation room. A desk covered in notebooks and tape reels. The mirror shows everything happening next door.',
        'Dim light from a single lamp. Dossiers are stacked on the table. The two-way mirror dominates the far wall.',
      ],
      hintFragment: 'the observation booth — two-way mirror, filing cabinets, recording equipment, tape reels',
    },
  ],

  vesuvio: [
    {
      id: 'bar_counter',
      name: 'The Bar',
      bounds: { x1: 1, y1: 1, x2: 14, y2: 3 },
      entryTexts: [
        'You lean against the bar. Bottles crowd the shelves. Henri keeps one eye on you.',
        'The bar is sticky with gin and conversation. Neon light throws blue shadows across the wood.',
        'You drift toward the bar. The brass rail is cold under your hand. Ice clinks somewhere.',
      ],
      hintFragment: 'the bar counter — bottles, neon sign, Henri behind the bar',
    },
    {
      id: 'floor',
      name: 'The Floor',
      bounds: { x1: 1, y1: 4, x2: 14, y2: 8 },
      entryTexts: [
        'The floor is a maze of small tables and hunched figures nursing drinks. Smoke hangs in layers.',
        'You weave between tables. Someone laughs too loud. A match flares in the dark corner.',
        'The tables are crowded tonight. Poets, painters, drunks — hard to tell the difference at Vesuvio.',
      ],
      hintFragment: 'the main floor — tables, patrons, smoke',
    },
  ],

  black_cat: [
    {
      id: 'bar_counter',
      name: 'The Bar',
      bounds: { x1: 1, y1: 1, x2: 14, y2: 3 },
      entryTexts: [
        'The Black Cat\'s bar hums with low conversation. The barman watches the door.',
        'You settle against the bar. The mood here is careful — everyone watching everyone.',
        'Glasses line the bar like sentries. José Sarria\'s voice carries from somewhere nearby.',
      ],
      hintFragment: 'the bar counter — drinks, nervous energy, Sarria nearby',
    },
    {
      id: 'floor',
      name: 'The Floor',
      bounds: { x1: 1, y1: 4, x2: 14, y2: 8 },
      entryTexts: [
        'You move through the crowd. The Black Cat\'s floor is packed — laughter, clinking glasses, whispered warnings.',
        'Tables and bodies and smoke. Someone is performing near the back. The energy is electric, defiant.',
        'The floor of the Black Cat feels like a secret being kept. Everyone here knows the stakes.',
      ],
      hintFragment: 'the main floor — packed tables, performers, crowd',
    },
  ],

  city_lights: [
    {
      id: 'stacks',
      name: 'The Stacks',
      bounds: { x1: 1, y1: 1, x2: 10, y2: 8 },
      entryTexts: [
        'Bookshelves tower around you, crammed with poetry and revolution. The smell of old paper is thick.',
        'You lose yourself in the stacks. Spines cracked and yellowed, titles hand-lettered in ink.',
        'The shelves close in — a labyrinth of literature. Somewhere a page turns.',
        'Dust motes drift through lamplight between the shelves. You could disappear in here.',
      ],
      hintFragment: 'the stacks — towering bookshelves, poetry, dusty aisles',
    },
    {
      id: 'front_counter',
      name: 'The Front Counter',
      bounds: { x1: 11, y1: 5, x2: 14, y2: 8 },
      entryTexts: [
        'You approach the counter. Ferlinghetti is sorting a stack of proofs, paint still on his knuckles.',
        'The front counter is piled with manuscripts and invoices. A handwritten sign reads: POETRY IS NOT A LUXURY.',
        'Near the counter, a cat sleeps on a stack of broadsheets. The cash register is older than the century.',
      ],
      hintFragment: 'the front counter — Ferlinghetti, manuscripts, register',
    },
  ],

  warehouse: [
    {
      id: 'back_office',
      name: 'The Back Office',
      bounds: { x1: 1, y1: 1, x2: 14, y2: 2 },
      entryTexts: [
        'The back office is cramped and dim. A desk overflows with paperwork. The filing cabinet is dented.',
        'You step into the office. It smells like mildew and old coffee. Manifests and shipping logs cover the desk.',
        'The office is barely bigger than a closet. A bare bulb swings from the ceiling.',
      ],
      hintFragment: 'the back office — desk, filing cabinet, shipping manifests',
    },
    {
      id: 'warehouse_floor',
      name: 'The Warehouse Floor',
      bounds: { x1: 1, y1: 4, x2: 14, y2: 8 },
      entryTexts: [
        'The warehouse floor stretches out — crates stacked high, shadows pooling between them. Your footsteps echo.',
        'You move between the crates. The air is cold and damp. Something scuttles in the dark.',
        'Wooden crates crowd the floor like a miniature city. Labels are stenciled in faded ink: FRAGILE. THIS SIDE UP.',
      ],
      hintFragment: 'the warehouse floor — stacked crates, shadows, echoes',
    },
  ],

  telegraph: [
    {
      id: 'sidewalk',
      name: 'The Sidewalk',
      bounds: { x1: 0, y1: 2, x2: 15, y2: 3 },
      entryTexts: [
        'The sidewalk is cracked and damp. Fog rolls through the streetlamp glow.',
        'You step onto the sidewalk. Telegraph Hill looms above, half-lost in mist.',
        'Lamplight catches the wet pavement. The hill rises steeply ahead, disappearing into fog.',
      ],
      hintFragment: 'the sidewalk — streetlamps, fog, cracked pavement',
    },
    {
      id: 'street',
      name: 'The Street',
      bounds: { x1: 0, y1: 4, x2: 15, y2: 9 },
      entryTexts: [
        'You step into the street. A car passes, headlights cutting through the fog. Then silence.',
        'The street is slick with fog-moisture. The city sounds are muffled up here on the hill.',
        'You cross into the street. Somewhere below, a cable car bell rings, distant and ghostly.',
      ],
      hintFragment: 'the street — wet asphalt, fog, distant traffic',
    },
  ],

  chinatown: [
    {
      id: 'alley',
      name: 'The Alley',
      bounds: { x1: 0, y1: 2, x2: 15, y2: 7 },
      entryTexts: [
        'The alley narrows. Neon from Grant Avenue bleeds through the gaps between buildings. Trash piles against the walls.',
        'You push deeper into the alley. Steam rises from a grate. Cantonese drifts down from an open window.',
        'The alley smells like cooking oil and damp brick. A cat freezes, eyes glowing, then vanishes.',
        'Laundry lines cross overhead like signal flags. The alley twists ahead, uncertain.',
      ],
      hintFragment: 'the alley — neon glow, steam, trash, narrow walls',
    },
  ],
};

// --- TILE NAME OVERRIDES PER LOCATION ---

const TILE_NAMES: Record<string, Record<string, string>> = {
  pad: {
    BOOKSHELF: 'filing cabinet',
    BAR: 'drinks cart',
    JUKEBOX: 'hi-fi record player',
    STREET_LAMP: 'floor lamp',
    TABLE: 'table',
    MIRROR: 'two-way mirror',
    RUG: 'oriental rug',
  },
  warehouse: {
    BOOKSHELF: 'filing cabinet',
    CRATE: 'shipping crate',
    TABLE: 'desk',
    STREET_LAMP: 'bare bulb',
  },
};

const DEFAULT_TILE_NAMES: Record<string, string> = {
  BAR: 'bar counter',
  TABLE: 'table',
  BOOKSHELF: 'bookshelf',
  JUKEBOX: 'jukebox',
  STREET_LAMP: 'streetlamp',
  CRATE: 'crate',
  TRASH: 'trash',
  DOOR: 'door',
  LOCKED_DOOR: 'locked door',
  WINDOW: 'window',
  RUG: 'rug',
  PIANO: 'piano',
  MIRROR: 'mirror',
  PHONE_BOOTH: 'phone booth',
};

// --- PUBLIC API ---

export function getZoneAtPosition(nodeId: string, x: number, y: number): ZoneDefinition | null {
  const zones = ZONES[nodeId];
  if (!zones) return null;
  for (const zone of zones) {
    const { x1, y1, x2, y2 } = zone.bounds;
    if (x >= x1 && x <= x2 && y >= y1 && y <= y2) return zone;
  }
  return null;
}

export function getZoneEntryText(zone: ZoneDefinition): string {
  return pickRandom(zone.entryTexts);
}

/**
 * Scans a radius-2 neighborhood around (px, py), maps tiles to readable names,
 * lists nearby NPCs, and builds a descriptive sentence.
 */
export function buildLookAroundText(
  nodeId: string,
  px: number,
  py: number,
  tiles: TileType[][],
  entities: MapEntity[],
  mapWidth: number,
  mapHeight: number,
): string {
  const zone = getZoneAtPosition(nodeId, px, py);
  const locationOverrides = TILE_NAMES[nodeId] || {};

  // Scan radius-2 for interesting tiles
  const nearbyObjects = new Set<string>();
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const nx = px + dx;
      const ny = py + dy;
      if (nx < 0 || ny < 0 || nx >= mapWidth || ny >= mapHeight) continue;
      const tile = tiles[ny][nx];
      const name = locationOverrides[tile] || DEFAULT_TILE_NAMES[tile];
      if (name) nearbyObjects.add(name);
    }
  }

  // Nearby NPCs (radius 3)
  const nearbyNPCs: string[] = [];
  for (const entity of entities) {
    if (entity.type !== 'NPC') continue;
    const dist = Math.abs(entity.x - px) + Math.abs(entity.y - py);
    if (dist <= 3) {
      const known = KNOWN_NPCS[entity.id];
      nearbyNPCs.push(known?.name || entity.label || 'a stranger');
    }
  }

  // Build sentence
  const zoneName = zone ? zone.name : 'the room';
  const parts: string[] = [];

  if (nearbyObjects.size > 0) {
    const objs = Array.from(nearbyObjects);
    const formatted = objs.length <= 2
      ? objs.join(' and ')
      : objs.slice(0, -1).join(', ') + ', and ' + objs[objs.length - 1];
    parts.push(`Nearby: the ${formatted}`);
  }

  if (nearbyNPCs.length > 0) {
    const npcStr = nearbyNPCs.length <= 2
      ? nearbyNPCs.join(' and ')
      : nearbyNPCs.slice(0, -1).join(', ') + ', and ' + nearbyNPCs[nearbyNPCs.length - 1];
    parts.push(`${npcStr} ${nearbyNPCs.length === 1 ? 'is' : 'are'} close by`);
  }

  const detail = parts.length > 0 ? ' ' + parts.join('. ') + '.' : '';
  return `You look around ${zoneName}.${detail}`;
}
