// Adaptive Display-Native Frame Pacer & Dynamic Quality Controller
// Never locks to a single frame rate (supports 60Hz, 90Hz, 120Hz ProMotion, 144Hz+).
// Measures actual display refresh cadence and per-frame render cost to dynamically
// scale DPR and visual effects so motion stays fluid on every device.

export function createAdaptivePacer(options = {}) {
  const {
    isCpu = false,
    minDprScale = isCpu ? 0.65 : 0.72,
    maxDprScale = 1.0,
    idleFps = isCpu ? 12 : 24,
  } = options

  // Estimated native display frame interval in ms (self-calibrates from rAF deltas)
  let nativeFrameMs = 16.67
  let calibratedSamples = 0
  let lastRafMs = 0
  let lastDrawMs = 0

  // Exponential moving averages for frame time and CPU/GPU draw cost
  let emaFrameMs = 16.67
  let emaDrawMs = 4
  let dprScale = 1.0
  let fxScale = 1.0
  let frameSkip = 0
  let skipCounter = 0

  function calibrateRefreshRate(rawDelta) {
    // Only sample plausible vsync intervals (3.5ms = ~285Hz down to 22ms = ~45Hz)
    if (rawDelta < 3.5 || rawDelta > 22) return
    if (calibratedSamples < 24) {
      // Track the lower-band minimum interval (true display vsync period)
      nativeFrameMs = calibratedSamples === 0 ? rawDelta : Math.min(nativeFrameMs * 0.92 + rawDelta * 0.08, rawDelta * 1.05)
      calibratedSamples++
    } else {
      // Slowly adapt if display changes refresh rate (e.g. ProMotion / Low Power Mode)
      if (rawDelta < nativeFrameMs * 0.88) {
        nativeFrameMs = nativeFrameMs * 0.85 + rawDelta * 0.15
      } else if (rawDelta > nativeFrameMs * 1.25 && rawDelta < 20) {
        nativeFrameMs = nativeFrameMs * 0.96 + rawDelta * 0.04
      }
    }
    // Snap cleanly near standard refresh rates to avoid jitter in budget math
    nativeFrameMs = Math.max(4.0, Math.min(20.0, nativeFrameMs))
  }

  return {
    /**
     * Call at the start of every requestAnimationFrame callback.
     * Returns { shouldRender, dt, dprScale, fxScale, estimatedHz }
     */
    beginFrame(nowMs, { active = true, dirty = false } = {}) {
      const rawRafDelta = lastRafMs > 0 ? nowMs - lastRafMs : nativeFrameMs
      lastRafMs = nowMs

      if (active || dirty) {
        calibrateRefreshRate(rawRafDelta)
      }

      // When completely idle (no interaction, no camera flight, not dirty),
      // gently relax ambient redraw cadence to save mobile battery & thermals.
      if (!active && !dirty) {
        const idleInterval = 1000 / idleFps
        if (lastDrawMs > 0 && nowMs - lastDrawMs < idleInterval) {
          return {
            shouldRender: false,
            dt: 0,
            dprScale,
            fxScale,
            estimatedHz: Math.round(1000 / nativeFrameMs),
          }
        }
      }

      // Under severe sustained thermal/CPU overload, allow graceful cadence step-down
      // instead of blocking the main thread or dropping touch responsiveness.
      if (!dirty && frameSkip > 0) {
        skipCounter = (skipCounter + 1) % (frameSkip + 1)
        if (skipCounter !== 0) {
          return {
            shouldRender: false,
            dt: 0,
            dprScale,
            fxScale,
            estimatedHz: Math.round(1000 / nativeFrameMs),
          }
        }
      }

      const rawDrawDelta = lastDrawMs > 0 ? nowMs - lastDrawMs : nativeFrameMs
      lastDrawMs = nowMs

      // Pure delta-time in seconds, clamped to prevent huge jumps after tab switch
      const dt = Math.max(0.001, Math.min(rawDrawDelta * 0.001, 0.083))

      if (rawDrawDelta > 2 && rawDrawDelta < 120) {
        emaFrameMs = emaFrameMs * 0.88 + rawDrawDelta * 0.12
      }

      return {
        shouldRender: true,
        dt,
        dprScale,
        fxScale,
        estimatedHz: Math.round(1000 / nativeFrameMs),
      }
    },

    /**
     * Call immediately after rendering a frame with the measured draw duration (ms).
     * Smoothly adjusts DPR and effects density to maintain native refresh fluidity.
     */
    endFrame(drawDurationMs, { active = true } = {}) {
      emaDrawMs = emaDrawMs * 0.85 + drawDurationMs * 0.15
      const budgetMs = nativeFrameMs * (isCpu ? 1.15 : 0.78)

      if (active) {
        if (emaDrawMs > budgetMs || emaFrameMs > nativeFrameMs * 1.45) {
          // Over budget: trim DPR first to keep native refresh rate silky
          dprScale = Math.max(minDprScale, dprScale - 0.03)
          fxScale = Math.max(0.35, fxScale - 0.05)
          if (dprScale <= minDprScale + 0.02 && emaDrawMs > nativeFrameMs * 1.6) {
            frameSkip = Math.min(isCpu ? 2 : 1, frameSkip + 1)
          }
        } else if (emaDrawMs < budgetMs * 0.55 && emaFrameMs < nativeFrameMs * 1.15) {
          // Plenty of headroom: recover crispness smoothly
          if (frameSkip > 0) {
            frameSkip = 0
          } else {
            dprScale = Math.min(maxDprScale, dprScale + 0.015)
            fxScale = Math.min(1.0, fxScale + 0.025)
          }
        }
      }
    },

    /** Reset pacing state after tab visibility change or resize */
    reset() {
      lastRafMs = 0
      lastDrawMs = 0
      frameSkip = 0
      skipCounter = 0
    },
  }
}

/**
 * Frame-rate-independent exponential smoothing factor.
 * Produces identical physical easing across 60Hz, 90Hz, 120Hz, 144Hz, or variable FPS.
 */
export function expDamp(speed, dt) {
  return 1 - Math.exp(-Math.max(0, dt) * speed)
}
