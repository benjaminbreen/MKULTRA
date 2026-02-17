import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useGemini } from '../../hooks/useGemini';

export const Payphone: React.FC = () => {
  const { state, dispatch } = useGame();
  const { generateNarrative } = useGemini();
  const [dialedNumber, setDialedNumber] = useState('');
  const [isDialing, setIsDialing] = useState(false);
  const [status, setStatus] = useState('DIAL TONE...');
  const closeTimerRef = useRef<number | null>(null);

  // Clear any pending close timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const handleDigit = (digit: string) => {
    if (isDialing) return;
    setIsDialing(true);
    
    // Simulate rotary return time
    setTimeout(() => {
      setDialedNumber(prev => prev + digit);
      setIsDialing(false);
    }, 400); // Fast dial for gameplay feel
  };

  const handleCall = async () => {
    setStatus('RINGING...');
    
    let narrative = "";
    
    // Check matchbook clue
    if (dialedNumber === '5550923') {
        narrative = "The line clicks open. A woman's voice, jagged and smoke-filled. 'We told you not to call here unless the walls started melting. Are they melting yet, honey?'";
    } else if (dialedNumber === '911' || dialedNumber === '0') {
        narrative = "The operator connects you... but the voice on the other end is your own, screaming.";
    } else {
        narrative = "Dead air. Just the hollow hum of the connection, like the ocean caught in a shell.";
    }

    dispatch({ type: 'ADD_LOG', payload: {
        id: Date.now().toString(),
        text: `[PAYPHONE] Dialed ${dialedNumber}. ${narrative}`,
        type: 'DIALOGUE',
        timestamp: state.stats.time
    }});

    // AI Follow up context
    dispatch({ type: 'SET_LOADING', payload: true });
    const response = await generateNarrative(`I called ${dialedNumber} on a payphone. Result: ${narrative}. What happens next?`, state);
    if (response?.narrative) {
         dispatch({ type: 'ADD_LOG', payload: {
            id: Date.now().toString() + 'ai',
            text: response.narrative,
            type: 'NARRATIVE',
            timestamp: state.stats.time + 1
        }});
    }
    dispatch({ type: 'SET_LOADING', payload: false });

    // Close modal after a moment
    closeTimerRef.current = window.setTimeout(() => {
        dispatch({ type: 'SET_MODAL', payload: 'NONE' });
    }, 3000);
  };

  const handleHangup = () => {
      if (closeTimerRef.current) { clearTimeout(closeTimerRef.current); closeTimerRef.current = null; }
      dispatch({ type: 'SET_MODAL', payload: 'NONE' });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md">
      <div className="w-full max-w-md bg-stone-800 p-8 rounded-xl border-4 border-stone-600 shadow-2xl relative">
        
        {/* Header */}
        <div className="text-center mb-8">
            <h2 className="text-2xl font-midcentury text-stone-300 tracking-widest uppercase">Public Telephone</h2>
            <div className="text-red-500 font-typewriter mt-2 animate-pulse">{status}</div>
            <div className="text-4xl font-mono text-white mt-4 h-12 tracking-[0.5em]">{dialedNumber}</div>
        </div>

        {/* Rotary Dial Visualization (CSS/SVG) */}
        <div className="relative w-64 h-64 mx-auto mb-8 bg-black rounded-full border-4 border-stone-500 shadow-inner flex items-center justify-center">
            {/* Center Label */}
            <div className="absolute inset-0 m-auto w-24 h-24 bg-white rounded-full flex items-center justify-center z-10 border-2 border-stone-300">
                <div className="text-center text-[10px] font-bold text-black leading-tight">
                    BELL SYSTEM<br/>
                    WAIT FOR<br/>DIAL TONE
                </div>
            </div>

            {/* Digits */}
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num, i) => {
                const angle = (i * 30) - 120; // Positioning
                const rad = angle * (Math.PI / 180);
                const x = 50 + 38 * Math.cos(rad);
                const y = 50 + 38 * Math.sin(rad);
                
                return (
                    <button
                        key={num}
                        onClick={() => handleDigit(num.toString())}
                        disabled={isDialing || status !== 'DIAL TONE...'}
                        className={`
                            absolute w-10 h-10 rounded-full bg-transparent border-2 border-stone-300 text-stone-200 font-bold text-lg
                            hover:bg-white hover:text-black transition-colors z-20
                            flex items-center justify-center
                        `}
                        style={{
                            left: `${x}%`,
                            top: `${y}%`,
                            transform: 'translate(-50%, -50%)'
                        }}
                    >
                        {num}
                    </button>
                );
            })}
        </div>

        {/* Controls */}
        <div className="flex gap-4">
            <button 
                onClick={handleHangup}
                className="flex-1 py-3 bg-stone-700 hover:bg-stone-600 text-stone-300 font-bold uppercase rounded"
            >
                Hang Up
            </button>
            <button 
                onClick={handleCall}
                disabled={dialedNumber.length < 3}
                className="flex-1 py-3 bg-red-900 hover:bg-red-800 text-white font-bold uppercase rounded disabled:opacity-50"
            >
                Connect
            </button>
        </div>

      </div>
    </div>
  );
};
