import React from 'react';
import { createPortal } from 'react-dom';
import { PlayerBio, Stats } from '../types';
import { SVGPortrait } from './SVGPortrait';
import { stringToSeed, hashStep } from '../utils/characterGenerator';

interface PlayerDossierProps {
  playerBio: PlayerBio;
  stats: Stats;
  onClose: () => void;
}

const dpick = <T,>(arr: T[], seed: number, slot: number): T => {
  const h = hashStep(seed + slot * 7919);
  return arr[h % arr.length];
};

// Period-accurate 1954 San Francisco data
const SF_STREETS = [
  'Vallejo St', 'Grant Ave', 'Columbus Ave', 'Broadway', 'Green St',
  'Filbert St', 'Union St', 'Stockton St', 'Powell St', 'Mason St',
  'Pacific Ave', 'Jackson St', 'Washington St', 'Clay St', 'Sacramento St',
  'California St', 'Pine St', 'Bush St', 'Sutter St', 'Post St',
  'Geary Blvd', 'Clement St', 'Balboa St', 'Fulton St', 'Haight St',
  'Divisadero St', 'Fillmore St', 'Van Ness Ave', 'Mission St', 'Valencia St',
];

const SF_NEIGHBORHOODS = [
  'North Beach', 'Telegraph Hill', 'Chinatown', 'Russian Hill', 'Nob Hill',
  'Pacific Heights', 'The Marina', 'Cow Hollow', 'The Mission', 'The Tenderloin',
  'Fisherman\'s Wharf', 'Potrero Hill', 'Hayes Valley', 'Western Addition',
];

const APT_NUMBERS = [
  'Apt 2A', 'Apt 3B', 'Apt 4', 'Apt 1C', 'Apt 5', '#6', 'Apt 2',
  'Apt 7B', 'Unit 3', 'Rm 12', 'Apt 8', '', '', '', '',
];

const EMPLOYERS_MALE: Record<string, string[]> = {
  'Dockworker': ['Pacific Maritime Association, Pier 39', 'Embarcadero Shipping Co.', 'Bay Stevedore Corp., Pier 27'],
  'Jazz musician': ['The Black Hawk Club, 200 Hyde St', 'Jimbo\'s Bop City, 1690 Post St', 'The Hungry i, 599 Jackson St'],
  'Bartender': ['Vesuvio Cafe, 255 Columbus Ave', 'The Saloon, 1232 Grant Ave', 'Tosca Cafe, 242 Columbus Ave'],
  'Writer': ['City Lights Bookstore, 261 Columbus Ave', 'Freelance — The San Francisco Chronicle', 'Self-employed, literary journal contributor'],
  'Fisherman': ['Alioto\'s Fish Co., Fisherman\'s Wharf', 'Scoma\'s Fishing Fleet', 'Independent — Pier 45'],
  'Mechanic': ['Bay City Garage, 1450 Van Ness', 'Lombard Auto Works', 'Standard Oil Station, Geary & Masonic'],
  'Sailor': ['US Navy, Treasure Island Station', 'Pacific Steamship Co.', 'Matson Navigation Company'],
  'Artist': ['Self-employed — studio on Grant Ave', 'Works Progress Administration (legacy)', 'North Beach Gallery Collective'],
  'Cook': ['Sam Wo Restaurant, 813 Washington St', 'Fior d\'Italia, 504 Broadway', 'The Palace Hotel kitchen staff'],
  'Cab driver': ['Yellow Cab Co. of San Francisco', 'Veterans Cab Co.', 'DeSoto Cab Company'],
  'Reporter': ['The San Francisco Chronicle', 'The San Francisco Examiner', 'KRON Radio News Desk'],
  'Poet': ['Self-published — readings at Six Gallery', 'City Lights Pocket Poets', 'The Cellar Jazz Club, readings Wednesdays'],
  'Clerk': ['Bank of America, 1 Powell St', 'Emporium Department Store', 'U.S. Post Office, 7th & Mission'],
  'Longshoreman': ['ILWU Local 10, Pier 18', 'Pacific Maritime Association', 'Encinal Terminals, Alameda'],
  'Teacher': ['Galileo High School, North Beach', 'George Washington High School', 'Lowell High School'],
  'Salesman': ['Roos Brothers Clothiers, Market St', 'Gump\'s, 250 Post St', 'Sherman Clay Music Co.'],
  'Student': ['University of San Francisco', 'San Francisco State College', 'UC Berkeley (commuter)'],
};

const EMPLOYERS_FEMALE: Record<string, string[]> = {
  'Secretary': ['Bank of America, 1 Powell St', 'Pacific Telephone & Telegraph Co.', 'Wells Fargo & Co., Montgomery St'],
  'Nurse': ['San Francisco General Hospital', 'St. Mary\'s Hospital, Hayes St', 'UCSF Medical Center'],
  'Waitress': ['Enrico\'s Sidewalk Cafe, Broadway', 'Vesuvio Cafe, 255 Columbus Ave', 'Compton\'s Cafeteria, Turk St'],
  'Teacher': ['Garfield Elementary School', 'Galileo High School', 'Marina Middle School'],
  'Singer': ['The Purple Onion, 140 Columbus Ave', 'The Hungry i, 599 Jackson St', 'Bimbo\'s 365 Club, 1025 Columbus'],
  'Shop girl': ['I. Magnin & Co., Union Square', 'The White House Department Store', 'City of Paris Dry Goods, Geary St'],
  'Telephone operator': ['Pacific Telephone & Telegraph, 140 New Montgomery', 'Bell Telephone Exchange, Chinatown', 'PT&T Switching Office, Mission'],
  'Librarian': ['San Francisco Public Library, Civic Center', 'North Beach Branch Library', 'Mechanics\' Institute Library, Post St'],
  'Artist': ['Self-employed — North Beach studio', 'San Francisco Art Institute, student', 'Works on commission — portrait painter'],
  'Student': ['San Francisco State College', 'University of San Francisco', 'Mills College, Oakland (commuter)'],
  'Dancer': ['Finocchio\'s, 506 Broadway', 'Bimbo\'s 365 Club, 1025 Columbus', 'The Moulin Rouge, Broadway'],
  'Writer': ['Freelance — The San Francisco Chronicle', 'City Lights Bookstore readings', 'Self-employed, poetry & fiction'],
  'Bookkeeper': ['Transamerica Corporation', 'Levi Strauss & Co., Battery St', 'Pacific Gas & Electric, 245 Market'],
  'Clerk': ['Emporium Department Store', 'U.S. Post Office, 7th & Mission', 'Woolworth\'s, Market St'],
};

const JOB_DESCRIPTIONS: Record<string, string[]> = {
  'Dockworker': ['Loads and unloads cargo ships along the Embarcadero six days a week.', 'Handles freight containers at the piers; union member in good standing.'],
  'Jazz musician': ['Plays tenor saxophone at nightclubs in the Fillmore and North Beach.', 'Session musician and occasional bandleader; plays the late set most nights.'],
  'Bartender': ['Serves drinks and keeps the peace behind the bar on Columbus Ave.', 'Mixes cocktails and listens to stories; knows everyone in the neighborhood.'],
  'Writer': ['Working on a novel between odd jobs; frequents the North Beach cafes.', 'Freelance journalist covering the waterfront beat and local culture.'],
  'Fisherman': ['Casts nets off Fisherman\'s Wharf before dawn most mornings.', 'Runs a small crab boat out of Pier 45 with a two-man crew.'],
  'Mechanic': ['Keeps cars running at a garage on Van Ness; good with his hands.', 'Specializes in engine repair; mostly works on Fords and Chevys.'],
  'Sailor': ['Merchant seaman between voyages; currently ashore on leave.', 'Navy reservist stationed at Treasure Island; handles radio communications.'],
  'Artist': ['Paints abstract canvases in a cold-water studio on Grant Avenue.', 'Sketches portraits for tourists at Fisherman\'s Wharf on weekends.'],
  'Cook': ['Runs the line in a busy Chinatown kitchen from noon to midnight.', 'Short-order cook at a diner near the waterfront; fast and efficient.'],
  'Cab driver': ['Drives the night shift through the hills and foggy streets.', 'Knows every shortcut in the city; been driving hack for five years.'],
  'Secretary': ['Types correspondence and manages the office calendar with efficiency.', 'Handles filing and dictation for a downtown insurance firm.'],
  'Nurse': ['Works the night shift in the emergency ward; steady under pressure.', 'Tends patients on the surgical floor; five years of experience.'],
  'Waitress': ['Serves coffee and conversation at a busy North Beach cafe.', 'Works the dinner shift; remembers every regular\'s usual order.'],
  'Singer': ['Performs jazz standards at clubs along Columbus Avenue.', 'Sings three sets a night; building a following in the North Beach scene.'],
  'Shop girl': ['Works the cosmetics counter at a Union Square department store.', 'Sells dresses and hats at a fashionable downtown boutique.'],
  'Telephone operator': ['Connects calls on the switchboard from 8 to 5, five days a week.', 'Routes long-distance calls; knows half the city by voice alone.'],
  'Librarian': ['Manages the reference desk and helps patrons find what they need.', 'Catalogues new acquisitions and runs the children\'s reading hour.'],
  'Reporter': ['Covers the crime beat for the Chronicle; always chasing a lead.', 'Writes features on the city\'s changing neighborhoods and characters.'],
  'Poet': ['Writes verse and reads at coffee houses; survives on odd jobs.', 'Part of the North Beach literary scene; published in small magazines.'],
  'Clerk': ['Sorts mail and handles customer requests at the post office window.', 'Manages inventory records at a department store on Market Street.'],
  'Longshoreman': ['Works the docks loading ships; ILWU member since \'48.', 'Operates the crane at Pier 18; strong back, steady hands.'],
  'Teacher': ['Teaches English to high school students; strict but fair.', 'Runs the fourth-grade classroom with patience and chalk dust.'],
  'Salesman': ['Sells men\'s suits and haberdashery on Market Street.', 'Travels the Bay Area pitching office supplies to local businesses.'],
  'Student': ['Studying literature at SF State; works part-time to pay tuition.', 'Night school student working toward a teaching credential.'],
  'Dancer': ['Performs in the chorus line at a Broadway nightclub.', 'Modern dance student who performs at small venues around the city.'],
  'Bookkeeper': ['Keeps the ledgers balanced for a downtown shipping firm.', 'Manages accounts receivable; precise with figures, never a penny off.'],
};

const FIRST_NAMES_MALE = ['Frank', 'Henry', 'Louis', 'Joseph', 'Edward', 'Albert', 'Raymond', 'Walter', 'George', 'Arthur', 'Thomas', 'Harold', 'Vincent', 'Carl', 'Bernard', 'Eugene'];
const FIRST_NAMES_FEMALE = ['Dorothy', 'Margaret', 'Helen', 'Betty', 'Virginia', 'Ruth', 'Frances', 'Evelyn', 'Mildred', 'Alice', 'Eleanor', 'Lillian', 'Gloria', 'Doris', 'Irene', 'Josephine'];
const LAST_NAMES = ['Sullivan', 'Moretti', 'Chen', 'O\'Brien', 'Kowalski', 'Nakamura', 'Petrov', 'Reyes', 'Lombardi', 'Hansen', 'Fitzgerald', 'Yamamoto', 'DeLuca', 'Brennan', 'Torres', 'McKenna', 'Sorensen', 'Antonelli', 'Novak', 'Kimura'];

const PERSONALITY_EXPANSIONS: Record<string, string> = {
  'Cautious and observant': 'Subject displays heightened situational awareness. Tends to hang back and assess before engaging. May be difficult to approach without raising suspicion. Likely to notice surveillance.',
  'Friendly but naive': 'Subject is socially open and trusting. Engages readily with strangers. Susceptible to social engineering. Low threat assessment but may inadvertently share sensitive observations.',
  'Suspicious of strangers': 'Subject exhibits baseline distrust of unfamiliar persons. Guards personal information. May prove resistant to casual recruitment approaches. Recommend indirect contact methods.',
  'Artistic and dreamy': 'Subject demonstrates creative temperament with tendency toward abstraction. May be prone to altered states. Imaginative disposition could complicate debriefing reliability.',
  'Tough and streetwise': 'Subject shows signs of street-level intelligence and survival instincts. Difficult to deceive. May have existing connections to local criminal networks. Approach with caution.',
  'Quiet and introspective': 'Subject is reserved in social settings. Internal processing style. May be a keen observer despite limited verbal output. Could prove an unreliable witness under stress.',
  'Charming and social': 'Subject is highly gregarious with wide social network. Natural conversationalist. Well-known in local establishments. Could serve as unwitting intelligence source.',
  'Nervous and high-strung': 'Subject displays elevated anxiety markers. Prone to startle responses. May overreact to perceived threats. High likelihood of noticing environmental anomalies.',
  'World-weary and cynical': 'Subject projects fatigue with conventional social structures. Skeptical of authority. May be dismissive of unusual events as "more of the same." Low recruitment potential.',
  'Curious and intellectual': 'Subject demonstrates active information-seeking behavior. Asks probing questions. May independently investigate unusual circumstances. Monitor for potential interference with operations.',
};

const DISTINGUISHING_MARKS: Record<string, string[]> = {
  'Cautious and observant': ['Always sits facing the door.', 'Carries a small pocket mirror — checks behind without turning.', 'Wears soft-soled shoes; walks quietly.'],
  'Friendly but naive': ['Loud, distinctive laugh that carries across a room.', 'Habitually offers cigarettes to strangers.', 'Wears a fraternity pin from college.'],
  'Suspicious of strangers': ['Faint scar on left knuckle — origin unclear.', 'Keeps a hand near coat pocket when approached.', 'Never gives real name at first meeting.'],
  'Artistic and dreamy': ['Paint stains on fingers and shirtsleeves.', 'Stares at objects for extended periods — sketching in mind.', 'Carries a battered sketchbook everywhere.'],
  'Tough and streetwise': ['Crooked nose — broken at least once.', 'Calloused hands; firm handshake.', 'Slight limp in left leg; doesn\'t complain about it.'],
  'Quiet and introspective': ['Reads paperback books during meals.', 'Rarely makes eye contact; listens intently.', 'Smokes cigarettes slowly, one after another.'],
  'Charming and social': ['Bright, easy smile; remembers everyone\'s name.', 'Wears a distinctive fedora tilted at an angle.', 'Tips well; bartenders know the usual.'],
  'Nervous and high-strung': ['Bites fingernails when thinking.', 'Taps foot rhythmically when seated.', 'Frequently glances at wristwatch.'],
  'World-weary and cynical': ['Deep lines around the eyes despite age.', 'Drinks black coffee exclusively; never sugar.', 'Smokes unfiltered Lucky Strikes.'],
  'Curious and intellectual': ['Wears reading glasses pushed up on forehead.', 'Takes notes in margins of newspapers.', 'Carries a worn pocket dictionary.'],
};

const getStatusAssessment = (stats: Stats): string => {
  const parts: string[] = [];

  if (stats.trippiness > 60) {
    parts.push('Subject is currently under significant influence of unknown psychoactive substance. Cognitive function compromised.');
  } else if (stats.trippiness > 30) {
    parts.push('Subject shows mild signs of chemical exposure. Perceptual disturbances noted.');
  } else if (stats.trippiness > 0) {
    parts.push('Subject may have been exposed to low-level psychoactive agent. Monitoring recommended.');
  }

  if (stats.paranoia > 70) {
    parts.push('Elevated threat perception — subject is highly agitated and distrustful.');
  } else if (stats.paranoia > 40) {
    parts.push('Subject displays increasing wariness of surroundings.');
  }

  if (stats.stamina < 30) {
    parts.push('Physical condition deteriorating. Subject appears exhausted.');
  } else if (stats.stamina > 70) {
    parts.push('Subject is in good physical condition.');
  }

  if (stats.willpower < 30) {
    parts.push('Willpower severely depleted — subject may be highly suggestible.');
  }

  if (parts.length === 0) {
    parts.push('Subject appears within normal behavioral parameters. No immediate concerns.');
  }

  return parts.join(' ');
};

export const PlayerDossier: React.FC<PlayerDossierProps> = ({ playerBio, stats, onClose }) => {
  const seed = stringToSeed(playerBio.name);
  const isFemale = playerBio.gender === 'Female';

  // Deterministic procedural generation
  const streetNum = 100 + (hashStep(seed + 1) % 2900);
  const street = dpick(SF_STREETS, seed, 20);
  const neighborhood = dpick(SF_NEIGHBORHOODS, seed, 21);
  const apt = dpick(APT_NUMBERS, seed, 22);
  const address = `${streetNum} ${street}${apt ? ', ' + apt : ''}, ${neighborhood}`;

  const employerMap = isFemale ? EMPLOYERS_FEMALE : EMPLOYERS_MALE;
  const employers = employerMap[playerBio.profession] || ['Self-employed', 'Various establishments in North Beach', 'Unknown employer — under investigation'];
  const employer = dpick(employers, seed, 30);

  const jobDescs = JOB_DESCRIPTIONS[playerBio.profession] || ['Employment details unavailable. Further investigation required.'];
  const jobDesc = dpick(jobDescs, seed, 31);

  // Known associates
  const assocFirsts = isFemale ? FIRST_NAMES_FEMALE : FIRST_NAMES_MALE;
  const assoc1First = dpick(isFemale ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE, seed, 40);
  const assoc1Last = dpick(LAST_NAMES, seed, 41);
  const assoc2First = dpick(assocFirsts, seed, 42);
  const assoc2Last = dpick(LAST_NAMES, seed, 43);
  const assocRelations = ['coworker', 'neighbor', 'friend', 'acquaintance', 'romantic interest', 'former classmate', 'landlord', 'drinking companion'];
  const assoc1Rel = dpick(assocRelations, seed, 44);
  const assoc2Rel = dpick(assocRelations, seed, 45);

  // Backstory
  const backstoryTemplates = [
    `${playerBio.name} has lived in ${neighborhood} for ${2 + (hashStep(seed + 50) % 12)} years, working steadily as a ${playerBio.profession.toLowerCase()}. Described by neighbors as "${playerBio.personality.toLowerCase()}."`,
    `Originally from ${dpick(['Oakland', 'Sacramento', 'Los Angeles', 'Portland', 'Seattle', 'Chicago', 'Boston', 'New York'], seed, 51)}, subject relocated to San Francisco in ${1945 + (hashStep(seed + 52) % 9)}. Currently employed in ${neighborhood} and known in local circles as a reliable ${playerBio.profession.toLowerCase()}.`,
    `Subject maintains a quiet life in ${neighborhood}, working as a ${playerBio.profession.toLowerCase()} and frequenting local establishments. No known political affiliations. Described by associates as "${playerBio.personality.toLowerCase()}."`,
  ];
  const backstory = dpick(backstoryTemplates, seed, 55);

  // Psych profile expansion
  const psychProfile = PERSONALITY_EXPANSIONS[playerBio.personality]
    || `Subject personality classified as: "${playerBio.personality}." Standard behavioral patterns observed. No anomalies flagged.`;

  // Distinguishing marks
  const marks = DISTINGUISHING_MARKS[playerBio.personality] || ['No distinguishing marks or habits noted.'];
  const mark = dpick(marks, seed, 60);

  // Case file number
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
              Personnel File &mdash; Confidential
            </h1>
            <div className="font-typewriter text-xs text-stone-600 mt-1">
              Case File: {caseNum} &nbsp;&bull;&nbsp; Classification: SECRET &nbsp;&bull;&nbsp; Date: September 24, 1954
            </div>
          </div>

          {/* Portrait + Basic Info */}
          <div className="flex flex-col md:flex-row gap-6 mb-8">
            {/* Portrait */}
            <div className="shrink-0 self-start">
              <div
                className="w-40 h-48 bg-stone-300 border-4 border-white shadow-lg relative"
                style={{ transform: 'rotate(1.5deg)' }}
              >
                {playerBio.visualFeatures ? (
                  <SVGPortrait features={playerBio.visualFeatures} className="w-full h-full text-stone-800" tripLevel={0} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-stone-200">
                    <span className="text-5xl">&#128100;</span>
                  </div>
                )}
                {/* Paper clip effect */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-8 border-2 border-stone-400 rounded-t-full bg-transparent" style={{ borderBottom: 'none' }} />
              </div>
            </div>

            {/* Basic info table */}
            <div className="flex-1">
              <h2 className="font-midcentury text-sm font-bold uppercase tracking-widest text-stone-500 mb-3">
                Subject Identification
              </h2>
              <table className="font-typewriter text-sm text-stone-800 w-full">
                <tbody>
                  <DossierRow label="Full Name" value={playerBio.name} />
                  <DossierRow label="Age" value={String(playerBio.age)} />
                  <DossierRow label="Sex" value={playerBio.gender} />
                  <DossierRow label="Height" value={playerBio.height} />
                  <DossierRow label="Weight" value={playerBio.weight} />
                  <DossierRow label="Occupation" value={playerBio.profession} />
                  <DossierRow label="Employer" value={employer} />
                </tbody>
              </table>
            </div>
          </div>

          {/* Job Description */}
          <DossierSection title="Employment Details">
            <p className="font-typewriter text-sm text-stone-700 leading-relaxed">{jobDesc}</p>
          </DossierSection>

          {/* Residence */}
          <DossierSection title="Current Residence">
            <p className="font-typewriter text-sm text-stone-700">{address}</p>
            <p className="font-typewriter text-xs text-stone-500 mt-1">San Francisco, California</p>
          </DossierSection>

          {/* Background */}
          <DossierSection title="Background Summary">
            <p className="font-typewriter text-sm text-stone-700 leading-relaxed">{backstory}</p>
          </DossierSection>

          {/* Known Associates */}
          <DossierSection title="Known Associates">
            <ul className="font-typewriter text-sm text-stone-700 space-y-1">
              <li>&bull; <span className="font-bold">{assoc1First} {assoc1Last}</span> &mdash; {assoc1Rel}</li>
              <li>&bull; <span className="font-bold">{assoc2First} {assoc2Last}</span> &mdash; {assoc2Rel}</li>
            </ul>
          </DossierSection>

          {/* Distinguishing Marks */}
          <DossierSection title="Distinguishing Marks / Habits">
            <p className="font-typewriter text-sm text-stone-700">{mark}</p>
          </DossierSection>

          {/* Psych Profile */}
          <DossierSection title="Psychological Profile">
            <p className="font-typewriter text-xs text-stone-500 mb-1 italic">
              Personality classification: &ldquo;{playerBio.personality}&rdquo;
            </p>
            <p className="font-typewriter text-sm text-stone-700 leading-relaxed">{psychProfile}</p>
          </DossierSection>

          {/* Current Status */}
          <DossierSection title="Current Status Assessment">
            <div className="font-typewriter text-sm text-stone-700 leading-relaxed space-y-2">
              <p>{getStatusAssessment(stats)}</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-stone-600 mt-2 border-t border-stone-300 pt-2">
                <span>Stamina: {stats.stamina}%</span>
                <span>Paranoia: {stats.paranoia}%</span>
                <span>Trippiness: {stats.trippiness}%</span>
                <span>Willpower: {stats.willpower}%</span>
              </div>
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
};

// Reusable section component
const DossierSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-5">
    <h3 className="font-midcentury text-xs font-bold uppercase tracking-widest text-stone-500 mb-2 border-b border-stone-300 pb-1">
      {title}
    </h3>
    {children}
  </div>
);

// Reusable table row
const DossierRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <tr className="border-b border-stone-200">
    <td className="py-1 pr-4 text-stone-500 uppercase text-xs whitespace-nowrap align-top">{label}</td>
    <td className="py-1 text-stone-800">{value}</td>
  </tr>
);
