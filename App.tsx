import React, { useState } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { SoundProvider } from './context/SoundContext';
import { Splash } from './components/Splash';
import { CharacterSelect } from './components/CharacterSelect';
import { Briefing } from './components/Briefing';
import { GameInterface } from './components/GameInterface';
import { Role, PlayerBio } from './types';

type AppPhase = 'SPLASH' | 'SELECT' | 'BRIEFING' | 'GAME';

const AppContent = () => {
  const [phase, setPhase] = useState<AppPhase>('SPLASH');
  const { state, dispatch } = useGame();

  const handleRoleSelect = (role: Role, bio?: PlayerBio) => {
    dispatch({ type: 'SET_ROLE', payload: role });
    if (bio) {
      dispatch({ type: 'SET_PLAYER_BIO', payload: bio });
    }
    setPhase('BRIEFING');
  };

  switch (phase) {
    case 'SPLASH':
      return <Splash onEnter={() => setPhase('SELECT')} />;
    
    case 'SELECT':
      return <CharacterSelect onSelect={handleRoleSelect} />;
    
    case 'BRIEFING':
      return <Briefing role={state.role} onBegin={() => setPhase('GAME')} />;
    
    case 'GAME':
      return <GameInterface />;
      
    default:
      return null;
  }
};

function App() {
  return (
    <GameProvider>
      <SoundProvider>
        <AppContent />
      </SoundProvider>
    </GameProvider>
  );
}

export default App;
