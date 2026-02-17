
import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useGemini } from '../../hooks/useGemini';

export const DosageControl: React.FC = () => {
  const { state, dispatch } = useGame();
  const { generateNarrative } = useGemini();
  const [dosage, setDosage] = useState(10);
  const [mixing, setMixing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const handleAdminister = async () => {
    // Budget validation for operative
    if (state.role === 'OPERATIVE') {
      const compoundCost = Math.ceil(dosage / 10) * 25;
      if (state.stats.budget < compoundCost) {
        dispatch({ type: 'ADD_LOG', payload: {
          id: `budget-warn-${Date.now()}`, type: 'SYSTEM', timestamp: state.stats.time,
          text: `[BUDGET] Insufficient funds. Compound cost: $${compoundCost}, available: $${state.stats.budget}.`
        }});
        return;
      }
    }
    setMixing(true);

    const actionText = `ADMINISTERED DOSAGE: ${dosage}ug LSD-25 to subject via drink.`;

    dispatch({ type: 'ADD_LOG', payload: {
        id: Date.now().toString(),
        text: `[SYSTEM] ${actionText}`,
        type: 'SYSTEM',
        timestamp: state.stats.time
    }});

    // AI Follow up
    const response = await generateNarrative(actionText, state);
    
    if (response) {
        if (response.statUpdates) dispatch({ type: 'UPDATE_STATS', payload: response.statUpdates });
        // Increase trippiness for civ, intel/suspicion for operative
        dispatch({ type: 'UPDATE_STATS', payload: {
            intelGathered: state.stats.intelGathered + Math.ceil(dosage / 20),
            suspicion: state.stats.suspicion + Math.ceil(dosage / 50)
        }});

        // Deduct compound cost from budget (operative only)
        if (state.role === 'OPERATIVE') {
          const compoundCost = Math.ceil(dosage / 10) * 25; // $25-$625 depending on dosage
          const newBudget = Math.max(0, state.stats.budget - compoundCost);
          dispatch({ type: 'UPDATE_STATS', payload: { budget: newBudget }});
          dispatch({ type: 'ADD_LOG', payload: {
            id: `cost-${Date.now()}`, type: 'SYSTEM', timestamp: state.stats.time,
            text: `[BUDGET] Compound cost: $${compoundCost}. Remaining: $${newBudget}`
          }});
        }

        if (response.narrative) {
          dispatch({ type: 'ADD_LOG', payload: {
              id: Date.now().toString() + 'ai',
              text: response.narrative,
              type: 'NARRATIVE',
              timestamp: state.stats.time + 5
          }});
        }
    }

    closeTimerRef.current = window.setTimeout(() => {
        dispatch({ type: 'SET_MODAL', payload: 'NONE' });
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-sm">
      <div className="w-full max-w-md bg-stone-900 border-2 border-emerald-900 p-8 shadow-[0_0_50px_rgba(16,185,129,0.1)] relative overflow-hidden">
        
        {/* Header */}
        <div className="text-center mb-8">
            <h2 className="text-2xl font-terminal text-emerald-500 tracking-widest uppercase mb-2">Compound Administration</h2>
            <div className="text-emerald-800 font-mono text-xs">SUBPROJECT 68 // LSD-25</div>
        </div>

        {/* Visuals */}
        <div className="flex justify-center items-end gap-4 h-48 mb-8 relative">
             {/* Bottle */}
             <div className="w-16 h-32 bg-amber-900/80 border border-amber-700 rounded-t-lg relative flex items-center justify-center">
                 <div className="absolute top-4 left-0 right-0 h-12 bg-stone-200 text-black text-[8px] font-typewriter p-1 text-center rotate-[-2deg] shadow-sm">
                     DANGER<br/>CLASS A<br/>HALLUCINOGEN
                 </div>
                 {/* Liquid Level */}
                 <div className="absolute bottom-0 left-0 right-0 bg-amber-600/50 h-1/2 rounded-b-lg" />
             </div>

             {/* Dropper Animation */}
             <div className={`
                 absolute left-1/2 top-0 -translate-x-1/2 transition-all duration-500
                 ${mixing ? 'translate-y-12' : 'translate-y-0'}
             `}>
                 <div className="w-2 h-20 bg-stone-400 opacity-50 mx-auto" />
                 <div className="w-4 h-4 bg-stone-400 rounded-full mx-auto" />
                 {mixing && (
                     <div className="w-2 h-2 bg-purple-500 rounded-full absolute bottom-[-10px] left-1/2 -translate-x-1/2 animate-[ping_0.5s_infinite]" />
                 )}
             </div>

             {/* Glass */}
             <div className="w-20 h-24 border-b-4 border-l-2 border-r-2 border-stone-500/30 rounded-b-xl relative overflow-hidden">
                 <div className="absolute bottom-0 left-0 right-0 bg-blue-400/20 h-2/3 transition-all duration-1000" style={{ filter: mixing ? 'hue-rotate(90deg)' : 'none' }} />
                 {/* Ice */}
                 <div className="w-6 h-6 border border-white/20 bg-white/10 absolute bottom-2 left-2 rotate-12" />
                 <div className="w-6 h-6 border border-white/20 bg-white/10 absolute bottom-4 right-4 rotate-45" />
             </div>
        </div>

        {/* Controls */}
        <div className="space-y-6">
            <div>
                <div className="flex justify-between text-emerald-400 font-terminal text-xs mb-2">
                    <span>DOSAGE</span>
                    <span>{dosage} µg</span>
                </div>
                <input 
                    type="range" 
                    min="10" max="250" step="10"
                    value={dosage}
                    onChange={(e) => setDosage(parseInt(e.target.value))}
                    disabled={mixing}
                    className="w-full h-2 bg-emerald-900 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <div className="flex justify-between text-emerald-800 text-[10px] mt-1">
                    <span>Microdose</span>
                    <span>Psycholytic</span>
                    <span>Psychotomimetic</span>
                </div>
            </div>

            <div className="flex gap-4">
                 <button 
                    onClick={() => dispatch({ type: 'SET_MODAL', payload: 'NONE' })}
                    disabled={mixing}
                    className="flex-1 py-3 border border-emerald-900 text-emerald-700 font-terminal text-xs uppercase hover:bg-emerald-900/20 disabled:opacity-50"
                >
                    Cancel
                </button>
                <button 
                    onClick={handleAdminister}
                    disabled={mixing}
                    className="flex-1 py-3 bg-emerald-900 text-emerald-100 font-terminal text-xs uppercase hover:bg-emerald-700 disabled:opacity-50"
                >
                    {mixing ? 'Administering...' : 'Dispense'}
                </button>
            </div>
        </div>

      </div>
    </div>
  );
};
