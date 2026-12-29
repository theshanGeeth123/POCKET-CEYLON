// Adaptive Device & Network Capability Engine (Tier 0 / Tier 1 / Tier 2)
// Tier 0: Save-Data / 2G / No WebGL -> Static/SVG 2D Lite, minimal data
// Tier 1: Low-end Android (<= 3GB RAM, <= 4 cores, 3G, weak GPU) -> 2D Lite default, opt-in 3D
// Tier 2: High-performance flagship mobile / desktop -> Full 3D WebGL2 + progressive fidelity

const MODE_KEY = 'pc-perf-mode'

function probeGPU() {
  if (typeof document === 'undefined') return { ok: true, isWeakMobile: false }
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!gl) return { ok: false, isWeakMobile: true }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : ''
    const isSoftware = /swiftshader|llvmpipe|software|mesa offscreen/i.test(renderer)
    const isWeakMobile = /adreno\s*\(tm\)\s*[345]\d\d|mali-[gt][0-5]\d|powervr/i.test(renderer)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return { ok: !isSoftware, isWeakMobile, renderer }
  } catch {
    return { ok: false, isWeakMobile: true }
  }
}

export function detectHardwareTier() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { tier: 2, reasons: [], saveData: false, slowNet: false, gpuOk: true }
  }
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {}
  const saveData = Boolean(conn.saveData)
  const slowNet =
    ['slow-2g', '2g', '3g'].includes(conn.effectiveType) || (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 2.0)
  const lowRam = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 3
  const lowCpu = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  const gpu = probeGPU()

  const reasons = []
  if (saveData) reasons.push('Save-Data enabled')
  if (slowNet) reasons.push(`Slow network (${conn.effectiveType || '<2Mbps'})`)
  if (!gpu.ok) reasons.push('No hardware WebGL2')
  if (lowRam) reasons.push(`Low RAM (${navigator.deviceMemory}GB)`)
  if (gpu.isWeakMobile) reasons.push('Entry-level mobile GPU')
  if (coarse && lowCpu) reasons.push('Low-core mobile CPU')

  if (saveData || !gpu.ok || ['slow-2g', '2g'].includes(conn.effectiveType)) {
    return { tier: 0, reasons, saveData, slowNet, gpuOk: gpu.ok }
  }
  if (slowNet || lowRam || gpu.isWeakMobile || (coarse && lowCpu)) {
    return { tier: 1, reasons, saveData, slowNet, gpuOk: gpu.ok }
  }
  return { tier: 2, reasons, saveData, slowNet, gpuOk: gpu.ok }
}

export function getSavedPerfMode() {
  try {
    const v = localStorage.getItem(MODE_KEY)
    return v === 'lite' || v === '3d' ? v : 'auto'
  } catch {
    return 'auto'
  }
}

export function setSavedPerfMode(mode) {
  try {
    localStorage.setItem(MODE_KEY, mode)
  } catch {
    // ignore storage errors
  }
}

export function resolveEffectiveTier(mode = getSavedPerfMode(), hw = detectHardwareTier()) {
  if (mode === 'lite') return 1
  if (mode === '3d') return hw.gpuOk ? 2 : 1
  return hw.tier
}

export function applyTierAttributes(tier) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.tier = String(tier)
  root.classList.toggle('tier-lite', tier < 2)
  root.classList.toggle('tier-high', tier >= 2)
}
