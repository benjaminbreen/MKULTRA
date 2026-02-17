import React, { useState, useEffect, useRef } from 'react';
import { useSound } from '../context/SoundContext';

interface TypewriterProps {
  text: string;
  speed?: number;
  onComplete?: () => void;
  className?: string;
}

export const Typewriter: React.FC<TypewriterProps> = ({
  text: rawText,
  speed = 3,
  onComplete,
  className = ""
}) => {
  const text = rawText ?? '';
  const [displayedText, setDisplayedText] = useState('');
  const lastTextRef = useRef('');
  const hasCompletedRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);
  const { playSfx } = useSound();
  const charCountRef = useRef(0);

  // Keep stable refs for callbacks so they don't trigger re-animation
  const playSfxRef = useRef(playSfx);
  playSfxRef.current = playSfx;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Click to instantly reveal all text
  const handleClick = () => {
    if (!hasCompletedRef.current) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setDisplayedText(text);
      hasCompletedRef.current = true;
      onCompleteRef.current?.();
    }
  };

  useEffect(() => {
    // If we have already animated this specific string, show it instantly
    if (lastTextRef.current === text && hasCompletedRef.current) {
        setDisplayedText(text);
        return;
    }

    // New text detected, reset state
    setDisplayedText('');
    lastTextRef.current = text;
    hasCompletedRef.current = false;
    charCountRef.current = 0;

    let currentIndex = 0;

    const animate = () => {
      if (currentIndex < text.length) {
        const char = text.charAt(currentIndex);
        setDisplayedText((prev) => prev + char);
        currentIndex++;

        // Play SFX every few characters
        charCountRef.current++;
        if (charCountRef.current % 3 === 0 && char !== ' ') {
             playSfxRef.current('TYPE');
        }

        const jitter = Math.random() * 2;
        timeoutRef.current = window.setTimeout(animate, speed + jitter);
      } else {
        hasCompletedRef.current = true;
        onCompleteRef.current?.();
      }
    };

    animate();

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [text, speed]);

  return <span className={className} onClick={handleClick} style={{ cursor: hasCompletedRef.current ? 'default' : 'pointer' }}>{displayedText}</span>;
};
