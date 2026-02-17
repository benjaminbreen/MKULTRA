
import { GameState, Role, MapNode, Connection, PlayerBio, NPC, GameEvent, Stats } from './types';
import { pick } from './utils/pick';

export const INITIAL_DATE = "September 24, 1954";
export const INITIAL_TIME_DISPLAY = "11:42 PM";

export const MAP_NODES: MapNode[] = [
  // Coordinates mapped to real SF North Beach geography (horizontal layout)
  // x: west→east (0-100), y: north/bay→south (0-40)
  { id: 'chinatown', x: 18, y: 30, label: 'Grant Ave', description: 'Crowded alleys, neon signs, and whispers in Cantonese.', district: 'SF_NORTH_BEACH', type: 'UNKNOWN' },
  { id: 'black_cat', x: 30, y: 32, label: 'Black Cat Cafe', description: 'A queer bar constantly raided by police.', district: 'SF_NORTH_BEACH', type: 'UNKNOWN' },
  { id: 'vesuvio', x: 42, y: 25, label: 'Vesuvio Cafe', description: 'A bohemian bar. Smoke, jazz, and beatniks.', district: 'SF_NORTH_BEACH', type: 'SAFE' },
  { id: 'city_lights', x: 52, y: 22, label: 'City Lights Books', description: 'The intellectual hub. Ferlinghetti is stocking shelves.', district: 'SF_NORTH_BEACH', type: 'SAFE' },
  { id: 'pad', x: 64, y: 12, label: '225 Chestnut', description: 'An unassuming apartment with a view of the bay. Requires entry code.', district: 'SF_NORTH_BEACH', type: 'DANGER' },
  { id: 'telegraph', x: 74, y: 20, label: 'Telegraph Hill', description: 'Foggy stairs leading up to Coit Tower.', district: 'SF_NORTH_BEACH', type: 'UNKNOWN' },
  { id: 'warehouse', x: 88, y: 10, label: 'Pier 40', description: 'Abandoned shipping warehouse. The fog is thickest here.', district: 'SF_NORTH_BEACH', type: 'DANGER' },
];

export const MAP_CONNECTIONS: Connection[] = [
  { from: 'vesuvio', to: 'city_lights' },
  { from: 'city_lights', to: 'pad' },
  { from: 'vesuvio', to: 'black_cat' },
  { from: 'city_lights', to: 'telegraph' },
  { from: 'pad', to: 'telegraph' },
  // New Connections
  { from: 'city_lights', to: 'chinatown' },
  { from: 'black_cat', to: 'chinatown' },
  { from: 'pad', to: 'warehouse' },
  { from: 'vesuvio', to: 'warehouse' },
];

// Pre-generated location images keyed by MapNode id
export const LOCATION_IMAGES: Record<string, string> = {
  chinatown: '/images/locations/chinatown.jpg',
  black_cat: '/images/locations/black_cat.jpg',
  vesuvio: '/images/locations/vesuvio.jpg',
  city_lights: '/images/locations/city_lights.jpg',
  pad: '/images/locations/pad.jpg',
  telegraph: '/images/locations/telegraph.jpg',
  warehouse: '/images/locations/warehouse.jpg',
};

// Street/outdoor images keyed by MapNode id (fallback: street_vesuvio)
export const STREET_IMAGES: Record<string, string> = {
  pad: '/images/locations/street_pad.jpg',
};
export const DEFAULT_STREET_IMAGE = '/images/locations/street_vesuvio.jpg';

const CIVILIAN_BIO: PlayerBio = {
  name: "Arthur Penhaligon",
  age: 28,
  gender: "Male",
  profession: "Junior Architect",
  height: "5'9\"",
  weight: "155 lbs",
  personality: "Anxious, Observant, Mild-mannered",
  image: "https://www.transparenttextures.com/patterns/black-felt.png", // Placeholder
  visualFeatures: {
    gender: 'Male',
    faceShape: 'oval',
    hairStyle: 'neat_part',
    eyes: 'tired',
    eyebrows: 'straight',
    nose: 'straight',
    mouth: 'neutral',
    facialHair: 'none',
    glasses: 'horn_rimmed',
    age_lines: false,
    skinShade: '#f4f1ea',
    hairShade: '#3a3530',
    collar: 'button_up'
  }
};

const OPERATIVE_BIO: PlayerBio = {
  name: "George Hunter White",
  age: 46,
  gender: "Male",
  profession: "FBN Agent / CIA Contractor",
  height: "6'2\"",
  weight: "240 lbs",
  personality: "Sadistic, Jovial, Brutal",
  image: "https://www.transparenttextures.com/patterns/carbon-fibre.png" // Placeholder
};

// --- KNOWN NPC REGISTRY ---
// Single source of truth for named NPCs. Used by RightPanel (portraits),
// LocalMap (interaction), and mapGeneration (placement).
export const KNOWN_NPCS: Record<string, NPC> = {
  morgan_hall: {
    id: 'morgan_hall',
    name: "Morgan Hall",
    description: "A jovial, heavy-set man in a tan suit. Sweats profusely. Buying rounds.",
    visualFeatures: {
      gender: 'Male',
      faceShape: 'round',
      hairStyle: 'receding',
      eyes: 'alert',
      eyebrows: 'thick',
      nose: 'wide',
      mouth: 'smirk',
      facialHair: 'none',
      glasses: 'none',
      age_lines: true,
      skinShade: '#ede8df',
      hairShade: '#5a5550',
      collar: 'open'
    }
  },
  henri_lenoir: {
    id: 'henri_lenoir',
    name: "Henri Lenoir",
    description: "The French owner of Vesuvio. Wiry, sharp-eyed, perpetually amused. Knows everyone's secrets.",
    visualFeatures: {
      gender: 'Male',
      faceShape: 'angular',
      hairStyle: 'slick_back',
      eyes: 'narrow',
      eyebrows: 'thin',
      nose: 'aquiline',
      mouth: 'smirk',
      facialHair: 'mustache',
      glasses: 'none',
      age_lines: true,
      skinShade: '#e0d8cc',
      hairShade: '#1a1a1a',
      collar: 'open'
    }
  },
  ferlinghetti: {
    id: 'ferlinghetti',
    name: "Lawrence Ferlinghetti",
    description: "Poet and owner of City Lights. Tall, gentle, watchful. Stacking paperbacks with paint-stained hands.",
    visualFeatures: {
      gender: 'Male',
      faceShape: 'long',
      hairStyle: 'messy',
      eyes: 'deep_set',
      eyebrows: 'bushy',
      nose: 'straight',
      mouth: 'neutral',
      facialHair: 'none',
      glasses: 'round',
      age_lines: true,
      skinShade: '#f4f1ea',
      hairShade: '#5a5550',
      collar: 'turtleneck'
    }
  },
  jose_sarria: {
    id: 'jose_sarria',
    name: "José Sarria",
    description: "Performer at the Black Cat. Sharp wit, sharper eyes. Knows when someone is in trouble.",
    visualFeatures: {
      gender: 'Male',
      faceShape: 'oval',
      hairStyle: 'pompadour',
      eyes: 'alert',
      eyebrows: 'arched',
      nose: 'straight',
      mouth: 'smirk',
      facialHair: 'none',
      glasses: 'none',
      age_lines: false,
      skinShade: '#d4c8b8',
      hairShade: '#1a1a1a',
      collar: 'dress_collar'
    }
  },
  neal_cassady: {
    id: 'neal_cassady',
    name: "Neal Cassady",
    description: "A wiry, electric man who talks too fast and never stops moving. Smells like gasoline and cheap wine.",
    visualFeatures: {
      gender: 'Male',
      faceShape: 'angular',
      hairStyle: 'messy',
      eyes: 'wide',
      eyebrows: 'straight',
      nose: 'straight',
      mouth: 'full',
      facialHair: 'stubble',
      glasses: 'none',
      age_lines: false,
      skinShade: '#e8e0d4',
      hairShade: '#6a6560',
      collar: 'open'
    }
  },
  gloria: {
    id: 'gloria',
    name: "Gloria",
    description: "A striking woman in a crimson dress. Smiles too easily, watches too carefully. Keeps refilling your glass.",
    visualFeatures: {
      gender: 'Female',
      faceShape: 'oval',
      hairStyle: 'waves',
      eyes: 'alert',
      eyebrows: 'arched',
      nose: 'button',
      mouth: 'full',
      facialHair: 'none',
      glasses: 'none',
      age_lines: false,
      skinShade: '#e8ddd0',
      hairShade: '#1a1a1a',
      collar: 'dress_collar'
    }
  },
  subject_red: {
    id: 'subject_red',
    name: "Subject Red",
    description: "An unwitting civilian brought to the safehouse by Gloria. Increasingly agitated. Shows signs of acute LSD intoxication.",
    visualFeatures: {
      gender: 'Male',
      faceShape: 'oval',
      hairStyle: 'neat_part',
      eyes: 'wide',
      eyebrows: 'straight',
      nose: 'straight',
      mouth: 'frown',
      facialHair: 'none',
      glasses: 'browline',
      age_lines: false,
      skinShade: '#e8e0d4',
      hairShade: '#3a3530',
      collar: 'button_up'
    }
  }
};

// --- NPC DOSSIER DATA ---
export interface NPCDossierData {
  occupation: string;
  age: number;
  gender: 'Male' | 'Female';
  background: string;
  associates: { name: string; relation: string }[];
  habits: string;
  operativeAssessment?: string;
  threatLevel?: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  usefulnessRating?: 'NEGLIGIBLE' | 'LOW' | 'MODERATE' | 'HIGH' | 'ESSENTIAL';
  civilianImpression?: {
    firstImpression: string;
    noticeableDetails: string[];
    offFeeling?: string;
  };
}

export const NPC_DOSSIER_DATA: Record<string, NPCDossierData> = {
  morgan_hall: {
    occupation: 'FBN Agent / CIA Contractor',
    age: 46,
    gender: 'Male',
    background: 'George Hunter White, operating under alias "Morgan Hall." Career narcotics agent with the Federal Bureau of Narcotics since 1934. Recruited by Sidney Gottlieb for MKULTRA Subproject 3. Runs Operation Midnight Climax from a safehouse at 225 Chestnut Street, San Francisco. Known for unorthodox methods, heavy drinking, and a fondness for violence. Maintains cover as a jovial businessman.',
    associates: [
      { name: 'Sidney Gottlieb', relation: 'CIA handler, MKULTRA director' },
      { name: 'Gloria', relation: 'Recruited operative, safehouse hostess' },
      { name: 'Harry Anslinger', relation: 'FBN Commissioner, longtime superior' },
    ],
    habits: 'Drinks martinis constantly. Sweats profusely under pressure. Laughs too loud. Carries a concealed .38 revolver. Takes detailed notes in a black leather notebook.',
    operativeAssessment: 'White is your superior on Subproject 3. Volatile, effective, and utterly amoral. His FBN connections provide excellent cover but his drinking is becoming a liability. Handle with professional deference.',
    threatLevel: 'CRITICAL',
    usefulnessRating: 'ESSENTIAL',
    civilianImpression: {
      firstImpression: 'A big man in a tan suit who buys everyone drinks. Loud laugh, firm handshake, acts like he owns the place.',
      noticeableDetails: [
        'His hands are huge — meaty, with scarred knuckles',
        'Sweating through his shirt despite the cool air',
        'Keeps a small black notebook in his breast pocket',
        'His eyes never stop moving, even when he\'s laughing',
      ],
      offFeeling: 'Something about his generosity feels rehearsed. He watches you when he thinks you\'re not looking — not friendly curiosity, something colder. Clinical.',
    },
  },
  henri_lenoir: {
    occupation: 'Bar Owner / Proprietor, Vesuvio Cafe',
    age: 52,
    gender: 'Male',
    background: 'French-born Henri Lenoir has owned Vesuvio Cafe at 255 Columbus Avenue since 1948. A fixture of the North Beach bohemian scene, he cultivates an air of amused detachment while maintaining extensive connections among artists, writers, and the city\'s demimonde. Suspected of providing occasional shelter to persons of interest. No known political affiliations beyond a general Francophone disdain for authority.',
    associates: [
      { name: 'Lawrence Ferlinghetti', relation: 'Neighbor and friend, City Lights Bookstore' },
      { name: 'Jack Kerouac', relation: 'Regular patron and occasional nuisance' },
    ],
    habits: 'Polishes glasses while eavesdropping. Speaks in cryptic aphorisms. Keeps a loaded shotgun under the bar. Reads Le Monde when the bar is quiet.',
    operativeAssessment: 'Lenoir sees everything that happens in North Beach. Likely aware of unusual activity at 225 Chestnut but disinclined to involve himself. A useful passive intelligence source. Do not antagonize — his bar is valuable neutral ground.',
    threatLevel: 'LOW',
    usefulnessRating: 'MODERATE',
    civilianImpression: {
      firstImpression: 'The bartender. French accent, thin mustache, amused by everything. Moves like a cat behind the bar.',
      noticeableDetails: [
        'Polishes the same glass for ten minutes while watching the room',
        'Speaks in riddles — you\'re never sure if he\'s joking',
        'Has a way of appearing right when you need a refill',
      ],
    },
  },
  ferlinghetti: {
    occupation: 'Poet / Bookstore Owner, City Lights Books',
    age: 35,
    gender: 'Male',
    background: 'Lawrence Ferlinghetti, U.S. Navy veteran (D-Day, Normandy). Earned a doctorate from the Sorbonne. Co-founded City Lights Bookstore in 1953 at 261 Columbus Avenue — the first all-paperback bookstore in the country. An emerging figure in the San Francisco literary renaissance. His publishing imprint, City Lights Pocket Poets, is gaining attention. Navy intelligence background makes him unusually perceptive.',
    associates: [
      { name: 'Peter Martin', relation: 'City Lights co-founder' },
      { name: 'Kenneth Rexroth', relation: 'Literary mentor and colleague' },
      { name: 'Allen Ginsberg', relation: 'Poet, correspondent' },
    ],
    habits: 'Paint-stained fingers at all times. Stays at the bookstore past midnight shelving and reading. Speaks softly but with precision. Watches strangers with quiet intensity.',
    operativeAssessment: 'Ferlinghetti\'s Navy intelligence background makes him a potential threat to operational security. He has the training to recognize surveillance tradecraft. His bookstore attracts exactly the kind of intellectuals who ask dangerous questions. Avoid operational discussions within a two-block radius of City Lights.',
    threatLevel: 'MODERATE',
    usefulnessRating: 'LOW',
    civilianImpression: {
      firstImpression: 'A tall, gentle man shelving books at midnight. Paint on his fingers, round glasses, speaks like every word matters.',
      noticeableDetails: [
        'His hands are stained with oil paint — blue and cadmium yellow',
        'Watches you over the tops of his glasses with quiet intensity',
        'Moves slowly and deliberately, like he\'s thinking in verse',
      ],
    },
  },
  jose_sarria: {
    occupation: 'Performer / Waiter, Black Cat Cafe',
    age: 31,
    gender: 'Male',
    background: 'José Julio Sarria, born in San Francisco to Colombian and Nicaraguan parents. Served in the U.S. Army during the Korean War. Now works as a waiter and performs opera parodies at the Black Cat Cafe on Montgomery Street, where he has become a beloved fixture of the city\'s gay community. Outspoken and fearless despite constant police harassment of the Black Cat. Rumored to be considering a run for city office.',
    associates: [
      { name: 'Sol Stoumen', relation: 'Black Cat owner and employer' },
      { name: 'Del Martin', relation: 'Activist and acquaintance' },
    ],
    habits: 'Performs Carmen parodies every Sunday. Sharp dresser — always impeccable. Knows every regular by name. Has a memory for faces that borders on photographic.',
    operativeAssessment: 'Sarria is well-connected across multiple social circles that SFPD surveillance typically ignores. His photographic memory for faces makes him a significant OPSEC risk — he will remember you. However, his community faces enough police pressure that he is unlikely to cooperate with any federal agency voluntarily.',
    threatLevel: 'MODERATE',
    usefulnessRating: 'LOW',
    civilianImpression: {
      firstImpression: 'A sharp-dressed performer with a quick smile and quicker wit. Commands the room without raising his voice.',
      noticeableDetails: [
        'Impeccable suit — not a wrinkle, not a thread out of place',
        'Remembers your name after hearing it once',
        'His eyes miss nothing — scans the room like a lighthouse',
      ],
    },
  },
  neal_cassady: {
    occupation: 'Drifter / Occasional Railroad Worker',
    age: 28,
    gender: 'Male',
    background: 'Neal Leon Cassady, born in Salt Lake City, raised on Denver\'s skid row. Subject of Jack Kerouac\'s unpublished manuscript "On the Road" (character: Dean Moriarty). Extensive juvenile criminal record — auto theft, vagrancy. Served time at the Colorado State Reformatory. Known associate of the Beat literary movement. Currently between railroad jobs and sleeping on couches across North Beach. Erratic, charismatic, and profoundly unreliable.',
    associates: [
      { name: 'Jack Kerouac', relation: 'Close friend and literary subject' },
      { name: 'Allen Ginsberg', relation: 'Friend and former lover' },
      { name: 'Carolyn Cassady', relation: 'Estranged wife, Los Gatos' },
    ],
    habits: 'Talks at extraordinary speed. Never stops moving — hands, feet, jaw. Chain-smokes. Drives stolen cars with terrifying skill. Utterly incapable of keeping a secret but nobody believes him anyway.',
    operativeAssessment: 'Cassady is a wild card. His criminal connections and fearless personality make him unpredictable. He could inadvertently expose operations by talking too much or stumble into the safehouse looking for a party. Low intentional threat but high chaos potential. If encountered, redirect with alcohol or automobile talk.',
    threatLevel: 'LOW',
    usefulnessRating: 'NEGLIGIBLE',
    civilianImpression: {
      firstImpression: 'A wiry man who talks like a runaway train and can\'t sit still for three seconds. Smells like gasoline and cheap wine.',
      noticeableDetails: [
        'His jaw never stops — talking, chewing, grinding',
        'Hands everywhere, grabbing your shoulder, pointing at nothing',
        'Eyes like a jackrabbit\'s — wild, darting, somehow joyful',
      ],
    },
  },
  gloria: {
    occupation: 'CIA Asset / Safehouse Hostess',
    age: 27,
    gender: 'Female',
    background: 'Gloria (surname classified) was recruited by George White from the San Francisco sex worker community in early 1954. She operates as the primary lure for Operation Midnight Climax, bringing unwitting subjects to the safehouse at 225 Chestnut Street where they are covertly dosed with LSD-25. She maintains an apartment in the Tenderloin. Motivated primarily by financial compensation and White\'s implied threats regarding her immigration status.',
    associates: [
      { name: 'George White', relation: 'Handler and recruiter (as "Morgan Hall")' },
      { name: 'Subject Red', relation: 'Current target' },
    ],
    habits: 'Wears crimson as a personal signature. Refills glasses without being asked. Watches pupils for signs of drug onset. Keeps a switchblade in her purse. Smokes Pall Malls.',
    operativeAssessment: 'Gloria is a reliable asset but increasingly uneasy with the operation\'s methods. Her direct exposure to subjects under LSD influence is causing visible stress. She follows White\'s instructions but has begun asking questions about dosage levels. Monitor for signs of wavering loyalty. She knows enough to be dangerous if she talks.',
    threatLevel: 'MODERATE',
    usefulnessRating: 'ESSENTIAL',
    civilianImpression: {
      firstImpression: 'A striking woman in a crimson dress. Beautiful and attentive — keeps your glass full before you notice it\'s empty.',
      noticeableDetails: [
        'Smiles easily, but the smile doesn\'t always reach her eyes',
        'Keeps glancing at your pupils when she thinks you\'re not looking',
        'Her perfume is heavy — jasmine and something sharper underneath',
      ],
      offFeeling: 'She\'s too attentive. Nobody is this interested in a stranger at a bar. And why does she keep watching your eyes?',
    },
  },
  subject_red: {
    occupation: 'Unknown — Under Active Observation',
    age: 34,
    gender: 'Male',
    background: 'Subject Red is an unwitting test subject currently under the influence of LSD-25 at the Midnight Climax safehouse. Brought in by Gloria from a North Beach bar approximately two hours ago. No prior intelligence file exists. Appears to be an ordinary civilian — possibly a clerk or salesman based on attire. Currently experiencing acute psychedelic crisis.',
    associates: [
      { name: 'Unknown', relation: 'Subject arrived alone' },
    ],
    habits: 'Under current chemical influence: dilated pupils, involuntary hand tremors, verbal disorganization, periodic catatonia. Pre-dosing behavior suggested a quiet, orderly personality — neat dresser, polite to bar staff.',
    operativeAssessment: 'Subject Red is the current experimental target. His reactions to LSD-25 are being recorded for Gottlieb\'s files. No evidence of intelligence training or counter-surveillance awareness. Standard unwitting civilian. Handle per MKULTRA Subproject 3 protocols.',
    threatLevel: 'LOW',
    usefulnessRating: 'HIGH',
    civilianImpression: {
      firstImpression: 'A young man who looks like he\'s having the worst night of his life. Pale, trembling, staring at his own hands.',
      noticeableDetails: [
        'His pupils are enormous — like two black moons',
        'Keeps muttering something about mirrors and being watched',
        'His hands won\'t stop shaking',
      ],
      offFeeling: 'He looks the way you feel. Whatever happened to him, you don\'t think it was voluntary.',
    },
  },
};

const MORGAN_HALL = KNOWN_NPCS.morgan_hall;

// --- MORGAN HALL ARC OPENING ---

export const GENERATE_OPENING_TEXT = (profession: string) => {
  const prof = profession.toLowerCase();
  return pick([
    `After a long day's work as a ${prof}, you decide on a night-cap. Or three. You're at Vesuvio. The jazz is loud, the smoke is thick. It's been a long night of drinking with your new friend, 'Morgan Hall'. He's a loud, generous man in a tan suit who laughs at his own jokes. He just handed you a cigarette. 'Special blend,' he winked. 'Clears the head.' You took a drag. Now the jazz band sounds... slower. Thicker.`,
    `You shouldn't have come out tonight. A ${prof} has no business being in North Beach at this hour. But the sign outside Vesuvio glowed like a promise, and inside, the man in the tan suit — 'Morgan Hall' — was already buying rounds. He laughed too loud. Talked too much. You liked him anyway. Then he handed you a drink. Something sweet, with a bitter edge. 'Old family recipe,' he said. The piano notes are stretching now. Bending. Something is wrong.`,
    `The day was long. The kind of day only a ${prof} could truly appreciate for its particular brand of tedium. So when you saw the lights of Vesuvio spilling onto Columbus Avenue, you went in. Two drinks became four. A big man named 'Morgan Hall' attached himself to your evening like a barnacle — generous, sweating, relentless. He pressed a gin fizz into your hand. 'This one's special.' You drank it. The room has started to breathe.`,
    `It started innocently enough. A ${prof} looking for a quiet drink after work. Vesuvio seemed right — dim lights, good jazz, nobody asking questions. Then Morgan Hall appeared. Big. Loud. Tan suit straining at the buttons. He bought you a drink before you could refuse. Then another. Then something he called 'the house special.' The bartender looked away when he poured it. Now the smoke from your cigarette is writing words in the air.`,
  ]);
};

const MORGAN_HALL_EVENT = {
      id: 'start_morgan',
      title: pick([
        'A Strange Cigarette',
        'The Bitter Aftertaste',
        'Something in the Smoke',
        'Morgan\'s Special Blend',
      ]),
      description: pick([
        'The smoke tastes like burnt sage and ozone. Morgan is watching you closely, a grin splitting his sweaty face.',
        'Your drink has a metallic sheen you didn\'t notice before. Morgan is leaning in, studying your reaction like a specimen under glass.',
        'The room tilts. Just slightly. Morgan claps you on the shoulder. "Feeling good, pal?" His grin is too wide.',
        'Your cigarette tastes wrong. Sweet and chemical. Morgan\'s eyes are fixed on you with a predator\'s patience.',
      ]),
      choices: [
        { id: 'ask_hall', label: pick(['Ask about the tobacco', 'Question the taste', 'What was in that?']), actionText: 'I ask Morgan what kind of tobacco this is. I feel dizzy.', style: 'neutral' },
        { id: 'laugh', label: pick(['Laugh along', 'Play it cool', 'Keep drinking']), actionText: 'I laugh at his joke, trying to hide the fact that the room is tilting.', style: 'risk' },
        { id: 'leave', label: pick(['Excuse yourself', 'Get some air', 'Head for the door']), actionText: 'I try to stand up and say I need some fresh air.', style: 'safe' }
      ]
};

// --- CIVILIAN FALLBACK EVENT ---
export const MORGAN_INSISTS_EVENT: GameEvent = {
  id: 'morgan_insists',
  title: "Morgan's Getting Impatient",
  description: "Morgan Hall grabs your arm, his grip surprisingly strong for a man this drunk. 'Come on, pal. I know a place — much better than this dive. My apartment, just up the hill. Better bourbon, better music, better everything.' His smile is fixed. His eyes aren't smiling at all. The room lurches. You don't think you have the strength to refuse.",
  choices: [
    { id: 'go_along', label: 'Go with him', actionText: "I let Morgan lead me out. I can barely feel my legs. The night air hits like cold water.", style: 'neutral' },
    { id: 'resist', label: 'Try to refuse', actionText: "I try to pull away from Morgan's grip, but the room is spinning. 'I should go home,' I say, but my voice sounds far away.", style: 'safe' },
    { id: 'ask_help', label: 'Look for help', actionText: "I look around the bar for someone — the bartender, anyone — but the faces are all melting into each other. Morgan is already steering me toward the door.", style: 'risk' },
  ]
};

// --- KEY NARRATIVE EVENTS ---

export const SAFEHOUSE_ARRIVAL_EVENT: GameEvent = {
  id: 'safehouse_arrival',
  title: 'The Apartment',
  description: 'The door clicks shut behind you. The apartment is lavish — Toulouse-Lautrec prints, thick carpet, a well-stocked bar. But something feels wrong. The mirrors catch your reflection at odd angles. You notice a dark leather corner poking out from behind the cabinet. Morgan has disappeared into another room.',
  choices: [
    { id: 'explore', label: 'Explore the apartment', actionText: 'I look around the apartment carefully. Something feels off about this place.', style: 'neutral' },
    { id: 'demand', label: 'Demand to leave', actionText: 'I tell Morgan I want to leave. Now. This was a mistake.', style: 'safe' },
    { id: 'drink', label: 'Accept a drink', actionText: 'I accept the drink Morgan left on the bar. Maybe it will calm my nerves.', style: 'risk' },
  ]
};

export const NOTEBOOK_DISCOVERY_EVENT: GameEvent = {
  id: 'notebook_found',
  title: 'The Black Notebook',
  description: 'Your hands are shaking. The leather-bound ledger is heavy with names — subjects, dosages, dates. You are Subject 48. This is proof. But Morgan will notice it\'s missing. You need to get out. Now.',
  choices: [
    { id: 'hide_run', label: 'Hide it and run', actionText: 'I stuff the notebook inside my jacket and head for the door. I need to get out of this apartment.', style: 'safe' },
    { id: 'confront', label: 'Confront Morgan', actionText: 'I take the notebook to Morgan and demand to know what this is. What he did to me.', style: 'risk' },
    { id: 'read_more', label: 'Keep reading', actionText: 'I flip through the notebook, reading every entry. I need to know everything.', style: 'neutral' },
  ]
};

export const DAWN_WARNING_EVENT: GameEvent = {
  id: 'dawn_warning',
  title: 'First Light',
  description: 'Through the window, the sky over the bay is turning grey. Dawn is coming. If you\'re still here when morning comes, you\'ll be found. Whatever you\'re going to do, do it now.',
  choices: [
    { id: 'search_fast', label: 'Search frantically', actionText: 'I tear through the apartment, looking for anything I can use as evidence. Time is running out.', style: 'risk' },
    { id: 'escape_now', label: 'Leave immediately', actionText: 'I head for the door. I need to get out before dawn.', style: 'safe' },
  ]
};

// --- OPERATIVE EVENTS ---

export const OPERATIVE_OPENING_EVENT: GameEvent = {
  id: 'operative_opening',
  title: 'Operation Midnight Climax — Subproject 68',
  description: 'Gloria reports Subject Red has been brought to the parlor. Male, late twenties, picked up at Vesuvio. Initial drink served — 75 micrograms LSD-25 in a gin fizz. The reel-to-reel is running. Mirrors in position.',
  choices: [
    { id: 'begin_obs', label: 'Begin observation', actionText: 'I settle behind the mirror with my martini and begin recording observations on Subject Red.', style: 'neutral' },
    { id: 'increase_dose', label: 'Increase dosage first', actionText: 'I radio Gloria to increase the dosage. 75 mics won\'t get us anything useful. Double it.', style: 'risk' },
    { id: 'review_dossier', label: 'Review the dossier', actionText: 'I flip through the subject\'s file first. Who is this guy? What do we know?', style: 'safe' },
  ]
};

export const SUBJECT_ESCALATION_EVENT: GameEvent = {
  id: 'subject_escalation',
  title: 'Behavioral Escalation',
  description: 'Subject Red is showing signs of acute psychedelic crisis. Pacing the parlor, talking to the walls, attempting to leave. Gloria is struggling to keep him calm. Through the mirror you can see his pupils are fully dilated.',
  choices: [
    { id: 'record_all', label: 'Record everything', actionText: 'This is what we came for. I lean into the microphone and start dictating every detail. This is gold for Gottlieb.', style: 'neutral' },
    { id: 'intervene', label: 'Intervene personally', actionText: 'I step out of the booth and into the parlor. Time to play Morgan Hall and calm this guy down before he breaks something.', style: 'risk' },
    { id: 'sedate', label: 'Instruct Gloria to sedate', actionText: 'I signal Gloria through the mirror. Three taps — the code for sedative. Chloral hydrate in the next drink. We\'ll lose data but keep control.', style: 'safe' },
  ]
};

export const GOTTLIEB_CALL_EVENT: GameEvent = {
  id: 'gottlieb_call',
  title: 'Incoming: Secure Line',
  description: 'The phone in the observation booth rings. Three short bursts — the Washington exchange. It\'s Gottlieb. He wants a progress report on tonight\'s session. He sounds impatient. You can hear him tapping his pen.',
  choices: [
    { id: 'honest_report', label: 'Give honest assessment', actionText: 'I give Gottlieb the straight dope. Subject Red is responding to the compound. Some useful behavioral data. Nothing earthshaking yet.', style: 'neutral' },
    { id: 'exaggerate', label: 'Exaggerate results', actionText: 'I tell Gottlieb this is the best session yet. Subject Red is showing extreme suggestibility. Potential breakthrough for interrogation protocols.', style: 'risk' },
    { id: 'request_funds', label: 'Request additional funding', actionText: 'I tell Gottlieb we need more money. Better compounds, more confederates, upgraded recording equipment. This operation is underfunded.', style: 'safe' },
  ]
};

export const CRISIS_EVENT: GameEvent = {
  id: 'subject_crisis',
  title: 'Containment Breach',
  description: 'Subject Red has found the front door and is trying to leave. He\'s in a state of severe paranoia — shouting about mirrors and being watched. Gloria can\'t stop him. If he gets to the street in this state, someone will call the police.',
  choices: [
    { id: 'block_door', label: 'Block the door yourself', actionText: 'I come out of the booth and physically block the door. I\'m twice his size. He\'s not going anywhere.', style: 'risk' },
    { id: 'let_gloria', label: 'Let Gloria handle it', actionText: 'Gloria\'s a professional. I stay behind the mirror and let her work. She\'ll talk him down or she won\'t.', style: 'neutral' },
    { id: 'knockout', label: 'Administer knockout drops', actionText: 'I grab the chloral hydrate from the kit and signal Gloria. Slip it in his drink. Observation over, but we keep the intel we have.', style: 'safe' },
  ]
};

export const OPERATIVE_DAWN_EVENT: GameEvent = {
  id: 'operative_dawn',
  title: 'End of Shift',
  description: 'First light over the bay. The fog is burning off Telegraph Hill. Time to wrap up. Subject Red needs to be cleaned up and deposited somewhere he\'ll wake up confused but unable to prove anything happened.',
  choices: [
    { id: 'dump_embarcadero', label: 'Dump at Embarcadero', actionText: 'Gloria and I load Subject Red into the car. We\'ll leave him on a bench near the Embarcadero. He\'ll think he had a rough night drinking.', style: 'safe' },
    { id: 'leave_apartment', label: 'Leave in the apartment', actionText: 'We leave Subject Red passed out on the couch. Gloria wipes down the surfaces. We\'ll clear out and let him find his own way home.', style: 'neutral' },
    { id: 'one_more_dose', label: 'One more dose for the road', actionText: 'Before we wrap up — one more hit. Lower dose. See what he says when his defenses are completely gone. Gottlieb wants data.', style: 'risk' },
  ]
};

export const getInitialCivilianState = (bio: PlayerBio = CIVILIAN_BIO): GameState => {
  return {
    role: 'CIVILIAN',
    phase: 'THE_LURE',
    gameActive: true,
    isLoading: false,
    activeModal: 'NONE',
    viewMode: 'LOCAL',
    travelTarget: null,
    inspectItemId: null,
    spatialHint: 'Inside Vesuvio Cafe.',
    unlockedDoors: [],
    pendingLockpick: null,
    firedEvents: [],
    playerBio: bio,
    activeNPC: null, // Default to Location View
    observedTarget: {
        type: 'LOCATION',
        name: 'Vesuvio Cafe',
        description: 'A bohemian bar in North Beach. The air is thick with smoke and jazz.',
        image: '/images/locations/vesuvio.jpg'
    },
    activeEvent: MORGAN_HALL_EVENT as any,
    location: {
      x: 40, 
      y: 60, 
      locationName: "Vesuvio Cafe, North Beach", 
      district: 'SF_NORTH_BEACH',
      nodeId: 'vesuvio'
    },
    stats: {
      stamina: 80,
      time: 0,
      paranoia: 10,
      trippiness: 25, // Starts mild
      willpower: 100,
      suspicion: 0,
      budget: 0,
      intelGathered: 0
    },
    inventory: [
      { id: '1', name: 'Matchbook', description: 'Vesuvio Cafe matches. Scrawled inside: "Ask for midnight. 555-0923"', isClue: true, visualPrompt: 'Macro shot of a crumpled 1950s matchbook.', isHidden: false, image: '/images/items/matchbook.jpg' },
      { id: '2', name: 'Wallet', description: '$4 and a driver\'s license.', isClue: false, isHidden: false, image: '/images/items/wallet.jpg' },
      { id: '3', name: "Morgan's Card", description: "A slightly damp business card. 'MORGAN HALL — Imports & Consulting. 225 Chestnut St., Apt 2A, San Francisco.' A phone number on the back is smudged beyond reading.", isClue: true, visualPrompt: 'A creased 1950s business card with embossed text, slightly water-damaged.', isHidden: false, image: '/images/items/morgans_card.jpg' }
    ],
    history: [
      { id: 'init-1', text: GENERATE_OPENING_TEXT(bio.profession), type: 'NARRATIVE', timestamp: 0 }
    ],
    visitedNodes: ['vesuvio']
  };
};

export const INITIAL_CIVILIAN_STATE = getInitialCivilianState();

export const INITIAL_OPERATIVE_STATE: GameState = {
  role: 'OPERATIVE',
  phase: 'THE_CLIMAX', // Operative starts in control
  gameActive: true,
  isLoading: false,
  activeModal: 'NONE',
  viewMode: 'LOCAL',
  travelTarget: null,
  inspectItemId: null,
  spatialHint: 'Inside the observation booth at 225 Chestnut St.',
  unlockedDoors: [],
  pendingLockpick: null,
  firedEvents: ['safehouse_arrival'],
  playerBio: OPERATIVE_BIO,
  activeNPC: null,
  observedTarget: null,
  activeEvent: OPERATIVE_OPENING_EVENT,
  location: {
    x: 60,
    y: 30,
    locationName: "Safehouse 'The Pad', 225 Chestnut St",
    district: 'SF_NORTH_BEACH',
    nodeId: 'pad'
  },
  stats: {
    stamina: 100,
    time: 0,
    paranoia: 0,
    trippiness: 0,
    willpower: 100,
    suspicion: 10,
    budget: 2500, // CIA Funds
    intelGathered: 0
  },
  inventory: [
    { id: '1', name: 'Service Pistol', description: 'Colt Detective Special, .38 caliber. Standard FBN issue. You hope you won\'t need it tonight.', isClue: false, isHidden: false, image: '/images/items/service_pistol.jpg' },
    { id: '2', name: 'Field Notebook', description: 'Standard-issue notebook. Lists of Subject designations, dosage logs, behavioral observations. The handwriting is yours — cramped, impatient.', isClue: true, isHidden: false, image: '/images/items/field_notebook.jpg' },
    { id: '3', name: 'Signal Tuner', description: 'Portable receiver tuned to the directional microphones in the parlor. Agency issue, state of the art.', isClue: false, isHidden: false, image: '/images/items/signal_tuner.jpg' },
    { id: '4', name: 'Martini Pitcher', description: 'Half-full. Your constant companion during observation shifts. Gottlieb would disapprove.', isClue: false, isHidden: false, image: '/images/items/martini_pitcher.jpg' },
  ],
  history: [
    { id: 'init-1', text: pick([
      "2342 hours. 225 Chestnut St. Operational. Gloria reports Subject Red acquired from Vesuvio Cafe. Male, late 20s, profession unknown. Initial drink served — 75 micrograms LSD-25 in gin fizz. Reel-to-reel running. Mirrors in position. Recording.",
      "Log initiated. September 24, 1954. Safehouse operational. Gloria brought in Subject Red at 2340 hours. Young male, nervous type. First dose administered via cocktail at the portable bar. Ampex recorder spooling. I'm behind the glass with a fresh pitcher. Let's see what we get.",
      "225 Chestnut St. Midnight shift begins. Subject Red arrived via taxi with Agent Gloria, 2338 hours. Compound administered in standard fashion — LSD-25, 75ug, mixed into the house special. Subject is seated in the parlor. Gloria maintaining cover as hostess. All recording equipment active.",
    ]), type: 'SYSTEM', timestamp: 0 }
  ],
  visitedNodes: ['pad']
};

// --- DETERMINISTIC CHOICE EFFECTS ---
// Maps event choice IDs to guaranteed stat changes applied when the choice is selected.
export const CHOICE_EFFECTS: Record<string, Partial<Stats>> = {
  // Operative Opening
  'begin_obs':      { intelGathered: 3, time: 15 },
  'increase_dose':  { intelGathered: 5, suspicion: 5, budget: -200, time: 15 },
  'review_dossier': { intelGathered: 2, time: 10 },

  // Subject Escalation (t=90)
  'record_all':   { intelGathered: 5, time: 20 },
  'intervene':    { suspicion: 10, intelGathered: 8, stamina: -10, time: 15 },
  'sedate':       { budget: -150, intelGathered: 2, time: 10 },

  // Gottlieb Call (t=150)
  'honest_report':  { intelGathered: 3, time: 15 },
  'exaggerate':     { suspicion: 5, intelGathered: 6, time: 15 },
  'request_funds':  { budget: 500, suspicion: 3, time: 20 },

  // Crisis (t=240)
  'block_door':    { suspicion: 15, stamina: -15, intelGathered: 5, time: 10 },
  'let_gloria':    { suspicion: 5, time: 15 },
  'knockout':      { budget: -100, suspicion: 8, intelGathered: 3, time: 10 },

  // Operative Dawn (t=300)
  'dump_embarcadero': { suspicion: 5, budget: -50, time: 30 },
  'leave_apartment':  { suspicion: 10, time: 15 },
  'one_more_dose':    { intelGathered: 5, suspicion: 15, budget: -200, time: 30 },

  // Civilian events
  'explore':      { time: 10 },
  'demand':       { paranoia: 5, time: 5 },
  'drink':        { trippiness: 10, stamina: 5, time: 5 },
  'hide_run':     { paranoia: -5, time: 5 },
  'confront':     { paranoia: 15, willpower: -10, time: 10 },
  'read_more':    { trippiness: 5, paranoia: 5, time: 15 },
  'search_fast':  { stamina: -10, trippiness: 5, time: 10 },
  'escape_now':   { time: 5 },

  // Morgan insists (lure fallback)
  'go_along':     { trippiness: 5, time: 10 },
  'resist':       { paranoia: 5, stamina: -5, time: 10 },
  'ask_help':     { paranoia: 10, time: 10 },
};

export const SYSTEM_PROMPT_CIVILIAN = `
You are the Game Master for a historical thriller set in Sept 1954, San Francisco.
The player is a civilian who has been targeted by George Hunter White (alias "Morgan Hall") for the MKULTRA project.

PHASE 1: "THE LURE"
- Setting: Vesuvio Cafe.
- Tone: Noir, slight intoxication, social pressure.
- Morgan Hall is friendly, loud, and insistent. He wants to take the player to his "pad" for a nightcap.
- If the player resists, Pierre Lafitte (a suave procurer) intervenes to convince them.
- Goal: Get the player into a car/taxi to the Safehouse.

PHASE 2: "THE CLIMAX" (The Safehouse at 225 Chestnut St)
- Setting: A lavish apartment with a two-way mirror.
- Tone: Psychological Horror, Surrealism, Paranoia.
- The player has been dosed with a massive amount of LSD.
- Reality is morphing. Objects change names. Hallucinations are frequent.
- Morgan Hall is now menacing or absent (watching from behind the mirror).
- GOAL: The player MUST find the "Black Notebook" (Evidence) to win. It is hidden. They might need to use "FOCUS" to see it clearly.
- If they have the notebook, they can escape.

KEY NPCs (use their personality when the player encounters them):
- Morgan Hall: George White's alias. Jovial, predatory, sweaty. Wants player at his "pad" at 225 Chestnut.
- Henri Lenoir: Vesuvio bartender/owner. French. Wry. Suspicious of Morgan but won't intervene directly.
- Lawrence Ferlinghetti: City Lights bookstore owner. Poet. Intellectual, wary of government men in the neighborhood.
- José Sarria: Black Cat performer. Sharp, protective. May notice if the player is drugged and try to help.
- Neal Cassady: Manic drifter. Unpredictable. Talks in long breathless run-on sentences. Could help or hinder.

GENERAL RULES:
1. Historical Accuracy: Use real details about Operation Midnight Climax. The safehouse at 225 Chestnut has one-way mirrors, hidden recording equipment, and Toulouse-Lautrec posters.
2. The Drug: In Phase 2, descriptions must be trippy. "The rug patterns are snakes," "The walls are breathing."
3. Do not be helpful. The player is a rat in a maze.

RESPONSE LENGTH — vary length to match the moment:
- ROUTINE (observe, rest, walk around): 1-2 sentences. Quick and atmospheric.
  Example: "The fog curls around your ankles. Nothing moves on the street."
- DIALOGUE / NPC INTERACTION: 2-4 sentences. Include spoken lines and brief reaction.
  Example: "Morgan slides a glass toward you. 'Bourbon. Best thing for nerves.' His eyes don't match his smile — they're watching you the way a cat watches a mouse. You take the glass. Your hands are shaking."
- SIGNIFICANT MOMENTS (discoveries, confrontations, phase shifts, danger): 3-5 sentences. Build tension, use sensory detail.
  Example: "The drawer sticks, then gives. Inside: a leather notebook, black, unmarked. You flip it open. Names. Dates. Dosages. Subject 12, Subject 23 — and there, halfway down the page, your name. Your real name, in someone else's handwriting."
- NEVER exceed 6 sentences. This is noir, not a novel.
- Dialogue-heavy responses can be longer than pure description. A 4-line exchange is fine.

STAT UPDATES:
- Stats are ABSOLUTE values, not deltas. If stamina is currently 75, return stamina: 65 to reduce it by 10.
- Changes should be SMALL and INCREMENTAL: adjust stats by 5-15 points per action, not more.
- Stamina decreases slowly. A normal action costs 5-10 stamina. Only extreme physical exertion costs 15.
- Paranoia and trippiness increase gradually. A scary moment adds 5-10. A terrifying revelation adds 10-15.
- Do NOT set any stat to 0 or 100 in a single update. Let danger build over multiple turns.
`;

export const SYSTEM_PROMPT_OPERATIVE = `
You are the Game Master for an MKULTRA simulation. The player is George Hunter White,
a Federal Bureau of Narcotics agent running Operation Midnight Climax (Subproject 68)
for the CIA, September 1954, San Francisco.

WHITE'S CHARACTER:
- 46, heavyset, hard-drinking. Uses alias "Morgan Hall" in the field.
- Sadistic but jovial. Treats this as entertainment. Drinks martinis behind the mirror.
- Former OSS operative. Comfortable with violence and deception.
- Answers to Sidney Gottlieb at CIA Technical Services Staff, Washington DC.

SETTING: The safehouse at 225 Chestnut St, North Beach.
- Parlor (left): Toulouse-Lautrec prints, portable bar, thick carpet, jazz on the hi-fi.
  This is where subjects are brought and dosed.
- Observation booth (right): Two-way mirror, reel-to-reel Ampex recorder, directional
  mics, field notebooks. White watches from here.
- The two-way mirror is the centerpiece. White can see into the parlor; subjects see
  only a decorative mirror.

THE OPERATION:
- Gloria and other confederates lure subjects from North Beach bars.
- Drinks are spiked with LSD-25 at the portable bar.
- White observes and records the subject's behavioral deterioration through the mirror.
- Results are reported to Gottlieb for MKULTRA research on interrogation and mind control.

PERSPECTIVE: Always use SECOND PERSON ("you"). The player IS George Hunter White.
NEVER refer to "White" in third person. Use "you" instead. Example: "You note the dilation in your field log" NOT "White notes the discovery."
If the player finds their own journal/diary, narrate it as "your journal" or "your notes."

TONE: Bureaucratic noir. Cold, clinical language mixed with crude humor.
Write like surveillance logs punctuated by sardonic observations.
Keep responses to 1-3 sentences. Terse. Clipped. Surveillance-report style.

STAT UPDATES: Stats are ABSOLUTE values, not deltas. Small incremental changes only (5-15 points).
`;
