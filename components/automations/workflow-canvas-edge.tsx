'use client';

import React, { memo } from 'react';
import { EdgeProps, getBezierPath, Position } from 'reactflow';

export type EdgeExecutionStatus = 'idle' | 'active' | 'success' | 'error' | 'waiting';

interface BluewaveEdgeData {
  edgeStatus?: EdgeExecutionStatus;
  duration?: number;
  label?: string;
}

export const BluewaveAnimatedEdge = memo(function BluewaveAnimatedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition = Position.Right,
  targetPosition = Position.Left,
  style = {},
  data = {},
  markerEnd,
}: EdgeProps<BluewaveEdgeData>) {
  // Safety guard against unmounted, measuring or unpositioned nodes
  if (
    typeof sourceX !== 'number' ||
    typeof sourceY !== 'number' ||
    typeof targetX !== 'number' ||
    typeof targetY !== 'number' ||
    isNaN(sourceX) ||
    isNaN(sourceY) ||
    isNaN(targetX) ||
    isNaN(targetY)
  ) {
    return null;
  }

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition: sourcePosition || Position.Right,
    targetX,
    targetY,
    targetPosition: targetPosition || Position.Left,
  });

  if (!edgePath || edgePath.includes('undefined') || edgePath.includes('NaN')) {
    return null;
  }

  const edgeStatus: EdgeExecutionStatus = data?.edgeStatus || 'idle';

  // Determine stroke color and style according to state
  let strokeColor = '#334155'; // Muted dark blue/slate for idle
  let strokeWidth = 2;
  let strokeDasharray = undefined;
  let filterId = undefined;

  if (edgeStatus === 'active') {
    strokeColor = '#00E5A8'; // Electric neon green/cyan matching reference image
    strokeWidth = 2.5;
    filterId = `url(#edge-glow-${id})`;
  } else if (edgeStatus === 'success') {
    strokeColor = '#10B981'; // Completed subtle green
    strokeWidth = 2;
  } else if (edgeStatus === 'error') {
    strokeColor = '#EF4444'; // Failed red
    strokeWidth = 2;
  } else if (edgeStatus === 'waiting') {
    strokeColor = '#F59E0B'; // Waiting amber
    strokeWidth = 2;
    strokeDasharray = '5 5';
  }

  // Calculate approximate path length for particle duration (400ms - 800ms)
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const rawDist = Math.sqrt(dx * dx + dy * dy);
  const dist = isNaN(rawDist) ? 300 : rawDist;
  const particleDurationSeconds = Math.max(0.45, Math.min(0.8, dist / 400));
  const safeDur = isNaN(particleDurationSeconds) ? 0.6 : particleDurationSeconds;
  const durStr = `${safeDur.toFixed(2)}s`;

  return (
    <>
      <defs>
        {/* Glow filter for active edge */}
        <filter id={`edge-glow-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Linear gradient for energy particle and trail */}
        <linearGradient id={`trail-grad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00CFFF" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#00E5A8" stopOpacity="1" />
        </linearGradient>
      </defs>

      {/* Base Path (underneath) */}
      <path
        id={id}
        className="react-flow__edge-path transition-colors duration-300"
        d={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: strokeColor,
          strokeWidth,
          strokeDasharray,
          filter: filterId,
          strokeLinecap: 'round',
        }}
      />

      {/* Midpoint glowing cyan particle as seen in reference image 1 */}
      {edgeStatus !== 'active' && !isNaN(labelX) && !isNaN(labelY) && (
        <g className="pointer-events-none">
          <circle cx={labelX} cy={labelY} r="5" fill="#00E5A8" opacity="0.3" filter={`url(#edge-glow-${id})`} />
          <circle cx={labelX} cy={labelY} r="2.8" fill="#00CFFF" opacity="0.95" />
          <circle cx={labelX} cy={labelY} r="1.3" fill="#ffffff" opacity="1" />
        </g>
      )}

      {/* When ACTIVE: Animated Neon Glowing Flow with Traveling Particles & Trailing Light */}
      {edgeStatus === 'active' && (
        <g className="pointer-events-none">
          {/* Subtle animated moving dash along path */}
          <path
            d={edgePath}
            fill="none"
            stroke="#00E5A8"
            strokeWidth="3"
            strokeDasharray="14 180"
            strokeLinecap="round"
            style={{
              animation: `dashFlow ${durStr} linear infinite`,
            }}
          />

          {/* Trailing soft light packet 3 (faintest tail) */}
          <circle r="2" fill="#00CFFF" opacity="0.4">
            <animateMotion
              path={edgePath}
              dur={durStr}
              repeatCount="indefinite"
              rotate="auto"
              begin="-0.16s"
            />
          </circle>

          {/* Trailing soft light packet 2 (mid tail) */}
          <circle r="3.2" fill="#00E5A8" opacity="0.75">
            <animateMotion
              path={edgePath}
              dur={durStr}
              repeatCount="indefinite"
              rotate="auto"
              begin="-0.08s"
            />
          </circle>

          {/* Leading Glowing Particle (Bright Electric Green/Cyan) */}
          <circle
            r="5"
            fill={`url(#trail-grad-${id})`}
            filter={`url(#edge-glow-${id})`}
          >
            <animateMotion
              path={edgePath}
              dur={durStr}
              repeatCount="indefinite"
              rotate="auto"
            />
          </circle>

          {/* Core white highlight center for the leading particle */}
          <circle r="2.2" fill="#ffffff" opacity="0.95">
            <animateMotion
              path={edgePath}
              dur={durStr}
              repeatCount="indefinite"
              rotate="auto"
            />
          </circle>
        </g>
      )}

      {/* When WAITING: Subtle breathing amber pulse */}
      {edgeStatus === 'waiting' && (
        <circle r="3" fill="#F59E0B" opacity="0.8" className="animate-ping">
          <animateMotion
            path={edgePath}
            dur="1.5s"
            repeatCount="indefinite"
            rotate="auto"
          />
        </circle>
      )}

      {/* Optional edge label */}
      {data?.label && !isNaN(labelX) && !isNaN(labelY) && (
        <text
          x={labelX}
          y={labelY - 10}
          fill="#94a3b8"
          fontSize="10"
          textAnchor="middle"
          className="font-mono font-bold select-none pointer-events-none"
        >
          {data.label}
        </text>
      )}
    </>
  );
});
