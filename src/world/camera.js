import { cos, sin, clamp, mix, PI, min, max } from './math.js'
import { viewOf } from './render.js'

export function layout(w, h, detail = false, quiet = false) {
  const narrow = w < 790,
    portrait = narrow && h > w,
    short = h < 600
  let cx = 0.61 * w,
    cy = 0.53 * h,
    k = min((h - (short ? 94 : 136)) / 16.2, (w * 0.6) / 13.5)
  if (w > 1780) cx = 0.595 * w
  if (narrow) {
    if (portrait) {
      const gap = h < 731 ? 144 : 164
      k = min((h - gap - 106) / 16.15, w / 15.09)
      cx = 0.5 * w
      cy = (h + gap - 104) * 0.5 + 0.023 * h
    } else {
      k = min((h - 94) / 16.1, (w * 0.6) / 13.5)
      cy = 0.54 * h
      cx = 0.6 * w
    }
  }
  if (quiet && !detail) {
    cx = w / 2
    cy = 0.535 * h
    k = min((h - 74) / 16.22, (w - 50) / 13.3)
  }
  if (detail) {
    if (portrait) {
      const shown = h - min(h * 0.55, 440)
      k = min(w / 5.74, (shown - 53) / 4.44) / 3.8
      cx = 0.5 * w
      cy = (shown + 70) * 0.5
    } else {
      const panel = clamp(w * 0.286, 325, 405)
      cx = w * 0.5 + (narrow ? 153 : panel * 0.56)
      cy = h * (short ? 0.54 : 0.535)
      k = min(h / 5.5, (w - (narrow ? 316 : panel) - 90) / 6.2) / 3.8
    }
  }
  return { k: max(7, k), cx, cy }
}
export function home(w, h, detail, quiet, angle = 0) {
  const box = layout(w, h, !!detail, quiet)
  return detail
    ? {
        ...box,
        yaw: detail.angle,
        pitch: detail.id === 'ella' ? 0.522 : 0.573,
        k: box.k * detail.scale,
        x: detail.position[0],
        y: detail.position[1],
        z: detail.position[2],
      }
    : { ...box, yaw: angle, pitch: 0.83, x: 0, y: 0, z: 0 }
}
export function angleDelta(target, from) {
  return Math.atan2(sin(target - from), cos(target - from))
}
export const interpolate = (from, to, t) => {
  const out = {}
  const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
  for (const k of ['x', 'y', 'z', 'cx', 'cy', 'pitch', 'k']) out[k] = mix(from[k], to[k], e)
  out.yaw = from.yaw + angleDelta(to.yaw, from.yaw) * e
  const hop = Math.hypot(to.x - from.x, to.y - from.y)
  if (hop > 3 && from.z * to.z > 0) {
    const arch = sin(PI * e)
    out.k *= 1 - 0.444 * arch
    out.pitch += 0.21 * arch
  }
  return out
}
export function shift(view, dx, dy) {
  const { c, s, v, k } = viewOf(view)
  view.x = clamp(view.x - (c * dx - (s * dy) / v) / k, -7.5, 7.5)
  view.y = clamp(view.y - (s * dx + (c * dy) / v) / k, -11, 11)
}
export function dock(label, current, w, h, compact) {
  let [x, y] = current.at(...label.label)
  const side = label.side
  const angle = Math.atan2(current.s, current.c)
  const sign = Math.abs(angle) < 0.82 ? side : x > current.ox ? 1 : -1
  const stem = compact ? 8 : clamp(current.k * 0.714, 14, 44)
  const endX = x + sign * stem,
    endY = y - (compact ? 10 : 18)
  return { x, y, sign, endX, endY, stem }
}
