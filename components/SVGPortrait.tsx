import React, { useId } from 'react';
import { VisualFeatures } from '../types';

interface SVGPortraitProps {
  features: VisualFeatures;
  className?: string;
  tripLevel?: number; // 0-100, drives Louis Wain progression
}

export const SVGPortrait: React.FC<SVGPortraitProps> = ({ features, className = "", tripLevel = 0 }) => {
  const isFemale = features.gender === 'Female';
  const uid = useId().replace(/:/g, '');
  const trip = Math.max(0, Math.min(100, tripLevel));

  // --- COLORS: Grayscale base, color bleeds in with trip ---
  const skinBase = features.skinShade || '#f4f1ea';
  const hairBase = features.hairShade || '#2a2a2a';

  // Trip color progression: grayscale → warm tints → saturated → psychedelic
  const getTripSkin = (): string => {
    if (trip < 25) return skinBase;
    if (trip < 50) return lerpColor(skinBase, '#f0e0d0', (trip - 25) / 25); // warm flush
    if (trip < 75) return lerpColor('#f0e0d0', '#e8c0f0', (trip - 50) / 25); // lavender
    return lerpColor('#e8c0f0', '#ff90c0', (trip - 75) / 25); // hot pink
  };

  const getTripHair = (): string => {
    if (trip < 30) return hairBase;
    if (trip < 60) return lerpColor(hairBase, '#4a2060', (trip - 30) / 30); // deep purple
    if (trip < 85) return lerpColor('#4a2060', '#ff4500', (trip - 60) / 25); // orange fire
    return lerpColor('#ff4500', '#00ff88', (trip - 85) / 15); // electric green
  };

  const getTripStroke = (): string => {
    if (trip < 40) return 'currentColor';
    if (trip < 70) return lerpColor('#2a2a2a', '#600080', (trip - 40) / 30); // purple ink
    return lerpColor('#600080', '#ff00ff', (trip - 70) / 30); // magenta
  };

  const skinColor = getTripSkin();
  const hairColor = getTripHair();
  const strokeColor = getTripStroke();

  // Trip-reactive pupil size: 2-3 normal, up to 6 at max trip
  const pupilRadius = trip < 20 ? 2.5 : 2.5 + (trip - 20) * 0.045;

  // Trip-reactive displacement/wobble
  const displacementScale = trip < 15 ? 2 : 2 + (trip - 15) * 0.08;

  // --- PATH GENERATORS ---

  const getFaceShape = () => {
    if (isFemale) {
      switch (features.faceShape) {
        case 'oval': return "M30,30 Q50,15 70,30 Q85,50 80,75 Q50,105 20,75 Q15,50 30,30";
        case 'square': return "M28,30 L72,30 L75,70 Q75,90 50,95 Q25,90 25,70 L28,30";
        case 'angular': return "M28,30 L72,30 L78,50 L70,85 L50,100 L30,85 L22,50 L28,30";
        case 'round': return "M25,40 Q50,10 75,40 Q88,70 75,90 Q50,105 25,90 Q12,70 25,40";
        case 'long': return "M30,25 Q50,15 70,25 Q80,50 80,85 Q50,110 20,85 Q20,50 30,25";
        default: return "M30,30 Q50,15 70,30 Q85,50 80,80 Q50,110 20,80 Q15,50 30,30";
      }
    } else {
      switch (features.faceShape) {
        case 'oval': return "M30,30 Q50,15 70,30 Q85,50 80,80 Q50,110 20,80 Q15,50 30,30";
        case 'square': return "M25,30 L75,30 L80,75 Q80,95 50,100 Q20,95 20,75 L25,30";
        case 'angular': return "M28,25 L72,25 L82,45 L75,90 L50,105 L25,90 L18,45 L28,25";
        case 'round': return "M25,40 Q50,10 75,40 Q90,70 75,95 Q50,110 25,95 Q10,70 25,40";
        case 'long': return "M30,25 Q50,15 70,25 Q80,50 80,90 Q50,115 20,90 Q20,50 30,25";
        default: return "M30,30 Q50,15 70,30 Q85,50 80,80 Q50,110 20,80 Q15,50 30,30";
      }
    }
  };

  const getNeck = () => {
    if (isFemale) {
      return (
        <>
          <path d="M40,90 Q38,105 35,120 M60,90 Q62,105 65,120" stroke={strokeColor} strokeWidth="1.5" fill="none" />
          <path d="M38,105 Q50,112 62,105" stroke={strokeColor} strokeWidth="0.5" fill="none" opacity="0.3" />
        </>
      );
    }
    return (
      <>
        <path d="M35,95 L32,120 M65,95 L68,120" stroke={strokeColor} strokeWidth="1.5" fill="none" />
        <path d="M32,110 Q50,125 68,110" stroke={strokeColor} strokeWidth="1" fill="none" opacity="0.5" />
      </>
    );
  };

  // --- COLLAR / CLOTHING ---
  const getCollar = () => {
    const collar = features.collar || 'open';
    // Collar color darkens slightly from skin
    const collarFill = trip < 40 ? '#d8d0c4' : lerpColor('#d8d0c4', '#a040ff', (trip - 40) / 60);
    const collarStroke = strokeColor;

    switch (collar) {
      case 'button_up':
        return (
          <g>
            <path d="M30,108 L30,120 L70,120 L70,108 Q60,115 50,108 Q40,115 30,108" fill={collarFill} stroke={collarStroke} strokeWidth="1" />
            <path d="M44,108 L44,115 Q44,118 50,118 Q56,118 56,115 L56,108" fill="none" stroke={collarStroke} strokeWidth="0.8" />
            <circle cx="50" cy="114" r="1" fill={collarStroke} opacity="0.5" />
          </g>
        );
      case 'turtleneck':
        return (
          <g>
            <path d="M35,100 L35,120 L65,120 L65,100 Q55,108 50,105 Q45,108 35,100" fill={collarFill} stroke={collarStroke} strokeWidth="1" />
            <path d="M36,104 Q50,112 64,104" fill="none" stroke={collarStroke} strokeWidth="0.5" opacity="0.4" />
            <path d="M36,107 Q50,114 64,107" fill="none" stroke={collarStroke} strokeWidth="0.5" opacity="0.3" />
          </g>
        );
      case 'vneck':
        return (
          <g>
            <path d="M28,105 L28,120 L72,120 L72,105 L55,115 L50,120 L45,115 Z" fill={collarFill} stroke={collarStroke} strokeWidth="1" />
          </g>
        );
      case 'dress_collar':
        return (
          <g>
            <path d="M30,105 L30,120 L70,120 L70,105 Q60,112 50,105 Q40,112 30,105" fill={collarFill} stroke={collarStroke} strokeWidth="1" />
            <path d="M36,106 Q30,100 25,105 L30,108 Z" fill={collarFill} stroke={collarStroke} strokeWidth="0.8" />
            <path d="M64,106 Q70,100 75,105 L70,108 Z" fill={collarFill} stroke={collarStroke} strokeWidth="0.8" />
          </g>
        );
      case 'open':
      default:
        return (
          <g>
            <path d="M30,105 L28,120 L72,120 L70,105 Q58,115 50,112 Q42,115 30,105" fill={collarFill} stroke={collarStroke} strokeWidth="1" />
            <path d="M42,108 L50,118 L58,108" fill="none" stroke={collarStroke} strokeWidth="0.8" />
          </g>
        );
    }
  };

  const EARS = (
      <g stroke={strokeColor} strokeWidth="1" fill={skinColor}>
        <path d="M20,55 Q15,45 15,55 Q15,70 22,70" />
        <path d="M18,55 Q17,60 19,65" strokeWidth="0.5" fill="none" />
        <path d="M80,55 Q85,45 85,55 Q85,70 78,70" />
        <path d="M82,55 Q83,60 81,65" strokeWidth="0.5" fill="none" />
      </g>
  );

  const EYEBROWS: Record<string, React.ReactNode> = {
      thick: <path d="M30,42 Q40,40 48,42 M52,42 Q60,40 70,42" stroke={strokeColor} strokeWidth="2.5" opacity="0.8" fill="none" />,
      thin: <path d="M32,40 Q40,38 48,40 M52,40 Q60,38 68,40" stroke={strokeColor} strokeWidth="1" opacity="0.7" fill="none" />,
      arched: <path d="M30,42 Q38,35 48,42 M52,42 Q62,35 70,42" stroke={strokeColor} strokeWidth="1.5" opacity="0.8" fill="none" />,
      straight: <path d="M30,40 L48,41 M52,41 L70,40" stroke={strokeColor} strokeWidth="1.5" opacity="0.8" fill="none" />,
      bushy: <path d="M28,40 Q38,38 48,42 M52,42 Q62,38 72,40" stroke={strokeColor} strokeWidth="3" opacity="0.4" fill="none" />
  };

  const renderEye = (type: string, xOffset: number, isRight: boolean) => {
    const lash = isFemale ? (
      isRight
       ? <path d="M68,46 Q72,44 74,42" stroke={strokeColor} strokeWidth="1" fill="none" />
       : <path d="M32,46 Q28,44 26,42" stroke={strokeColor} strokeWidth="1" fill="none" />
    ) : null;

    // At high trip, eyes become more cat-like: almond shaped, large pupils
    const isCatEye = trip > 65;
    const pupilColor = trip < 50 ? strokeColor : lerpColor('#2a2a2a', '#ffcc00', (trip - 50) / 50); // pupils go golden
    const irisRing = trip > 55;

    if (isCatEye) {
      // Cat-like almond eyes with slit pupils at very high trip
      const cx = 40 + xOffset;
      const cy = 48;
      const slitWidth = trip > 85 ? 1 : 1.5;
      return (
        <g>
          {lash}
          <ellipse cx={cx} cy={cy} rx={6} ry={4} fill="white" stroke={strokeColor} strokeWidth="1" />
          {irisRing && <ellipse cx={cx} cy={cy} rx={pupilRadius + 1} ry={3.5} fill={lerpColor('#666', '#00cc44', (trip - 55) / 45)} opacity="0.6" />}
          <ellipse cx={cx} cy={cy} rx={slitWidth} ry={3.5} fill={pupilColor} />
        </g>
      );
    }

    // Normal eyes with dilating pupils
    if (type === 'tired') {
      return <g>{lash}<path d={`M${32+xOffset},48 Q${40+xOffset},44 ${48+xOffset},48`} fill="none" stroke={strokeColor} strokeWidth="1.5" /><circle cx={40+xOffset} cy={49} r={pupilRadius} fill={pupilColor} /></g>;
    }
    if (type === 'alert') {
      return <g>{lash}<path d={`M${32+xOffset},46 Q${40+xOffset},40 ${48+xOffset},46`} fill="none" stroke={strokeColor} strokeWidth="1.5" /><circle cx={40+xOffset} cy={46} r={pupilRadius} fill={pupilColor} /></g>;
    }
    if (type === 'narrow') {
      return <g>{lash}<path d={`M${33+xOffset},48 L${47+xOffset},48`} stroke={strokeColor} strokeWidth="2" /><circle cx={40+xOffset} cy={48} r={Math.min(pupilRadius, 2.5)} fill={pupilColor} /></g>;
    }
    if (type === 'wide') {
      return <g>{lash}<ellipse cx={40+xOffset} cy={48} rx={5} ry={3.5} fill="white" stroke={strokeColor} strokeWidth="1" />{irisRing && <circle cx={40+xOffset} cy={48} r={pupilRadius + 0.5} fill={lerpColor('#888', '#00cc44', (trip - 55) / 45)} opacity="0.5" />}<circle cx={40+xOffset} cy={48} r={pupilRadius} fill={pupilColor} /></g>;
    }
    // deep_set
    return <g>{lash}<path d={`M${32+xOffset},48 Q${40+xOffset},46 ${48+xOffset},48`} fill="none" stroke={strokeColor} strokeWidth="1.5" /><circle cx={40+xOffset} cy={49} r={pupilRadius} fill={pupilColor} /></g>;
  };

  const NOSES: Record<string, React.ReactNode> = {
    straight: <path d="M50,45 L50,65 M46,65 L50,67 L54,65" stroke={strokeColor} strokeWidth="1" fill="none" />,
    hooked: <path d="M50,42 Q45,55 46,65 Q50,70 55,65" stroke={strokeColor} strokeWidth="1.5" fill="none" />,
    button: <path d="M47,63 Q50,58 53,63 M45,65 Q50,70 55,65" stroke={strokeColor} strokeWidth="1" fill="none" />,
    wide: <path d="M44,65 Q50,70 56,65 M44,65 Q42,62 44,60 M56,65 Q58,62 56,60" stroke={strokeColor} strokeWidth="1" fill="none" />,
    aquiline: <path d="M50,45 Q55,55 50,65 M45,65 Q50,70 55,65" stroke={strokeColor} strokeWidth="1" fill="none" />
  };

  const MOUTHS: Record<string, React.ReactNode> = {
    neutral: <path d="M40,85 Q50,85 60,85" stroke={strokeColor} strokeWidth="1.5" fill="none" />,
    frown: <path d="M42,88 Q50,80 58,88" stroke={strokeColor} strokeWidth="1.5" fill="none" />,
    smirk: <path d="M40,85 Q50,87 58,82" stroke={strokeColor} strokeWidth="1.5" fill="none" />,
    full: <g><path d="M40,85 Q50,82 60,85" stroke={strokeColor} strokeWidth="1" fill="none" /><path d="M40,85 Q50,92 60,85" stroke={strokeColor} strokeWidth="1.5" fill="none" /></g>,
    thin: <line x1="42" y1="85" x2="58" y2="85" stroke={strokeColor} strokeWidth="1.5" />
  };

  const renderMouth = () => {
    const mouth = MOUTHS[features.mouth];
    if (isFemale) {
        return (
            <g>
                <path d="M42,84 Q50,82 58,84" stroke={strokeColor} strokeWidth="0.5" fill="none" />
                {mouth}
            </g>
        );
    }
    return mouth;
  };

  // --- HAIR: Split into BACK and FRONT ---
  const HAIR_BACK: Record<string, React.ReactNode> = {
    neat_part: <path d="M20,20 Q40,10 60,10 Q80,15 85,55 L85,35 Q80,15 60,8 Q40,8 20,18 Z" fill={hairColor} opacity="0.9" />,
    slick_back: <path d="M20,45 Q25,10 50,5 Q75,10 80,45 Q75,15 50,15 Q25,15 20,45 Z" fill={hairColor} opacity="0.9" />,
    pompadour: <path d="M20,50 Q25,15 50,10 Q75,15 80,50 L80,35 Q75,10 50,8 Q25,10 20,35 Z" fill={hairColor} opacity="0.9" />,
    messy: <path d="M12,40 Q20,0 50,0 Q80,0 88,40 L85,35 Q78,5 50,5 Q22,5 15,35 Z" fill={hairColor} opacity="0.9" />,
    receding: <g><path d="M15,50 Q20,35 25,40" stroke={hairColor} strokeWidth="8" fill="none" strokeLinecap="round" opacity="0.8" /><path d="M75,40 Q80,35 85,50" stroke={hairColor} strokeWidth="8" fill="none" strokeLinecap="round" opacity="0.8" /></g>,
    bald: null,
    bob: <path d="M10,30 Q15,-2 50,-2 Q85,-2 90,30 L92,85 Q82,100 50,100 Q18,100 8,85 L10,30 Z" fill={hairColor} opacity="0.9" />,
    waves: <path d="M8,40 Q12,-8 50,-8 Q88,-8 92,40 Q96,80 87,105 L87,50 Q85,10 50,10 Q15,10 13,50 L13,105 Q4,80 8,40 Z" fill={hairColor} opacity="0.9" />,
    pixie: <path d="M18,45 Q20,8 50,3 Q80,8 82,45 L82,35 Q78,12 50,10 Q22,12 18,35 Z" fill={hairColor} opacity="0.9" />,
    updo: <g><circle cx="50" cy="12" r="18" fill={hairColor} opacity="0.9" /><path d="M18,45 Q20,18 50,18 Q80,18 82,45 L82,35 Q78,15 50,15 Q22,15 18,35 Z" fill={hairColor} opacity="0.9" /></g>,
    victory_rolls: <g fill={hairColor} opacity="0.9"><circle cx="30" cy="18" r="14" /><circle cx="70" cy="18" r="14" /><path d="M10,40 Q18,8 50,12 Q82,8 90,40 L90,90 Q50,50 10,90 Z" /></g>
  };

  const HAIR_FRONT: Record<string, React.ReactNode> = {
    neat_part: <path d="M25,35 Q20,22 40,17 Q55,14 70,20 L72,28 Q55,18 40,20 Q25,25 25,35 Z" fill={hairColor} opacity="0.9" />,
    slick_back: null,
    pompadour: <path d="M25,35 Q30,5 50,0 Q70,5 75,35 L72,30 Q68,10 50,6 Q32,10 28,30 Z" fill={hairColor} opacity="0.9" />,
    messy: <g fill={hairColor} opacity="0.85"><path d="M18,38 Q22,15 35,20 L30,32 Z" /><path d="M65,18 Q78,12 82,35 L75,30 Q72,18 65,18 Z" /><path d="M38,15 Q50,8 62,15 L58,22 Q50,15 42,22 Z" /></g>,
    receding: <path d="M30,10 Q50,5 70,10" stroke={hairColor} strokeWidth="0.5" fill="none" opacity="0.5" />,
    bald: <path d="M20,50 Q20,10 50,5 Q80,10 80,50" fill="none" stroke={strokeColor} strokeWidth="0.5" opacity="0.2" />,
    bob: <path d="M15,30 Q18,12 50,10 Q82,12 85,30 L82,28 Q78,16 50,14 Q22,16 18,28 Z" fill={hairColor} opacity="0.9" />,
    waves: <path d="M13,38 Q16,8 50,5 Q84,8 87,38 L84,32 Q80,14 50,12 Q20,14 16,32 Z" fill={hairColor} opacity="0.9" />,
    pixie: <path d="M20,42 Q22,15 50,8 Q65,10 72,20 L68,25 Q60,15 50,14 Q28,16 24,38 Z" fill={hairColor} opacity="0.9" />,
    updo: <path d="M22,38 Q24,22 50,20 Q76,22 78,38 L76,34 Q72,25 50,24 Q28,25 24,34 Z" fill={hairColor} opacity="0.9" />,
    victory_rolls: null
  };

  const FACIAL_HAIR: Record<string, React.ReactNode> = {
    none: null,
    stubble: <path d="M30,85 Q50,115 70,85" fill="none" stroke={strokeColor} strokeWidth="15" strokeLinecap="round" opacity="0.15" strokeDasharray="1 3" />,
    mustache: <path d="M38,82 Q50,78 62,82 Q65,85 60,85 Q50,82 40,85 Q35,85 38,82" fill={hairColor} opacity="0.8" />,
    goatee: <g fill={hairColor} opacity="0.8"><path d="M38,82 Q50,78 62,82 Q65,85 60,85 Q50,82 40,85 Q35,85 38,82" /><path d="M45,95 L55,95 L50,105 Z" /></g>
  };

  const ACCESSORIES: Record<string, React.ReactNode> = {
    none: null,
    round: <g stroke={strokeColor} strokeWidth="1" fill="rgba(255,255,255,0.1)"><circle cx="40" cy="48" r="9" /><circle cx="60" cy="48" r="9" /><line x1="49" y1="48" x2="51" y2="48" /><path d="M31,48 L20,42" fill="none" /><path d="M69,48 L80,42" fill="none" /></g>,
    horn_rimmed: <g stroke={strokeColor} strokeWidth="1.5" fill="none"><path d="M30,42 Q40,42 48,48 Q40,55 32,52 Z" strokeWidth="2" /><path d="M52,48 Q60,55 68,52 Q60,42 52,42 Z" strokeWidth="2" /><line x1="48" y1="44" x2="52" y2="44" strokeWidth="2" /><line x1="30" y1="44" x2="20" y2="42" strokeWidth="1" /><line x1="70" y1="44" x2="80" y2="42" strokeWidth="1" /></g>,
    browline: <g stroke={strokeColor} fill="none"><path d="M30,42 Q40,40 50,42" strokeWidth="2.5" /><path d="M50,42 Q60,40 70,42" strokeWidth="2.5" /><path d="M30,42 Q30,52 40,52 Q50,52 50,42" strokeWidth="1" /><path d="M50,42 Q50,52 60,52 Q70,52 70,42" strokeWidth="1" /><line x1="48" y1="42" x2="52" y2="42" /></g>
  };

  const facePath = getFaceShape();
  const filterId = `sketchy-${uid}`;
  const vignetteId = `vignette-${uid}`;
  const tripPatternId = `trip-pattern-${uid}`;
  const tripGlowId = `trip-glow-${uid}`;

  // --- TRIP OVERLAY PATTERNS (Louis Wain progression) ---
  const renderTripOverlays = () => {
    if (trip < 50) return null;

    const elements: React.ReactNode[] = [];

    // Stage 1 (50-70): Faint concentric aura rings around the head
    if (trip >= 50) {
      const ringOpacity = Math.min(0.3, (trip - 50) / 60);
      const ringColor = trip < 70 ? '#8844aa' : '#ff4400';
      elements.push(
        <g key="aura" opacity={ringOpacity}>
          <circle cx="50" cy="55" r="55" fill="none" stroke={ringColor} strokeWidth="1.5" />
          <circle cx="50" cy="55" r="65" fill="none" stroke={lerpColor(ringColor, '#00ffff', 0.3)} strokeWidth="1" />
          <circle cx="50" cy="55" r="75" fill="none" stroke={lerpColor(ringColor, '#ffff00', 0.5)} strokeWidth="0.5" />
        </g>
      );
    }

    // Stage 2 (65-85): Fractal/mandala decorative lines radiating from face
    if (trip >= 65) {
      const mandalaOpacity = Math.min(0.5, (trip - 65) / 40);
      const rays = [];
      const numRays = trip > 80 ? 16 : 8;
      for (let i = 0; i < numRays; i++) {
        const angle = (i / numRays) * Math.PI * 2;
        const r1 = 45;
        const r2 = 60 + (trip - 65) * 0.5;
        const x1 = 50 + Math.cos(angle) * r1;
        const y1 = 55 + Math.sin(angle) * r1;
        const x2 = 50 + Math.cos(angle) * r2;
        const y2 = 55 + Math.sin(angle) * r2;
        const hue = (i / numRays) * 360;
        rays.push(
          <line key={`ray-${i}`} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={`hsl(${hue}, 80%, 60%)`} strokeWidth={trip > 80 ? 2 : 1} />
        );
      }
      elements.push(<g key="mandala" opacity={mandalaOpacity}>{rays}</g>);
    }

    // Stage 3 (80-100): Psychedelic background pattern (concentric colored shapes)
    if (trip >= 80) {
      const psychOpacity = Math.min(0.4, (trip - 80) / 30);
      elements.push(
        <g key="psychedelic" opacity={psychOpacity}>
          <circle cx="50" cy="55" r="58" fill="none" stroke="#ff00ff" strokeWidth="3" strokeDasharray="4 3" />
          <circle cx="50" cy="55" r="50" fill="none" stroke="#00ffcc" strokeWidth="2" strokeDasharray="2 4" />
          <circle cx="50" cy="55" r="42" fill="none" stroke="#ffcc00" strokeWidth="2" strokeDasharray="3 2" />
          {/* Decorative corner spirals */}
          <path d="M5,5 Q15,15 5,25 Q-5,15 5,5" fill="none" stroke="#ff4488" strokeWidth="1.5" />
          <path d="M95,5 Q85,15 95,25 Q105,15 95,5" fill="none" stroke="#44ff88" strokeWidth="1.5" />
          <path d="M5,110 Q15,100 5,90 Q-5,100 5,110" fill="none" stroke="#4488ff" strokeWidth="1.5" />
          <path d="M95,110 Q85,100 95,90 Q105,100 95,110" fill="none" stroke="#ff8844" strokeWidth="1.5" />
        </g>
      );
    }

    return <>{elements}</>;
  };

  // Background color shifts with trip
  const bgColor = trip < 30 ? '#e8e4dc' : lerpColor('#e8e4dc', '#2a0040', (trip - 30) / 70);

  return (
    <svg viewBox="0 0 100 120" className={`${className}`} preserveAspectRatio="xMidYMid meet" style={{ backgroundColor: bgColor }}>
      <defs>
        <filter id={filterId}>
          <feTurbulence type="fractalNoise" baseFrequency={trip > 40 ? 0.05 + (trip - 40) * 0.001 : 0.05} numOctaves={trip > 60 ? 3 : 2} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={displacementScale} />
        </filter>
        <radialGradient id={vignetteId} cx="50%" cy="50%" r="70%">
          <stop offset="60%" stopColor="transparent" />
          <stop offset="100%" stopColor={trip < 50 ? "rgba(0,0,0,0.3)" : lerpColor('rgba(0,0,0,0.3)', 'rgba(100,0,200,0.5)', (trip - 50) / 50)} />
        </radialGradient>
        {trip >= 70 && (
          <filter id={tripGlowId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
            <feColorMatrix in="blur" type="matrix"
              values={`1 0 0 0 ${(trip-70)/100}  0 1 0 0 0  0 0 1 0 ${(trip-70)/150}  0 0 0 0.5 0`} />
            <feBlend in="SourceGraphic" mode="screen" />
          </filter>
        )}
      </defs>

      {/* Trip background overlays (behind portrait) */}
      {renderTripOverlays()}

      <g filter={`url(#${filterId})`} strokeLinecap="round" strokeLinejoin="round"
         {...(trip >= 70 ? { filter: `url(#${filterId}) url(#${tripGlowId})` } : {})}>

        {/* Layer 0: Collar / Clothing */}
        {getCollar()}

        {/* Layer 1: Neck */}
        {getNeck()}

        {/* Layer 2: Hair BACK */}
        {HAIR_BACK[features.hairStyle]}

        {/* Layer 3: Ears */}
        {EARS}

        {/* Layer 4: Face fill */}
        <path d={facePath} fill={skinColor} stroke="none" />
        <path d={facePath} fill="none" stroke={strokeColor} strokeWidth="1.5" />

        {/* Layer 5: Facial features */}
        {renderEye(features.eyes, 0, false)}
        {renderEye(features.eyes, 20, true)}
        {features.eyebrows && EYEBROWS[features.eyebrows]}
        {NOSES[features.nose]}
        {renderMouth()}

        {features.age_lines && (
             <g stroke={strokeColor} strokeWidth="0.5" fill="none" opacity="0.4">
                 <path d="M30,90 Q25,80 28,75" />
                 <path d="M70,90 Q75,80 72,75" />
                 <path d="M35,55 Q50,58 65,55" />
             </g>
        )}

        {/* Layer 6: Facial hair */}
        {features.facialHair && FACIAL_HAIR[features.facialHair]}

        {/* Layer 7: Hair FRONT */}
        {HAIR_FRONT[features.hairStyle]}

        {/* Layer 8: Glasses */}
        {features.glasses && ACCESSORIES[features.glasses]}

        {/* Layer 9: Trip-reactive whiskers at extreme levels (cat-like) */}
        {trip > 75 && (
          <g stroke={trip > 90 ? '#ff44ff' : strokeColor} strokeWidth="0.8" fill="none" opacity={Math.min(0.8, (trip - 75) / 30)}>
            <path d="M25,72 L5,68" />
            <path d="M25,75 L5,75" />
            <path d="M25,78 L5,82" />
            <path d="M75,72 L95,68" />
            <path d="M75,75 L95,75" />
            <path d="M75,78 L95,82" />
          </g>
        )}
      </g>

      <rect width="100" height="120" fill={`url(#${vignetteId})`} style={{ mixBlendMode: 'multiply' }} pointerEvents="none" />
    </svg>
  );
};

// --- Utility: linear interpolation between two hex colors ---
function lerpColor(a: string, b: string, t: number): string {
  // Handle rgba strings
  if (a.startsWith('rgba') || b.startsWith('rgba')) return t < 0.5 ? a : b;

  const ah = a.replace('#', '');
  const bh = b.replace('#', '');
  const ar = parseInt(ah.substring(0, 2), 16);
  const ag = parseInt(ah.substring(2, 4), 16);
  const ab = parseInt(ah.substring(4, 6), 16);
  const br = parseInt(bh.substring(0, 2), 16);
  const bg = parseInt(bh.substring(2, 4), 16);
  const bb = parseInt(bh.substring(4, 6), 16);

  const cr = Math.round(ar + (br - ar) * t);
  const cg = Math.round(ag + (bg - ag) * t);
  const cb = Math.round(ab + (bb - ab) * t);

  return `#${cr.toString(16).padStart(2, '0')}${cg.toString(16).padStart(2, '0')}${cb.toString(16).padStart(2, '0')}`;
}
