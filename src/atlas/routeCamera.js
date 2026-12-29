import { clamp } from '../world/math.js'
import { viewOf } from '../world/render.js'

// The route mesh is rebuilt in a new local frame after adding a stop. Retain
// geographic centre, scale and orientation for an explicitly zoomed-in map.
export function rememberFrame(view, terrain, w, h) {
  const u = (w / 2 - view.ox) / view.k
  const v = (h / 2 - view.oy) / (view.k * view.v)
  const [east, north] = terrain.origin
  return {
    east: east + terrain.unit * (view.c * u - view.s * v),
    north: north - terrain.unit * (view.s * u + view.c * v),
    pixels: view.k / terrain.unit,
    yaw: Math.atan2(view.s, view.c),
    pitch: Math.asin(view.v),
  }
}
export function restoreFrame(frame, terrain, base, w, h) {
  const [east, north] = terrain.origin
  const zoom = clamp((frame.pixels * terrain.unit) / base.scale, 0.52, 13)
  const k = base.scale * zoom
  const V = viewOf({
    k,
    x: 0,
    y: 0,
    z: 0,
    cx: base.layerX + k * base.ox,
    cy: base.layerY + k * base.oy,
    yaw: frame.yaw,
    pitch: frame.pitch,
  })
  const [u, v] = V.at((frame.east - east) / terrain.unit, (north - frame.north) / terrain.unit)
  const wx = base.wx ?? 0,
    wy = base.wy ?? 0
  const targetX = (frame.east - east) / terrain.unit
  const targetY = (north - frame.north) / terrain.unit
  return {
    zoom,
    spin: frame.yaw - base.yaw,
    tilt: frame.pitch - base.pitch,
    tx: targetX - wx,
    ty: targetY - wy,
    dx: 0.5 - u / w,
    dy: 0.5 - v / h,
  }
}
