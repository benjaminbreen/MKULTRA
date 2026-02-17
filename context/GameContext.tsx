
import React, { createContext, useContext, useReducer, ReactNode, useEffect } from 'react';
import { GameState, Action, LogEntry, Role, Stats } from '../types';
import { INITIAL_CIVILIAN_STATE, INITIAL_OPERATIVE_STATE, getInitialCivilianState, GENERATE_OPENING_TEXT, SAFEHOUSE_ARRIVAL_EVENT, NOTEBOOK_DISCOVERY_EVENT, DAWN_WARNING_EVENT, MORGAN_INSISTS_EVENT, SUBJECT_ESCALATION_EVENT, GOTTLIEB_CALL_EVENT, CRISIS_EVENT, OPERATIVE_DAWN_EVENT, CHOICE_EFFECTS } from '../constants';
import { resetSearchCounts } from '../utils/documentDiscovery';

const SAVE_KEY = 'mkultra_save_v1';

const GameContext = createContext<{
  state: GameState;
  dispatch: React.Dispatch<Action>;
} | undefined>(undefined);

const gameReducer = (state: GameState, action: Action): GameState => {
  switch (action.type) {
    case 'SET_ROLE':
      // Regenerate random civilian state if selecting civilian (using default bio initially)
      return action.payload === 'CIVILIAN' 
        ? getInitialCivilianState()
        : { ...INITIAL_OPERATIVE_STATE };
    case 'SET_PLAYER_BIO':
      // When setting bio, also update the initial log entry if it exists to match the new profession
      const updatedHistory = state.history.map(entry => {
          if (entry.id === 'init-1' && state.role === 'CIVILIAN') {
              return { ...entry, text: GENERATE_OPENING_TEXT(action.payload.profession) };
          }
          return entry;
      });
      return {
        ...state,
        playerBio: action.payload,
        history: updatedHistory
      };
    case 'ADD_LOG': {
      const newHistory = [...state.history, action.payload];
      // Prune ephemeral entries (AMBIENT, HALLUCINATION) to prevent unbounded growth.
      // Keep only the most recent 8 of each type.
      const isEphemeral = (t: string) => t === 'AMBIENT' || t === 'HALLUCINATION';
      if (isEphemeral(action.payload.type)) {
        const ephemeralCount = newHistory.filter(e => isEphemeral(e.type)).length;
        if (ephemeralCount > 8) {
          // Find and remove the oldest ephemeral entry
          const oldestIdx = newHistory.findIndex(e => isEphemeral(e.type));
          if (oldestIdx !== -1) newHistory.splice(oldestIdx, 1);
        }
      }
      return { ...state, history: newHistory };
    }
    case 'UPDATE_STATS': {
      const updatedStats = { ...state.stats, ...action.payload };
      const statsState: GameState = { ...state, stats: updatedStats };
      // Dawn warning event: time crosses 300 (5am) during THE_CLIMAX or ESCAPE
      if (state.role === 'CIVILIAN'
          && action.payload.time !== undefined
          && state.stats.time < 300
          && updatedStats.time >= 300
          && (state.phase === 'THE_CLIMAX' || state.phase === 'ESCAPE')
          && !state.firedEvents.includes('dawn_warning')) {
        statsState.activeEvent = DAWN_WARNING_EVENT;
        statsState.firedEvents = [...state.firedEvents, 'dawn_warning'];
        statsState.history = [...state.history, {
          id: `event-${Date.now()}-dawn`,
          text: DAWN_WARNING_EVENT.description,
          type: 'NARRATIVE',
          timestamp: updatedStats.time,
        }];
      }
      // CIVILIAN: fallback phase transition if AI hasn't triggered it
      if (state.role === 'CIVILIAN'
          && state.phase === 'THE_LURE'
          && updatedStats.time >= 30
          && !state.firedEvents.includes('lure_fallback')) {
        statsState.phase = 'TRANSITION';
        statsState.firedEvents = [...(statsState.firedEvents || state.firedEvents), 'lure_fallback'];
        statsState.activeEvent = MORGAN_INSISTS_EVENT;
        statsState.history = [...statsState.history, {
          id: `event-${Date.now()}-lure-fb`,
          text: MORGAN_INSISTS_EVENT.description,
          type: 'NARRATIVE',
          timestamp: updatedStats.time,
        }];
      }
      // Operative events — fire based on time thresholds
      if (state.role === 'OPERATIVE') {
        if (updatedStats.time >= 90 && !state.firedEvents.includes('subject_escalation')) {
          statsState.activeEvent = SUBJECT_ESCALATION_EVENT;
          statsState.firedEvents = [...(statsState.firedEvents || state.firedEvents), 'subject_escalation'];
          statsState.history = [...statsState.history, { id: `event-${Date.now()}-subesc`, text: SUBJECT_ESCALATION_EVENT.description, type: 'NARRATIVE', timestamp: updatedStats.time }];
        }
        if (updatedStats.time >= 150 && !state.firedEvents.includes('gottlieb_call')) {
          statsState.activeEvent = GOTTLIEB_CALL_EVENT;
          statsState.firedEvents = [...(statsState.firedEvents || state.firedEvents), 'gottlieb_call'];
          statsState.history = [...statsState.history, { id: `event-${Date.now()}-gottlieb`, text: GOTTLIEB_CALL_EVENT.description, type: 'NARRATIVE', timestamp: updatedStats.time }];
        }
        if (updatedStats.time >= 240 && !state.firedEvents.includes('subject_crisis')) {
          statsState.activeEvent = CRISIS_EVENT;
          statsState.firedEvents = [...(statsState.firedEvents || state.firedEvents), 'subject_crisis'];
          statsState.history = [...statsState.history, { id: `event-${Date.now()}-crisis`, text: CRISIS_EVENT.description, type: 'NARRATIVE', timestamp: updatedStats.time }];
        }
        if (updatedStats.time >= 300 && !state.firedEvents.includes('operative_dawn')) {
          statsState.activeEvent = OPERATIVE_DAWN_EVENT;
          statsState.firedEvents = [...(statsState.firedEvents || state.firedEvents), 'operative_dawn'];
          statsState.history = [...statsState.history, { id: `event-${Date.now()}-opdawn`, text: OPERATIVE_DAWN_EVENT.description, type: 'NARRATIVE', timestamp: updatedStats.time }];
        }
      }
      return statsState;
    }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'MOVE': {
      const moveState: GameState = {
          ...state,
          location: action.payload,
          viewMode: 'LOCAL',
          observedTarget: null,
          activeNPC: null
      };
      // Victory check on move: has Black Notebook + leaving the pad during ESCAPE
      if (state.role === 'CIVILIAN' && state.phase === 'ESCAPE'
          && action.payload.nodeId !== 'pad'
          && state.inventory.some(i => i.documentId === 'black_notebook')) {
        moveState.gameActive = false;
        moveState.history = [...moveState.history, {
          id: `victory-${Date.now()}`,
          text: 'VICTORY',
          type: 'VICTORY',
          timestamp: state.stats.time
        }, {
          id: `gameover-${Date.now()}`,
          text: 'GAME OVER: ESCAPED',
          type: 'GAME_OVER',
          timestamp: state.stats.time
        }];
      }
      return moveState;
    }
    case 'UPDATE_ITEM':
      return {
        ...state,
        inventory: state.inventory.map(item => 
          item.id === action.payload.id ? { ...item, ...action.payload.changes } : item
        )
      };
    case 'ADD_ITEM': {
      // Prevent duplicates based on name similarity, ID, or documentId
      if (state.inventory.some(i => i.name === action.payload.name)) return state;
      if (action.payload.documentId && state.inventory.some(i => i.documentId === action.payload.documentId)) return state;
      const addItemState: GameState = {
        ...state,
        inventory: [...state.inventory, action.payload]
      };
      // Black Notebook triggers ESCAPE phase + discovery event
      if (action.payload.documentId === 'black_notebook' && state.phase === 'THE_CLIMAX') {
        addItemState.phase = 'ESCAPE';
        addItemState.spatialHint = 'You need to get out. The front door is to the south.';
        if (!state.firedEvents.includes('notebook_found')) {
          addItemState.activeEvent = NOTEBOOK_DISCOVERY_EVENT;
          addItemState.firedEvents = [...state.firedEvents, 'notebook_found'];
          addItemState.history = [...addItemState.history, {
            id: `event-${Date.now()}-notebook`,
            text: NOTEBOOK_DISCOVERY_EVENT.description,
            type: 'NARRATIVE',
            timestamp: state.stats.time,
          }];
        }
      }
      return addItemState;
    }
    case 'VISIT_NODE':
      if (state.visitedNodes.includes(action.payload)) return state;
      return {
        ...state,
        visitedNodes: [...state.visitedNodes, action.payload]
      };
    case 'SET_MODAL':
      return { ...state, activeModal: action.payload };
    case 'SET_ACTIVE_NPC':
      return { ...state, activeNPC: action.payload, observedTarget: null }; // Clear observation when talking
    case 'SET_OBSERVED_TARGET':
      return { ...state, observedTarget: action.payload }; // NPC persists — observation is transient
    case 'GAME_OVER':
      return {
          ...state,
          gameActive: false,
          history: [...state.history, {
              id: Date.now().toString(),
              text: `GAME OVER: ${action.payload}`,
              type: 'GAME_OVER',
              timestamp: state.stats.time
          }]
      };
    case 'SET_VIEW_MODE':
      return { ...state, viewMode: action.payload };
    case 'SET_EVENT':
      return { ...state, activeEvent: action.payload };
    case 'DISMISS_EVENT': {
      const effects = action.payload?.choiceId ? CHOICE_EFFECTS[action.payload.choiceId] : undefined;
      let newState = { ...state, activeEvent: null };
      if (effects) {
        const updated = { ...state.stats };
        for (const [key, delta] of Object.entries(effects)) {
          const k = key as keyof Stats;
          if (['budget'].includes(key)) {
            updated[k] = Math.max(0, updated[k] + (delta as number));
          } else if (['time', 'intelGathered'].includes(key)) {
            updated[k] = updated[k] + (delta as number);
          } else {
            updated[k] = Math.max(0, Math.min(100, updated[k] + (delta as number)));
          }
        }
        newState.stats = updated;
      }
      return newState;
    }
    case 'SET_PHASE': {
      const phaseState: GameState = { ...state, phase: action.payload };
      // Safehouse arrival event when entering THE_CLIMAX (civilian only)
      if (action.payload === 'THE_CLIMAX' && state.role === 'CIVILIAN' && !state.firedEvents.includes('safehouse_arrival')) {
        phaseState.activeEvent = SAFEHOUSE_ARRIVAL_EVENT;
        phaseState.firedEvents = [...state.firedEvents, 'safehouse_arrival'];
        phaseState.history = [...state.history, {
          id: `event-${Date.now()}-safehouse`,
          text: SAFEHOUSE_ARRIVAL_EVENT.description,
          type: 'NARRATIVE',
          timestamp: state.stats.time,
        }];
      }
      return phaseState;
    }
    case 'SET_TRAVEL_TARGET':
      return { ...state, travelTarget: action.payload };
    case 'SET_INSPECT_ITEM':
      return { ...state, inspectItemId: action.payload };
    case 'SET_SPATIAL_HINT':
      return { ...state, spatialHint: action.payload };
    case 'UNLOCK_DOOR':
      if (state.unlockedDoors.includes(action.payload)) return state;
      return { ...state, unlockedDoors: [...state.unlockedDoors, action.payload] };
    case 'SET_PENDING_LOCKPICK':
      return { ...state, pendingLockpick: action.payload };
    case 'RESET_GAME':
      localStorage.removeItem(SAVE_KEY);
      resetSearchCounts();
      return getInitialCivilianState();
    default:
      return state;
  }
};

export const GameProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Initialize from LocalStorage or Default
  const init = (): GameState => {
      try {
          const saved = localStorage.getItem(SAVE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            // Migration: add fields for saves that predate them
            if (!parsed.spatialHint) parsed.spatialHint = '';
            if (!parsed.unlockedDoors) parsed.unlockedDoors = [];
            if (parsed.pendingLockpick === undefined) parsed.pendingLockpick = null;
            if (!parsed.firedEvents) parsed.firedEvents = [];
            return parsed;
          }
      } catch (e) {
          console.warn("Save file corrupted, resetting.");
      }
      return getInitialCivilianState();
  };

  const [state, dispatch] = useReducer(gameReducer, undefined, init);

  // Persistence Effect — strip ephemeral log entries from save
  useEffect(() => {
      const toSave = {
        ...state,
        history: state.history.filter(e => e.type !== 'AMBIENT' && e.type !== 'HALLUCINATION')
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(toSave));
  }, [state]);

  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame must be used within a GameProvider");
  return context;
};
