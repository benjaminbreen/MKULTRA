import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { useGemini } from '../../hooks/useGemini';
import { MAP_NODES } from '../../constants';

export const Buzzer: React.FC = () => {
  const { dispatch, state } = useGame();
  const { generateNarrative } = useGemini();
  const [pressed, setPressed] = useState<number | null>(null);

  const residents = [
    { id: 1, label: '1A - MANAGER', status: 'active' },
    { id: 2, label: '1B - VACANT', status: 'inactive' },
    { id: 3, label: '2A - G.H.W.', status: 'worn' }, // Correct for Operative/Story
    { id: 4, label: '2B - SMITH', status: 'active' },
    { id: 5, label: '3A - LAFITTE', status: 'active' },
    { id: 6, label: '3B - ???', status: 'scratched' },
  ];

  const handleBuzz = async (id: number) => {
    setPressed(id);
    
    // Haptic/Visual feedback delay
    setTimeout(async () => {
      if (id === 3) { // Correct logic
        setPressed(null);
        dispatch({ type: 'SET_MODAL', payload: 'NONE' });

        // Move player
        const targetNode = MAP_NODES.find(n => n.id === 'pad');
        if (targetNode) {
            dispatch({ 
                type: 'MOVE', 
                payload: { 
                  x: targetNode.x, 
                  y: targetNode.y, 
                  locationName: targetNode.label, 
                  district: targetNode.district,
                  nodeId: targetNode.id
                } 
            });
            dispatch({ type: 'VISIT_NODE', payload: 'pad' });
        }

        dispatch({ type: 'ADD_LOG', payload: {
            id: Date.now().toString(),
            text: "[ACCESS GRANTED] The buzzer screams back at you, a harsh electric croak. The latch clicks. You push the heavy door open.",
            type: 'SYSTEM',
            timestamp: state.stats.time
        }});

      } else {
        // Fail state
        const response = await generateNarrative(`I pressed buzzer #${id} at the safehouse. It was the wrong button. Describe the rejection or angry resident voice.`, state);
        
        if (response) {
            dispatch({ type: 'ADD_LOG', payload: {
                id: Date.now().toString(),
                text: response.narrative,
                type: 'DIALOGUE',
                timestamp: state.stats.time
            }});
        }
        setPressed(null);
      }
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#b8a68b] p-2 rounded shadow-2xl max-w-sm w-full border-2 border-[#5c4d43]">
        {/* Brass Plate Effect */}
        <div className="bg-gradient-to-br from-[#d4c5a9] via-[#b8a68b] to-[#8c7b65] p-6 border border-[#7a6a57] shadow-inner relative overflow-hidden">
          {/* Screws */}
          <div className="absolute top-2 left-2 w-3 h-3 rounded-full bg-stone-400 border border-stone-600 flex items-center justify-center"><div className="w-full h-[1px] bg-stone-700 rotate-45"/></div>
          <div className="absolute top-2 right-2 w-3 h-3 rounded-full bg-stone-400 border border-stone-600 flex items-center justify-center"><div className="w-full h-[1px] bg-stone-700 rotate-12"/></div>
          <div className="absolute bottom-2 left-2 w-3 h-3 rounded-full bg-stone-400 border border-stone-600 flex items-center justify-center"><div className="w-full h-[1px] bg-stone-700 rotate-90"/></div>
          <div className="absolute bottom-2 right-2 w-3 h-3 rounded-full bg-stone-400 border border-stone-600 flex items-center justify-center"><div className="w-full h-[1px] bg-stone-700 rotate-[-12deg]"/></div>

          <h3 className="text-center font-midcentury text-[#5c4d43] tracking-widest uppercase mb-6 font-bold text-lg border-b border-[#5c4d43]/30 pb-2">
            225 Chestnut St
          </h3>

          <div className="space-y-3">
            {residents.map((res) => (
              <div key={res.id} className="flex items-center gap-4 group">
                {/* Button */}
                <button
                  onClick={() => handleBuzz(res.id)}
                  disabled={pressed !== null}
                  className={`
                    w-8 h-8 rounded-full border-2 border-[#5c4d43] shadow-[1px_1px_3px_rgba(0,0,0,0.3)]
                    flex items-center justify-center transition-all active:translate-y-[1px] active:shadow-none
                    ${pressed === res.id ? 'bg-red-900' : 'bg-[#2a2a2a]'}
                    ${res.status === 'worn' ? 'hover:bg-[#4a3a2a]' : 'hover:bg-black'}
                  `}
                >
                   <div className={`w-2 h-2 rounded-full ${pressed === res.id ? 'bg-red-500 blur-[1px]' : 'bg-[#1a1a1a]'}`} />
                </button>
                
                {/* Label */}
                <div className={`
                    flex-1 font-typewriter text-sm bg-white/80 px-2 py-1 border border-[#9c8d76] shadow-sm
                    ${res.status === 'scratched' ? 'line-through opacity-50' : ''}
                    ${res.status === 'worn' ? 'text-stone-600 font-bold' : 'text-black'}
                `}>
                  {res.label}
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={() => dispatch({ type: 'SET_MODAL', payload: 'NONE' })}
            className="mt-8 w-full text-center text-xs uppercase font-bold text-[#5c4d43] hover:text-black"
          >
            Leave
          </button>
        </div>
      </div>
    </div>
  );
};
