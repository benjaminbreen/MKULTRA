import React, { useState, useRef, useEffect } from 'react';
import { Layout } from './Layout';
import { StatsPanel } from './StatsPanel';
import { RightPanel } from './RightPanel';
import { MobileStatsBar } from './MobileStatsBar';
import { MobileTabBar, MobileView } from './MobileTabBar';
import { OverworldMap } from './OverworldMap';
import { LocalMap } from './LocalMap';
import { Payphone } from './Minigames/Payphone';
import { Buzzer } from './Minigames/Buzzer';
import { Driving } from './Minigames/Driving';
import { DosageControl } from './Minigames/DosageControl';
import { Wiretap } from './Minigames/Wiretap';
import { Lockpick } from './Minigames/Lockpick';
import { useGame } from '../context/GameContext';
import { useGemini } from '../hooks/useGemini';
import { LogEntry, Choice } from '../types';
import { Typewriter } from './Typewriter';

import { processAIResponse } from '../utils/processResponse';
import { checkForDocument, getDiscoveryNarrative, getSearchCount } from '../utils/documentDiscovery';

export const GameInterface = () => {
  const { state, dispatch } = useGame();
  const { generateNarrative, isGenerating } = useGemini();
  const [input, setInput] = useState('');
  const [mapCollapsed, setMapCollapsed] = useState(false);
  const [mobileView, setMobileView] = useState<MobileView>('game');
  const scrollRef = useRef<HTMLDivElement>(null);

  const isCiv = state.role === 'CIVILIAN';
  const showCityMap = state.viewMode === 'CITY';

  // Auto-scroll to bottom of log
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state.history, isGenerating, state.activeEvent]);

  // Phase Handling: TRANSITION triggers the sinister taxi ride to the safehouse
  // Only open the driving modal if we haven't already arrived at the pad
  useEffect(() => {
    if (state.phase === 'TRANSITION' && state.activeModal !== 'DRIVING' && state.location.nodeId !== 'pad') {
         dispatch({ type: 'SET_TRAVEL_TARGET', payload: 'pad' });
         dispatch({ type: 'SET_MODAL', payload: 'DRIVING' });
    }
  }, [state.phase, state.activeModal, state.location.nodeId, dispatch]);

  // When player arrives at the pad during TRANSITION, escalate to THE_CLIMAX
  useEffect(() => {
    if (state.phase === 'TRANSITION' && state.location.nodeId === 'pad') {
         dispatch({ type: 'SET_PHASE', payload: 'THE_CLIMAX' });
         dispatch({ type: 'UPDATE_STATS', payload: { trippiness: 85, stamina: 40 } });
    }
  }, [state.phase, state.location.nodeId, dispatch]);

  const executeAction = async (actionText: string) => {
    if (isGenerating || !state.gameActive) return;

    // 1. Add Player Action to Log
    dispatch({ type: 'ADD_LOG', payload: {
      id: Date.now().toString(),
      text: actionText,
      type: 'SYSTEM',
      timestamp: state.stats.time
    }});

    setInput('');

    // 1b. SEARCH intercept — check for discoverable documents
    let discoveredDocName: string | null = null;
    if (/search|look around|examine|investigate|rummage|rifle through/i.test(actionText)) {
      const foundDoc = checkForDocument(state);
      if (foundDoc) {
        discoveredDocName = foundDoc.name;
        dispatch({ type: 'ADD_ITEM', payload: foundDoc });
        const narrative = getDiscoveryNarrative(foundDoc.documentId!, state.role);
        dispatch({ type: 'ADD_LOG', payload: {
          id: `doc-found-${Date.now()}`,
          text: `DOCUMENT FOUND: ${foundDoc.name}`,
          type: 'ITEM_FOUND',
          timestamp: state.stats.time
        }});
        dispatch({ type: 'ADD_LOG', payload: {
          id: `doc-narrative-${Date.now()}`,
          text: narrative,
          type: 'NARRATIVE',
          timestamp: state.stats.time
        }});
      } else if (state.location.nodeId === 'pad' && state.phase === 'THE_CLIMAX' && state.role === 'CIVILIAN') {
        // Near-miss hints: player is searching the pad but hasn't found the notebook yet
        const searches = getSearchCount('pad');
        const hasNotebook = state.inventory.some(i => i.documentId === 'black_notebook');
        if (!hasNotebook && searches >= 1 && searches < 3) {
          const hints = searches === 1
            ? 'Something catches your eye — a dark shape wedged behind the furniture. You reach for it, but your hand passes through empty air. The drugs are making it hard to tell what\'s real. Keep looking.'
            : 'There — under the edge of the cabinet. A leather corner, barely visible. Your fingers brush it but slip. You\'re close to something. You can feel it.';
          dispatch({ type: 'ADD_LOG', payload: {
            id: `search-hint-${Date.now()}`,
            text: hints,
            type: 'NARRATIVE',
            timestamp: state.stats.time
          }});
        }
      }
    }

    // 2a. USE ITEM / CALL intercept — connect inventory items to game mechanics
    if (state.role === 'CIVILIAN') {
      const lower = actionText.toLowerCase();

      // Phone/call actions → open payphone
      if (/\b(call|dial|phone|ring|telephone)\b/.test(lower) && !/PLAYER CHOICE:/.test(actionText)) {
        const hasMatchbook = state.inventory.some(i => i.name === 'Matchbook');
        if (/555.?0923|matchbook/.test(lower) && hasMatchbook) {
          dispatch({ type: 'ADD_LOG', payload: {
            id: `use-phone-${Date.now()}`, type: 'NARRATIVE', timestamp: state.stats.time,
            text: 'You flip open the matchbook. "Ask for midnight. 555-0923." Your fingers find a nickel in your pocket.'
          }});
        }
        dispatch({ type: 'SET_MODAL', payload: 'PAYPHONE' });
        return; // Don't send to LLM — payphone handles it
      }

      // "use matchbook" → open payphone
      if (/\buse\b.*\bmatchbook\b/.test(lower)) {
        dispatch({ type: 'ADD_LOG', payload: {
          id: `use-matchbook-${Date.now()}`, type: 'NARRATIVE', timestamp: state.stats.time,
          text: 'You flip open the matchbook. "Ask for midnight. 555-0923." You need a phone.'
        }});
        dispatch({ type: 'SET_MODAL', payload: 'PAYPHONE' });
        return;
      }

      // "use wallet" → small willpower boost (grounding)
      if (/\buse\b.*\bwallet\b/.test(lower)) {
        dispatch({ type: 'UPDATE_STATS', payload: { willpower: Math.min(100, state.stats.willpower + 5) } });
        dispatch({ type: 'ADD_LOG', payload: {
          id: `use-wallet-${Date.now()}`, type: 'NARRATIVE', timestamp: state.stats.time,
          text: 'You thumb through your wallet. Driver\'s license, $4 in bills. Proof you\'re a real person with a real name. It helps, a little.'
        }});
        return;
      }

      // "use Morgan's card" / "read card" / "use card" → reveal pad location
      if (/\buse\b.*\bcard\b|\bread\b.*\bcard\b|\bmorgan.*card\b/.test(lower)) {
        const hasCard = state.inventory.some(i => i.name === "Morgan's Card");
        if (hasCard) {
          dispatch({ type: 'ADD_LOG', payload: {
            id: `use-card-${Date.now()}`, type: 'NARRATIVE', timestamp: state.stats.time,
            text: '"MORGAN HALL — Imports & Consulting. 225 Chestnut St., Apt 2A." The address burns itself into your memory.'
          }});
          if (state.phase === 'THE_LURE' && !state.visitedNodes.includes('pad')) {
            dispatch({ type: 'VISIT_NODE', payload: 'pad' });
            dispatch({ type: 'ADD_LOG', payload: {
              id: `card-reveal-${Date.now()}`, type: 'SYSTEM', timestamp: state.stats.time,
              text: '[225 Chestnut St. is now visible on the city map.]'
            }});
          }
          dispatch({ type: 'UPDATE_STATS', payload: { paranoia: Math.min(100, state.stats.paranoia + 5) } });
          return;
        }
      }
    }

    // 2b. RECORD intercept — deterministic intel gain for operative record actions
    if (state.role === 'OPERATIVE' && /record|observe|log|note/i.test(actionText)) {
      const intelGain = 3 + Math.floor(Math.random() * 3); // 3-5 per record
      dispatch({ type: 'UPDATE_STATS', payload: {
        intelGathered: state.stats.intelGathered + intelGain,
        time: state.stats.time + 5
      }});
    }

    dispatch({ type: 'SET_LOADING', payload: true });

    // 2. Call Gemini — include discovered document name so the AI can acknowledge it
    const aiInput = discoveredDocName
      ? `${actionText}\n[DISCOVERED: "${discoveredDocName}"]`
      : actionText;
    const response = await generateNarrative(aiInput, state);

    // 3. Process Response
    if (response) {
      processAIResponse(response, state, dispatch);
    }

    dispatch({ type: 'SET_LOADING', payload: false });
  };

  const handleChoice = (choice: Choice) => {
      // Clear event and apply deterministic stat effects for this choice
      dispatch({ type: 'DISMISS_EVENT', payload: { choiceId: choice.id } });
      executeAction(`PLAYER CHOICE: ${choice.actionText}`);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim()) return;
      executeAction(input);
  };

  const handleFocus = () => {
    if (state.stats.willpower < 10) return;
    dispatch({ type: 'UPDATE_STATS', payload: { willpower: state.stats.willpower - 10, trippiness: Math.max(0, state.stats.trippiness - 20) }});

    // Reduce redaction on all documents in inventory
    const docs = state.inventory.filter(i => i.isDocument && (i.redactionLevel ?? 0) > 0);
    docs.forEach(doc => {
      dispatch({ type: 'UPDATE_ITEM', payload: {
        id: doc.id,
        changes: { redactionLevel: Math.max(0, (doc.redactionLevel ?? 80) - 15) }
      }});
    });

    const docHint = docs.length > 0 ? ' Redacted text swims into clarity.' : '';
    dispatch({ type: 'ADD_LOG', payload: {
        id: Date.now().toString(),
        text: `[FOCUS] You bite your tongue until it bleeds. The world sharpens for a moment.${docHint}`,
        type: 'SYSTEM',
        timestamp: state.stats.time
    }});
  };

  // --- Shared log + controls rendering (used by both desktop and mobile GAME tab) ---
  const renderLog = () => (
    <div
      ref={scrollRef}
      className={`
        flex-1 overflow-y-auto p-3 md:p-8 space-y-4 md:space-y-6 scroll-smooth
        ${isCiv ? 'font-typewriter text-base md:text-lg leading-relaxed' : 'font-terminal text-sm md:text-md tracking-wide crt-flicker'}
      `}
    >
      {state.history.map((entry) => {
        if (entry.type === 'ITEM_FOUND') {
            const docMatch = entry.text.match(/^DOCUMENT FOUND:\s*(.+)$/);
            const docName = docMatch ? docMatch[1] : null;
            const matchingItem = docName
              ? state.inventory.find(i => i.isDocument && i.name === docName)
              : null;

            return (
                <div key={entry.id} className="text-center py-2">
                    <span className={`px-3 py-1 bg-yellow-100 text-yellow-900 border border-yellow-600 text-xs md:text-sm font-bold uppercase tracking-widest ${isCiv ? 'font-midcentury' : 'font-terminal'}`}>
                        {docMatch ? (
                          <>
                            DOCUMENT FOUND:{' '}
                            <span
                              className="doc-narrative-link"
                              onClick={() => {
                                if (matchingItem) {
                                  dispatch({ type: 'SET_INSPECT_ITEM', payload: matchingItem.id });
                                }
                              }}
                            >
                              {docName}
                            </span>
                          </>
                        ) : entry.text}
                    </span>
                </div>
            );
        }

        if (entry.type === 'VICTORY' || (entry.type === 'GAME_OVER' && entry.text.includes('ESCAPED'))) {
            // Operative victory
            if (!isCiv && (entry.type === 'VICTORY' || entry.text.includes('OPERATION COMPLETE'))) {
              return (
                <div key={entry.id} className="text-center py-4 md:py-8">
                    <div className="text-2xl md:text-4xl text-emerald-500 font-bold uppercase mb-4 animate-pulse font-terminal">
                        OPERATION COMPLETE
                    </div>
                    <div className="text-sm md:text-lg text-emerald-400 mb-2 max-w-lg mx-auto font-terminal">
                        Subject Red has been processed. {state.stats.intelGathered} intelligence records gathered.
                        Gottlieb sends his regards — via encrypted cable, of course.
                    </div>
                    <div className="text-xs md:text-sm text-emerald-700 mt-4 italic max-w-md mx-auto font-mono">
                        George Hunter White continued running Operation Midnight Climax until 1965.
                        Upon retirement he wrote: "I was a very minor missionary, actually a heretic,
                        but I toiled wholeheartedly in the vineyards because it was fun, fun, fun."
                    </div>
                    <button
                        onClick={() => {
                            dispatch({ type: 'RESET_GAME' });
                            setTimeout(() => window.location.reload(), 50);
                        }}
                        className="mt-6 md:mt-8 px-4 md:px-6 py-2 md:py-3 font-bold uppercase tracking-widest text-xs md:text-sm border-2 border-emerald-500 text-emerald-500 hover:bg-emerald-900 font-terminal"
                    >
                        Run Another Operation
                    </button>
                </div>
              );
            }
            // Civilian victory
            return (
                <div key={entry.id} className="text-center py-4 md:py-8">
                    <div className="text-2xl md:text-4xl text-amber-500 font-bold uppercase mb-4 animate-pulse font-midcentury">
                        YOU ESCAPED
                    </div>
                    <div className="text-sm md:text-lg text-stone-700 mb-2 max-w-lg mx-auto">
                        You stumble into the fog of Columbus Avenue, the Black Notebook clutched to your chest.
                        The names inside — the subjects, the dosages, the indifferent notations — they're evidence.
                        Proof of what was done to you. What was done to all of them.
                    </div>
                    <div className="text-xs md:text-sm text-stone-500 mt-4 italic max-w-md mx-auto">
                        In reality, Operation Midnight Climax continued until 1965. The CIA destroyed most records
                        in 1973. The full truth didn't emerge until the Church Committee hearings of 1975.
                    </div>
                    <button
                        onClick={() => {
                            dispatch({ type: 'RESET_GAME' });
                            setTimeout(() => window.location.reload(), 50);
                        }}
                        className="mt-6 md:mt-8 px-4 md:px-6 py-2 md:py-3 font-bold uppercase tracking-widest text-xs md:text-sm border-2 border-amber-700 text-amber-700 hover:bg-amber-700 hover:text-white font-midcentury"
                    >
                        Play Again
                    </button>
                </div>
            );
        }

        if (entry.type === 'GAME_OVER') {
            return (
                <div key={entry.id} className="text-center py-4 md:py-8">
                    <div className="text-2xl md:text-4xl text-red-600 font-bold uppercase mb-2 animate-pulse">FAIL STATE</div>
                    <div className="text-lg md:text-xl text-red-800 mb-6">{entry.text}</div>
                    <button
                        onClick={() => {
                            dispatch({ type: 'RESET_GAME' });
                            setTimeout(() => window.location.reload(), 50);
                        }}
                        className={`
                            px-4 md:px-6 py-2 md:py-3 font-bold uppercase tracking-widest text-xs md:text-sm border-2 transition-all
                            ${isCiv
                                ? 'border-red-900 text-red-900 hover:bg-red-900 hover:text-white font-midcentury'
                                : 'border-emerald-500 text-emerald-500 hover:bg-emerald-900 font-terminal'}
                        `}
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        if (entry.type === 'AMBIENT') {
            return (
                <div key={entry.id} className={`
                  text-xs md:text-sm opacity-60 pl-3 border-l-2 my-1
                  ${isCiv ? 'border-stone-400 text-stone-600 font-typewriter italic' : 'border-emerald-800 text-emerald-700 font-terminal'}
                `}>
                  {entry.text}
                </div>
            );
        }

        if (entry.type === 'HALLUCINATION') {
            return (
                <div key={entry.id} className="text-xs md:text-sm italic my-1 pl-3 border-l-2 border-purple-500/50 text-purple-400/80 font-typewriter hallucination-fade">
                  {entry.text}
                </div>
            );
        }

        return (
          <div key={entry.id} className={`
            ${entry.type === 'SYSTEM' ? 'opacity-70 italic text-xs md:text-sm mb-2 border-b border-dashed border-current pb-2 w-fit' : ''}
          `}>
            {entry.type === 'SYSTEM' ? (
              <span>{'> '}{entry.text}</span>
            ) : (
              <Typewriter
                  text={entry.text}
                  speed={12}
              />
            )}

            {entry.image && (
               <img src={entry.image} alt="Evidence" className="mt-4 max-w-sm border-4 border-white shadow-lg" />
            )}
          </div>
        );
      })}

      {isGenerating && (
        <div className="animate-pulse opacity-70 mt-4">
          {isCiv ? "...Thinking..." : "PROCESSING DATA STREAM..."}
        </div>
      )}
    </div>
  );

  const renderControls = () => (
    <div className={`
      p-3 md:p-4 border-t-2 shrink-0 flex flex-col gap-2 md:gap-3 justify-center
      ${isCiv ? 'bg-paper-bg border-stone-300' : 'bg-black border-emerald-900'}
    `}>
      {/* EVENT CHOICES (If Active) */}
      {state.activeEvent ? (
          <div className="w-full max-w-2xl mx-auto space-y-2">
              <div className={`text-center mb-2 uppercase tracking-widest text-[10px] md:text-xs font-bold ${isCiv ? 'text-red-900' : 'text-emerald-500'}`}>
                  {state.activeEvent.title}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-3">
                  {state.activeEvent.choices.map(choice => (
                      <button
                        key={choice.id}
                        onClick={() => handleChoice(choice)}
                        disabled={isGenerating}
                        className={`
                            py-2 px-3 md:py-3 md:px-4 border-2 font-bold uppercase text-xs md:text-sm transition-all
                            ${choice.style === 'risk' ? 'border-red-500 hover:bg-red-50 text-red-900' : ''}
                            ${choice.style === 'safe' ? 'border-blue-500 hover:bg-blue-50 text-blue-900' : ''}
                            ${choice.style === 'neutral' || !choice.style ? 'border-stone-500 hover:bg-stone-100 text-stone-900' : ''}
                            ${!isCiv ? 'bg-black text-emerald-500 border-emerald-900 hover:bg-emerald-900/30' : ''}
                        `}
                      >
                          {choice.label}
                      </button>
                  ))}
              </div>
          </div>
      ) : (
         <form onSubmit={handleManualSubmit} className="flex gap-2 w-full">
            {isCiv && (
                <button
                    type="button"
                    onClick={handleFocus}
                    disabled={state.stats.willpower < 10 || isGenerating}
                    className="px-3 md:px-4 py-2 bg-blue-900 text-white font-bold uppercase tracking-widest text-[10px] md:text-xs border border-blue-700 hover:bg-blue-800 disabled:opacity-50"
                    title="Spend Willpower to stabilize reality"
                >
                    Focus ({state.stats.willpower})
                </button>
            )}
            <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isCiv ? "Type specific action..." : "Enter Command..."}
            disabled={isGenerating || !state.gameActive}
            className={`
                flex-1 bg-transparent border-b-2 outline-none px-3 md:px-4 py-2 transition-colors min-w-0 text-sm md:text-base
                ${isCiv
                ? 'border-stone-400 focus:border-red-800 placeholder-stone-500 font-typewriter text-stone-900'
                : 'border-emerald-900 focus:border-emerald-500 placeholder-emerald-800 font-terminal text-emerald-400 uppercase'}
            `}
            />
            <button
            type="submit"
            disabled={isGenerating || !state.gameActive}
            className={`
                px-4 md:px-6 py-2 uppercase font-bold tracking-wider transition-all whitespace-nowrap text-sm md:text-base
                ${isCiv
                ? 'bg-stone-800 text-paper-bg hover:bg-red-900 font-midcentury'
                : 'bg-emerald-900 text-emerald-100 hover:bg-emerald-700 font-terminal border border-emerald-500'}
                disabled:opacity-50 disabled:cursor-not-allowed
            `}
            >
            {isCiv ? 'Act' : 'Transmit'}
            </button>
        </form>
      )}
    </div>
  );

  const renderMap = () => (
    <div className="relative p-4 pb-0">
      <button
        onClick={() => setMapCollapsed(true)}
        className={`
          absolute top-5 left-5 z-50 w-7 h-7 flex items-center justify-center text-xs font-bold border transition-all rounded
          ${isCiv
            ? 'bg-paper-bg/90 text-stone-600 border-stone-400 hover:bg-white hover:text-stone-900'
            : 'bg-black/80 text-emerald-500 border-emerald-700 hover:bg-emerald-900'}
        `}
        title="Collapse map"
      >
        {'\u25B2'}
      </button>
      {showCityMap ? <OverworldMap /> : <LocalMap onAction={(text) => executeAction(text)} />}
    </div>
  );

  return (
    <Layout>
      {/* MODAL LAYER */}
      {state.activeModal === 'PAYPHONE' && <Payphone />}
      {state.activeModal === 'BUZZER' && <Buzzer />}
      {state.activeModal === 'DRIVING' && <Driving />}
      {state.activeModal === 'DOSAGE' && <DosageControl />}
      {state.activeModal === 'WIRETAP' && <Wiretap />}
      {state.activeModal === 'LOCKPICK' && <Lockpick />}

      {/* PARANOIA VIGNETTE OVERLAY */}
      {isCiv && state.stats.paranoia > 40 && (
        <div className={state.stats.paranoia > 70 ? 'paranoia-vignette-severe' : 'paranoia-vignette'} />
      )}

      {/* Desktop: Left Sidebar Stats & Bio */}
      <div className="hidden md:flex">
        <StatsPanel />
      </div>

      {/* Mobile: Compact stats bar */}
      <MobileStatsBar className="flex md:hidden" />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative min-h-0 min-w-0 overflow-hidden">

        {/* === GAME TAB (default, always shows on desktop) === */}
        <div className={`flex-1 flex flex-col min-h-0 ${mobileView !== 'game' ? 'hidden md:flex' : 'flex'}`}>
          {/* MAP AREA — desktop only (mobile has its own tab) */}
          <div className={`shrink-0 hidden md:block ${isCiv ? '' : 'md:hidden lg:block'}`}>
            {mapCollapsed ? (
              <button
                onClick={() => setMapCollapsed(false)}
                className={`
                  w-full px-4 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] border-b transition-colors
                  ${isCiv
                    ? 'bg-stone-100 text-stone-500 border-stone-300 hover:bg-stone-200 hover:text-stone-700'
                    : 'bg-black text-emerald-700 border-emerald-900 hover:bg-emerald-950 hover:text-emerald-400'}
                `}
              >
                <span>{showCityMap ? 'City Map' : state.location.locationName}</span>
                <span>{'\u25BC'} Show Map</span>
              </button>
            ) : (
              renderMap()
            )}
          </div>

          {/* Terminal/Log View */}
          {renderLog()}

          {/* Controls */}
          {renderControls()}
        </div>

        {/* === MAP TAB — mobile only === */}
        <div className={`flex-1 md:hidden overflow-hidden ${mobileView !== 'map' ? 'hidden' : 'flex flex-col'}`}>
          <div className="flex-1 relative p-2">
            {showCityMap ? <OverworldMap /> : <LocalMap onAction={(text) => executeAction(text)} />}
          </div>
        </div>

        {/* === INFO TAB — mobile only === */}
        <div className={`flex-1 md:hidden overflow-hidden ${mobileView !== 'info' ? 'hidden' : 'flex flex-col'}`}>
          <RightPanel />
        </div>
      </main>

      {/* Desktop: Right Sidebar */}
      <div className="hidden md:flex">
        <RightPanel />
      </div>

      {/* Mobile: Bottom Tab Bar */}
      <MobileTabBar className="md:hidden" activeTab={mobileView} onTabChange={setMobileView} />
    </Layout>
  );
};
