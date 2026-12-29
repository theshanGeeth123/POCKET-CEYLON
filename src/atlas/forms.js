// Geometry is expressed in millimetre-like model units, [east,south,up].
import {
  sin,
  cos,
  tau,
  normal,
  cross,
  add,
  mul,
  sub,
  random,
  rgb,
  tint,
  dot,
  PI,
  mix,
  clamp,
} from '../world/math.js'
let rnd = random(38955)
export function reset(seed) {
  rnd = random(seed)
  faces.length = lights.length = 0
}
const range = (a, b) => a + (b - a) * rnd(),
  choose = (a) => a[Math.floor(rnd() * a.length)]
export const faces = [],
  lights = []
export const lamp = (x, y, z, r = 1) => lights.push([x, y, z, r])
const sun = normal([-0.75, -0.14, 1.13])
export function tri(a, b, c, color, alpha = 1, smooth = 0) {
  const no = normal(cross(sub(b, a), sub(c, a)))
  // Preserve the faceting of rocks, while keeping grass and leaves luminous.
  const side = dot(no, sun)
  const shade = mix(0.747 + 0.363 * Math.max(0, side) + 0.075 * no[2] + Math.min(0, side) * 0.113, 1, smooth)
  faces.push([a, b, c, tint(color, shade), alpha])
}
export function quad(a, b, c, d, k, alpha = 1, soft = 0) {
  tri(a, b, c, k, alpha, soft)
  tri(a, c, d, k, alpha, soft)
}
export function ring(x, y, z, r, sides = 12, ry = r, angle = 0) {
  return Array.from({ length: sides }, (_, i) => {
    const t = (i * tau) / sides + angle
    return [x + cos(t) * r, y + sin(t) * ry, z]
  })
}
export function join(a, b, k, jitter = 0, soft = 0) {
  for (let j = 0; j < a.length; j++) {
    const next = (j + 1) % a.length
    quad(a[j], a[next], b[next], b[j], jitter ? tint(k, 1 + range(-jitter, jitter)) : k, 1, soft)
  }
}
export function lid(a, col) {
  for (let j = 2; j < a.length; j++) tri(a[0], a[j - 1], a[j], col)
}
export function lathe(x, y, z, rings, sides = 12, aspect = 1, angle = 0, soft = 0) {
  let prev
  for (const [h, r, k] of rings) {
    const loop = ring(x, y, z + h, r, sides, r * aspect, angle)
    if (prev) join(prev, loop, k, 0, soft)
    prev = loop
  }
  lid(prev, rings.at(-1)[2])
}
export function cone(x, y, z, r1, r2, h, k, sides = 10) {
  lathe(
    x,
    y,
    z,
    [
      [0, r1],
      [h, r2, k],
    ],
    sides,
  )
}
export function tube(a, b, r, top, k, sides = 6) {
  const axis = normal(sub(b, a)),
    east = normal(cross(axis, Math.abs(axis[2]) < 0.96 ? [0, 0, 1] : [1, 0, 0])),
    north = cross(axis, east)
  const dirs = Array.from({ length: sides }, (_, i) =>
    add(mul(east, cos((i * tau) / sides)), mul(north, sin((i * tau) / sides))),
  )
  const dest = dirs.map((d) => add(b, mul(d, top)))
  join(
    dirs.map((d) => add(a, mul(d, r))),
    dest,
    k,
  )
  lid(dest, k)
}
export function box(x, y, z, w, d, h, k, a = 0, top = k, rake = 1) {
  const corners = (level, b) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => [
      x + (i * w * cos(a) - j * d * sin(a)) * 0.5 * b,
      y + (j * d * cos(a) + i * w * sin(a)) * 0.5 * b,
      z + level,
    ])
  const l = corners(0, 1),
    u = corners(h, rake)
  join(l, u, k)
  lid(u, top)
}
export function blob(x, y, z, w, d, h, k, sides = 7, rag = 0.15, soft = 0.1) {
  let prev = ring(x, y, z - h * 0.9, w * 0.45, sides, d * 0.45)
  for (const [f, r] of [
    [-0.18, 1],
    [0.54, 0.82],
    [0.91, 0.38],
  ]) {
    const curr = ring(x, y, z + h * f, w * r, sides, d * r, f * 0.2).map(([xx, yy, zz]) => [
      mix(x, xx, 1 + range(-rag, rag)),
      mix(y, yy, 1 + range(-rag, rag)),
      zz + h * range(-rag, rag),
    ])
    join(prev, curr, k, 0.06, soft)
    prev = curr
  }
  lid(prev, k)
}
export function house(x, y, z, w, d, h, a = 0, roof = 0xd24a20, walls = 0xfaf1cc) {
  box(x, y, z, w, d, h, walls, a)
  const point = (u, v, s) => [x + u * w * cos(a) - v * d * sin(a), y + u * w * sin(a) + v * d * cos(a), z + s]
  const corners = [point(-0.59, -0.6, h), point(0.59, -0.6, h), point(0.59, 0.6, h), point(-0.59, 0.6, h)],
    peak = h + d * 0.37
  const l = point(-0.32, 0, peak),
    r = point(0.32, 0, peak)
  quad(corners[0], corners[1], r, l, roof)
  quad(corners[2], corners[3], l, r, roof)
  tri(corners[1], corners[2], r, roof)
  tri(corners[3], corners[0], l, roof)
  for (let i = -1; i < 2; i++)
    box(...point(i * 0.315, 0.51, i ? h * 0.36 : 0), w * 0.13, d * 0.035, i ? h * 0.33 : h * 0.7, 0x233748, a)
}
export function tower(x, y, z, w, d, h, a = 0, facade = 0x2a566b, trim = 0xdbe3e6, roof = 0x3b4850) {
  box(x, y, z, w, d, h, facade, a, roof)
  const bands = Math.max(1, Math.min(6, Math.floor(h / 0.18)))
  for (let i = 1; i <= bands; i++) {
    const hz = (i / (bands + 1)) * h
    box(x, y, z + hz, w * 1.025, d * 1.025, 0.018, trim, a, trim)
  }
  if (h > 0.42) {
    box(x, y, z + h, w * 0.48, d * 0.48, 0.06, roof, a, trim)
  }
}
export function palmyra(x, y, z, h) {
  const mast = [x, y, z + h]
  tube([x, y, z - 0.06], mast, h * 0.042, h * 0.026, 0x6b5344, 6)
  for (let i = 0; i < 7; i++) {
    const t = i * (tau / 7) + rnd() * 0.25
    const r = h * 0.24
    const tip = [mast[0] + cos(t) * r, mast[1] + sin(t) * r, mast[2] + h * range(-0.04, 0.14)]
    const sideA = [mast[0] + cos(t - 0.35) * r * 0.6, mast[1] + sin(t - 0.35) * r * 0.6, mast[2] + h * 0.05]
    const sideB = [mast[0] + cos(t + 0.35) * r * 0.6, mast[1] + sin(t + 0.35) * r * 0.6, mast[2] + h * 0.05]
    const k = choose([0x477336, 0x5c8740, 0x3b632d])
    tri(mast, sideA, tip, k)
    tri(mast, tip, sideB, k)
  }
}
export function palm(x, y, z, h) {
  const a = rnd() * tau,
    r = range(0.05, 0.34) * h
  const mast = [x + cos(a) * r, y + sin(a) * r, z + h]
  tube([x, y, z - 0.06], mast, h * 0.047, h * 0.025, 0xad7548, 6)
  for (let i = 0; i < 9; i++) {
    const t = a + i * 2.4,
      l = h * (i < 6 ? 0.52 : 0.34) * range(0.9, 1.1),
      lift = i < 6 ? range(-0.32, 0.03) : range(0.22, 0.41)
    const p = (d, width, ht) => [
      mast[0] + l * (d * cos(t) - width * sin(t)),
      mast[1] + l * (d * sin(t) + width * cos(t)),
      mast[2] + h * (ht + d * lift),
    ]
    const k = choose([0x5c9e26, 0x98c632, 0x4e8c19, 0x167e43, 0x27934a, 0x72b62c])
    const mid = p(0.45, 0, 0.205),
      end = p(1, 0, 0)
    for (let side of [-1, 1]) {
      const lip = p(0.46, side * 0.185, 0.09)
      if (side > 0) {
        tri(mast, mid, lip, k)
        tri(mid, end, lip, k)
      } else {
        tri(mid, mast, lip, k)
        tri(end, mid, lip, k)
      }
    }
  }
}
