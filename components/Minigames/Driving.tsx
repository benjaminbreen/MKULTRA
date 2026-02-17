import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { useGemini } from '../../hooks/useGemini';
import { MAP_NODES } from '../../constants';
import { pick, rollDialogue } from '../../utils/pick';

// --- DIALOGUE VARIANT POOLS ---
// Each `text` is an array of alternatives. One is chosen per ride via rollDialogue().

// Sinister route: Morgan Hall is driving — jovial, predatory, too friendly
const SINISTER_POOL = [
  { at: 0, text: [
    "\"Hop in, pal! My car's right here. You're gonna love this place.\"",
    "\"Come on, come on — I got the car runnin'. Night's still young!\"",
    "\"Right this way, friend. I know a spot you won't believe.\"",
  ]},
  { at: 4000, text: [
    "\"Beautiful night, huh? Fog makes the city look like a painting.\"",
    "\"You know, I got a place up on Chestnut. View of the bay. Real classy.\"",
    "\"Relax! You worry too much. That's your problem, pal.\"",
  ]},
  { at: 8000, text: [
    "\"I got a friend there — Gloria. You'll like her. Everybody likes Gloria.\"",
    "\"Wait'll you see the bar I set up. Top shelf stuff. None of that Vesuvio rotgut.\"",
    "\"There's a gal there, real looker. She's been dying to meet you.\"",
  ]},
  { at: 13000, text: [
    "\"You feelin' alright? You look a little pale. Must be the fog.\"",
    "\"Almost there. Just up the hill. You're gonna thank me for this.\"",
    "\"Hey — you're sweating. Roll down the window if you need air.\"",
  ]},
  { at: 17000, text: [
    "\"Here we are! 225 Chestnut. Home sweet home. After you, pal.\"",
    "\"This is the place. Come on up — Gloria's already got the music going.\"",
    "\"End of the road, friend. Don't be shy — door's open.\"",
  ]},
];

// Quick return visits — short and brusque
const SHORT_POOL = [
  { at: 0, text: [
    "Back again? Sure thing.",
    "Didn't I just drop you off? Alright, hop in.",
    "You again? Meter's runnin'.",
  ]},
  { at: 2500, text: [
    "...",
    "Short trip.",
    "Know the route by heart at this point.",
  ]},
  { at: 5000, text: [
    "Almost there.",
    "Here we go.",
    "Just around the corner.",
  ]},
];

// Standard first-visit rides
const NORMAL_POOL = [
  { at: 0, text: [
    "Hold on back there. Fog's thick tonight.",
    "Where to, mac? ...Got it. Sit tight.",
    "Alright, buckle up. Roads are wet tonight.",
    "In you get. Watch the seat — just got it reupholstered.",
  ]},
  { at: 4000, text: [
    "...",
    "You from around here?",
    "Nice night for a drive. If you like fog.",
  ]},
  { at: 8000, text: [
    "You hear about that thing down at the waterfront? Nevermind.",
    "They found another body under the pier last week. Cops say it's nothin'.",
    "My wife says I should quit drivin' nights. She might be right.",
    "Guy last night left a shoe in my back seat. Just one shoe. People, I tell ya.",
  ]},
  { at: 13000, text: [
    "Almost there.",
    "Coming up on your stop.",
    "Just up ahead.",
  ]},
];

// High trippiness (50+) — driver notices something is wrong
const TRIP_POOL = [
  { at: 0, text: [
    "Where to? ...You don't look so good, pal.",
    "Hey — you alright? Your eyes look funny.",
    "Get in. And don't touch nothin'.",
  ]},
  { at: 3500, text: [
    "Hey. Keep your hands off the upholstery.",
    "Sit still back there. You're makin' me nervous.",
    "You're breathin' awful hard, friend.",
  ]},
  { at: 7000, text: [
    "...You seein' something out there? Ain't nothing but fog.",
    "Stop staring at the lights. You're givin' me the creeps.",
    "What're you mumblin' about? Speak up or shut up.",
  ]},
  { at: 11000, text: [
    "We're here. Get out.",
    "End of the line. Door's on your right. Use it.",
    "This is your stop. Try not to fall down.",
  ]},
];

// Severe trippiness (80+) — reality breaks down, narrated in second person
const SEVERE_TRIP_POOL = [
  { at: 0, text: [
    "The driver says something but the words come out as colors.",
    "You get into the cab. Or does the cab get into you?",
    "The driver's mouth moves. The sound arrives three seconds late.",
  ]},
  { at: 3000, text: [
    "His face keeps changing. Is he smiling? Is that a smile?",
    "The rearview mirror shows a face that isn't yours. Then it is.",
    "His hat has too many angles. Hats don't have that many angles.",
  ]},
  { at: 6000, text: [
    "The meter is counting backwards.",
    "A streetlight passes through the roof of the cab. You feel its warmth inside your skull.",
    "The city outside the window is a film being projected on wet glass.",
  ]},
  { at: 9000, text: [
    "You realize the driver hasn't turned the steering wheel once.",
    "The road folds. Not upward. Not downward. Sideways. Into a color you can't name.",
    "Time thickens. Each second takes a minute to complete.",
  ]},
  { at: 12000, text: [
    "The cab stops. You don't remember arriving.",
    "You are outside the cab. When did you open the door?",
    "The engine cuts. The silence is so loud it has a texture.",
  ]},
];

// Destination-specific driver remarks (spliced in mid-ride)
const DESTINATION_FLAVOR: Record<string, string[]> = {
  vesuvio: [
    "Vesuvio's? Tell Henri I said hello. If he remembers me.",
    "Back to Vesuvio? You must really like that place.",
    "The bohemian joint? Sure. I picked up Allen Ginsberg there once. Or someone who looked like him.",
  ],
  city_lights: [
    "The bookstore? Still open this late? Poets never sleep, I guess.",
    "City Lights, huh? My kid reads those little poetry books. I don't get 'em.",
    "Ferlinghetti's place? Hope you like stairs and opinions.",
  ],
  chinatown: [
    "Grant Avenue. Watch yourself in there after dark.",
    "Chinatown? Narrow streets. I'll drop you at the corner.",
    "Grant Ave. Best dumplings in the city, worst parking.",
  ],
  black_cat: [
    "The Black Cat, huh? I don't ask questions.",
    "Black Cat Cafe. Cops raided it last month. Still open, though.",
    "That place on Montgomery? Sure. None of my business.",
  ],
  telegraph: [
    "Telegraph Hill? Hope you like stairs, buddy.",
    "Coit Tower area? Helluva view if the fog lets you see it.",
    "Telegraph Hill. My knees hurt just thinkin' about it.",
  ],
  warehouse: [
    "The docks? At this hour? Your funeral.",
    "Pier 40. Longshoremen and rats. You sure about this?",
    "The waterfront? Alright. I ain't waitin' for you, though.",
  ],
  pad: [
    "Chestnut Street. Nice building. Funny hours, though.",
    "225 Chestnut? Sure. Lotta traffic to that place at night.",
    "That apartment on Chestnut? I've dropped off a few folks there. None of 'em looked happy about it.",
  ],
};

// Ride durations
const SINISTER_DURATION = 20000;
const NORMAL_DURATION = 16000;
const SHORT_DURATION = 7000;
const TRIP_DURATION = 14000;

// Rain drops configuration — generated once
const RAIN_DROPS = Array.from({ length: 40 }, (_, i) => ({
  left: `${Math.random() * 100}%`,
  height: `${15 + Math.random() * 25}px`,
  delay: `${Math.random() * 2}s`,
  duration: `${0.4 + Math.random() * 0.4}s`,
  opacity: 0.15 + Math.random() * 0.25,
}));

// Neon sign configs
const NEON_SIGNS = [
  { side: 'left', top: '15%', color: '#ff2a2a', width: 40, height: 10, delay: '0s', duration: '5s' },
  { side: 'right', top: '20%', color: '#ffaa22', width: 30, height: 8, delay: '1.5s', duration: '6s' },
  { side: 'left', top: '30%', color: '#4488ff', width: 25, height: 12, delay: '3s', duration: '4.5s' },
  { side: 'right', top: '12%', color: '#ff44aa', width: 35, height: 6, delay: '0.8s', duration: '5.5s' },
  { side: 'left', top: '25%', color: '#22ffaa', width: 20, height: 8, delay: '2.2s', duration: '7s' },
  { side: 'right', top: '35%', color: '#ff6622', width: 28, height: 10, delay: '4s', duration: '4s' },
];

// Extra neon signs that appear only when tripping
const TRIP_NEON_SIGNS = [
  { side: 'left', top: '10%', color: '#ff00ff', width: 50, height: 14, delay: '0.5s', duration: '3s' },
  { side: 'right', top: '28%', color: '#00ffff', width: 45, height: 10, delay: '2s', duration: '3.5s' },
  { side: 'left', top: '38%', color: '#ffff00', width: 35, height: 8, delay: '1s', duration: '4s' },
  { side: 'right', top: '8%', color: '#ff4444', width: 55, height: 12, delay: '3s', duration: '2.5s' },
];

// Streetlamp configs
const STREETLAMPS = [
  { left: '30%', delay: '0s', duration: '2.5s' },
  { left: '70%', delay: '1.2s', duration: '2.5s' },
  { left: '45%', delay: '2.4s', duration: '3s' },
  { left: '60%', delay: '3.5s', duration: '2.8s' },
];

export const Driving: React.FC = () => {
  const { dispatch, state } = useGame();
  const { generateNarrative } = useGemini();
  const [riding, setRiding] = useState(false);
  const [dialoguePhase, setDialoguePhase] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [arriving, setArriving] = useState(false);
  const arrivingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trip = state.stats.trippiness || 0;
  const targetNodeId = state.travelTarget;
  const targetNode = useMemo(() => MAP_NODES.find(n => n.id === targetNodeId), [targetNodeId]);
  const isRevisit = targetNodeId ? state.visitedNodes.includes(targetNodeId) : false;

  // Determine ride type
  const isSinister = targetNodeId === 'pad' && state.role === 'CIVILIAN' && state.phase === 'TRANSITION';
  const isSevereTrip = trip >= 80;
  const isTrippy = trip >= 50;

  // Select dialogue pool and duration, then roll specific lines for this ride
  const rideDuration = useMemo(() => {
    if (isSinister) return SINISTER_DURATION;
    if (isSevereTrip || isTrippy) return TRIP_DURATION;
    if (isRevisit) return SHORT_DURATION;
    return NORMAL_DURATION;
  }, [isSinister, isSevereTrip, isTrippy, isRevisit]);

  // Rolled dialogue — resolved once per ride (keyed on targetNodeId so it re-rolls for new destinations)
  const dialogue = useMemo(() => {
    if (isSinister) return rollDialogue(SINISTER_POOL);
    if (isSevereTrip) return rollDialogue(SEVERE_TRIP_POOL);
    if (isTrippy) return rollDialogue(TRIP_POOL);
    if (isRevisit) return rollDialogue(SHORT_POOL);
    return rollDialogue(NORMAL_POOL);
  }, [isSinister, isSevereTrip, isTrippy, isRevisit, targetNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-start ride when travelTarget is set
  useEffect(() => {
    if (targetNodeId && !riding && !arriving) {
      setRiding(true);
      setElapsed(0);
      setDialoguePhase(0);
    }
  }, [targetNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Elapsed time tracker
  useEffect(() => {
    if (!riding) return;
    const interval = setInterval(() => {
      setElapsed(prev => prev + 100);
    }, 100);
    return () => clearInterval(interval);
  }, [riding]);

  // Dialogue progression — find latest matching phase
  useEffect(() => {
    if (!riding) return;
    let phase = 0;
    for (let i = dialogue.length - 1; i >= 0; i--) {
      if (elapsed >= dialogue[i].at) { phase = i; break; }
    }
    setDialoguePhase(phase);
  }, [elapsed, riding, dialogue]);

  // Arrive at destination — shared by timer and skip
  const arrive = useCallback(async () => {
    if (arrivingRef.current) return;
    arrivingRef.current = true;
    setArriving(true);
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }

    if (targetNode) {
      dispatch({
        type: 'MOVE',
        payload: {
          x: targetNode.x,
          y: targetNode.y,
          locationName: targetNode.label,
          district: targetNode.district,
          nodeId: targetNode.id,
        },
      });
      dispatch({ type: 'VISIT_NODE', payload: targetNode.id });
    }

    dispatch({ type: 'SET_TRAVEL_TARGET', payload: null });
    dispatch({ type: 'SET_MODAL', payload: 'NONE' });

    // Generate arrival narration
    let ridePrompt: string;
    if (isSinister) {
      ridePrompt = `I took a taxi expecting to go home, but the driver took me to a safehouse at 225 Chestnut instead. He said someone paid him to bring me here. Describe the unsettling ride through foggy nighttime San Francisco and the arrival at this unfamiliar apartment building.`;
    } else if (trip >= 50) {
      ridePrompt = `I took a taxi to ${targetNode?.label || 'my destination'} in nighttime San Francisco. I am heavily under the influence of psychedelics — the city looks surreal and threatening. My trippiness level is ${trip}/100. Describe the disorienting arrival at ${targetNode?.label || 'the destination'}.`;
    } else {
      ridePrompt = `I took a taxi to ${targetNode?.label || 'my destination'} in nighttime San Francisco. ${isRevisit ? "I've been here before tonight." : "This is my first time here tonight."} Describe the short ride through foggy streets and the arrival at ${targetNode?.label || 'the destination'}.`;
    }

    const response = await generateNarrative(ridePrompt, state);
    if (response) {
      if (response.statUpdates) {
        dispatch({ type: 'UPDATE_STATS', payload: response.statUpdates });
      }
      if (response.phaseChange) {
        dispatch({ type: 'SET_PHASE', payload: response.phaseChange });
      }
      dispatch({
        type: 'ADD_LOG',
        payload: {
          id: Date.now().toString(),
          text: response.narrative || 'You arrive at your destination.',
          type: 'NARRATIVE',
          timestamp: state.stats.time + 15,
        },
      });
      dispatch({ type: 'UPDATE_STATS', payload: { time: state.stats.time + 15 } });
    }
  }, [targetNode, isSinister, trip, isRevisit, dispatch, generateNarrative, state]);

  // Auto-arrive timer
  useEffect(() => {
    if (!riding) return;
    timerRef.current = setTimeout(() => { arrive(); }, rideDuration);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [riding, rideDuration]); // eslint-disable-line react-hooks/exhaustive-deps

  // Current driver text — splice in destination flavor for normal first visits
  const driverText = useMemo(() => {
    if (!riding) return "Where to, mac? Meter's runnin'.";
    const currentLine = dialogue[dialoguePhase]?.text || dialogue[0].text;

    // On second phase of normal first-visit, show destination-specific line
    if (!isRevisit && !isSinister && !isTrippy && dialoguePhase === 1 && targetNodeId) {
      const flavors = DESTINATION_FLAVOR[targetNodeId];
      return flavors ? pick(flavors) : currentLine;
    }

    return currentLine;
  }, [riding, dialogue, dialoguePhase, isRevisit, isSinister, isTrippy, targetNodeId]);

  // Whether dialogue is narrated (second-person, no "Driver" label) vs spoken
  const isNarratedDialogue = isSevereTrip;

  // Trippiness visual modifiers
  const tripSkyStyle = useMemo((): React.CSSProperties => {
    if (trip < 40) return {};
    const intensity = Math.min(1, (trip - 40) / 60);
    const hueShift = Math.floor(intensity * 40);
    return {
      filter: `hue-rotate(${hueShift}deg) saturate(${1 + intensity * 1.2})`,
    };
  }, [trip]);

  // Neon signs to render — base set + trip extras
  const activeNeonSigns = useMemo(() => {
    if (trip >= 50) return [...NEON_SIGNS, ...TRIP_NEON_SIGNS];
    return NEON_SIGNS;
  }, [trip]);

  // Road curve — oscillates between turning left and right
  // Uses layered sine waves for an organic feel (not a perfect metronome)
  const roadCurve = useMemo(() => {
    if (!riding) return 0;
    const t = elapsed / 1000;
    // Primary sway (slow, ~8s cycle) + secondary wobble (~3s)
    return Math.sin(t * 0.8) * 12 + Math.sin(t * 2.1) * 4;
  }, [riding, elapsed]);

  // Destination picker options (shown when no travelTarget is set)
  const playerName = state.playerBio?.name || 'Your';
  const isOperative = state.role === 'OPERATIVE';
  const pickerDestinations = useMemo(() => {
    if (isOperative) {
      return [
        { label: 'Grant Avenue', nodeId: 'chinatown', description: 'Chinatown — good cover' },
        { label: 'The Docks', nodeId: 'warehouse', description: 'Pier 40 — the warehouse' },
        { label: 'Return to Safehouse', nodeId: 'pad', description: '225 Chestnut' },
      ];
    }
    return [
      { label: `${playerName}'s Place`, nodeId: 'pad', description: 'Head home', isSinisterRedirect: true },
      { label: 'Grant Avenue', nodeId: 'chinatown', description: 'Into Chinatown' },
      { label: 'The Docks', nodeId: 'warehouse', description: 'Down by the piers' },
    ];
  }, [isOperative, playerName]);

  const handleSelectDestination = (nodeId: string) => {
    dispatch({ type: 'SET_TRAVEL_TARGET', payload: nodeId });
    // riding will auto-start via the useEffect watching targetNodeId
  };

  // Cancel / get out
  const handleCancel = () => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    dispatch({ type: 'SET_TRAVEL_TARGET', payload: null });
    dispatch({ type: 'SET_MODAL', payload: 'NONE' });
  };

  // Speedometer — affected by trippiness
  const speed = useMemo(() => {
    if (!riding) return '00';
    if (isSevereTrip) {
      // Erratic speeds
      const speeds = ['88', '13', '∞', '42', '00', '66'];
      return speeds[Math.floor(elapsed / 3000) % speeds.length];
    }
    if (isSinister && elapsed > 14000) return '55';
    if (elapsed > rideDuration * 0.8) return '25';
    return '35';
  }, [riding, elapsed, isSinister, isSevereTrip, rideDuration]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black overflow-hidden">
      {/* Scene container with subtle rocking */}
      <div className={`absolute inset-0 ${riding ? 'driving-scene' : ''}`} style={tripSkyStyle}>

        {/* Layer 1: Sky */}
        <div
          className="absolute inset-0"
          style={{
            background: trip >= 60
              ? `linear-gradient(to bottom, #1a0a2e 0%, #2d0845 40%, #1a1025 70%, #0d0d1a 100%)`
              : 'linear-gradient(to bottom, #0a0e1a 0%, #12091f 40%, #1a1025 70%, #0d0d1a 100%)',
          }}
        />

        {/* Layer 2: City skyline silhouette */}
        <div className="absolute bottom-[42%] left-0 right-0 h-[15%]" style={{ zIndex: 1 }}>
          <svg viewBox="0 0 1000 120" preserveAspectRatio="none" className="w-full h-full">
            <path
              d="M0,120 L0,80 L40,80 L40,50 L55,50 L55,70 L80,70 L80,30 L95,30 L95,60 L120,60 L120,40 L140,40 L140,65 L170,65 L170,20 L185,15 L200,20 L200,55 L230,55 L230,35 L250,35 L250,70 L280,70 L280,45 L310,45 L310,25 L325,20 L340,25 L340,60 L370,60 L370,75 L400,75 L400,50 L420,50 L420,30 L440,25 L460,30 L460,55 L490,55 L490,40 L520,40 L520,65 L550,65 L550,35 L570,35 L570,15 L585,10 L600,15 L600,45 L630,45 L630,70 L660,70 L660,50 L690,50 L690,30 L710,30 L710,55 L740,55 L740,40 L770,40 L770,60 L800,60 L800,75 L830,75 L830,45 L860,45 L860,25 L875,20 L890,25 L890,55 L920,55 L920,70 L950,70 L950,80 L1000,80 L1000,120 Z"
              fill="#080810"
            />
            {/* Scattered lit windows */}
            <rect x="85" y="38" width="3" height="4" fill="#ffcc44" opacity="0.6" />
            <rect x="175" y="30" width="3" height="4" fill="#ffcc44" opacity="0.4" />
            <rect x="320" y="32" width="3" height="4" fill="#ffcc44" opacity="0.5" />
            <rect x="330" y="40" width="3" height="4" fill="#ffaa22" opacity="0.3" />
            <rect x="445" y="35" width="3" height="4" fill="#ffcc44" opacity="0.6" />
            <rect x="575" y="22" width="3" height="4" fill="#ffaa22" opacity="0.5" />
            <rect x="580" y="32" width="3" height="4" fill="#ffcc44" opacity="0.3" />
            <rect x="700" y="38" width="3" height="4" fill="#ffcc44" opacity="0.4" />
            <rect x="870" y="33" width="3" height="4" fill="#ffaa22" opacity="0.5" />
            <rect x="880" y="42" width="3" height="4" fill="#ffcc44" opacity="0.3" />
          </svg>
        </div>

        {/* Layer 3: Neon signs — colored glowing shapes drifting past */}
        {riding && (
          <div className="absolute inset-0 overflow-hidden" style={{ zIndex: 2 }}>
            {activeNeonSigns.map((sign, i) => (
              <div
                key={i}
                className="absolute driving-neon-flicker"
                style={{
                  [sign.side]: sign.side === 'left' ? '5%' : '5%',
                  top: sign.top,
                  width: sign.width,
                  height: sign.height,
                  background: sign.color,
                  boxShadow: `0 0 ${15 * (trip >= 50 ? 2 : 1)}px ${sign.color}, 0 0 ${30 * (trip >= 50 ? 2 : 1)}px ${sign.color}80`,
                  borderRadius: 2,
                  filter: `blur(${trip >= 60 ? 4 : 2}px)`,
                  animation: `light-drift-${sign.side} ${sign.duration} ease-in ${sign.delay} infinite`,
                  opacity: 0,
                }}
              />
            ))}
          </div>
        )}

        {/* Layer 4: Streetlamps — warm amber orbs */}
        {riding && (
          <div className="absolute inset-0 overflow-hidden" style={{ zIndex: 3 }}>
            {STREETLAMPS.map((lamp, i) => (
              <div
                key={i}
                className="absolute"
                style={{
                  left: lamp.left,
                  top: '20%',
                  width: trip >= 60 ? 12 : 8,
                  height: trip >= 60 ? 12 : 8,
                  borderRadius: '50%',
                  background: trip >= 60 ? '#ffdd66' : '#ffbb44',
                  boxShadow: trip >= 60
                    ? '0 0 30px #ffdd66, 0 0 60px #ffaa2280, 0 0 90px #ff880060'
                    : '0 0 20px #ffbb44, 0 0 40px #ffaa2280, 0 0 60px #ff880040',
                  animation: `streetlamp-pass ${lamp.duration} linear ${lamp.delay} infinite`,
                  opacity: 0,
                }}
              />
            ))}
          </div>
        )}

        {/* Layer 5: Rain */}
        {riding && (
          <div className="absolute inset-0 overflow-hidden" style={{ zIndex: 4 }}>
            {RAIN_DROPS.map((drop, i) => (
              <div
                key={i}
                className="driving-rain-drop"
                style={{
                  left: drop.left,
                  height: drop.height,
                  animationDelay: drop.delay,
                  animationDuration: drop.duration,
                  opacity: trip >= 60 ? drop.opacity * 1.5 : drop.opacity,
                  top: '-5%',
                  transform: trip >= 70 ? `rotate(${12 + Math.sin(i) * 15}deg)` : 'rotate(12deg)',
                }}
              />
            ))}
          </div>
        )}

        {/* Layer 6: Road with perspective + curves */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{
            height: '45%',
            background: trip >= 70
              ? 'linear-gradient(to bottom, #0d0d1a 0%, #111118 30%, #1a1428 100%)'
              : 'linear-gradient(to bottom, #0d0d14 0%, #111118 30%, #141420 100%)',
            zIndex: 5,
          }}
        >
          {/* Road perspective trapezoid — shifts with curve */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: `polygon(${35 + roadCurve * 0.8}% 0%, ${65 + roadCurve * 0.8}% 0%, ${100 + roadCurve * 0.2}% 100%, ${0 + roadCurve * 0.2}% 100%)`,
              background: trip >= 70
                ? 'linear-gradient(to bottom, #1a1a2e 0%, #1e1e34 50%, #28223a 100%)'
                : 'linear-gradient(to bottom, #1a1a24 0%, #1e1e28 50%, #222230 100%)',
              transition: 'clip-path 0.15s ease-out',
            }}
          >
            {/* Center line — SVG curve instead of straight div */}
            {riding && (
              <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                <defs>
                  <pattern id="center-dash" patternUnits="userSpaceOnUse" width="4" height="12" patternTransform="rotate(0)">
                    <rect width="4" height="6" fill="rgba(200, 180, 100, 0.5)" />
                  </pattern>
                </defs>
                {/* Curving center line */}
                <path
                  d={`M ${50 + roadCurve * 1.2} 0 Q ${50 + roadCurve * 0.5} 50 50 100`}
                  stroke="url(#center-dash)"
                  strokeWidth="1.5"
                  fill="none"
                  className="driving-road-lines-svg"
                />
                {/* Left road edge */}
                <path
                  d={`M ${5 + roadCurve * 0.9} 0 Q ${5 + roadCurve * 0.4} 50 0 100`}
                  stroke="rgba(100, 100, 120, 0.2)"
                  strokeWidth="0.5"
                  fill="none"
                />
                {/* Right road edge */}
                <path
                  d={`M ${95 + roadCurve * 0.9} 0 Q ${95 + roadCurve * 0.4} 50 100 100`}
                  stroke="rgba(100, 100, 120, 0.2)"
                  strokeWidth="0.5"
                  fill="none"
                />
              </svg>
            )}
          </div>

          {/* Layer 7: Wet reflections on road — shifts with curve */}
          {riding && (
            <div
              className="absolute bottom-0 left-0 right-0"
              style={{
                height: '70%',
                background: trip >= 60
                  ? 'linear-gradient(to bottom, transparent, rgba(200, 80, 255, 0.06), rgba(255, 100, 150, 0.05), transparent)'
                  : 'linear-gradient(to bottom, transparent, rgba(255, 180, 60, 0.04), rgba(200, 100, 255, 0.03), transparent)',
                clipPath: `polygon(${35 + roadCurve * 0.8}% 0%, ${65 + roadCurve * 0.8}% 0%, ${100 + roadCurve * 0.2}% 100%, ${0 + roadCurve * 0.2}% 100%)`,
                animation: 'reflection-shimmer 2s ease-in-out infinite',
                zIndex: 6,
              }}
            />
          )}
        </div>

        {/* Layer 8: Headlight sweep */}
        {riding && (
          <div
            className="driving-headlight absolute"
            style={{
              top: '35%',
              left: '-10%',
              right: '-10%',
              height: 60,
              background: trip >= 60
                ? 'radial-gradient(ellipse 200px 60px at center, rgba(220, 200, 255, 0.5), rgba(200, 180, 255, 0.2) 40%, transparent 70%)'
                : 'radial-gradient(ellipse 200px 60px at center, rgba(255, 255, 220, 0.5), rgba(255, 255, 200, 0.2) 40%, transparent 70%)',
              zIndex: 7,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>

      {/* Layer 9: Film grain overlay */}
      <div className="paper-grain absolute inset-0" style={{ zIndex: 10, opacity: trip >= 60 ? 0.4 : 0.25 }} />

      {/* Trip overlay: color wash at high trippiness */}
      {trip >= 70 && riding && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            zIndex: 11,
            background: `radial-gradient(ellipse at center, transparent 30%, rgba(${Math.floor(128 + Math.sin(elapsed / 2000) * 60)}, 0, ${Math.floor(128 + Math.cos(elapsed / 1500) * 60)}, ${Math.min(0.15, (trip - 70) / 200)}) 100%)`,
          }}
        />
      )}

      {/* Layer 10 & 11: Dashboard + Driver silhouette */}
      <div className="absolute bottom-0 left-0 right-0" style={{ zIndex: 20 }}>
        {/* Dashboard silhouette */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{
            height: 140,
            background: 'linear-gradient(to top, #050508 0%, #0a0a12 60%, transparent 100%)',
          }}
        >
          {/* Instrument glow */}
          <div
            className="driving-dash-glow absolute"
            style={{
              bottom: 10,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 200,
              height: 40,
              background: trip >= 60
                ? 'radial-gradient(ellipse at center, rgba(200, 100, 255, 0.15), transparent 70%)'
                : 'radial-gradient(ellipse at center, rgba(255, 170, 50, 0.12), transparent 70%)',
            }}
          />
        </div>

        {/* Driver silhouette on left */}
        <div
          className="absolute bottom-0 left-0"
          style={{
            width: 640,
            height: 840,
            zIndex: 21,
            pointerEvents: 'none',
          }}
        >
          <svg viewBox="0 0 160 210" className="w-full h-full" preserveAspectRatio="xMinYMax meet">
            <defs>
              {/* Subtle edge highlight for depth */}
              <linearGradient id="driver-edge" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0c0c14" />
                <stop offset="100%" stopColor="#060609" />
              </linearGradient>
            </defs>

            {/* === FEDORA === */}
            {/* Hat crown — tall, slightly pinched */}
            <path
              d="M68,28 Q68,10 85,8 Q102,10 102,28 L100,34 L70,34 Z"
              fill="#070710"
            />
            {/* Crown pinch/crease */}
            <path d="M74,12 Q85,18 96,12" stroke="#0d0d18" strokeWidth="1.5" fill="none" />
            {/* Hat brim — wide, angled, classic fedora shape */}
            <path
              d="M48,34 Q50,28 70,30 L100,30 Q120,28 122,34 Q124,40 105,38 L65,38 Q46,40 48,34 Z"
              fill="#060609"
            />
            {/* Brim underside shadow */}
            <path
              d="M52,36 Q55,42 85,42 Q115,42 118,36"
              stroke="#050508" strokeWidth="2" fill="none" opacity="0.6"
            />
            {/* Hat band */}
            <rect x="69" y="30" width="32" height="3" rx="1" fill="#0a0a14" />

            {/* === HEAD === */}
            {/* Face silhouette — slightly turned, angular jaw */}
            <path
              d="M68,40 Q62,44 60,55 Q58,65 62,74 Q66,82 72,86 L78,88 Q85,90 92,88 L98,84 Q106,78 108,68 Q110,58 108,48 Q106,40 100,38 Z"
              fill="#060609"
            />
            {/* Ear */}
            <path
              d="M108,56 Q114,56 115,62 Q116,68 112,70 Q108,68 108,62 Z"
              fill="#070710"
            />
            {/* Jaw line — strong, 1950s angular */}
            <path d="M62,74 Q68,84 78,88" stroke="#0a0a14" strokeWidth="0.8" fill="none" />
            {/* Nose profile hint */}
            <path d="M60,58 Q56,62 58,66" stroke="#0a0a14" strokeWidth="0.8" fill="none" />

            {/* === NECK & COLLAR === */}
            <path
              d="M72,88 L68,98 Q66,104 70,106 L78,108 Q85,110 92,108 L100,106 Q104,104 102,98 L98,88"
              fill="#060609"
            />
            {/* Shirt collar — open, 1950s style */}
            <path d="M70,106 L64,116 Q62,120 66,120 L76,112" fill="#070710" />
            <path d="M100,106 L106,116 Q108,120 104,120 L94,112" fill="#070710" />
            {/* Collar points */}
            <path d="M64,116 L58,122" stroke="#0c0c16" strokeWidth="0.6" fill="none" />
            <path d="M106,116 L112,122" stroke="#0c0c16" strokeWidth="0.6" fill="none" />

            {/* === BODY / COAT === */}
            <path
              d="M35,210 L35,145 Q35,120 55,110 L66,106 Q75,102 85,104 Q95,102 104,106 L115,110 Q135,120 135,145 L135,210 Z"
              fill="url(#driver-edge)"
            />
            {/* Coat lapel lines */}
            <path d="M66,120 L72,145" stroke="#0a0a14" strokeWidth="0.6" fill="none" />
            <path d="M104,120 L98,145" stroke="#0a0a14" strokeWidth="0.6" fill="none" />

            {/* === LEFT ARM (on window sill) === */}
            <path
              d="M35,210 L28,170 Q24,155 30,146 L42,136 Q52,130 54,138 L48,210 Z"
              fill="#060609"
            />
            {/* Left hand on sill */}
            <path
              d="M26,146 Q22,142 24,138 Q28,134 32,136 L36,140 Q38,144 34,148 Z"
              fill="#060609"
            />
            {/* Finger details on sill */}
            <path d="M25,140 L22,138" stroke="#0a0a14" strokeWidth="0.4" fill="none" />
            <path d="M28,138 L26,135" stroke="#0a0a14" strokeWidth="0.4" fill="none" />

            {/* === STEERING WHEEL === */}
            <ellipse cx="130" cy="165" rx="22" ry="22" fill="none" stroke="#0c0c16" strokeWidth="3" />
            {/* Wheel center / hub */}
            <circle cx="130" cy="165" r="5" fill="#0a0a12" />
            {/* Wheel spokes */}
            <line x1="130" y1="143" x2="130" y2="160" stroke="#0a0a14" strokeWidth="2" />
            <line x1="130" y1="170" x2="130" y2="187" stroke="#0a0a14" strokeWidth="2" />
            <line x1="108" y1="165" x2="125" y2="165" stroke="#0a0a14" strokeWidth="2" />

            {/* === RIGHT HAND on wheel (animated) === */}
            <g className="driving-hand-right">
              <path
                d="M140,148 Q146,144 150,148 Q152,152 148,155 L142,156 Q138,154 138,150 Z"
                fill="#060609"
              />
              {/* Knuckle lines */}
              <path d="M142,150 L144,148" stroke="#0a0a14" strokeWidth="0.4" fill="none" />
              <path d="M145,151 L147,149" stroke="#0a0a14" strokeWidth="0.4" fill="none" />
            </g>

            {/* === RIGHT ARM (reaching to wheel) === */}
            <path
              d="M115,130 Q122,138 130,148 Q136,155 140,152 L142,148 Q138,140 128,132 Q120,125 115,126 Z"
              fill="#060609"
            />

            {/* === LEFT HAND on wheel (animated, lower grip) === */}
            <g className="driving-hand-left">
              <path
                d="M112,178 Q108,182 110,186 Q114,190 118,188 L120,182 Q120,178 116,176 Z"
                fill="#060609"
              />
              <path d="M114,180 L112,182" stroke="#0a0a14" strokeWidth="0.4" fill="none" />
            </g>
          </svg>
        </div>

        {/* Main UI Panel */}
        <div
          className="relative mx-auto max-w-xl px-6 pt-4 pb-6"
          style={{ zIndex: 25 }}
        >
          {/* Speedometer */}
          <div className="absolute -top-14 left-1/2 -translate-x-1/2 w-28 h-14 bg-[#0a0a12] rounded-t-full border-2 border-stone-700/50 flex items-end justify-center pb-2">
            <div className="text-red-500/80 font-mono text-lg">
              {riding ? (
                <span className={isSevereTrip ? '' : 'animate-pulse'}>
                  {speed}
                </span>
              ) : (
                '00'
              )}
              <span className="text-[10px] text-stone-600 ml-1">MPH</span>
            </div>
          </div>

          {/* Driver dialogue */}
          <div className="mb-4">
            <div className="text-stone-600 font-bold uppercase text-[10px] tracking-[0.2em] mb-1">
              {isNarratedDialogue ? '' : isSinister ? 'Morgan Hall' : 'Driver'}
            </div>
            <div
              className={`bg-black/60 border border-stone-800/60 rounded px-4 py-3 text-sm leading-relaxed ${
                isNarratedDialogue
                  ? 'font-[family-name:var(--font-typewriter)] text-purple-300/80 italic'
                  : 'font-[family-name:var(--font-typewriter)] text-stone-400'
              }`}
              style={{
                textShadow: isSinister && dialoguePhase >= 2
                  ? '0 0 8px rgba(255,50,50,0.3)'
                  : trip >= 60
                    ? `0 0 6px rgba(180,80,255,${Math.min(0.4, (trip - 60) / 100)})`
                    : 'none',
              }}
            >
              {driverText}
            </div>
          </div>

          {/* Ride progress + controls */}
          {riding ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 bg-stone-900 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 ease-linear"
                    style={{
                      width: `${Math.min((elapsed / rideDuration) * 100, 100)}%`,
                      background: trip >= 60
                        ? `linear-gradient(to right, #6b21a8, #c026d3)`
                        : '#92400e99',
                    }}
                  />
                </div>
                <span className="text-stone-600 text-xs font-mono">
                  {targetNode?.label || '...'}
                </span>
              </div>
              {!arriving && (
                <button
                  onClick={() => arrive()}
                  className="self-end text-stone-600 hover:text-stone-400 uppercase text-[10px] tracking-[0.15em] font-bold transition-colors mt-1"
                >
                  Skip to arrival
                </button>
              )}
              {arriving && (
                <div className="text-stone-600 text-xs text-center animate-pulse">
                  Arriving...
                </div>
              )}
            </div>
          ) : (
            /* Destination picker — shown when no travelTarget was pre-set */
            <div className="flex flex-col gap-2">
              <div className="text-stone-600 uppercase text-[10px] tracking-[0.2em] mb-1">
                Destination
              </div>
              {pickerDestinations.map((dest) => (
                <button
                  key={dest.nodeId}
                  onClick={() => handleSelectDestination(dest.nodeId)}
                  className="group relative w-full text-left px-4 py-2.5 bg-stone-900/60 hover:bg-stone-800/80 border border-stone-800/50 hover:border-stone-600/50 rounded transition-all duration-200"
                >
                  <span className="text-stone-300 font-bold text-sm uppercase tracking-wide">
                    {dest.label}
                  </span>
                  <span className="block text-stone-600 text-xs mt-0.5">
                    {dest.description}
                  </span>
                </button>
              ))}
              <button
                onClick={handleCancel}
                className="mt-2 text-red-900/60 hover:text-red-700/80 uppercase font-bold text-[10px] tracking-[0.15em] text-right transition-colors"
              >
                Get Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Idle overlay when not yet riding */}
      {!riding && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ zIndex: 8 }}>
          <div className="text-stone-700/30 font-[family-name:var(--font-typewriter)] text-sm tracking-[0.3em] uppercase">
            Waiting...
          </div>
        </div>
      )}
    </div>
  );
};
