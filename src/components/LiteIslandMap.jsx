import React, { useState } from 'react'
import { Compass, Sparkles, MapPin } from 'lucide-react'

// Lightweight, zero-WebGL interactive 2D Sri Lanka map for Tier 0 / Tier 1 devices
// Uses < 15 KB total JS + SVG, 0 GPU contexts, 0 continuous rAF loops.
const PINS = [
  { id: 'jaffna', name: 'Jaffna', x: 146, y: 52, biome: 'Northern Peninsula' },
  { id: 'anuradhapura', name: 'Anuradhapura', x: 162, y: 158, biome: 'Cultural Triangle' },
  { id: 'trincomalee', name: 'Trincomalee', x: 244, y: 154, biome: 'East Coast' },
  { id: 'sigiriya', name: 'Sigiriya', x: 185, y: 204, biome: 'Cultural Triangle' },
  { id: 'kandy', name: 'Kandy', x: 176, y: 266, biome: 'Heritage Hill City' },
  { id: 'colombo', name: 'Colombo', x: 109, y: 312, biome: 'Urban Metro' },
  { id: 'nuwaraeliya', name: 'Nuwara Eliya', x: 188, y: 306, biome: 'Hill Country & Tea' },
  { id: 'ella', name: 'Ella', x: 215, y: 325, biome: 'Hill Country & Tea' },
  { id: 'yala', name: 'Yala', x: 248, y: 392, biome: 'Wildlife Park' },
  { id: 'galle', name: 'Galle Fort', x: 136, y: 416, biome: 'South Coast' },
  { id: 'matara', name: 'Matara', x: 174, y: 430, biome: 'South Coast' },
]

export default function LiteIslandMap({ onSelectPlace, onEnable3D, tierReasons = [] }) {
  const [hovered, setHovered] = useState(null)

  return (
    <div className="lite-map-shell" role="region" aria-label="2D Lite Sri Lanka Atlas">
      <div className="lite-map-banner">
        <div className="lite-map-badge">
          <Compass size={15} />
          <span>
            <strong>2D Lite Mode</strong> — Optimized for fast mobile &amp; low data
            {tierReasons.length > 0 ? ` (${tierReasons[0]})` : ''}
          </span>
        </div>
        <button type="button" className="lite-3d-btn" onClick={onEnable3D}>
          <Sparkles size={14} />
          <span>Switch to 3D Atlas</span>
        </button>
      </div>

      <div className="lite-map-canvas">
        <svg viewBox="0 0 340 480" className="lite-island-svg" aria-label="Interactive Sri Lanka Map">
          <defs>
            <radialGradient id="oceanGlow" cx="50%" cy="48%" r="55%">
              <stop offset="0%" stopColor="#0f6c74" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#042833" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="islandFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#69a554" />
              <stop offset="55%" stopColor="#357d50" />
              <stop offset="100%" stopColor="#26644a" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="340" height="480" fill="url(#oceanGlow)" />
          {/* Stylized Sri Lanka coastline silhouette */}
          <path
            d="M142,36 C158,34 166,44 176,56 C188,70 198,92 214,114 C232,138 256,156 266,184 C276,214 282,250 286,284 C290,322 284,358 264,386 C244,414 212,434 178,438 C148,440 122,424 106,396 C94,372 92,338 92,306 C92,272 96,238 102,204 C108,168 114,132 124,98 C130,76 130,42 142,36 Z"
            fill="url(#islandFill)"
            stroke="#9be9dc"
            strokeWidth="2.5"
            strokeOpacity="0.7"
          />
          {/* Central highlands contour hint */}
          <ellipse cx="186" cy="302" rx="42" ry="48" fill="#1e533e" fillOpacity="0.55" />
          {/* Colombo urban metro marker ring */}
          <circle cx="109" cy="312" r="14" fill="#d9c79e" fillOpacity="0.24" stroke="#ffcf6a" strokeDasharray="3 3" strokeWidth="1" />

          {PINS.map((p) => {
            const active = hovered === p.id
            return (
              <g
                key={p.id}
                className="lite-pin-group"
                transform={`translate(${p.x}, ${p.y})`}
                onClick={() => onSelectPlace?.(p.id)}
                onMouseEnter={() => setHovered(p.id)}
                onMouseLeave={() => setHovered(null)}
                role="button"
                tabIndex={0}
                aria-label={`Explore ${p.name}, ${p.biome}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectPlace?.(p.id)
                  }
                }}
              >
                <circle r={active ? 10 : 7} fill="#ffcf6a" fillOpacity={active ? 0.35 : 0.2} />
                <circle r={active ? 5.5 : 4.2} fill={p.id === 'colombo' ? '#e86a48' : '#ffcf6a'} stroke="#042833" strokeWidth="1.5" />
                <text
                  x={p.x > 190 ? 10 : -10}
                  y="4"
                  textAnchor={p.x > 190 ? 'start' : 'end'}
                  className="lite-pin-label"
                >
                  {p.name}
                </text>
              </g>
            )
          })}
        </svg>

        <div className="lite-pin-grid">
          {PINS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`lite-pin-chip${hovered === p.id ? ' active' : ''}`}
              onClick={() => onSelectPlace?.(p.id)}
              onMouseEnter={() => setHovered(p.id)}
              onMouseLeave={() => setHovered(null)}
            >
              <MapPin size={13} />
              <span>{p.name}</span>
              <small>{p.biome}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
