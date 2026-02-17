
import { AIResponse, GameState, Action, Stats } from '../types';

/**
 * Shared AI response processor. Both GameInterface and StatsPanel
 * call this after receiving a response from generateNarrative,
 * ensuring gameOver, phaseChange, and time fallback are never dropped.
 */
export const processAIResponse = (
  response: AIResponse,
  state: GameState,
  dispatch: React.Dispatch<Action>
) => {
  // Phase changes first (may affect downstream checks)
  if (response.phaseChange) dispatch({ type: 'SET_PHASE', payload: response.phaseChange });

  // NPC updates
  if (response.activeNPC !== undefined) dispatch({ type: 'SET_ACTIVE_NPC', payload: response.activeNPC });

  // New items
  if (response.newItems?.length) response.newItems.forEach(i => dispatch({ type: 'ADD_ITEM', payload: i }));

  // --- Stat clamping & updates ---
  // The AI returns ABSOLUTE stat values. Two guards:
  // 1. Per-turn delta cap: no stat can swing more than MAX_DELTA per response (prevents one-shot kills)
  // 2. Range clamp: 0-100 (except time/budget/intelGathered which are unbounded)
  const MAX_DELTA = 20;
  const UNCAPPED_KEYS = ['time', 'budget', 'intelGathered'];
  const clamped: Partial<Stats> = {};
  if (response.statUpdates) {
    for (const [key, val] of Object.entries(response.statUpdates)) {
      const k = key as keyof Stats;
      const raw = val as number;
      if (UNCAPPED_KEYS.includes(key)) {
        clamped[k] = raw;
      } else {
        // Limit how far the AI can move a stat in one turn
        const current = state.stats[k];
        const delta = raw - current;
        const cappedVal = Math.abs(delta) > MAX_DELTA
          ? current + Math.sign(delta) * MAX_DELTA
          : raw;
        clamped[k] = Math.max(0, Math.min(100, cappedVal));
      }
    }
  }

  // Advance time by 5 minutes if the AI didn't set it explicitly
  if (!response.statUpdates?.time) {
    clamped.time = state.stats.time + 5;
  }

  // Operative: passive budget drain per action (safehouse overhead, confederate pay, supplies)
  // Merged into the same stat update to avoid multiple dispatches triggering events twice
  if (state.role === 'OPERATIVE' && !response.statUpdates?.budget) {
    const overhead = 25 + Math.floor(Math.random() * 50); // $25-75 per action
    clamped.budget = Math.max(0, state.stats.budget - overhead);
  }

  // Single consolidated stat dispatch — triggers operative event checks exactly once
  dispatch({ type: 'UPDATE_STATS', payload: clamped });

  const currentTime = clamped.time ?? state.stats.time;

  // Narrative log
  dispatch({
    type: 'ADD_LOG',
    payload: {
      id: (Date.now() + 1).toString(),
      text: response.narrative || 'You take a moment to gather yourself.',
      type: 'NARRATIVE',
      timestamp: currentTime
    }
  });

  // AI-driven game over (from Gemini response)
  if (response.gameOver) {
    dispatch({ type: 'GAME_OVER', payload: response.gameOverReason || "UNKNOWN" });
    return; // Don't run additional checks after explicit game over
  }

  // Operative: passive suspicion creep per action (neighbors noticing activity)
  if (state.role === 'OPERATIVE') {
    const suspicionCreep = 1 + Math.floor(Math.random() * 2); // 1-2 per action
    clamped.suspicion = Math.min(100, (clamped.suspicion ?? state.stats.suspicion) + suspicionCreep);
  }

  // Compute final stats for death/win/loss checks
  const newStats: Stats = { ...state.stats, ...clamped };

  // Willpower-zero death spiral: passive paranoia/trippiness drain each turn
  if (state.role === 'CIVILIAN' && newStats.willpower <= 0) {
    newStats.paranoia = Math.min(100, newStats.paranoia + 3);
    newStats.trippiness = Math.min(100, newStats.trippiness + 3);
    dispatch({ type: 'UPDATE_STATS', payload: {
      paranoia: newStats.paranoia,
      trippiness: newStats.trippiness
    }});
  }

  // --- Post-update death checks (civilian only) ---
  if (state.role === 'CIVILIAN') {
    // Stamina death
    if (newStats.stamina <= 0) {
      dispatch({ type: 'GAME_OVER', payload: 'EXHAUSTION — You collapse. The last thing you see is the ceiling spinning.' });
      return;
    }

    // Paranoia death
    if (newStats.paranoia >= 100) {
      dispatch({ type: 'GAME_OVER', payload: 'PSYCHOTIC BREAK — You forget your name. You forget how to breathe.' });
      return;
    }

    // Trippiness death
    if (newStats.trippiness >= 100) {
      dispatch({ type: 'GAME_OVER', payload: 'OVERDOSE — The world dissolves into screaming color.' });
      return;
    }

    // Dawn deadline — game over at time >= 420 (7am)
    if (newStats.time >= 420) {
      dispatch({ type: 'GAME_OVER', payload: 'DAWN — Morning light floods the streets. A beat cop finds you wandering, incoherent. You are taken to SF General. The notebook, if you had it, is confiscated.' });
      return;
    }

    // Willpower at 0 warning (one-time)
    if (state.stats.willpower > 0 && (clamped.willpower ?? state.stats.willpower) <= 0) {
      dispatch({ type: 'ADD_LOG', payload: {
        id: `will-zero-${Date.now()}`, type: 'SYSTEM', timestamp: currentTime,
        text: 'Your willpower is gone. You can no longer Focus. The hallucinations are all there is now.'
      }});
    }

    // Victory check handled canonically in GameContext.tsx MOVE reducer
    // (fires when player leaves pad with Black Notebook during ESCAPE phase)
  }

  // --- Operative win/loss checks ---
  if (state.role === 'OPERATIVE') {
    // WIN: intel >= 40 AND dawn has passed (time >= 300)
    if (newStats.intelGathered >= 40 && newStats.time >= 300) {
      dispatch({ type: 'ADD_LOG', payload: {
        id: `op-victory-${Date.now()}`, type: 'VICTORY', timestamp: currentTime,
        text: 'OPERATION SUCCESSFUL'
      }});
      dispatch({ type: 'GAME_OVER', payload: 'OPERATION COMPLETE — Sufficient intel gathered. Gottlieb will be pleased.' });
      return;
    }

    // LOSS: suspicion >= 80 — SFPD raid
    if (newStats.suspicion >= 80) {
      dispatch({ type: 'GAME_OVER', payload: 'SFPD RAID — San Francisco police have raided the safehouse. Your FBN cover is blown. Gottlieb disavows all knowledge.' });
      return;
    }

    // LOSS: budget <= 0 — funding terminated
    if (newStats.budget <= 0) {
      dispatch({ type: 'GAME_OVER', payload: 'FUNDING TERMINATED — You\'ve burned through the black budget. Gottlieb pulls the plug. Operation Midnight Climax is shuttered.' });
      return;
    }

    // LOSS: dawn + insufficient intel
    if (newStats.time >= 420 && newStats.intelGathered < 40) {
      dispatch({ type: 'GAME_OVER', payload: 'INSUFFICIENT INTEL — Dawn comes with nothing to show Gottlieb. The operation is deemed a failure. Your contract is not renewed.' });
      return;
    }
  }
};
