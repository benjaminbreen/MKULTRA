
import React from 'react';

interface PixelSpriteProps {
  seed: number;
  type: 'PLAYER' | 'NPC';
  className?: string;
  isPlayer?: boolean;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({ seed, type, className = "", isPlayer }) => {
  // Deterministic generator helpers
  const getVal = (mod: number, offset = 0) => (seed + offset) % mod;
  
  // Colors (Noir/Muted 50s Palette)
  const clothesColors = ['#4a4036', '#2c3e50', '#8b4513', '#556b2f', '#708090', '#2f4f4f'];
  const skinColors = ['#ffdbac', '#f1c27d', '#e0ac69', '#8d5524', '#c68642'];
  const hairColors = ['#000000', '#4a3b2a', '#b55239', '#e6cea8', '#808080'];
  
  const coatColor = isPlayer ? '#10b981' : clothesColors[getVal(clothesColors.length)];
  const pantsColor = isPlayer ? '#064e3b' : clothesColors[getVal(clothesColors.length, 1)];
  const skinColor = skinColors[getVal(skinColors.length, 2)];
  const hairColor = hairColors[getVal(hairColors.length, 3)];

  const isFemale = getVal(10) > 5;
  const hairStyle = getVal(3);

  return (
    <svg viewBox="0 0 16 24" className={className} preserveAspectRatio="xMidYMid meet">
      <defs>
        <filter id="pixelate" x="0" y="0">
          <feFlood x="2" y="2" height="1" width="1"/>
          <feComposite width="2" height="2"/>
          <feTile result="a"/>
          <feComposite in="SourceGraphic" in2="a" operator="in"/>
          <feMorphology operator="dilate" radius="0.2"/>
        </filter>
        <filter id="shadow">
          <feDropShadow dx="0" dy="1" stdDeviation="0.5" floodOpacity="0.5" />
        </filter>
      </defs>

      <g transform="translate(0, -2)"> {/* Adjust center point */}
        {/* Shadow */}
        <ellipse cx="8" cy="23" rx="6" ry="2" fill="rgba(0,0,0,0.4)" />

        {/* Body Group with Sway Animation */}
        <g className="animate-sway origin-bottom">
            {/* Legs */}
            <rect x="4" y="14" width="3" height="8" fill={pantsColor} />
            <rect x="9" y="14" width="3" height="8" fill={pantsColor} />
            
            {/* Torso/Coat */}
            <path d="M3,8 L13,8 L13,16 L3,16 Z" fill={coatColor} />
            {/* Coat Collar detail */}
            <path d="M6,8 L8,12 L10,8" fill="rgba(0,0,0,0.2)" />

            {/* Arms */}
            <rect x="1" y="8" width="2" height="7" fill={coatColor} rx="1" />
            <rect x="13" y="8" width="2" height="7" fill={coatColor} rx="1" />
            <rect x="1" y="14" width="2" height="2" fill={skinColor} />
            <rect x="13" y="14" width="2" height="2" fill={skinColor} />

            {/* Head */}
            <rect x="5" y="2" width="6" height="6" fill={skinColor} />
            
            {/* Hair */}
            {hairStyle === 0 && <path d="M4,1 L12,1 L12,4 L4,4 Z" fill={hairColor} />} {/* Short */}
            {hairStyle === 1 && <path d="M4,1 L12,1 L12,5 L11,5 L11,2 L5,2 L5,5 L4,5 Z" fill={hairColor} />} {/* Parted */}
            {hairStyle === 2 && <path d="M3,1 L13,1 L13,6 L12,8 L4,8 L3,6 Z" fill={hairColor} />} {/* Long/Hat */}

            {/* Eyes */}
            <rect x="6" y="4" width="1" height="1" fill="#000" opacity="0.6" className="animate-pulse" />
            <rect x="9" y="4" width="1" height="1" fill="#000" opacity="0.6" className="animate-pulse" />
            
            {/* Cigarette Smoke (occasional) */}
            {!isPlayer && getVal(10) > 7 && (
                <circle cx="10" cy="8" r="1" fill="#ccc" className="animate-float opacity-50" />
            )}
        </g>
      </g>
    </svg>
  );
};
