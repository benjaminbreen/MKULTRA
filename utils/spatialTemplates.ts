/**
 * Template-based text for spatial events (movement, proximity, zone changes).
 * No AI calls — all text is pre-written, picked deterministically or randomly.
 */

// --- NPC PROXIMITY TEMPLATES ---
// Per-NPC approach lines for known NPCs. Generic fallback for unknowns.

const NPC_APPROACH: Record<string, string[]> = {
  morgan_hall: [
    "Morgan Hall notices you and waves, his tan suit rumpled. \"There you are!\"",
    "Morgan Hall looks up from his drink, grinning too wide.",
    "You catch Morgan Hall's eye. He raises his glass in your direction.",
    "Morgan Hall leans toward you. \"Buy you a drink, pal?\"",
  ],
  henri_lenoir: [
    "Henri Lenoir glances your way from behind the bar, one eyebrow raised.",
    "The barman, Lenoir, polishes a glass and eyes you with quiet appraisal.",
    "Henri gives you a nod. He seems to notice everything.",
    "Lenoir tilts his chin at you — part greeting, part warning.",
  ],
  ferlinghetti: [
    "Ferlinghetti peers at you over his reading glasses, a stack of proofs in hand.",
    "Lawrence Ferlinghetti looks up from a manuscript, paint on his knuckles.",
    "Ferlinghetti nods absently, already half-lost in whatever he's reading.",
  ],
  jose_sarria: [
    "José Sarria spots you and his eyes sharpen with amusement.",
    "Sarria leans against the bar, studying you like he already knows your story.",
    "José flashes you a knowing look. \"Welcome back, darling.\"",
  ],
  neal_cassady: [
    "Neal Cassady is pacing, talking to no one in particular — or maybe to you.",
    "Cassady grabs your arm. \"You gotta hear this, man — this is the real thing.\"",
    "Neal is somewhere between a conversation and a monologue. He pulls you in.",
  ],
  gloria: [
    "Gloria turns and smiles at you. Something about it doesn't quite reach her eyes.",
    "The woman in the crimson dress catches your gaze. \"Can I fix you another drink, honey?\"",
    "Gloria laughs at something nobody said. She's already reaching for the bottle.",
    "Gloria watches you over the rim of her glass, unblinking.",
  ],
  subject_red: [
    "Subject Red notices movement behind the mirror and freezes. Then looks away.",
    "Subject Red is muttering to himself. He hasn't noticed you.",
    "Through the mirror, you watch Subject Red accept another drink from Gloria.",
    "Subject Red is staring directly at the mirror. He can't see you. But it feels like he can.",
  ],
};

// Phase-specific Morgan Hall approach lines
const MORGAN_APPROACH_BY_PHASE: Record<string, string[]> = {
  THE_LURE: [
    "Morgan Hall slides up beside you, drink in hand. \"Having a good time?\"",
    "Morgan Hall appears at your elbow. \"Let me get you another round.\"",
    "\"You look like you could use some fun,\" Morgan says, sidling closer.",
    "Morgan Hall materializes beside you with that too-wide grin. \"Stick with me, pal.\"",
  ],
  THE_CLIMAX: [
    "Morgan Hall watches you from the shadows. His smile doesn't reach his eyes.",
    "You hear Morgan's footsteps behind you. He's keeping his distance. Watching.",
    "Morgan leans against the doorframe, arms crossed. \"Looking for something?\"",
    "Morgan Hall's silhouette blocks the hallway. \"Don't go poking around in there.\"",
  ],
  ESCAPE: [
    "Morgan Hall lunges toward you. \"Where do you think you're going?\"",
    "\"Put that down,\" Morgan snarls, his civilized mask finally slipping.",
    "Morgan blocks the exit, breathing hard. \"You're not leaving with that.\"",
    "\"You don't know what you've found,\" Morgan says, moving to cut you off.",
  ],
};

const NPC_APPROACH_GENERIC = [
  "Someone nearby turns to look at you.",
  "A figure at the edge of the room notices your approach.",
  "You sense eyes on you from across the room.",
  "A stranger glances in your direction.",
];

const NPC_DEPART: Record<string, string[]> = {
  morgan_hall: [
    "Morgan Hall's voice fades behind you as you move away.",
    "You leave Morgan to his drink.",
  ],
  henri_lenoir: [
    "Lenoir's gaze follows you as you drift away from the bar.",
    "You step away from the bar. Henri returns to his glasses.",
  ],
  ferlinghetti: [
    "Ferlinghetti returns to his manuscript without looking up.",
  ],
  jose_sarria: [
    "José watches you go, a half-smile playing on his lips.",
  ],
  neal_cassady: [
    "Cassady keeps talking — he hasn't noticed you've gone.",
  ],
  gloria: [
    "Gloria's smile fades as you move away. She watches you go.",
    "You feel Gloria's eyes on your back as you step away.",
  ],
  subject_red: [
    "Subject Red returns to staring at the Toulouse-Lautrec print on the wall.",
    "Subject Red slumps back into the armchair.",
  ],
};

const NPC_DEPART_GENERIC = [
  "You move on.",
  "You drift away.",
  "The moment passes.",
];

// --- ZONE TRANSITION TEMPLATES ---

const TRANSITION_TO_OUTDOORS: Record<string, string[]> = {
  vesuvio: [
    "You push through the door. Columbus Avenue hits you — cold fog, car exhaust, distant laughter from a bar down the street.",
    "The night air bites as you step outside Vesuvio. The neon buzzes overhead.",
    "You step onto the sidewalk. North Beach at night — fog curling through the streetlamps.",
  ],
  city_lights: [
    "You step out of City Lights into the glow of Columbus Avenue. The bookshop warmth fades behind you.",
    "The door swings shut. Outside, the city hums — traffic, fog, a siren somewhere far off.",
  ],
  black_cat: [
    "The Black Cat's warmth gives way to the damp Montgomery Street air.",
    "You emerge onto the sidewalk. The fog is thick enough to taste.",
  ],
  pad: [
    "You step outside the apartment building. Chestnut Street is quiet. Too quiet.",
    "The hallway door closes behind you. The night smells like eucalyptus and something else you can't place.",
  ],
};

const TRANSITION_TO_OUTDOORS_GENERIC = [
  "You step outside. The cold night air wraps around you.",
  "The fog meets you at the door.",
  "You leave the building. The city at night stretches out before you.",
];

const TRANSITION_TO_INDOORS: Record<string, string[]> = {
  vesuvio: [
    "You push back into Vesuvio. Warm air, clinking glasses, the low hum of conversation.",
    "The bar's warmth envelops you as you step inside. Jazz drifts from somewhere unseen.",
  ],
  city_lights: [
    "You step back inside City Lights. The smell of old paper and fresh ink.",
    "Books everywhere. The quiet hush of the store settles over you.",
  ],
  black_cat: [
    "You push through the door into the Black Cat. Music and smoke.",
    "Back inside. The warmth and noise hit you like a wall.",
  ],
  pad: [
    "You step back inside. The apartment feels wrong — too clean, too staged.",
    "The door shuts behind you. The silence inside feels deliberate.",
  ],
};

const TRANSITION_TO_INDOORS_GENERIC = [
  "You step back inside.",
  "The door closes behind you, shutting out the fog.",
  "You re-enter the building.",
];

// --- TRIP HALLUCINATION TEMPLATES ---
// Tiered by trip level. These fire randomly during movement.

const TRIP_HALLUCINATIONS_MILD: string[] = [ // trip 50-69
  "The floorboards seem to breathe under your feet.",
  "A shadow moves in the corner of your eye. When you look, nothing.",
  "The colors in the room seem... brighter. More alive.",
  "You could swear the walls just shifted an inch to the left.",
  "Someone's humming. Or is that in your head?",
  "The pattern in the woodgrain is spelling something. You can't quite read it.",
  "Time hiccups. Did you just take that step, or was that a minute ago?",
  "Your hands look strange to you. Like they belong to someone else.",
];

const TRIP_HALLUCINATIONS_MODERATE: string[] = [ // trip 70-89
  "The walls are definitely breathing now. Slow, deep breaths.",
  "A face forms in the wallpaper, then dissolves. It was smiling.",
  "The floor tiles rearrange themselves when you're not looking directly at them.",
  "You hear your name whispered, but the voice comes from inside the furniture.",
  "Colors are leaking from objects like wet paint running down a canvas.",
  "The room is bigger on the inside. You're sure of it now.",
  "Every surface shimmers with microscopic writing you can almost read.",
  "The air has a taste. Purple. The air tastes purple.",
  "Something crawls along the ceiling. When you look up, it's just a crack. A crack that wasn't there before.",
];

const TRIP_HALLUCINATIONS_SEVERE: string[] = [ // trip 90+
  "The room folds in on itself like origami. You're inside the fold.",
  "You watch yourself from across the room. The other you waves.",
  "The floor dissolves into a kaleidoscope. You're walking on pure geometry.",
  "God is in the jukebox. You can hear Him changing the record.",
  "Every person in the room has your face. They all turn to look at you at once.",
  "The building is alive. You're standing inside its mouth.",
  "Time stops. Then starts. Then stops again. Each pause lasts a century.",
  "The walls are made of eyes. All of them are weeping.",
];

// Trip hallucinations that reference nearby NPCs
const TRIP_NPC_HALLUCINATIONS: Record<string, string[]> = {
  morgan_hall: [
    "Morgan Hall's face is melting. He doesn't seem to notice.",
    "Morgan's grin stretches too wide. His teeth are multiplying.",
    "Is Morgan Hall glowing? He's definitely glowing.",
  ],
  henri_lenoir: [
    "Henri Lenoir has six arms. He's polishing six glasses simultaneously.",
    "Lenoir's shadow moves independently of his body. It's pouring a drink.",
    "Henri's eyes are black holes. The light bends around his face.",
  ],
  ferlinghetti: [
    "The words are crawling off Ferlinghetti's pages and up his arms.",
    "Ferlinghetti's glasses show a different room when you look through them.",
  ],
  jose_sarria: [
    "José Sarria's voice leaves visible trails in the air — silver ribbons of sound.",
    "Sarria winks at you and his eye becomes a star.",
  ],
  neal_cassady: [
    "Cassady is vibrating. Literally vibrating at a frequency you can see.",
    "Neal's words come out as butterflies. They scatter across the room.",
  ],
  gloria: [
    "Gloria's crimson dress is bleeding — the color runs down her legs and pools on the floor.",
    "Gloria's face flickers between three different women. None of them are smiling.",
    "Gloria's glass is full of something that moves. It has tiny eyes.",
  ],
  subject_red: [
    "Subject Red's face keeps changing. How many subjects have there been?",
    "For a moment, Subject Red looks exactly like you.",
    "Subject Red is writing something on the wall. You can't read it through the mirror.",
  ],
};

// --- RESOLVER FUNCTIONS ---

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getNPCApproachText(npcId: string, phase?: string): string {
  // Phase-aware Morgan Hall lines
  if (npcId === 'morgan_hall' && phase && MORGAN_APPROACH_BY_PHASE[phase]) {
    return pickRandom(MORGAN_APPROACH_BY_PHASE[phase]);
  }
  const templates = NPC_APPROACH[npcId] || NPC_APPROACH_GENERIC;
  return pickRandom(templates);
}

export function getNPCDepartText(npcId: string): string {
  const templates = NPC_DEPART[npcId] || NPC_DEPART_GENERIC;
  return pickRandom(templates);
}

export function getZoneTransitionText(toOutdoors: boolean, locationNodeId: string): string {
  if (toOutdoors) {
    const templates = TRANSITION_TO_OUTDOORS[locationNodeId] || TRANSITION_TO_OUTDOORS_GENERIC;
    return pickRandom(templates);
  }
  const templates = TRANSITION_TO_INDOORS[locationNodeId] || TRANSITION_TO_INDOORS_GENERIC;
  return pickRandom(templates);
}

export function getTripHallucinationText(tripLevel: number, nearbyNPCIds: string[]): string {
  // 30% chance to reference a nearby NPC if tripping
  if (nearbyNPCIds.length > 0 && Math.random() < 0.3) {
    const npcId = pickRandom(nearbyNPCIds);
    const templates = TRIP_NPC_HALLUCINATIONS[npcId];
    if (templates) return pickRandom(templates);
  }

  if (tripLevel >= 90) return pickRandom(TRIP_HALLUCINATIONS_SEVERE);
  if (tripLevel >= 70) return pickRandom(TRIP_HALLUCINATIONS_MODERATE);
  return pickRandom(TRIP_HALLUCINATIONS_MILD);
}
