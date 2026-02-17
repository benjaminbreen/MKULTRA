
import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { useGemini } from '../../hooks/useGemini';

export const Wiretap: React.FC = () => {
  const { state, dispatch } = useGame();
  const { generateNarrative } = useGemini();
  const [frequency, setFrequency] = useState(88.0);
  const [targetFreq, setTargetFreq] = useState(0);
  const [signalStrength, setSignalStrength] = useState(0);
  const [message, setMessage] = useState("SCANNING...");
  const [decrypted, setDecrypted] = useState(false);
  const [animTick, setAnimTick] = useState(0);

  // Initialize target
  useEffect(() => {
    setTargetFreq(90 + Math.random() * 20); // Random between 90-110
  }, []);

  // Animation loop for waveform
  useEffect(() => {
    const interval = setInterval(() => setAnimTick(t => t + 1), 80);
    return () => clearInterval(interval);
  }, []);

  // Update signal strength
  useEffect(() => {
    const diff = Math.abs(frequency - targetFreq);
    let strength = 0;
    if (diff < 2) strength = 1 - (diff / 2);
    setSignalStrength(Math.max(0, strength));
  }, [frequency, targetFreq]);

  // Handle Tuning Visuals
  useEffect(() => {
    if (signalStrength > 0.95 && !decrypted) {
      setDecrypted(true);
      handleSuccess();
    } else if (signalStrength > 0.8) {
        setMessage("SIGNAL DETECTED... TUNING...");
    } else if (signalStrength > 0.5) {
        setMessage("STATIC... FAINT SIGNAL...");
    } else {
        setMessage("SCANNING...");
    }
  }, [signalStrength, decrypted]);

  const handleSuccess = async () => {
    setMessage("SIGNAL LOCKED. DECRYPTING...");
    
    // AI Call
    const prompt = "I successfully tuned the wiretap to a secret frequency. Generate a short, fragmented, high-stakes transcript of what I hear (police chatter or CIA handler).";
    const response = await generateNarrative(prompt, state);
    
    if (response) {
        dispatch({ type: 'ADD_LOG', payload: {
            id: Date.now().toString(),
            text: `[WIRETAP] ${response.narrative}`,
            type: 'INTEL',
            timestamp: state.stats.time
        }});
        const statPayload: Record<string, number> = {
            intelGathered: state.stats.intelGathered + 5,
        };
        // Only operatives have budget to deduct
        if (state.role === 'OPERATIVE') {
            statPayload.budget = Math.max(0, state.stats.budget - 50);
        }
        dispatch({ type: 'UPDATE_STATS', payload: statPayload });
    }

    setTimeout(() => {
        dispatch({ type: 'SET_MODAL', payload: 'NONE' });
    }, 4000);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-stone-900 border-4 border-emerald-900 p-8 shadow-[0_0_50px_rgba(16,185,129,0.2)] rounded-lg">
        
        <div className="flex justify-between items-center mb-8 border-b border-emerald-900 pb-4">
            <h2 className="text-2xl font-terminal text-emerald-500 tracking-widest uppercase">Signal Intercept</h2>
            <div className="text-emerald-800 font-mono text-xs animate-pulse">RECORDING</div>
        </div>

        {/* Visualizer */}
        <div className="h-32 bg-black border border-emerald-900 mb-6 relative overflow-hidden flex items-center justify-center">
            {/* Grid */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,50,0,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(0,50,0,0.5)_1px,transparent_1px)] bg-[size:10px_10px]" />
            
            {/* Waveform */}
            <div className="flex gap-1 items-end h-full w-full px-4 opacity-80">
                {Array.from({ length: 40 }).map((_, i) => {
                    // Seeded noise based on animTick for smooth animation
                    const noise = (Math.sin(i * 7.3 + animTick * 0.4) + 1) * 10;
                    const signal = signalStrength > 0 ? (Math.sin(i * 0.5 + animTick * 0.15) * 50 * signalStrength) : 0;
                    const height = Math.max(5, noise + Math.abs(signal));
                    return (
                        <div 
                            key={i} 
                            className="flex-1 bg-emerald-500 transition-all duration-75"
                            style={{ height: `${height}%`, opacity: 0.5 + (signalStrength/2) }} 
                        />
                    );
                })}
            </div>
            
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-emerald-100 font-terminal text-lg bg-black/50 px-4 py-2">
                    {decrypted ? "ENCRYPTION BROKEN" : message}
                </div>
            </div>
        </div>

        {/* Tuner Controls */}
        <div className="space-y-6">
            <div className="relative pt-6">
                <div className="absolute top-0 left-0 right-0 flex justify-between text-xs text-emerald-600 font-terminal">
                    <span>88 MHz</span>
                    <span>100 MHz</span>
                    <span>112 MHz</span>
                </div>
                <input 
                    type="range" 
                    min="88" max="112" step="0.1"
                    value={frequency}
                    onChange={(e) => setFrequency(parseFloat(e.target.value))}
                    disabled={decrypted}
                    className="w-full h-8 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 border border-emerald-900"
                />
                <div className="text-center mt-2 text-2xl font-terminal text-emerald-400">
                    {frequency.toFixed(1)} <span className="text-sm">MHz</span>
                </div>
            </div>

            <button 
                onClick={() => dispatch({ type: 'SET_MODAL', payload: 'NONE' })}
                className="w-full py-3 border border-emerald-900 text-emerald-700 font-terminal text-xs uppercase hover:bg-emerald-900/20"
            >
                Abort Scan
            </button>
        </div>

      </div>
    </div>
  );
};
