import React from 'react';
import { useGame } from '../context/GameContext';
import { TopBar } from './TopBar';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { state } = useGame();
  const isCivilian = state.role === 'CIVILIAN';
  const trip = state.stats.trippiness || 0;

  // Calculate trippiness classes
  let tripClass = '';
  if (isCivilian) {
    if (trip > 80) tripClass = 'trip-high';
    else if (trip > 50) tripClass = 'trip-med';
    else if (trip > 20) tripClass = 'trip-low';
  }

  return (
    <div className={`
      relative w-full h-screen h-[100dvh] flex flex-col overflow-hidden transition-colors duration-1000
      ${isCivilian ? 'bg-paper-bg text-paper-ink' : 'bg-crt-bg text-crt-text'}
      ${tripClass}
    `}>
      {/* Visual Overlays */}
      {isCivilian ? (
        <>
          <div className="paper-grain absolute inset-0 pointer-events-none z-10" />
          {/* Trip Overlay Layers */}
          {trip > 50 && <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-blue-500/10 mix-blend-overlay z-20 pointer-events-none animate-pulse" />}
          {trip > 80 && <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/psychedelic.png')] opacity-10 mix-blend-difference pointer-events-none z-20" />}
        </>
      ) : (
        <>
          <div className="scanlines pointer-events-none z-10" />
          <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_60%,#000_100%)] pointer-events-none z-20" />
        </>
      )}

      {/* Top Navigation Bar */}
      <TopBar />

      {/* Main Content Wrapper - z-30 ensures it's above grain/scanlines */}
      <div className="relative z-30 flex flex-col md:flex-row w-full h-full min-h-0">
        {children}
      </div>
    </div>
  );
};
