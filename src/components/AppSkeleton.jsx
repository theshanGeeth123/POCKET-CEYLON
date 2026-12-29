import React from 'react'
import { WifiOff, RefreshCw, Layers } from 'lucide-react'

// Simplified real Sri Lanka coastline extracted from public/basemap.bin (viewBox 0 0 200 320)
export const SRI_LANKA_MAIN_PATH =
  'M19.1,141.1 18.2,134.8 25.1,121.7 21.1,133.5 24.6,131.1 21.6,135.5 21.5,149.6 28.7,150.6 25.4,133.1 38.2,96.0 32.8,78.1 37.5,79.2 46.3,70.2 50.4,52.7 45.2,45.7 55.1,38.6 45.1,29.9 54.6,34.3 56.1,31.9 62.7,41.2 70.9,37.1 54.4,25.7 56.1,31.7 36.7,22.8 34.2,17.1 43.2,13.0 60.0,12.8 67.9,24.6 102.2,53.3 113.5,76.3 132.9,101.4 134.4,109.4 131.0,107.0 132.0,112.2 127.5,109.4 125.4,113.1 129.4,112.1 133.3,116.0 139.9,111.0 142.5,113.3 151.4,147.5 157.3,151.3 159.2,161.9 168.5,169.6 174.8,180.6 180.8,201.8 181.8,224.6 177.9,244.1 167.9,265.1 140.3,286.8 101.9,298.9 85.7,307.9 54.7,297.9 45.9,287.4 28.0,231.5 31.5,227.9 27.5,210.9 31.8,217.8 28.3,210.6 26.0,172.9 19.1,141.1 Z'

export const SRI_LANKA_ISLETS = [
  'M15.4,69.8 21.0,67.0 29.7,69.1 35.8,76.9 32.8,78.1 24.4,70.9 15.4,69.8 Z',
  'M32.7,22.3 39.4,28.8 31.6,27.2 29.3,22.1 32.7,22.3 Z',
  'M19.9,35.2 15.1,33.8 19.1,39.2 19.9,35.2 Z',
]

export function IslandSkeleton({ slow, offline, error, onRetry, onSwitchLite }) {
  const isLost = offline || error
  const title = offline
    ? 'Connection lost'
    : error
      ? 'Could not load 3D island'
      : slow
        ? 'Slow connection — still loading 3D island…'
        : 'Loading 3D Sri Lanka…'

  return (
    <div
      className={`pc-skeleton-stage${isLost ? ' is-error' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={title}
    >
      <div className="pc-skel-hero" aria-hidden="true">
        <span className="pc-skel-pill pc-skel-w-sm" />
        <span className="pc-skel-line pc-skel-h-lg pc-skel-w-lg" />
        <span className="pc-skel-line pc-skel-h-lg pc-skel-w-md" />
        <span className="pc-skel-line pc-skel-h-sm pc-skel-w-full" />
        <div className="pc-skel-row">
          <span className="pc-skel-btn" />
          <span className="pc-skel-btn pc-skel-w-sm" />
        </div>
        <div className="pc-skel-row">
          <span className="pc-skel-btn pc-skel-gold" />
          <span className="pc-skel-btn" />
        </div>
      </div>

      <div className="pc-skel-island" aria-hidden="true">
        <span className="pc-skel-ring" />
        <span className="pc-skel-ring pc-skel-ring-outer" />
        <svg viewBox="0 0 200 320" className="pc-skel-shape">
          <defs>
            <linearGradient id="pc-sl-shimmer" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9ed7c8" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#ffe4a0" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#9ed7c8" stopOpacity="0.14" />
            </linearGradient>
          </defs>
          <path d={SRI_LANKA_MAIN_PATH} fill="url(#pc-sl-shimmer)" />
          {SRI_LANKA_ISLETS.map((d, i) => (
            <path key={i} d={d} fill="url(#pc-sl-shimmer)" />
          ))}
        </svg>
      </div>

      <div className="pc-skel-status glass">
        <div className="pc-skel-status-row">
          {isLost ? <WifiOff size={16} className="pc-skel-ico-warn" /> : <span className="pc-skel-dot" />}
          <span>{title}</span>
        </div>
        {(slow || isLost) && (
          <div className="pc-skel-actions">
            {onRetry && (
              <button type="button" className="pc-skel-action" onClick={onRetry}>
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            )}
            {onSwitchLite && (
              <button type="button" className="pc-skel-action pc-skel-action-gold" onClick={onSwitchLite}>
                <Layers size={14} />
                <span>Open 2D Lite</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function PanelSkeleton({ label = 'Loading…' }) {
  return (
    <div className="pc-panel-skeleton" role="status" aria-live="polite" aria-label={label}>
      <div className="pc-panel-skel-card glass">
        <div className="pc-skel-row">
          <span className="pc-skel-pill pc-skel-w-sm" />
          <span className="pc-skel-pill pc-skel-w-xs" />
        </div>
        <span className="pc-skel-line pc-skel-h-lg pc-skel-w-lg" />
        <span className="pc-skel-line pc-skel-h-sm pc-skel-w-full" />
        <span className="pc-skel-line pc-skel-h-sm pc-skel-w-md" />
        <div className="pc-panel-skel-grid">
          <span className="pc-skel-tile" />
          <span className="pc-skel-tile" />
          <span className="pc-skel-tile" />
        </div>
        <small className="pc-panel-skel-label">{label}</small>
      </div>
    </div>
  )
}
