
import React from 'react';
import { useGame } from '../context/GameContext';
import { MAP_NODES, MAP_CONNECTIONS } from '../constants';

// Per-node label offsets to avoid overlapping connections/nodes
const LABEL_OFFSETS: Record<string, { dx: number; dy: number; anchor: string }> = {
  chinatown:   { dx: 0,  dy: 5,   anchor: 'middle' },
  black_cat:   { dx: 0,  dy: 5,   anchor: 'middle' },
  vesuvio:     { dx: 0,  dy: -3.5, anchor: 'middle' },
  city_lights: { dx: 0,  dy: 5,   anchor: 'middle' },
  pad:         { dx: 0,  dy: -3.5, anchor: 'middle' },
  telegraph:   { dx: 0,  dy: 5,   anchor: 'middle' },
  warehouse:   { dx: 0,  dy: 5,   anchor: 'middle' },
};

export const OverworldMap: React.FC = () => {
  const { state, dispatch } = useGame();
  const isCiv = state.role === 'CIVILIAN';

  const handleTravel = (nodeId: string) => {
    if (state.isLoading || state.location.nodeId === nodeId) return;

    if (nodeId === 'pad' && state.role === 'CIVILIAN' && !state.visitedNodes.includes('pad')) {
        dispatch({ type: 'SET_TRAVEL_TARGET', payload: nodeId });
        dispatch({ type: 'SET_MODAL', payload: 'BUZZER' });
        return;
    }
    dispatch({ type: 'SET_TRAVEL_TARGET', payload: nodeId });
    dispatch({ type: 'SET_MODAL', payload: 'DRIVING' });
  };

  // Color palettes
  const colors = isCiv ? {
    bg: '#e3dfd3',
    border: 'border-stone-400',
    water: '#b8ccd8',
    waterEdge: '#9bb5c4',
    street: '#c4b9a8',
    streetFine: 'rgba(139,119,80,0.15)',
    gridLine: 'rgba(139,119,80,0.08)',
    connection: '#8c7b75',
    connectionDim: 'rgba(140,123,117,0.2)',
    nodeDefault: '#4a4440',
    nodeCurrent: '#8b0000',
    nodeDanger: '#8b0000',
    nodeSafe: '#2d5a2d',
    nodeUnknown: '#5a5550',
    text: '#2a2a2a',
    textDim: 'rgba(42,42,42,0.5)',
    pulse: '#8b0000',
    labelBg: 'rgba(228,223,211,0.85)',
    fog: '#e3dfd3',
  } : {
    bg: '#050505',
    border: 'border-emerald-900',
    water: '#021a0e',
    waterEdge: '#03260f',
    street: '#0a1f0a',
    streetFine: 'rgba(16,185,129,0.06)',
    gridLine: 'rgba(16,185,129,0.04)',
    connection: '#064e3b',
    connectionDim: 'rgba(6,78,59,0.2)',
    nodeDefault: '#10b981',
    nodeCurrent: '#39ff14',
    nodeDanger: '#ff3333',
    nodeSafe: '#10b981',
    nodeUnknown: '#065f46',
    text: '#10b981',
    textDim: 'rgba(16,185,129,0.4)',
    pulse: '#39ff14',
    labelBg: 'rgba(5,5,5,0.8)',
    fog: '#050505',
  };

  const nodeColor = (type: string, isCurrent: boolean) => {
    if (isCurrent) return colors.nodeCurrent;
    if (type === 'DANGER') return colors.nodeDanger;
    if (type === 'SAFE') return colors.nodeSafe;
    return colors.nodeUnknown;
  };

  return (
    <div className={`
      relative w-full mx-auto rounded-lg overflow-hidden border-2 shadow-inner select-none transition-colors
      ${isCiv ? 'bg-[#e3dfd3] border-stone-400' : 'bg-[#050505] border-emerald-900'}
    `} style={{ aspectRatio: '5/2' }}>
      {/* Toggle Button */}
      <button
          onClick={() => dispatch({ type: 'SET_VIEW_MODE', payload: 'LOCAL' })}
          className={`
              absolute top-1.5 right-1.5 z-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest border transition-all
              ${isCiv ? 'bg-paper-bg/90 text-stone-700 border-stone-500 hover:bg-white hover:text-stone-900' : 'bg-black/80 text-emerald-600 border-emerald-700 hover:bg-emerald-950 hover:text-emerald-400'}
          `}
      >
          Interior
      </button>

      <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="xMidYMid meet">
        <defs>
          {/* Bay water gradient */}
          <linearGradient id="bay-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.water} stopOpacity="0.6" />
            <stop offset="100%" stopColor={colors.water} stopOpacity="0" />
          </linearGradient>
          {/* Fog fade at edges */}
          <linearGradient id="fog-left" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={colors.fog} stopOpacity="0.8" />
            <stop offset="100%" stopColor={colors.fog} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="fog-right" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stopColor={colors.fog} stopOpacity="0.6" />
            <stop offset="100%" stopColor={colors.fog} stopOpacity="0" />
          </linearGradient>
          {/* Glow filter for current node */}
          <filter id="node-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* === BACKGROUND LAYERS === */}

        {/* Bay water along top */}
        <rect x="0" y="0" width="100" height="12" fill="url(#bay-water)" />
        {/* Faint shoreline */}
        <path
          d="M 0,7 Q 15,9 30,8 Q 50,6 65,7 Q 80,8 100,6"
          fill="none"
          stroke={colors.waterEdge}
          strokeWidth="0.3"
          opacity="0.5"
        />

        {/* Street grid — faint diagonal for Columbus Ave, horizontals for cross streets */}
        {/* Columbus Ave (the main diagonal through North Beach) */}
        <line x1="10" y1="38" x2="75" y2="10" stroke={colors.street} strokeWidth="0.8" opacity="0.25" />
        {/* Broadway */}
        <line x1="5" y1="25" x2="95" y2="25" stroke={colors.streetFine} strokeWidth="0.4" />
        {/* Grant Ave (vertical through Chinatown) */}
        <line x1="20" y1="5" x2="20" y2="38" stroke={colors.streetFine} strokeWidth="0.3" />
        {/* Montgomery St */}
        <line x1="35" y1="5" x2="30" y2="38" stroke={colors.streetFine} strokeWidth="0.3" />
        {/* Fine background grid */}
        {[10, 20, 30].map(y => (
          <line key={`hg-${y}`} x1="0" y1={y} x2="100" y2={y} stroke={colors.gridLine} strokeWidth="0.2" />
        ))}
        {[20, 40, 60, 80].map(x => (
          <line key={`vg-${x}`} x1={x} y1="0" x2={x} y2="40" stroke={colors.gridLine} strokeWidth="0.2" />
        ))}

        {/* === CONNECTIONS === */}
        {MAP_CONNECTIONS.map((conn, i) => {
          const start = MAP_NODES.find(n => n.id === conn.from);
          const end = MAP_NODES.find(n => n.id === conn.to);
          if (!start || !end) return null;

          const isVisible = state.visitedNodes.includes(start.id) || state.visitedNodes.includes(end.id);

          return (
            <line
              key={`conn-${i}`}
              x1={start.x} y1={start.y}
              x2={end.x} y2={end.y}
              stroke={isVisible ? colors.connection : colors.connectionDim}
              strokeWidth={isVisible ? "0.6" : "0.3"}
              strokeDasharray={isVisible ? "none" : "1 1"}
            />
          );
        })}

        {/* === NODES === */}
        {MAP_NODES.map((node) => {
          const isCurrent = state.location.nodeId === node.id;
          const isVisited = state.visitedNodes.includes(node.id);

          const isKnown = isVisited || MAP_CONNECTIONS.some(c =>
            (c.from === node.id && state.visitedNodes.includes(c.to)) ||
            (c.to === node.id && state.visitedNodes.includes(c.from))
          );

          if (!isKnown) return null;

          const fill = nodeColor(node.type, isCurrent);
          const r = isCurrent ? 2.2 : 1.6;
          const label = LABEL_OFFSETS[node.id] || { dx: 0, dy: 5, anchor: 'middle' };

          return (
            <g
              key={node.id}
              onClick={() => handleTravel(node.id)}
              className="cursor-pointer"
              opacity={state.isLoading ? 0.5 : 1}
              style={{ pointerEvents: state.isLoading ? 'none' : 'auto' }}
            >
              {/* Hover hit area (invisible, larger) */}
              <circle
                cx={node.x}
                cy={node.y}
                r={5}
                fill="transparent"
              />

              {/* Outer ring for DANGER nodes */}
              {node.type === 'DANGER' && isVisited && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r + 1.2}
                  fill="none"
                  stroke={colors.nodeDanger}
                  strokeWidth="0.3"
                  strokeDasharray="1 0.8"
                  opacity="0.5"
                />
              )}

              {/* Pulse animation for current location — proper SVG animate */}
              {isCurrent && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r}
                  fill="none"
                  stroke={colors.pulse}
                  strokeWidth="0.4"
                  opacity="0"
                >
                  <animate attributeName="r" from={String(r)} to={String(r + 4)} dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" from="0.7" to="0" dur="2s" repeatCount="indefinite" />
                </circle>
              )}

              {/* Main node dot */}
              <circle
                cx={node.x}
                cy={node.y}
                r={r}
                fill={fill}
                filter={isCurrent ? 'url(#node-glow)' : undefined}
              />
              {/* Inner highlight */}
              <circle
                cx={node.x - 0.4}
                cy={node.y - 0.4}
                r={r * 0.4}
                fill="white"
                opacity={isCiv ? 0.3 : 0.15}
              />

              {/* Label with background */}
              <rect
                x={node.x + label.dx - (node.label.length * 0.8)}
                y={node.y + label.dy - 2}
                width={node.label.length * 1.6}
                height={2.8}
                rx="0.5"
                fill={colors.labelBg}
              />
              <text
                x={node.x + label.dx}
                y={node.y + label.dy}
                textAnchor={label.anchor}
                fontSize="1.8"
                fontFamily="'Josefin Sans', sans-serif"
                fontWeight="600"
                fill={isVisited ? colors.text : colors.textDim}
                letterSpacing="0.05em"
              >
                {node.label}
              </text>
            </g>
          );
        })}

        {/* === FOG EDGES === */}
        <rect x="0" y="0" width="8" height="40" fill="url(#fog-left)" />
        <rect x="92" y="0" width="8" height="40" fill="url(#fog-right)" />

        {/* === DISTRICT LABEL === */}
        <text
          x="50"
          y="38.5"
          textAnchor="middle"
          fontSize="1.6"
          fontFamily="'Josefin Sans', sans-serif"
          fontWeight="700"
          letterSpacing="0.25em"
          fill={colors.textDim}
        >
          NORTH BEACH, SAN FRANCISCO
        </text>
      </svg>
    </div>
  );
};
