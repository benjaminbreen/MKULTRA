
import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { useGemini } from '../hooks/useGemini';
import { Item, Stats } from '../types';
import { DeclassifiedDocument } from './DeclassifiedDocument';
import { processAIResponse } from '../utils/processResponse';

// Deterministic operative item effects
const ITEM_EFFECTS: Record<string, { stats: Partial<Stats>; narrative: string }> = {
  'Service Pistol': {
    stats: { suspicion: 10 },
    narrative: 'You check your .38, make sure it\'s loaded. The weight is reassuring.'
  },
  'Field Notebook': {
    stats: { intelGathered: 2 },
    narrative: 'You review your field notes, organizing observations for the report.'
  },
  'Signal Tuner': {
    stats: { intelGathered: 3, budget: -25 },
    narrative: 'You adjust the receiver frequency. Static resolves into fragments of conversation.'
  },
  'Martini Pitcher': {
    stats: { stamina: 8, willpower: -3 },
    narrative: 'You pour another martini. The gin burns pleasantly.'
  }
};

// Items that trigger game mechanics instead of LLM calls
type ItemAction = 'PAYPHONE' | 'NAVIGATE_PAD' | 'STAT_EFFECT';
interface CivilianItemEffect {
  action: ItemAction;
  stats?: Partial<Stats>;
  narrative: string;
}

function getCivilianItemEffect(itemName: string, state: { phase: string; stats: Stats; location: { nodeId?: string } }): CivilianItemEffect | null {
  switch (itemName) {
    case 'Matchbook':
      return {
        action: 'PAYPHONE',
        narrative: 'You flip open the matchbook. "Ask for midnight. 555-0923." Your fingers find a nickel in your pocket.',
      };
    case "Morgan's Card":
      if (state.phase === 'THE_LURE') {
        return {
          action: 'NAVIGATE_PAD',
          narrative: '"MORGAN HALL — Imports & Consulting. 225 Chestnut St., Apt 2A." The address burns itself into your memory. You could find this place.',
        };
      }
      if (state.location.nodeId === 'pad') {
        return {
          action: 'STAT_EFFECT',
          stats: { paranoia: Math.min(100, state.stats.paranoia + 8) },
          narrative: 'You stare at the card. "Imports & Consulting." A lie printed on cardstock. You\'re standing in the lie right now.',
        };
      }
      return {
        action: 'STAT_EFFECT',
        stats: { paranoia: Math.min(100, state.stats.paranoia + 5) },
        narrative: 'You turn the card over in your hands. The address. The smudged phone number. None of this is what it seems.',
      };
    case 'Wallet':
      return {
        action: 'STAT_EFFECT',
        stats: { willpower: Math.min(100, state.stats.willpower + 5) },
        narrative: 'You thumb through your wallet. Driver\'s license, $4 in bills. Proof you\'re a real person with a real name. It helps, a little.',
      };
    case 'Black Notebook':
      return {
        action: 'STAT_EFFECT',
        stats: { paranoia: Math.min(100, state.stats.paranoia + 10), willpower: Math.min(100, state.stats.willpower + 10) },
        narrative: 'You open the notebook again. Names. Dates. Dosages. Subject 12, Subject 23... and you. This is proof. This is why you need to get out. Now.',
      };
    default:
      return null;
  }
}

export const Inventory: React.FC = () => {
  const { state, dispatch } = useGame();
  const { generateNarrative, generateVisual, isGenerating } = useGemini();
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  const isCiv = state.role === 'CIVILIAN';
  const trip = state.stats.trippiness;

  // React to external inspection requests (from narrative clicks, map pickup, etc.)
  useEffect(() => {
    if (state.inspectItemId) {
      const item = state.inventory.find(i => i.id === state.inspectItemId);
      if (item) {
        setSelectedItem(item);
      }
      // Clear the request so it doesn't re-trigger
      dispatch({ type: 'SET_INSPECT_ITEM', payload: null });
    }
  }, [state.inspectItemId, state.inventory, dispatch]);

  // Helper to determine item display
  const getItemName = (item: Item) => {
    if (!isCiv) return item.name;
    // If tripping hard and the item is still hidden (not yet focused on), show hallucination name
    if (trip > 60 && item.isHidden) {
        return item.hallucinationName || "Writhing Shape";
    }
    return item.name;
  };

  const handleLookCloser = async () => {
    if (!selectedItem || isGenerating) return;

    // If the item already has a pre-generated image, just reveal it
    if (selectedItem.image) {
      dispatch({
        type: 'UPDATE_ITEM',
        payload: { id: selectedItem.id, changes: { isHidden: false } }
      });
      setSelectedItem(prev => prev ? { ...prev, isHidden: false } : null);
      return;
    }

    // Fallback: generate image on-demand for dynamically found items
    const prompt = selectedItem.visualPrompt || selectedItem.description;
    const imageUrl = await generateVisual(prompt, state.role);

    if (imageUrl) {
      dispatch({
        type: 'UPDATE_ITEM',
        payload: {
          id: selectedItem.id,
          changes: { image: imageUrl, isHidden: false }
        }
      });
      setSelectedItem(prev => prev ? { ...prev, image: imageUrl, isHidden: false } : null);
    }
  };

  const handleUseItem = async () => {
      if (!selectedItem || isGenerating) return;

      // Operative items with deterministic effects — apply immediately, skip LLM
      if (state.role === 'OPERATIVE' && ITEM_EFFECTS[selectedItem.name]) {
        const effect = ITEM_EFFECTS[selectedItem.name];
        setSelectedItem(null);

        // Apply stat effects
        const updated: Partial<Stats> = {};
        for (const [key, delta] of Object.entries(effect.stats)) {
          const k = key as keyof Stats;
          if (['budget'].includes(key)) {
            updated[k] = Math.max(0, state.stats[k] + (delta as number));
          } else if (['time', 'intelGathered'].includes(key)) {
            updated[k] = state.stats[k] + (delta as number);
          } else {
            updated[k] = Math.max(0, Math.min(100, state.stats[k] + (delta as number)));
          }
        }
        dispatch({ type: 'UPDATE_STATS', payload: updated });

        dispatch({ type: 'ADD_LOG', payload: {
          id: Date.now().toString(),
          text: `> USE ${selectedItem.name}`,
          type: 'SYSTEM',
          timestamp: state.stats.time
        }});
        dispatch({ type: 'ADD_LOG', payload: {
          id: Date.now().toString() + 'fx',
          text: effect.narrative,
          type: 'NARRATIVE',
          timestamp: state.stats.time
        }});
        return;
      }

      // Civilian items with game-mechanic effects
      if (state.role === 'CIVILIAN') {
        const civEffect = getCivilianItemEffect(selectedItem.name, {
          phase: state.phase,
          stats: state.stats,
          location: state.location,
        });
        if (civEffect) {
          const itemName = selectedItem.name;
          setSelectedItem(null);

          dispatch({ type: 'ADD_LOG', payload: {
            id: Date.now().toString(),
            text: `> USE ${itemName}`,
            type: 'SYSTEM',
            timestamp: state.stats.time
          }});
          dispatch({ type: 'ADD_LOG', payload: {
            id: Date.now().toString() + 'fx',
            text: civEffect.narrative,
            type: 'NARRATIVE',
            timestamp: state.stats.time
          }});

          if (civEffect.stats) {
            dispatch({ type: 'UPDATE_STATS', payload: civEffect.stats });
          }

          if (civEffect.action === 'PAYPHONE') {
            // Small delay so the narrative shows before the modal opens
            setTimeout(() => dispatch({ type: 'SET_MODAL', payload: 'PAYPHONE' }), 800);
          } else if (civEffect.action === 'NAVIGATE_PAD') {
            // Reveal the pad on the city map — player now knows the address
            if (!state.visitedNodes.includes('pad')) {
              dispatch({ type: 'VISIT_NODE', payload: 'pad' });
            }
          }
          return;
        }
      }

      // Fallback: close modal and send to LLM for freeform response
      setSelectedItem(null);

      const actionText = `USE item "${selectedItem.name}" on the current situation.`;

      dispatch({
          type: 'ADD_LOG',
          payload: {
            id: Date.now().toString(),
            text: actionText,
            type: 'SYSTEM',
            timestamp: state.stats.time
          }
      });

      dispatch({ type: 'SET_LOADING', payload: true });

      const response = await generateNarrative(actionText, state);

      if (response) {
          processAIResponse(response, state, dispatch);
      }
      dispatch({ type: 'SET_LOADING', payload: false });
  };

  return (
    <>
      {/* Inventory Bar */}
      <div className={`
        p-4 border-t-2 md:border-t-0 md:border-l-2 w-full md:w-64 shrink-0 flex flex-col
        ${isCiv ? 'bg-paper-bg border-stone-400' : 'bg-black border-emerald-900'}
      `}>
        <h2 className={`text-xl font-bold uppercase tracking-widest mb-4 ${isCiv ? 'font-midcentury text-stone-800' : 'font-terminal text-emerald-500'}`}>
          Inventory
        </h2>
        
        <div className="flex flex-row md:flex-col gap-3 overflow-x-auto md:overflow-y-auto h-24 md:h-full">
          {state.inventory.map(item => (
            <button
              key={item.id}
              onClick={() => setSelectedItem(item)}
              className={`
                p-3 text-left border transition-all relative group shrink-0 w-48 md:w-full
                ${isCiv 
                  ? 'border-stone-400 hover:bg-stone-200 text-stone-800 bg-white' 
                  : 'border-emerald-900 hover:bg-emerald-900/30 text-emerald-600'}
              `}
            >
              <div className={`font-bold text-sm ${isCiv ? 'font-midcentury' : 'font-terminal'}`}>
                {getItemName(item)}
              </div>
              {!isCiv && ITEM_EFFECTS[item.name] && (
                <div className="text-[9px] text-emerald-400/60 mt-0.5">
                  {item.name === 'Service Pistol' && '[ INTIMIDATION ]'}
                  {item.name === 'Field Notebook' && '[ INTEL +2 ]'}
                  {item.name === 'Signal Tuner' && '[ WIRETAP +3 ]'}
                  {item.name === 'Martini Pitcher' && '[ STAMINA +8 ]'}
                </div>
              )}
              <div className="text-xs opacity-70 truncate">{item.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Inspection Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className={`
            w-full max-w-lg p-6 relative flex flex-col gap-4 shadow-2xl
            ${isCiv ? 'bg-paper-bg text-stone-900 font-typewriter' : 'bg-slate-900 text-emerald-400 font-terminal border border-emerald-500'}
          `}>
            <button 
              onClick={() => setSelectedItem(null)}
              className="absolute top-2 right-2 p-2 hover:opacity-50"
            >
              [X]
            </button>

            <h3 className="text-2xl font-bold uppercase border-b pb-2 border-current">
              {getItemName(selectedItem)}
            </h3>

            {selectedItem.isDocument ? (
              <div className="max-h-[60vh] overflow-y-auto">
                <DeclassifiedDocument
                  item={selectedItem}
                  trippiness={trip}
                  willpower={state.stats.willpower}
                  role={state.role}
                />
              </div>
            ) : (
              <>
                <div className={`
                  w-full aspect-square flex items-center justify-center overflow-hidden relative
                  ${isCiv ? 'bg-stone-300 border-2 border-white shadow-inner' : 'bg-black border border-emerald-900'}
                `}>
                  {selectedItem.image ? (
                    <img
                      src={selectedItem.image}
                      alt={selectedItem.name}
                      className="w-full h-full object-cover filter contrast-125 grayscale sepia-[.3]"
                    />
                  ) : (
                    <div className="text-center p-6 opacity-60">
                      <div className="mb-2">[NO VISUAL RECORD]</div>
                      {isGenerating ? (
                        <div className="animate-pulse">DEVELOPING FILM...</div>
                      ) : (
                        <div className="text-xs">Click "Look Closely" to examine.</div>
                      )}
                    </div>
                  )}
                </div>

                <p className="text-sm leading-relaxed">
                  {selectedItem.description}
                </p>
              </>
            )}

            <div className="flex gap-2 mt-2">
              <button 
                onClick={handleLookCloser}
                disabled={isGenerating || (!!selectedItem.image && !selectedItem.isHidden)}
                className={`
                  flex-1 py-3 px-4 uppercase font-bold text-sm transition-colors border
                  ${isCiv
                    ? 'bg-stone-200 text-stone-900 hover:bg-stone-300 disabled:opacity-50'
                    : 'bg-emerald-900/20 border-emerald-500 text-emerald-400 hover:bg-emerald-900/40 disabled:opacity-50'}
                `}
              >
                {selectedItem.image && !selectedItem.isHidden ? 'Analyzed' : selectedItem.isHidden ? 'Focus' : 'Look Closely'}
              </button>
              
              <button 
                onClick={handleUseItem}
                disabled={isGenerating}
                className={`
                  flex-1 py-3 px-4 uppercase font-bold text-sm transition-colors border
                  ${isCiv 
                    ? 'bg-red-900 text-white hover:bg-red-800 disabled:opacity-50 border-red-900' 
                    : 'bg-emerald-900 text-emerald-100 hover:bg-emerald-700 disabled:opacity-50 border-emerald-500'}
                `}
              >
                USE ITEM
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
