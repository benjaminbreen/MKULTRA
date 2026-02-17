import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useGame } from './GameContext';

interface SoundContextType {
  isMuted: boolean;
  toggleMute: () => void;
  playSfx: (type: 'CLICK' | 'TYPE' | 'ERROR' | 'SUCCESS') => void;
  volume: number;
  setVolume: (v: number) => void;
}

const SoundContext = createContext<SoundContextType | undefined>(undefined);

// Using Google Actions Sound Library for reliable, free-to-use hosting
const AMBIENCE_MAP: Record<string, string> = {
  vesuvio: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg',
  black_cat: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg', // Reuse bar
  city_lights: 'https://actions.google.com/sounds/v1/office/turning_pages.ogg', // Quiet/Books
  pad: 'https://actions.google.com/sounds/v1/science_fiction/humming_ship_engine.ogg', // Eerie Drone
  taxi: 'https://actions.google.com/sounds/v1/ambiences/rain_heavy_loud.ogg',
  telegraph: 'https://actions.google.com/sounds/v1/weather/wind_strong.ogg',
  default: 'https://actions.google.com/sounds/v1/ambiences/rain_heavy_loud.ogg'
};

const SFX_MAP = {
  CLICK: 'https://actions.google.com/sounds/v1/foley/cassette_tape_button.ogg',
  TYPE: 'https://actions.google.com/sounds/v1/office/typewriter_key_press.ogg',
  ERROR: 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg',
  SUCCESS: 'https://actions.google.com/sounds/v1/cartoon/cartoon_boing.ogg' // Placeholder for "Clue Found" stinger
};

export const SoundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useGame();
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.5);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentUrlRef = useRef<string | null>(null);
  const sfxPoolRef = useRef<Record<string, HTMLAudioElement[]>>({});
  const fadeIntervalsRef = useRef<number[]>([]);

  // Initialize Audio Object + Preload SFX Pool
  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.loop = true;

    // Preload SFX: create 3 clones per sound for overlapping playback
    const pool: Record<string, HTMLAudioElement[]> = {};
    for (const [key, url] of Object.entries(SFX_MAP)) {
      pool[key] = Array.from({ length: 3 }, () => {
        const a = new Audio(url);
        a.preload = 'auto';
        return a;
      });
    }
    sfxPoolRef.current = pool;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Handle Mute/Volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [isMuted, volume]);

  // Handle Ambience Change
  useEffect(() => {
    if (!state.gameActive) return;

    const nodeId = state.location.nodeId || 'default';
    const targetUrl = AMBIENCE_MAP[nodeId] || AMBIENCE_MAP['default'];

    if (currentUrlRef.current !== targetUrl && audioRef.current) {
      // Clear any existing fade intervals before starting new ones
      fadeIntervalsRef.current.forEach(id => clearInterval(id));
      fadeIntervalsRef.current = [];

      // Simple cross-fade simulation
      const fadeOut = window.setInterval(() => {
        if (!audioRef.current) { clearInterval(fadeOut); return; }

        if (audioRef.current.volume > 0.05) {
          audioRef.current.volume = Math.max(0, audioRef.current.volume - 0.05);
        } else {
          clearInterval(fadeOut);
          fadeIntervalsRef.current = fadeIntervalsRef.current.filter(id => id !== fadeOut);
          // Switch track
          audioRef.current.src = targetUrl;
          currentUrlRef.current = targetUrl;
          audioRef.current.play().catch(e => console.warn("Audio play failed (user interaction needed)", e));

          // Fade In
          const targetVol = isMuted ? 0 : volume;
          const fadeIn = window.setInterval(() => {
            if (!audioRef.current) { clearInterval(fadeIn); return; }
            if (audioRef.current.volume < targetVol) {
              audioRef.current.volume = Math.min(targetVol, audioRef.current.volume + 0.05);
            } else {
              clearInterval(fadeIn);
              fadeIntervalsRef.current = fadeIntervalsRef.current.filter(id => id !== fadeIn);
            }
          }, 50);
          fadeIntervalsRef.current.push(fadeIn);
        }
      }, 50);
      fadeIntervalsRef.current.push(fadeOut);
    }

    return () => {
      fadeIntervalsRef.current.forEach(id => clearInterval(id));
      fadeIntervalsRef.current = [];
    };
  }, [state.location.nodeId, state.gameActive, isMuted, volume]);

  const toggleMute = () => setIsMuted(prev => !prev);

  const playSfx = (type: keyof typeof SFX_MAP) => {
    if (isMuted) return;
    const pool = sfxPoolRef.current[type];
    if (!pool) return;
    // Find a clone that isn't currently playing, or reuse the first
    const sfx = pool.find(a => a.paused || a.ended) || pool[0];
    sfx.volume = volume;
    sfx.currentTime = 0;
    sfx.play().catch(() => {});
  };

  return (
    <SoundContext.Provider value={{ isMuted, toggleMute, playSfx, volume, setVolume }}>
      {children}
    </SoundContext.Provider>
  );
};

export const useSound = () => {
  const context = useContext(SoundContext);
  if (!context) throw new Error("useSound must be used within SoundProvider");
  return context;
};
