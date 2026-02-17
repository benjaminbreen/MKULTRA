
import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { useSound } from '../context/SoundContext';

export const TopBar: React.FC = () => {
  const { state, dispatch } = useGame();
  const { isMuted, toggleMute } = useSound();
  const [showAbout, setShowAbout] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const isCiv = state.role === 'CIVILIAN';

  const handleReset = () => {
      if (confirm("WARNING: This will erase all classified data and reset the simulation. Proceed?")) {
          dispatch({ type: 'RESET_GAME' });
          setTimeout(() => window.location.reload(), 50);
      }
  };

  return (
    <>
      <div className={`
        w-full h-12 flex items-center justify-between px-4 z-50 shrink-0 border-b-2
        ${isCiv 
            ? 'bg-[#e3dfd3] border-stone-400 text-stone-900 shadow-sm' 
            : 'bg-[#0a0a0a] border-emerald-900 text-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.1)]'}
      `}>
        {/* LOGO */}
        <div className="flex items-center gap-3">
            <div className={`
                font-bold tracking-tighter text-lg select-none
                ${isCiv ? 'font-typewriter text-red-900' : 'font-terminal text-emerald-500 animate-pulse'}
            `}>
                MKULTRA
            </div>
            <div className={`
                text-[10px] uppercase tracking-[0.2em] opacity-50 hidden md:block mt-1
                ${isCiv ? 'font-midcentury' : 'font-terminal'}
            `}>
                Operation Midnight Climax
            </div>
        </div>

        {/* NAVIGATION */}
        <div className="flex items-center gap-1 md:gap-4">
            <NavButton 
                label={isMuted ? "Unmute" : "Mute"} 
                icon={isMuted ? "🔇" : "🔊"} 
                onClick={toggleMute} 
                isCiv={isCiv} 
            />
            <div className={`w-[1px] h-6 ${isCiv ? 'bg-stone-400' : 'bg-emerald-900'}`} />
            <NavButton label="About" icon="?" onClick={() => setShowAbout(true)} isCiv={isCiv} />
            <NavButton label="Settings" icon="⚙" onClick={() => setShowSettings(true)} isCiv={isCiv} />
            <NavButton label="Reset" icon="↺" onClick={handleReset} isCiv={isCiv} />
        </div>
      </div>

      {/* MODALS */}
      {showAbout && <AboutModal onClose={() => setShowAbout(false)} isCiv={isCiv} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} isCiv={isCiv} />}
    </>
  );
};

const NavButton: React.FC<{label: string, icon: string, onClick: () => void, isCiv: boolean}> = ({ label, icon, onClick, isCiv }) => (
    <button 
        onClick={onClick}
        className={`
            flex items-center gap-2 px-3 py-1 rounded text-xs font-bold uppercase transition-all
            ${isCiv 
                ? 'hover:bg-stone-300 active:translate-y-[1px] font-midcentury' 
                : 'hover:bg-emerald-900/30 hover:text-emerald-300 font-terminal'}
        `}
    >
        <span>{icon}</span>
        <span className="hidden md:inline">{label}</span>
    </button>
);

const ModalWrapper: React.FC<{children: React.ReactNode, onClose: () => void, isCiv: boolean, title: string}> = ({ children, onClose, isCiv, title }) => (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <div className={`
            w-full max-w-lg p-6 relative shadow-2xl flex flex-col gap-4 border-2
            ${isCiv 
                ? 'bg-paper-bg border-stone-400 text-stone-900' 
                : 'bg-black border-emerald-500 text-emerald-500'}
        `}>
            <div className="flex justify-between items-center border-b border-current pb-2">
                <h2 className={`text-xl font-bold uppercase tracking-widest ${isCiv ? 'font-midcentury' : 'font-terminal'}`}>{title}</h2>
                <button onClick={onClose} className="hover:opacity-50 font-mono text-xl">[X]</button>
            </div>
            <div className={`max-h-[60vh] overflow-y-auto ${isCiv ? 'font-typewriter' : 'font-terminal text-sm'}`}>
                {children}
            </div>
        </div>
    </div>
);

const AboutModal: React.FC<{onClose: () => void, isCiv: boolean}> = ({ onClose, isCiv }) => (
    <ModalWrapper onClose={onClose} isCiv={isCiv} title="Restricted File">
        <p className="mb-4">
            <strong>MKULTRA</strong> was a top-secret CIA project in which the agency conducted hundreds of clandestine experiments—sometimes on unwitting U.S. citizens—to assess the potential use of LSD and other drugs for mind control, information gathering, and psychological torture.
        </p>
        <p className="mb-4">
            <strong>Operation Midnight Climax</strong> was a specific sub-project established in 1954. Safehouses were set up in San Francisco and New York City. Prostitutes on the CIA payroll were instructed to lure clients back to the safehouses, where they were surreptitiously plied with a wide range of substances, including LSD, and monitored behind one-way glass.
        </p>
        <p className="opacity-70 italic text-xs border-t border-current pt-2 mt-4">
            Disclaimer: This game is a work of historical fiction based on declassified documents. While George Hunter White and Sidney Gottlieb were real figures, the specific events portrayed here are procedurally generated.
        </p>
    </ModalWrapper>
);

const SettingsModal: React.FC<{onClose: () => void, isCiv: boolean}> = ({ onClose, isCiv }) => {
    const { volume, setVolume, isMuted, toggleMute } = useSound();
    return (
        <ModalWrapper onClose={onClose} isCiv={isCiv} title="System Config">
             <div className="space-y-6">
                <div>
                    <label className="block text-xs uppercase font-bold mb-2">Master Volume</label>
                    <input 
                        type="range" 
                        min="0" max="1" step="0.1" 
                        value={volume}
                        onChange={(e) => setVolume(parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
                
                <div className="flex items-center justify-between">
                    <span className="text-xs uppercase font-bold">Audio Output</span>
                    <button 
                        onClick={toggleMute}
                        className={`px-4 py-2 border text-xs uppercase ${isMuted ? 'bg-red-900 text-white' : 'bg-transparent'}`}
                    >
                        {isMuted ? 'Muted' : 'Active'}
                    </button>
                </div>

                <div className="opacity-50 text-xs mt-8">
                    Build Version: 0.9.5 (Alpha)<br/>
                    Engine: Gemini 1.5 Flash-Lite<br/>
                    Renderer: React + SVG
                </div>
             </div>
        </ModalWrapper>
    );
};
