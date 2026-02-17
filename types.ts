
export type Role = 'CIVILIAN' | 'OPERATIVE';

export type GamePhase = 'THE_LURE' | 'TRANSITION' | 'THE_CLIMAX' | 'ESCAPE';

export interface Coordinates {
  x: number;
  y: number;
  locationName: string;
  district: 'SF_NORTH_BEACH' | 'NYC_GREENWICH';
  nodeId?: string; // Links to the predefined MapNode
}

export interface MapNode {
  id: string;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  label: string;
  description: string;
  district: 'SF_NORTH_BEACH' | 'NYC_GREENWICH';
  type: 'SAFE' | 'DANGER' | 'UNKNOWN' | 'GOAL';
}

export interface Connection {
  from: string;
  to: string;
}

export interface Item {
  id: string;
  name: string;
  description: string;
  visualPrompt?: string;
  isClue: boolean;
  image?: string;
  isHidden?: boolean; // Requires "Focus" to see real name
  hallucinationName?: string; // What shows when tripping
  // Declassified document fields
  isDocument?: boolean;
  documentId?: string;
  classificationLevel?: 'CONFIDENTIAL' | 'SECRET' | 'TOP SECRET';
  redactionLevel?: number;           // 0 = fully revealed, 100 = fully redacted
  documentDate?: string;
  documentFrom?: string;
  documentTo?: string;
  documentSubject?: string;
  documentBody?: string;             // Real historical text
  documentRedactedBody?: string;     // Version with [REDACTED] blocks
  operativeFraming?: string;
  civilianFraming?: string;
}

export interface LogEntry {
  id: string;
  text: string;
  type: 'NARRATIVE' | 'DIALOGUE' | 'SYSTEM' | 'HALLUCINATION' | 'INTEL' | 'ITEM_FOUND' | 'GAME_OVER' | 'VICTORY' | 'AMBIENT';
  timestamp: number;
  image?: string;
}

export interface Stats {
  stamina: number;
  time: number;
  paranoia: number;
  trippiness: number; // New stat for drug effect
  willpower: number;
  suspicion: number;
  budget: number;
  intelGathered: number;
}

export interface VisualFeatures {
  gender: 'Male' | 'Female';
  faceShape: 'oval' | 'square' | 'angular' | 'round' | 'long';
  hairStyle: 'neat_part' | 'slick_back' | 'pompadour' | 'messy' | 'receding' | 'bald' | 'bob' | 'waves' | 'pixie' | 'updo' | 'victory_rolls';
  eyes: 'tired' | 'alert' | 'narrow' | 'wide' | 'deep_set';
  eyebrows: 'thick' | 'thin' | 'arched' | 'straight' | 'bushy';
  nose: 'straight' | 'hooked' | 'button' | 'wide' | 'aquiline';
  mouth: 'neutral' | 'frown' | 'smirk' | 'full' | 'thin';
  facialHair?: 'none' | 'stubble' | 'mustache' | 'goatee';
  glasses: 'none' | 'round' | 'horn_rimmed' | 'browline';
  age_lines: boolean;
  skinShade: string;  // Grayscale hex for face fill (light: '#f4f1ea', medium: '#e0d8cc', dark: '#c4b8a8')
  hairShade: string;  // Grayscale hex for hair (black: '#1a1a1a', dark: '#3a3a3a', medium: '#6a6a6a', light: '#9a9a9a')
  collar: 'open' | 'button_up' | 'turtleneck' | 'vneck' | 'dress_collar' | 'none';
}

export interface PlayerBio {
  name: string;
  age: number;
  gender: 'Male' | 'Female';
  profession: string;
  height: string;
  weight: string;
  personality: string;
  image?: string; // Legacy/Fallback URL
  visualFeatures?: VisualFeatures; // New Portrait System
}

export interface NPC {
  id: string;
  name: string;
  description: string; // Short bio/status
  image?: string; // Placeholder or generated URL
  visualFeatures?: VisualFeatures; // Auto-generated if missing
}

export type ModalType = 'NONE' | 'PAYPHONE' | 'BUZZER' | 'DRIVING' | 'DOSAGE' | 'WIRETAP' | 'LOCKPICK';

// --- NEW MAP TYPES ---
export type TileType = 'FLOOR' | 'WALL' | 'DOOR' | 'LOCKED_DOOR' | 'BAR' | 'TABLE' | 'BOOKSHELF' | 'STREET' | 'JUKEBOX' | 'STREET_LAMP' | 'SIDEWALK' | 'CRATE' | 'TRASH' | 'WINDOW' | 'RUG' | 'PIANO' | 'MIRROR' | 'PHONE_BOOTH';

export interface MapEntity {
  id: string;
  x: number;
  y: number;
  type: 'PLAYER' | 'NPC' | 'ITEM';
  label?: string;
  visualSeed?: number; // For procedural sprite generation
  anchorX?: number;      // spawn position (wander origin)
  anchorY?: number;
  wanderRadius?: number; // max Manhattan distance from anchor (0 = stationary)
  role?: 'bartender' | 'patron' | 'pedestrian' | 'named';
}

export interface LocalMapData {
  width: number;
  height: number;
  tiles: TileType[][];
  entities: MapEntity[];
  theme: 'BAR' | 'APARTMENT' | 'STREET' | 'STORE' | 'WAREHOUSE' | 'ALLEY';
  isOutdoors: boolean;
}

// --- EVENT SYSTEM ---
export interface Choice {
  id: string;
  label: string;
  actionText: string; // What is sent to Gemini
  style?: 'neutral' | 'risk' | 'safe';
}

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  choices: Choice[];
}

// New Interface for Observation
export interface ObservedTarget {
  type: 'LOCATION' | 'OBJECT' | 'ITEM';
  name: string;
  description: string;
  image?: string; // For explicit image paths
}

export interface GameState {
  role: Role;
  phase: GamePhase;
  playerBio: PlayerBio;
  activeNPC: NPC | null;
  observedTarget: ObservedTarget | null; // New Field
  activeEvent: GameEvent | null;
  stats: Stats;
  location: Coordinates;
  inventory: Item[];
  history: LogEntry[];
  visitedNodes: string[];
  activeModal: ModalType;
  isLoading: boolean;
  gameActive: boolean;
  viewMode: 'LOCAL' | 'CITY';
  travelTarget: string | null;
  inspectItemId: string | null; // Opens item inspection modal from anywhere
  spatialHint: string; // Lightweight spatial context for AI: "Inside Vesuvio. Near Morgan Hall."
  unlockedDoors: string[]; // Persisted list of "nodeId:x:y" keys for doors the player has picked
  pendingLockpick: { nodeId: string; x: number; y: number } | null;
  firedEvents: string[]; // IDs of events already triggered (prevents re-firing)
}

export interface AIResponse {
  narrative: string;
  statUpdates?: Partial<Stats>;
  activeNPC?: NPC | null;
  newItems?: Item[];
  gameOver?: boolean;
  gameOverReason?: string;
  phaseChange?: GamePhase;
}

export type Action = 
  | { type: 'SET_ROLE'; payload: Role }
  | { type: 'SET_PLAYER_BIO'; payload: PlayerBio }
  | { type: 'ADD_LOG'; payload: LogEntry }
  | { type: 'UPDATE_STATS'; payload: Partial<Stats> }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'MOVE'; payload: Coordinates }
  | { type: 'UPDATE_ITEM'; payload: { id: string, changes: Partial<Item> } }
  | { type: 'ADD_ITEM'; payload: Item }
  | { type: 'VISIT_NODE'; payload: string }
  | { type: 'SET_MODAL'; payload: ModalType }
  | { type: 'SET_ACTIVE_NPC'; payload: NPC | null }
  | { type: 'SET_OBSERVED_TARGET'; payload: ObservedTarget | null }
  | { type: 'GAME_OVER'; payload: string }
  | { type: 'SET_VIEW_MODE'; payload: 'LOCAL' | 'CITY' }
  | { type: 'SET_EVENT'; payload: GameEvent | null }
  | { type: 'DISMISS_EVENT'; payload?: { choiceId: string } }
  | { type: 'SET_PHASE'; payload: GamePhase }
  | { type: 'SET_TRAVEL_TARGET'; payload: string | null }
  | { type: 'SET_INSPECT_ITEM'; payload: string | null }
  | { type: 'SET_SPATIAL_HINT'; payload: string }
  | { type: 'UNLOCK_DOOR'; payload: string } // "nodeId:x:y" key
  | { type: 'SET_PENDING_LOCKPICK'; payload: { nodeId: string; x: number; y: number } | null }
  | { type: 'RESET_GAME' };
