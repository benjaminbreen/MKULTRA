import React from 'react';
import { createPortal } from 'react-dom';
import { NPC, VisualFeatures, Role, Stats } from '../types';
import { SVGPortrait } from './SVGPortrait';
import { NPC_DOSSIER_DATA, NPCDossierData } from '../constants';
import { stringToSeed, hashStep } from '../utils/characterGenerator';

interface NPCDossierProps {
  npc: NPC;
  npcFeatures: VisualFeatures;
  role: Role;
  stats: Stats;
  onClose: () => void;
}

// --- Procedural generation helpers (local copy from PlayerDossier pattern) ---
const dpick = <T,>(arr: T[], seed: number, slot: number): T => {
  const h = hashStep(seed + slot * 7919);
  return arr[h % arr.length];
};

const OCCUPATIONS_MALE = [
  'Dockworker', 'Jazz musician', 'Bartender', 'Writer', 'Fisherman',
  'Mechanic', 'Sailor', 'Artist', 'Cook', 'Cab driver', 'Reporter',
  'Poet', 'Clerk', 'Longshoreman', 'Salesman', 'Student',
];
const OCCUPATIONS_FEMALE = [
  'Secretary', 'Nurse', 'Waitress', 'Singer', 'Shop girl',
  'Telephone operator', 'Librarian', 'Dancer', 'Writer', 'Student',
  'Bookkeeper', 'Clerk', 'Teacher', 'Artist',
];
const FIRST_NAMES_MALE = ['Frank', 'Henry', 'Louis', 'Joseph', 'Edward', 'Albert', 'Raymond', 'Walter', 'George', 'Arthur', 'Thomas', 'Harold', 'Vincent', 'Carl', 'Bernard', 'Eugene'];
const FIRST_NAMES_FEMALE = ['Dorothy', 'Margaret', 'Helen', 'Betty', 'Virginia', 'Ruth', 'Frances', 'Evelyn', 'Mildred', 'Alice', 'Eleanor', 'Lillian', 'Gloria', 'Doris', 'Irene', 'Josephine'];
const LAST_NAMES = ['Sullivan', 'Moretti', 'Chen', 'O\'Brien', 'Kowalski', 'Nakamura', 'Petrov', 'Reyes', 'Lombardi', 'Hansen', 'Fitzgerald', 'Yamamoto', 'DeLuca', 'Brennan', 'Torres', 'McKenna'];
const PERSONALITIES = ['Cautious and observant', 'Friendly but naive', 'Suspicious of strangers', 'Tough and streetwise', 'Quiet and introspective', 'Charming and social', 'Nervous and high-strung', 'World-weary and cynical', 'Curious and intellectual', 'Artistic and dreamy'];
const HABITS = [
  'Always sits facing the door. Smokes unfiltered cigarettes.',
  'Talks with hands. Laughs easily. Tips generously.',
  'Keeps a hand near coat pocket. Avoids giving full name.',
  'Calloused hands. Crooked nose. Walks with slight limp.',
  'Reads paperback novels during meals. Rarely makes eye contact.',
  'Bright smile. Remembers everyone\'s name. Buys rounds.',
  'Bites fingernails. Taps foot constantly. Checks wristwatch.',
  'Deep lines around eyes. Drinks black coffee only. Chain-smokes.',
  'Wears reading glasses on forehead. Takes notes in newspaper margins.',
  'Paint stains on fingers. Stares at objects for long periods.',
];

const SF_NEIGHBORHOODS = [
  'North Beach', 'Telegraph Hill', 'Chinatown', 'Russian Hill', 'Nob Hill',
  'Pacific Heights', 'The Marina', 'The Mission', 'The Tenderloin',
];

function generateProceduralDossier(npc: NPC): NPCDossierData {
  const seed = stringToSeed(npc.id);
  const isFemale = /^(Mrs|Miss|Ms|Mary|Betty|Dorothy|Helen|Ruth|Margaret|Jean|Alice|Barbara|Shirley|Patricia|Joan|Nancy|Linda|Carol|Donna|Judy|Gloria|Evelyn|Frances|Mildred|Lillian|Doris|Irene|Josephine)/i.test(npc.name);
  const gender = isFemale ? 'Female' : 'Male';

  const occupation = dpick(isFemale ? OCCUPATIONS_FEMALE : OCCUPATIONS_MALE, seed, 10);
  const age = 22 + (hashStep(seed + 100) % 35);
  const neighborhood = dpick(SF_NEIGHBORHOODS, seed, 20);

  const assoc1First = dpick(isFemale ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE, seed, 30);
  const assoc1Last = dpick(LAST_NAMES, seed, 31);
  const assoc2First = dpick(isFemale ? FIRST_NAMES_FEMALE : FIRST_NAMES_MALE, seed, 32);
  const assoc2Last = dpick(LAST_NAMES, seed, 33);
  const relations = ['coworker', 'neighbor', 'friend', 'acquaintance', 'romantic interest', 'drinking companion', 'landlord'];

  const personality = dpick(PERSONALITIES, seed, 40);

  return {
    occupation,
    age,
    gender,
    background: `${npc.name} has been a resident of ${neighborhood} for ${2 + (hashStep(seed + 50) % 10)} years, working as a ${occupation.toLowerCase()}. Described by acquaintances as "${personality.toLowerCase()}." No known political affiliations or criminal record on file. Frequents local establishments in the North Beach area.`,
    associates: [
      { name: `${assoc1First} ${assoc1Last}`, relation: dpick(relations, seed, 34) },
      { name: `${assoc2First} ${assoc2Last}`, relation: dpick(relations, seed, 35) },
    ],
    habits: dpick(HABITS, seed, 50),
    operativeAssessment: `Subject appears to be an ordinary ${neighborhood} resident with no intelligence connections. Standard civilian — no counter-surveillance training detected. ${personality}. Recommend passive monitoring only unless subject demonstrates awareness of operation.`,
    threatLevel: 'LOW',
    usefulnessRating: 'NEGLIGIBLE',
  };
}

// --- Civilian "impression" that distorts with high trippiness/paranoia ---
function getCivilianImpression(npc: NPC, stats: Stats): string {
  const trip = stats.trippiness || 0;
  const para = stats.paranoia || 0;

  if (trip > 70) {
    return `You can't focus on ${npc.name}'s face. It keeps shifting — melting into someone else, then back. Their words echo and overlap. You're not sure if they're real or if you invented them. The air around them shimmers like heat off asphalt.`;
  }
  if (trip > 40) {
    return `${npc.name}'s features seem to drift slightly, like a reflection in disturbed water. Their voice sounds distant, underwater. You catch yourself staring too long. Something about their eyes is... wrong. Or maybe it's your eyes that are wrong.`;
  }
  if (para > 60) {
    return `You don't trust ${npc.name}. Something about the way they look at you — calculating, measuring. Are they watching your pupils? Counting your breaths? Everyone in this city seems to be in on something, and ${npc.name} is no exception.`;
  }
  if (para > 30) {
    return `${npc.name} seems friendly enough, but you can't shake the feeling they're studying you. The casual questions feel rehearsed. You keep your answers short and watch their hands.`;
  }
  return `${npc.name} seems like an ordinary person going about their evening. You don't sense any particular threat, though in North Beach at this hour, you never can be sure.`;
}

// --- Trip distortion for civilian text ---
function distortText(text: string, trip: number, seed: number): string {
  if (trip < 30) return text;

  if (trip >= 70) {
    // Heavy distortion: fragment the text
    const words = text.split(' ');
    const result: string[] = [];
    for (let i = 0; i < words.length; i++) {
      const h = hashStep(seed + i * 31);
      if (h % 5 === 0) {
        result.push('...');
      } else if (h % 7 === 0) {
        result.push(words[i].split('').reverse().join(''));
      } else {
        result.push(words[i]);
      }
    }
    return result.join(' ');
  }

  if (trip >= 50) {
    // Moderate distortion: occasional word replacements
    const substitutions = ['(something)', '...no, wait...', '[unclear]', '—'];
    const words = text.split(' ');
    const result: string[] = [];
    for (let i = 0; i < words.length; i++) {
      const h = hashStep(seed + i * 17);
      if (h % 9 === 0 && words[i].length > 3) {
        result.push(dpick(substitutions, seed, i));
      } else {
        result.push(words[i]);
      }
    }
    return result.join(' ');
  }

  // trip 30-50: minor oddities — italicize a word here and there
  return text;
}

function distortName(name: string, trip: number, seed: number): string {
  if (trip < 50) return name;

  const parts = name.split(' ');
  if (trip >= 70) {
    const scrambles = ['...somebody', 'a face', 'who?'];
    if (parts.length > 1) {
      return `${parts[0]}... ${dpick(scrambles, seed, 99)}`;
    }
    return `${name}... or was it something else?`;
  }

  // trip 50-70
  if (parts.length > 1) {
    const altLastNames = ['something', 'what was it', '...'];
    return `${parts[0]} ${dpick(altLastNames, seed, 88)}`;
  }
  return `${name}... ${name}?`;
}

// --- Generate civilian impression for procedural (generic) NPCs ---
function generateProceduralImpression(npc: NPC, dossier: NPCDossierData): {
  firstImpression: string;
  noticeableDetails: string[];
} {
  const seed = stringToSeed(npc.id);
  const occupation = dossier.occupation.toLowerCase();
  const personality = dpick(PERSONALITIES, seed, 40).toLowerCase();

  // Civilian-voice first impressions based on occupation/personality
  const impressionTemplates = [
    `Looks like a ${occupation}. ${personality.charAt(0).toUpperCase() + personality.slice(1)}. Just another face at the bar.`,
    `Some kind of ${occupation}, maybe. Has a ${personality} way about them.`,
    `You'd guess ${occupation}, from the way they carry themselves. ${personality.charAt(0).toUpperCase() + personality.slice(1)}.`,
  ];
  const firstImpression = dpick(impressionTemplates, seed, 60);

  // Convert habits string into first-person observations
  const habitsRaw = dossier.habits;
  const habitSentences = habitsRaw.split(/\.\s+/).filter(h => h.length > 5);
  const firstPersonPrefixes = [
    'You notice: ',
    'Hard to miss — ',
    'Something about them: ',
    'You catch yourself staring at how they ',
  ];
  const noticeableDetails = habitSentences.slice(0, 3).map((h, i) => {
    const prefix = dpick(firstPersonPrefixes, seed, 70 + i);
    const cleaned = h.replace(/\.$/, '').toLowerCase();
    return `${prefix}${cleaned}`;
  });

  return { firstImpression, noticeableDetails };
}

// --- Reusable section helpers ---
const DossierSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-5">
    <h3 className="font-midcentury text-xs font-bold uppercase tracking-widest text-stone-500 mb-2 border-b border-stone-300 pb-1">
      {title}
    </h3>
    {children}
  </div>
);

const DossierRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <tr className="border-b border-stone-200">
    <td className="py-1 pr-4 text-stone-500 uppercase text-xs whitespace-nowrap align-top">{label}</td>
    <td className="py-1 text-stone-800">{value}</td>
  </tr>
);

// Threat/usefulness badge colors
const THREAT_COLORS: Record<string, string> = {
  LOW: 'bg-green-700 text-green-100',
  MODERATE: 'bg-amber-700 text-amber-100',
  HIGH: 'bg-red-700 text-red-100',
  CRITICAL: 'bg-red-900 text-red-100',
};
const USEFUL_COLORS: Record<string, string> = {
  NEGLIGIBLE: 'bg-stone-600 text-stone-100',
  LOW: 'bg-stone-500 text-stone-100',
  MODERATE: 'bg-blue-700 text-blue-100',
  HIGH: 'bg-blue-800 text-blue-100',
  ESSENTIAL: 'bg-indigo-800 text-indigo-100',
};

// Known threat NPCs for the "Something's Off" section
const KNOWN_THREAT_IDS = new Set(['morgan_hall', 'gloria']);

export const NPCDossier: React.FC<NPCDossierProps> = ({ npc, npcFeatures, role, stats, onClose }) => {
  // Resolve dossier data: curated for known NPCs, procedural for generics
  const dossier: NPCDossierData = NPC_DOSSIER_DATA[npc.id] || generateProceduralDossier(npc);

  if (role === 'OPERATIVE') {
    return renderOperativeDossier(npc, npcFeatures, stats, dossier, onClose);
  }
  return renderCivilianImpression(npc, npcFeatures, stats, dossier, onClose);
};

// ============================================================
// OPERATIVE DOSSIER — existing layout, untouched
// ============================================================
function renderOperativeDossier(
  npc: NPC,
  npcFeatures: VisualFeatures,
  stats: Stats,
  dossier: NPCDossierData,
  onClose: () => void,
) {
  const seed = stringToSeed(npc.id);
  const caseNum = `MC-${String(hashStep(seed) % 9000 + 1000)}${String.fromCharCode(65 + (hashStep(seed + 99) % 26))}`;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-paper-bg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto shadow-2xl border-2 border-stone-400"
        onClick={(e) => e.stopPropagation()}
        style={{ transform: 'rotate(-0.3deg)' }}
      >
        {/* Paper grain texture overlay */}
        <div className="paper-grain" />

        {/* Red CONFIDENTIAL stamp */}
        <div className="absolute top-8 right-8 text-red-700/30 font-midcentury text-5xl font-bold uppercase tracking-widest"
             style={{ transform: 'rotate(-12deg)', pointerEvents: 'none' }}>
          CONFIDENTIAL
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-stone-500 hover:text-stone-800 hover:bg-stone-200 transition-colors z-10 text-xl leading-none"
          aria-label="Close dossier"
        >
          &times;
        </button>

        <div className="p-8 md:p-10">
          {/* Header */}
          <div className="border-b-2 border-stone-800 pb-4 mb-6">
            <div className="text-[10px] font-typewriter text-stone-500 tracking-widest mb-1">
              FEDERAL BUREAU OF NARCOTICS &bull; CENTRAL INTELLIGENCE AGENCY &bull; JOINT OPERATIONS
            </div>
            <h1 className="font-midcentury text-2xl md:text-3xl font-bold uppercase tracking-wide text-stone-900">
              Subject Dossier &mdash; Confidential
            </h1>
            <div className="font-typewriter text-xs text-stone-600 mt-1">
              Case File: {caseNum} &nbsp;&bull;&nbsp; Classification: SECRET &nbsp;&bull;&nbsp; Date: September 24, 1954
            </div>
          </div>

          {/* Portrait + Basic Info */}
          <div className="flex flex-col md:flex-row gap-6 mb-8">
            <div className="shrink-0 self-start">
              <div
                className="w-40 h-48 bg-stone-300 border-4 border-white shadow-lg relative"
                style={{ transform: 'rotate(1.5deg)' }}
              >
                <SVGPortrait
                  features={npcFeatures}
                  className="w-full h-full text-stone-800"
                  tripLevel={0}
                />
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-8 border-2 border-stone-400 rounded-t-full bg-transparent" style={{ borderBottom: 'none' }} />
              </div>
            </div>

            <div className="flex-1">
              <h2 className="font-midcentury text-sm font-bold uppercase tracking-widest text-stone-500 mb-3">
                Subject Identification
              </h2>
              <table className="font-typewriter text-sm text-stone-800 w-full">
                <tbody>
                  <DossierRow label="Name" value={npc.name} />
                  <DossierRow label="Age" value={String(dossier.age)} />
                  <DossierRow label="Sex" value={dossier.gender} />
                  <DossierRow label="Occupation" value={dossier.occupation} />
                </tbody>
              </table>
            </div>
          </div>

          {/* Background */}
          <DossierSection title="Background Summary">
            <p className="font-typewriter text-sm text-stone-700 leading-relaxed">{dossier.background}</p>
          </DossierSection>

          {/* Known Associates */}
          <DossierSection title="Known Associates">
            <ul className="font-typewriter text-sm text-stone-700 space-y-1">
              {dossier.associates.map((a, i) => (
                <li key={i}>&bull; <span className="font-bold">{a.name}</span> &mdash; {a.relation}</li>
              ))}
            </ul>
          </DossierSection>

          {/* Habits */}
          <DossierSection title="Distinguishing Marks / Habits">
            <p className="font-typewriter text-sm text-stone-700 leading-relaxed">{dossier.habits}</p>
          </DossierSection>

          {/* Intelligence Assessment */}
          <DossierSection title="Intelligence Assessment">
            <p className="font-typewriter text-sm text-stone-700 leading-relaxed mb-3">
              {dossier.operativeAssessment || 'No operative assessment on file.'}
            </p>
            <div className="flex gap-3 flex-wrap">
              {dossier.threatLevel && (
                <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${THREAT_COLORS[dossier.threatLevel] || 'bg-stone-600 text-stone-100'}`}>
                  Threat: {dossier.threatLevel}
                </span>
              )}
              {dossier.usefulnessRating && (
                <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${USEFUL_COLORS[dossier.usefulnessRating] || 'bg-stone-600 text-stone-100'}`}>
                  Usefulness: {dossier.usefulnessRating}
                </span>
              )}
            </div>
          </DossierSection>

          {/* Footer */}
          <div className="mt-8 pt-4 border-t-2 border-stone-800">
            <div className="font-typewriter text-[10px] text-stone-400 text-center tracking-widest uppercase">
              This document is the property of the United States Government. Unauthorized disclosure is subject to criminal penalties under 18 U.S.C. &sect; 798.
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ============================================================
// CIVILIAN IMPRESSION — first-person, subjective, unreliable
// ============================================================
function renderCivilianImpression(
  npc: NPC,
  npcFeatures: VisualFeatures,
  stats: Stats,
  dossier: NPCDossierData,
  onClose: () => void,
) {
  const trip = stats.trippiness || 0;
  const para = stats.paranoia || 0;
  const seed = stringToSeed(npc.id);

  // Resolve impression data: curated for known NPCs, procedural for generics
  const curated = dossier.civilianImpression;
  const procedural = curated ? null : generateProceduralImpression(npc, dossier);

  const firstImpression = curated?.firstImpression || procedural!.firstImpression;
  const noticeableDetails = curated?.noticeableDetails || procedural!.noticeableDetails;
  const offFeeling = curated?.offFeeling;

  // Apply trip distortion
  const displayName = distortName(npc.name, trip, seed);
  const displayImpression = distortText(firstImpression, trip, seed + 1000);
  const displayDetails = noticeableDetails.map((d, i) => distortText(d, trip, seed + 2000 + i));
  const gutFeeling = getCivilianImpression(npc, stats);

  // Show "Something's Off" if paranoia > 40 OR known threat NPC
  const showOffSection = (para > 40 || KNOWN_THREAT_IDS.has(npc.id)) && offFeeling;

  // Trip-level CSS class for visual distortion
  const tripClass = trip > 70 ? 'trip-high' : trip > 50 ? 'trip-med' : '';

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`relative max-w-md w-full mx-4 max-h-[85vh] overflow-y-auto shadow-2xl border border-stone-400/60 ${tripClass}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: `rotate(${trip > 50 ? '-1.2' : '-0.5'}deg)`,
          background: 'linear-gradient(135deg, #f5f0e8 0%, #ece5d8 50%, #e8e0d0 100%)',
        }}
      >
        {/* Paper texture overlay */}
        <div className="paper-grain" style={{ opacity: 0.6 }} />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-200/50 transition-colors z-10 text-lg leading-none rounded-full"
          aria-label="Close"
        >
          &times;
        </button>

        <div className="p-6 md:p-8">
          {/* Portrait + Name header */}
          <div className="flex gap-5 mb-6 items-start">
            <div className="shrink-0">
              <div
                className="w-24 h-28 bg-stone-300/80 border-2 border-stone-300 shadow-md relative overflow-hidden"
                style={{ transform: `rotate(${1 + (seed % 3)}deg)` }}
              >
                <SVGPortrait
                  features={npcFeatures}
                  className="w-full h-full text-stone-800"
                  tripLevel={trip}
                />
              </div>
            </div>

            <div className="flex-1 pt-1">
              <h1
                className="font-typewriter text-xl md:text-2xl text-stone-800 mb-1 leading-tight"
                style={{
                  fontStyle: 'italic',
                  letterSpacing: '-0.02em',
                  textShadow: trip > 60 ? '1px 1px 2px rgba(0,0,0,0.15)' : 'none',
                }}
              >
                {displayName}
              </h1>
              <div className="w-16 h-px bg-stone-400 mb-3" />
              <p className="font-typewriter text-sm text-stone-600 leading-relaxed italic">
                {displayImpression}
              </p>
            </div>
          </div>

          {/* What You've Noticed */}
          <div className="mb-5">
            <h3 className="font-typewriter text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-2">
              What you've noticed
            </h3>
            <ul className="space-y-1.5">
              {displayDetails.map((detail, i) => (
                <li key={i} className="font-typewriter text-sm text-stone-700 leading-relaxed flex items-start gap-2">
                  <span className="text-stone-400 mt-0.5 shrink-0">&mdash;</span>
                  <span className={trip > 60 ? 'opacity-80' : ''}>{detail}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Your Gut Feeling */}
          <div className="mb-5">
            <h3 className="font-typewriter text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-2">
              Your gut feeling
            </h3>
            <p className="font-typewriter text-sm text-stone-700 leading-relaxed italic">
              {gutFeeling}
            </p>
          </div>

          {/* Something's Off — conditional */}
          {showOffSection && (
            <div
              className="mt-4 pt-3 border-t border-dashed border-stone-400/60"
            >
              <h3 className="font-typewriter text-[10px] font-bold uppercase tracking-[0.2em] text-red-800/70 mb-2">
                Something's off...
              </h3>
              <p className="font-typewriter text-sm text-red-900/70 leading-relaxed italic">
                {distortText(offFeeling, trip, seed + 5000)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
