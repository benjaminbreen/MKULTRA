
import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { useGemini } from '../hooks/useGemini';
import { SVGPortrait } from './SVGPortrait';
import { PlayerDossier } from './PlayerDossier';
import { LogEntry } from '../types';
import { processAIResponse } from '../utils/processResponse';

// Helper to hallucinate text
const getTripText = (original: string, tripLevel: number): string => {
  if (tripLevel < 30) return original;

  const distortions: Record<string, string[]> = {
    "Stamina": ["Energy", "Pulse", "Heartbeat", "Entropy", "FADING"],
    "Paranoia": ["Awareness", "The Fear", "THEY KNOW", "EYES EVERYWHERE", "RUN"],
    "Trippiness": ["Dose", "Reality", "Melting", "Ascension", "∞"],
    "Willpower": ["Grip", "Hope", "Anchor", "Dust", "GONE"],
    "Vitals": ["Condition", "Vibrations", "Meat Suit", "Hollow", "VOLCANOS"],
    "ID PHOTO": ["SUBJECT", "WHO?", "NOT ME", "STRANGER", "NOBODY"],
    "LOC": ["WHERE?", "NOWHERE", "LOST", "THE MAZE", "BELOW"],
    "DATE": ["WHEN?", "TIME IS FLAT", "NEVER", "FOREVER", "NOW"],
  };

  const levelIndex = Math.floor((tripLevel - 30) / 15);
  const options = distortions[original];

  // For unknown keys at high trip levels, scramble the text
  if (!options) {
    if (tripLevel > 50 && Math.random() > 0.7) return "???";
    if (tripLevel > 50) return original.split('').reverse().join('');
    return original;
  }

  const index = Math.min(levelIndex, options.length - 1);
  return options[index];
};

export const StatsPanel: React.FC = () => {
  const { state, dispatch } = useGame();
  const { generateNarrative, isGenerating } = useGemini();
  const { role, stats, playerBio } = state;
  const isCiv = role === 'CIVILIAN';
  const trip = stats.trippiness || 0;
  const [showDossier, setShowDossier] = useState(false);

  // Delta tracking for stat change badges
  const prevStatsRef = useRef(stats);
  const [deltas, setDeltas] = useState<Record<string, number>>({});

  useEffect(() => {
    const prev = prevStatsRef.current;
    const newDeltas: Record<string, number> = {};
    const keys = ['stamina', 'paranoia', 'trippiness', 'suspicion'] as const;
    for (const key of keys) {
      const diff = (stats[key] ?? 0) - (prev[key] ?? 0);
      if (diff !== 0) newDeltas[key] = diff;
    }
    prevStatsRef.current = stats;
    if (Object.keys(newDeltas).length > 0) {
      setDeltas(newDeltas);
      const timer = setTimeout(() => setDeltas({}), 2500);
      return () => clearTimeout(timer);
    }
  }, [stats.stamina, stats.paranoia, stats.trippiness, stats.suspicion]);

  // Dynamic Label Getters
  const txt = (str: string) => isCiv ? getTripText(str, trip) : str;
  const nameTxt = () => {
      if (!isCiv || trip < 60) return playerBio.name;
      if (trip < 80) return "Who are you?";
      return "NOBODY";
  }

  const executeAction = async (actionText: string) => {
    if (isGenerating || !state.gameActive || state.activeEvent) return;

    dispatch({ type: 'ADD_LOG', payload: {
      id: Date.now().toString(),
      text: actionText,
      type: 'SYSTEM',
      timestamp: state.stats.time
    }});
    
    dispatch({ type: 'SET_LOADING', payload: true });

    const response = await generateNarrative(actionText, state);

    if (response) {
      processAIResponse(response, state, dispatch);
    }
    dispatch({ type: 'SET_LOADING', payload: false });
  };

  const handleOperativeAction = (action: string) => {
      if (action === 'DOSAGE') {
          dispatch({ type: 'SET_MODAL', payload: 'DOSAGE' });
      } else if (action === 'WIRETAP') {
          dispatch({ type: 'SET_MODAL', payload: 'WIRETAP' });
      } else {
          executeAction(action);
      }
  };

  return (
    <div className={`
      p-4 border-r-2 flex flex-col gap-6 w-64 shrink-0 h-full
      ${isCiv ? 'bg-paper-bg border-stone-400 text-stone-800' : 'bg-black border-emerald-900 text-emerald-500'}
    `}>
      {/* PLAYER PORTRAIT & BIO */}
      <div className={`flex md:flex-col gap-4 min-w-[200px] md:min-w-0 border-b pb-4 ${isCiv ? 'border-stone-300' : 'border-emerald-900/50'}`}>
        <div
          className={`
          w-20 h-20 md:w-full md:h-48 shrink-0 overflow-hidden relative transition-all duration-1000
          ${isCiv ? 'bg-stone-300 border-4 border-white shadow-lg rotate-1 cursor-pointer hover:shadow-xl hover:border-stone-300' : 'bg-stone-900 border border-emerald-700 shadow-[0_0_10px_rgba(16,185,129,0.2)]'}
          ${isCiv && trip > 70 ? 'rotate-[3deg] border-purple-800' : ''}
        `}
          onClick={isCiv ? () => setShowDossier(true) : undefined}
          title={isCiv ? 'View personnel file' : undefined}
        >
          {isCiv && playerBio.visualFeatures ? (
            <div>
                <SVGPortrait features={playerBio.visualFeatures} className="w-full h-full text-stone-800" tripLevel={trip} />
            </div>
          ) : isCiv ? (
            <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/black-felt.png')] opacity-80 mix-blend-multiply flex items-center justify-center">
                <span className="text-4xl">👤</span>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-black">
                <div className="w-16 h-16 border-2 border-emerald-500/50 rounded-full flex items-center justify-center mb-2">
                    <div className="w-12 h-12 bg-emerald-900/50 rounded-full animate-pulse" />
                </div>
                <div className="text-[10px] uppercase text-emerald-700">Classified Image</div>
            </div>
          )}
          
          <div className={`absolute bottom-0 left-0 right-0 text-center text-[10px] uppercase font-bold py-1 ${isCiv ? 'bg-white/80 text-black' : 'bg-emerald-900/80 text-emerald-100'}`}>
            {txt(isCiv ? 'ID PHOTO' : 'AGENT PROFILE')}
          </div>
        </div>

        <div className="flex flex-col justify-center">
            <h2 className={`text-lg font-bold uppercase leading-tight ${isCiv ? 'font-midcentury' : 'font-terminal'}`}>
              {nameTxt()}
            </h2>
            <div className={`text-xs mt-1 space-y-1 ${isCiv ? 'font-typewriter opacity-80' : 'font-terminal opacity-70'}`}>
               <div>AGE: {playerBio.age}</div>
               <div>JOB: {isCiv && trip > 70 ? "Dreamer" : playerBio.profession}</div>
               <div className="italic">"{playerBio.personality}"</div>
            </div>
        </div>
      </div>

      <div className="flex flex-col min-w-[120px]">
        <h2 className={`text-sm font-bold uppercase tracking-widest mb-4 opacity-50 ${isCiv ? 'font-midcentury' : 'font-terminal'}`}>
          {txt("Vitals")}
        </h2>
        
        <div className="space-y-4">
          <StatBar label={txt("Stamina")} value={stats.stamina} color={isCiv ? 'bg-stone-600' : 'bg-emerald-600'} role={role} delta={deltas.stamina} />
          {isCiv ? (
            <>
              <StatBar label={txt("Paranoia")} value={stats.paranoia} color="bg-red-700" role={role} delta={deltas.paranoia} />
              <StatBar label={txt("Trippiness")} value={stats.trippiness} color="bg-purple-600" role={role} delta={deltas.trippiness} />
            </>
          ) : (
            <>
              <StatBar label="Suspicion" value={stats.suspicion} color="bg-amber-600" role={role} delta={deltas.suspicion} />
              <div className="font-terminal text-sm border border-emerald-900 p-2 mt-2">
                <div className="text-emerald-700 uppercase text-xs mb-1">Black Budget</div>
                <div className="text-xl">${stats.budget.toLocaleString()}</div>
              </div>
              <div className="font-terminal text-sm border border-emerald-900 p-2">
                <div className="text-emerald-700 uppercase text-xs mb-1">Intel Gathered</div>
                <div className="text-xl text-emerald-400">{stats.intelGathered} <span className="text-xs">RECORDS</span></div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className={`mt-auto text-xs hidden md:block ${isCiv ? 'font-typewriter text-stone-500' : 'font-terminal text-emerald-800'}`}>
        <div>{txt("LOC")}: {state.location.locationName}</div>
        <div>{txt("DATE")}: SEP 24, 1954</div>
      </div>

      {/* --- COMMAND DECK (Bottom Left) --- */}
      <div className={`
        md:mt-4 pt-4 border-t ${isCiv ? 'border-stone-300' : 'border-emerald-900'} grid grid-cols-2 gap-2
      `}>
         {isCiv ? (
             <>
                <SidebarBtn label="Observe" onClick={() => executeAction("OBSERVE surroundings.")} isCiv={isCiv} disabled={isGenerating || !!state.activeEvent} />
                <SidebarBtn label="Search" onClick={() => executeAction("SEARCH for items.")} isCiv={isCiv} disabled={isGenerating || !!state.activeEvent} />
                <SidebarBtn label="Rest" onClick={() => executeAction("REST a moment.")} isCiv={isCiv} disabled={isGenerating || !!state.activeEvent} />
                <SidebarBtn label="Talk" onClick={() => executeAction(`TALK to ${state.activeNPC?.name || 'someone'}.`)} isCiv={isCiv} disabled={isGenerating || !!state.activeEvent} />
             </>
         ) : (
             <>
                <SidebarBtn label="RECORD" onClick={() => handleOperativeAction("RECORD surveillance log of subjects.")} isCiv={isCiv} disabled={isGenerating || !!state.activeEvent} />
                <SidebarBtn label="DOSAGE" onClick={() => handleOperativeAction("DOSAGE")} isCiv={isCiv} disabled={isGenerating || !!state.activeEvent} />
                <SidebarBtn label="CHECK WIRE" onClick={() => handleOperativeAction("WIRETAP")} isCiv={isCiv} disabled={isGenerating || !!state.activeEvent} />
                <SidebarBtn label="REPORT" onClick={() => handleOperativeAction("REPORT findings to Sidney Gottlieb.")} isCiv={isCiv} disabled={isGenerating || !!state.activeEvent} />
             </>
         )}
      </div>

      {/* Player Dossier Modal */}
      {isCiv && showDossier && (
        <PlayerDossier
          playerBio={playerBio}
          stats={stats}
          onClose={() => setShowDossier(false)}
        />
      )}
    </div>
  );
};

const StatBar = ({ label, value, color, role, delta }: { label: string, value: number, color: string, role: string, delta?: number }) => {
  // For "bad" stats, increases are bad (red). Handles tripped-out label variants too.
  const isBadStat = /paranoia|trippiness|suspicion|awareness|the fear|dose|reality|melting|eyes|ascension/i.test(label);
  const deltaColor = delta
    ? (isBadStat ? (delta > 0 ? 'text-red-400' : 'text-green-400') : (delta > 0 ? 'text-green-400' : 'text-red-400'))
    : '';
  return (
    <div>
      <div className={`text-xs uppercase mb-1 flex justify-between ${role === 'CIVILIAN' ? 'font-midcentury' : 'font-terminal'}`}>
        <span>{label}</span>
        <span className="flex items-center gap-1">
          {delta !== undefined && delta !== 0 && (
            <span className={`text-[10px] font-bold ${deltaColor} animate-pulse`}>
              {delta > 0 ? `+${delta}` : delta}
            </span>
          )}
          <span>{value}%</span>
        </span>
      </div>
      <div className={`h-2 w-full ${role === 'CIVILIAN' ? 'bg-stone-300' : 'bg-emerald-900/30'}`}>
        <div className={`h-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
};

const SidebarBtn = ({ label, onClick, isCiv, disabled }: any) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`
            py-2 px-1 text-[10px] font-bold uppercase tracking-widest border transition-all
            ${isCiv 
                ? 'border-stone-400 bg-white hover:bg-stone-200 text-stone-800' 
                : 'border-emerald-900 bg-emerald-900/20 hover:bg-emerald-900/50 text-emerald-500 hover:text-emerald-100 hover:shadow-[0_0_8px_rgba(16,185,129,0.5)]'}
            disabled:opacity-50 disabled:cursor-not-allowed
        `}
    >
        {label}
    </button>
);
