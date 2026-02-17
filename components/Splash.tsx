import React, { useEffect, useState } from 'react';

interface SplashProps {
  onEnter: () => void;
}

export const Splash: React.FC<SplashProps> = ({ onEnter }) => {
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowButton(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="w-full h-screen bg-black flex flex-col items-center justify-center overflow-hidden relative text-white">
      {/* Background Effects */}
      <div className="scanlines pointer-events-none z-10 opacity-30" />
      <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_20%,#000_100%)] z-10" />

      {/* Content */}
      <div className="z-20 text-center space-y-8 p-6 max-w-2xl">
        <div className="space-y-2">
          <div className="text-emerald-500 font-terminal text-xs tracking-[0.5em] animate-pulse">
            TOP SECRET // CLEARANCE LEVEL 5
          </div>
          <h1 className="text-6xl md:text-9xl font-typewriter font-bold tracking-tighter text-white mix-blend-difference crt-flicker">
            MKULTRA
          </h1>
          <div className="text-2xl md:text-3xl font-midcentury font-light text-stone-400 tracking-widest uppercase border-t border-stone-800 pt-4 mt-4">
            Midnight Climax
          </div>
        </div>

        <div className="font-terminal text-emerald-800 text-xs md:text-sm max-w-md mx-auto leading-relaxed opacity-70">
          SUBPROJECT 68. DATE: SEP 1954. LOCATION: SAN FRANCISCO.
       
        </div>

        <div className={`transition-opacity duration-1000 ${showButton ? 'opacity-100' : 'opacity-0'}`}>
          <button 
            onClick={onEnter}
            className="group relative px-8 py-3 bg-transparent border border-emerald-900 hover:border-emerald-500 text-emerald-500 hover:text-emerald-400 font-terminal uppercase tracking-widest transition-all hover:shadow-[0_0_10px_rgba(16,185,129,0.3)]"
          >
            <span className="absolute inset-0 w-full h-full bg-emerald-900/10 scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
            Initialize
          </button>
        </div>
      </div>
    </div>
  );
};
