import React from 'react';
import { useGame } from '../context/GameContext';
import { useGemini } from '../hooks/useGemini';
import { processAIResponse } from '../utils/processResponse';

export type MobileView = 'game' | 'map' | 'info';

interface MobileTabBarProps {
  className?: string;
  activeTab: MobileView;
  onTabChange: (tab: MobileView) => void;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({ className = '', activeTab, onTabChange }) => {
  const { state, dispatch } = useGame();
  const { generateNarrative, isGenerating } = useGemini();
  const isCiv = state.role === 'CIVILIAN';
  const disabled = isGenerating || !state.gameActive || !!state.activeEvent;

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

  const tabs: { id: MobileView; label: string; icon: string }[] = [
    { id: 'game', label: 'Game', icon: isCiv ? '\u270E' : '>' },
    { id: 'map', label: 'Map', icon: '\u25C9' },
    { id: 'info', label: 'Info', icon: '\u2750' },
  ];

  return (
    <div className={`shrink-0 border-t ${isCiv ? 'bg-paper-bg border-stone-300' : 'bg-black border-emerald-900'} ${className}`}>
      {/* Action buttons — only on GAME tab */}
      {activeTab === 'game' && (
        <div className={`flex gap-1 px-2 py-1.5 border-b ${isCiv ? 'border-stone-200' : 'border-emerald-900/50'}`}>
          {isCiv ? (
            <>
              <ActionBtn label="Search" onClick={() => executeAction("SEARCH for items.")} isCiv={isCiv} disabled={disabled} />
              <ActionBtn label="Observe" onClick={() => executeAction("OBSERVE surroundings.")} isCiv={isCiv} disabled={disabled} />
              <ActionBtn label="Rest" onClick={() => executeAction("REST a moment.")} isCiv={isCiv} disabled={disabled} />
              <ActionBtn label="Talk" onClick={() => executeAction(`TALK to ${state.activeNPC?.name || 'someone'}.`)} isCiv={isCiv} disabled={disabled} />
            </>
          ) : (
            <>
              <ActionBtn label="Record" onClick={() => handleOperativeAction("RECORD surveillance log of subjects.")} isCiv={isCiv} disabled={disabled} />
              <ActionBtn label="Dosage" onClick={() => handleOperativeAction("DOSAGE")} isCiv={isCiv} disabled={disabled} />
              <ActionBtn label="Wire" onClick={() => handleOperativeAction("WIRETAP")} isCiv={isCiv} disabled={disabled} />
              <ActionBtn label="Report" onClick={() => handleOperativeAction("REPORT findings to Sidney Gottlieb.")} isCiv={isCiv} disabled={disabled} />
            </>
          )}
        </div>
      )}

      {/* Tab bar */}
      <div className="flex">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              flex-1 flex flex-col items-center py-2 gap-0.5 transition-colors
              ${activeTab === tab.id
                ? (isCiv ? 'text-red-900 bg-stone-200' : 'text-emerald-300 bg-emerald-900/30')
                : (isCiv ? 'text-stone-500' : 'text-emerald-800')}
            `}
          >
            <span className="text-sm">{tab.icon}</span>
            <span className={`text-[9px] font-bold uppercase tracking-wider ${isCiv ? 'font-midcentury' : 'font-terminal'}`}>{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

const ActionBtn = ({ label, onClick, isCiv, disabled }: { label: string; onClick: () => void; isCiv: boolean; disabled: boolean }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`
      flex-1 py-1.5 text-[9px] font-bold uppercase tracking-wider border transition-all
      ${isCiv
        ? 'border-stone-300 bg-white hover:bg-stone-200 text-stone-700'
        : 'border-emerald-900 bg-emerald-900/20 hover:bg-emerald-900/50 text-emerald-500'}
      disabled:opacity-40 disabled:cursor-not-allowed
    `}
  >
    {label}
  </button>
);
