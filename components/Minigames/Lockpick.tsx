
import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useSound } from '../../context/SoundContext';

export const Lockpick: React.FC = () => {
  const { dispatch, state } = useGame();
  const { playSfx } = useSound();

  const [pins, setPins] = useState([false, false, false, false]);
  const [currentPin, setCurrentPin] = useState(0);
  const [pickPos, setPickPos] = useState(0);
  const [direction, setDirection] = useState(1);
  const [message, setMessage] = useState("Secure the pins...");

  // Animation Loop for Pick
  useEffect(() => {
    const interval = setInterval(() => {
        setPickPos(prev => {
            let next = prev + (direction * 3);
            if (next >= 100) {
                setDirection(-1);
                return 100;
            }
            if (next <= 0) {
                setDirection(1);
                return 0;
            }
            return next;
        });
    }, 16);
    return () => clearInterval(interval);
  }, [direction]);

  const handleAttempt = () => {
    if (pickPos > 65 && pickPos < 95) {
        playSfx('CLICK');
        const newPins = [...pins];
        newPins[currentPin] = true;
        setPins(newPins);

        if (currentPin === pins.length - 1) {
            handleSuccess();
        } else {
            setCurrentPin(p => p + 1);
        }
    } else {
        playSfx('ERROR');
        setMessage("Slipped!");
    }
  };

  const handleSuccess = () => {
      setMessage("UNLOCKED");
      setTimeout(() => {
          // Unlock the door that triggered this minigame
          if (state.pendingLockpick) {
            const { nodeId, x, y } = state.pendingLockpick;
            dispatch({ type: 'UNLOCK_DOOR', payload: `${nodeId}:${x}:${y}` });
            dispatch({ type: 'SET_PENDING_LOCKPICK', payload: null });
          }
          dispatch({ type: 'SET_MODAL', payload: 'NONE' });
          dispatch({ type: 'ADD_LOG', payload: {
              id: Date.now().toString(),
              text: "The lock clicks open. The mechanism surrenders with a satisfying clunk.",
              type: 'SYSTEM',
              timestamp: state.stats.time
          }});
      }, 1000);
  };

  const handleCancel = () => {
    dispatch({ type: 'SET_PENDING_LOCKPICK', payload: null });
    dispatch({ type: 'SET_MODAL', payload: 'NONE' });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-[#2a2a2a] p-8 rounded-lg border-4 border-[#1a1a1a] shadow-2xl">
        <h2 className="text-center font-midcentury text-stone-200 text-xl mb-6 uppercase tracking-widest">{message}</h2>

        <div className="flex justify-center gap-4 h-48 mb-6 bg-[#111] p-4 rounded-inner border border-stone-600 relative">
            {/* Lock Core Line */}
            <div className="absolute top-[60%] left-0 right-0 h-1 bg-stone-500 z-10" />

            {pins.map((isSet, idx) => (
                <div key={idx} className="w-8 h-full relative flex flex-col justify-end">
                    <div
                        className={`w-full bg-yellow-600 rounded-b-sm border-x border-b border-yellow-800 transition-all duration-100
                            ${isSet ? 'h-[40%]' : 'h-[60%]'}
                            ${idx === currentPin ? 'bg-yellow-400' : ''}
                        `}
                        style={{
                            height: idx === currentPin ? `${pickPos}%` : (isSet ? '40%' : '100%'),
                            marginBottom: idx === currentPin ? 0 : (isSet ? '60%' : '0%')
                        }}
                    >
                         <div className="w-2 mx-auto h-full border-l border-r border-black/20" />
                    </div>
                </div>
            ))}
        </div>

        <button
            onClick={handleAttempt}
            className="w-full py-4 bg-stone-300 hover:bg-white text-stone-900 font-bold uppercase tracking-widest text-lg shadow-lg active:translate-y-1"
        >
            PICK
        </button>

        <button
            onClick={handleCancel}
            className="w-full mt-4 py-2 text-stone-500 hover:text-stone-300 text-xs uppercase"
        >
            Cancel
        </button>
      </div>
    </div>
  );
};
