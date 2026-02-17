
import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { Item, VisualFeatures, NPC, GameState, Stats } from '../types';
import { SVGPortrait } from './SVGPortrait';
import { generateVisualFeatures, stringToSeed } from '../utils/characterGenerator';
import { Inventory } from './Inventory';
import { KNOWN_NPCS, NPC_DOSSIER_DATA, LOCATION_IMAGES, STREET_IMAGES, DEFAULT_STREET_IMAGE } from '../constants';
import { DeclassifiedDocument } from './DeclassifiedDocument';
import { NPCDossier } from './NPCDossier';

// --- STATUS TAB HELPERS ---
function getObjectiveText(state: GameState): string {
  if (state.role === 'OPERATIVE') {
    if (state.stats.intelGathered >= 40) return 'Sufficient intel gathered. Await dawn to conclude operation.';
    if (state.stats.time >= 240) return 'Time is running out. Gather remaining intel before dawn.';
    if (state.stats.suspicion >= 60) return 'SFPD interest is dangerously high. Reduce exposure.';
    return `Observe Subject Red. Gather intel for Gottlieb. (${state.stats.intelGathered}/40 records)`;
  }
  if (state.phase === 'THE_LURE') return 'Something is wrong with your drink. Figure out what is happening.';
  if (state.phase === 'TRANSITION') return 'You are being taken somewhere. Stay alert.';
  if (state.phase === 'ESCAPE') {
    const isOutside = (state.spatialHint || '').toLowerCase().startsWith('outside');
    if (isOutside) return 'You have the evidence. Get to another location — hail a taxi from the city map.';
    return 'You have the evidence. Get out of the safehouse. Get to the street.';
  }
  // THE_CLIMAX
  const hasNotebook = state.inventory.some(i => i.documentId === 'black_notebook');
  const isOutside = (state.spatialHint || '').toLowerCase().startsWith('outside');
  if (hasNotebook) {
    return isOutside ? 'You have the Black Notebook. Get away from here — use the city map to travel.' : 'You found the Black Notebook. Now escape the safehouse.';
  }
  if (isOutside) return 'You made it outside. But you still need evidence. Go back in and search the safehouse.';
  if (state.stats.time >= 300) return 'Dawn approaches. Search desperately for evidence, or flee now.';
  if (state.stats.time >= 200) return 'Hours have passed. There must be something here. Keep searching.';
  return 'You are trapped in a safehouse. Search for evidence. Find a way out.';
}

function getConditionText(stats: Stats, role: string): string {
  if (role === 'OPERATIVE') {
    const parts: string[] = [];
    if (stats.budget < 500) parts.push('Budget critically low.');
    else if (stats.budget < 1000) parts.push('Budget running thin.');
    else parts.push('Funds adequate.');

    if (stats.suspicion > 60) parts.push('SFPD sniffing around. Watch your back.');
    else if (stats.suspicion > 30) parts.push('Some attention from local PD.');
    else parts.push('Operation running clean.');

    if (stats.stamina < 30) parts.push('You\'ve had too many martinis.');
    return parts.join(' ');
  }
  const parts: string[] = [];
  if (stats.stamina < 20) parts.push('Barely conscious.');
  else if (stats.stamina < 50) parts.push('Exhausted. Hands trembling.');
  else parts.push('Heart rate elevated.');

  if (stats.trippiness > 80) parts.push('Reality has come unmoored.');
  else if (stats.trippiness > 50) parts.push('Severe hallucinations.');
  else if (stats.trippiness > 25) parts.push('Pupils dilated. Colors shifting.');

  if (stats.paranoia > 70) parts.push('You trust no one.');
  else if (stats.paranoia > 40) parts.push('Constant sense of being watched.');

  if (stats.willpower <= 0) parts.push('No willpower remains.');
  return parts.join(' ');
}

function getTimeText(time: number): string {
  // time=0 is midnight, time=360 is 6am
  const totalMinutes = time;
  const hour24 = Math.floor(totalMinutes / 60); // 0=midnight hour, 1=1am, etc.
  const min = totalMinutes % 60;
  const displayHour = ((hour24) % 12) || 12;
  const timeStr = `~${displayHour}:${min.toString().padStart(2, '0')} AM`;
  if (time >= 300) return `${timeStr} — Dawn is approaching.`;
  return timeStr;
}

type Tab = 'INVENTORY' | 'FILES' | 'STATUS';

// --- FILES TAB COMPONENT ---
const FilesTab: React.FC = () => {
  const { state } = useGame();
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);
  const isCiv = state.role === 'CIVILIAN';

  const documents = state.inventory.filter(i => i.isDocument);
  const regularClues = state.inventory.filter(i => i.isClue && !i.isDocument);

  const classificationBadge = (level?: string) => {
    const colors = {
      'TOP SECRET': 'bg-red-800 text-red-100',
      'SECRET': 'bg-red-700 text-red-100',
      'CONFIDENTIAL': 'bg-amber-700 text-amber-100',
    }[level ?? 'CONFIDENTIAL'] ?? 'bg-stone-600 text-stone-100';
    return colors;
  };

  return (
    <div className={`p-4 text-xs leading-relaxed space-y-3 ${isCiv ? 'font-typewriter' : 'font-terminal'}`}>
      <div className="opacity-50 uppercase tracking-widest mb-2 border-b border-current pb-1">
        Collected Intelligence
      </div>

      {/* Document cards */}
      {documents.map(doc => (
        <div key={doc.id}>
          <button
            onClick={() => setExpandedDocId(expandedDocId === doc.id ? null : doc.id)}
            className={`
              w-full text-left p-2 border transition-all
              ${isCiv
                ? 'border-stone-400 hover:bg-stone-200 bg-[#f5f0e1]'
                : 'border-emerald-900 hover:bg-emerald-900/30 bg-black'}
            `}
          >
            <div className="flex items-start gap-2">
              <span className={`px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider shrink-0 ${classificationBadge(doc.classificationLevel)}`}>
                {doc.classificationLevel === 'TOP SECRET' ? 'TS' : doc.classificationLevel === 'SECRET' ? 'S' : 'C'}
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-[11px] truncate">
                  {state.stats.trippiness > 60 && !doc.image ? (doc.hallucinationName || doc.name) : doc.name}
                </div>
                <div className="opacity-50 text-[9px]">{doc.documentDate}</div>
              </div>
              <span className="opacity-40 text-[10px]">{expandedDocId === doc.id ? '\u25B2' : '\u25BC'}</span>
            </div>
          </button>

          {/* Expanded document view */}
          {expandedDocId === doc.id && (
            <div className={`border border-t-0 max-h-64 overflow-y-auto ${isCiv ? 'border-stone-400' : 'border-emerald-900'}`}>
              <DeclassifiedDocument
                item={doc}
                trippiness={state.stats.trippiness}
                willpower={state.stats.willpower}
                role={state.role}
                compact={true}
              />
            </div>
          )}
        </div>
      ))}

      {/* Regular clues (non-document) */}
      {regularClues.length > 0 && (
        <>
          {documents.length > 0 && (
            <div className="opacity-30 uppercase tracking-widest text-[9px] border-b border-current pb-1 mt-3">Other Clues</div>
          )}
          {regularClues.map(clue => (
            <div key={clue.id} className="mb-1">
              <span className="font-bold">{'\u2022'} {clue.name}</span>
            </div>
          ))}
        </>
      )}

      {documents.length === 0 && regularClues.length === 0 && (
        <div className="opacity-50">No intelligence collected yet.</div>
      )}
    </div>
  );
};

export const RightPanel: React.FC = () => {
  const { state } = useGame();
  const [activeTab, setActiveTab] = useState<Tab>('INVENTORY');
  const [showNPCDossier, setShowNPCDossier] = useState(false);
  const [showLocationLightbox, setShowLocationLightbox] = useState(false);

  const isCiv = state.role === 'CIVILIAN';

  // Determine Content Mode
  const activeNPC = state.activeNPC;
  const observedTarget = state.observedTarget;

  // Reset dossier when NPC changes
  useEffect(() => { setShowNPCDossier(false); }, [activeNPC?.id]);

  // 1. NPC Mode Features — check KNOWN_NPCS registry first, then procedural fallback
  let npcFeatures: VisualFeatures | undefined;
  if (activeNPC) {
    // Priority: NPC's own features > registry lookup > procedural generation
    const knownNPC = KNOWN_NPCS[activeNPC.id];
    npcFeatures = activeNPC.visualFeatures || knownNPC?.visualFeatures;
    if (!npcFeatures) {
        const seed = stringToSeed(activeNPC.id + activeNPC.name);
        const isFemale = /^(Mrs|Miss|Ms|Mary|Betty|Dorothy|Helen|Ruth|Margaret|Jean|Alice|Barbara|Shirley|Patricia|Joan|Nancy|Linda|Carol|Donna|Judy)/i.test(activeNPC.name);
        npcFeatures = generateVisualFeatures(seed, isFemale ? 'Female' : 'Male');
    }
  }

  // 2. Display Logic
  // Observation takes display priority (it's what you just looked at), but NPC stays in state
  const displayTitle = observedTarget ? observedTarget.name : (activeNPC ? activeNPC.name : state.location.locationName);
  const displayDesc = observedTarget ? observedTarget.description : (activeNPC ? activeNPC.description : "You are here.");

  // Resolve the best available image for the current context
  const isOutdoors = (state.spatialHint || '').toLowerCase().startsWith('outside');
  const resolveLocationImage = (): string | undefined => {
    // Explicit image on observedTarget takes priority
    if (observedTarget?.image) return observedTarget.image;
    // For LOCATION-type observations, look up pre-generated image by node ID
    const nodeId = state.location.nodeId || '';
    if (observedTarget?.type === 'LOCATION') {
      return isOutdoors
        ? (STREET_IMAGES[nodeId] || DEFAULT_STREET_IMAGE)
        : LOCATION_IMAGES[nodeId];
    }
    // No observation: use current location's pre-generated image
    if (!observedTarget && !activeNPC) {
      return isOutdoors
        ? (STREET_IMAGES[nodeId] || DEFAULT_STREET_IMAGE)
        : LOCATION_IMAGES[nodeId];
    }
    return undefined;
  };

  const currentLocationImage = resolveLocationImage();

  const renderVisual = () => {
      // Case A: We have a location/observation image to show
      if (currentLocationImage && !activeNPC) {
           return (
             <div
               className={`w-24 h-24 shrink-0 border-2 shadow-inner flex items-center justify-center overflow-hidden relative bg-black cursor-pointer ${isCiv ? 'border-white' : 'border-emerald-700'}`}
               onClick={() => setShowLocationLightbox(true)}
             >
                <img src={currentLocationImage} alt={displayTitle} className="w-full h-full object-cover opacity-80 filter contrast-125 sepia-[.3]" />
             </div>
          );
      }

      // Case B: Observation of an object (jukebox, bookshelf, etc.)
      if (observedTarget && observedTarget.type === 'OBJECT') {
          return (
            <div className={`w-24 h-24 shrink-0 border-2 shadow-inner flex items-center justify-center overflow-hidden relative ${isCiv ? 'bg-stone-800 border-white' : 'bg-emerald-900/20 border-emerald-700'}`}>
                 <div className="text-4xl">{'\uD83D\uDC41\uFE0F'}</div>
            </div>
          );
      }

      // Case C: NPC Portrait (no observation active)
      if (activeNPC && npcFeatures) {
          return (
             <div className={`w-24 h-24 shrink-0 border-2 shadow-inner flex items-center justify-center overflow-hidden relative bg-stone-300 ${isCiv ? 'border-white rotate-[-2deg]' : 'border-emerald-700'}`}>
                <SVGPortrait features={npcFeatures} className="w-full h-full text-stone-900" tripLevel={isCiv ? (state.stats.trippiness || 0) : 0} />
             </div>
          );
      }

      // Case D: Fallback abstract
      return (
        <div className={`w-24 h-24 shrink-0 border-2 shadow-inner flex items-center justify-center overflow-hidden relative ${isCiv ? 'bg-stone-800 border-white' : 'bg-emerald-900/20 border-emerald-700'}`}>
             <div className="flex flex-col gap-1 opacity-50">
                 <div className="w-12 h-1 bg-current"/>
                 <div className="w-8 h-1 bg-current"/>
                 <div className="w-12 h-1 bg-current"/>
             </div>
        </div>
      );
  };

  return (
    <div className={`
      flex flex-col w-full md:w-72 shrink-0 md:border-l-2 h-full
      ${isCiv ? 'bg-paper-bg border-stone-400' : 'bg-black border-emerald-900'}
    `}>
        
        {/* UPPER: CONTEXTUAL HEADER */}
        <div
            className={`
            h-48 shrink-0 border-b-2 p-4 flex gap-4 items-center relative overflow-hidden transition-all duration-500
            ${activeNPC && !observedTarget ? 'cursor-pointer' : ''}
            ${currentLocationImage && !activeNPC ? 'cursor-pointer' : ''}
            ${activeNPC
                ? (isCiv ? 'bg-stone-200 border-stone-400' : 'bg-emerald-900/20 border-emerald-900')
                : (isCiv ? 'bg-[#e8e4dc] border-stone-300' : 'bg-black border-emerald-900/50')}
        `}
            onClick={activeNPC && !observedTarget ? () => setShowNPCDossier(true) : currentLocationImage && !activeNPC ? () => setShowLocationLightbox(true) : undefined}
        >
            {renderVisual()}

            <div className="flex-1 min-w-0 z-10 flex flex-col justify-center h-full">
                <div className={`text-xs font-bold uppercase tracking-widest mb-1 ${isCiv ? 'text-red-800' : 'text-emerald-500'}`}>
                    {observedTarget ? "Observing:" : (activeNPC ? "Talking To:" : "Location:")}
                </div>
                <h3 className={`text-xl font-bold leading-none truncate ${isCiv ? 'font-typewriter' : 'font-terminal'}`}>
                    {displayTitle}
                </h3>
                <p className={`text-xs mt-2 line-clamp-3 opacity-70 ${isCiv ? 'font-sans' : 'font-mono'}`}>
                    {displayDesc}
                </p>
                {activeNPC && !observedTarget && (
                  <>
                    <div className="text-[10px] uppercase mt-2 opacity-50 animate-pulse">Connection Active</div>
                    <div className="text-[9px] uppercase opacity-30 tracking-wider">Click for dossier</div>
                  </>
                )}
            </div>
            {!isCiv && <div className="scanlines pointer-events-none opacity-20 absolute inset-0" />}
        </div>


        {/* MIDDLE: TABS */}
        <div className="flex shrink-0 border-b border-current">
            {(['INVENTORY', 'FILES', 'STATUS'] as Tab[]).map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`
                        flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors
                        ${activeTab === tab 
                            ? (isCiv ? 'bg-stone-800 text-white' : 'bg-emerald-900 text-emerald-100')
                            : (isCiv ? 'hover:bg-stone-300 text-stone-600' : 'hover:bg-emerald-900/30 text-emerald-700')}
                    `}
                >
                    {tab}
                </button>
            ))}
        </div>

        {/* LOWER: CONTENT AREA */}
        <div className="flex-1 overflow-y-auto relative flex flex-col">
            {activeTab === 'INVENTORY' && (
                <Inventory />
            )}

            {activeTab === 'FILES' && (
                <FilesTab />
            )}

            {activeTab === 'STATUS' && (
                 <div className={`p-4 text-xs space-y-4 ${isCiv ? 'font-typewriter' : 'font-terminal'}`}>
                     <div>
                         <span className="opacity-50 uppercase">Current Objective</span>
                         <p className="font-bold mt-1">{getObjectiveText(state)}</p>
                     </div>
                     <div>
                         <span className="opacity-50 uppercase">Physical Condition</span>
                         <p className="mt-1">{getConditionText(state.stats, state.role)}</p>
                     </div>
                     <div>
                         <span className="opacity-50 uppercase">Time</span>
                         <p className="mt-1">{getTimeText(state.stats.time)}</p>
                     </div>
                     {state.phase === 'ESCAPE' && (
                         <div>
                             <span className="opacity-50 uppercase text-amber-700">Phase</span>
                             <p className="mt-1 font-bold text-amber-700">ESCAPE — Get out now.</p>
                         </div>
                     )}
                     {state.role === 'OPERATIVE' && (
                       <div className="mt-4 border-t border-emerald-900/30 pt-3">
                         <span className="opacity-50 uppercase text-[10px]">Personnel Assessment</span>
                         {Object.entries(NPC_DOSSIER_DATA).slice(0, 4).map(([id, d]) => (
                           <div key={id} className="flex justify-between text-[10px] mt-1 opacity-80">
                             <span>{d.occupation?.split('/')[0] || id}</span>
                             <span className={d.threatLevel === 'CRITICAL' ? 'text-red-400' : ''}>
                               {d.threatLevel || '—'}
                             </span>
                           </div>
                         ))}
                       </div>
                     )}
                 </div>
            )}
        </div>

        {/* NPC Dossier Modal */}
        {showNPCDossier && activeNPC && npcFeatures && (
          <NPCDossier
            npc={activeNPC}
            npcFeatures={npcFeatures}
            role={state.role}
            stats={state.stats}
            onClose={() => setShowNPCDossier(false)}
          />
        )}

        {/* Location Image Lightbox */}
        {showLocationLightbox && currentLocationImage && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 backdrop-blur-sm cursor-pointer"
            onClick={() => setShowLocationLightbox(false)}
          >
            <div className="relative max-w-2xl w-full mx-4">
              <img
                src={currentLocationImage}
                alt={displayTitle}
                className={`w-full h-auto shadow-2xl ${isCiv ? 'border-2 border-white' : 'border border-emerald-700'}`}
              />
              <div className={`absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t ${isCiv ? 'from-black/80 to-transparent' : 'from-black to-transparent'}`}>
                <h4 className={`text-lg font-bold ${isCiv ? 'font-typewriter text-white' : 'font-terminal text-emerald-400'}`}>
                  {displayTitle}
                </h4>
                <p className={`text-xs mt-1 opacity-70 ${isCiv ? 'text-stone-300' : 'text-emerald-600'}`}>
                  {displayDesc}
                </p>
              </div>
              <button
                onClick={() => setShowLocationLightbox(false)}
                className={`absolute top-2 right-2 px-2 py-1 text-sm ${isCiv ? 'text-white hover:text-stone-300' : 'text-emerald-400 hover:text-emerald-200'}`}
              >
                [X]
              </button>
            </div>
          </div>
        )}
    </div>
  );
};
