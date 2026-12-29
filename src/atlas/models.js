// Illustrated landmark kit. Mesh coordinates are east, south and up.
// Footprints, coastline, streets and relief are map-based. Details are artistic.
import {
  reset,
  faces,
  lights,
  lamp,
  tri,
  quad,
  ring,
  lid,
  join,
  cone,
  lathe,
  tube,
  box,
  house,
  tower,
  blob,
  palm,
  palmyra,
} from './forms.js'
import { sin, cos, clamp, tint, random, blend, normal, cross, sub } from '../world/math.js'
import { get, inArea, areas } from './catalog.js'
import { scenes } from './studios.js'
const cream = 0xffedc5,
  ivory = 0xfff8e3,
  gold = 0xffb32c,
  brick = 0xcb5530,
  stone = 0xc29b72,
  ink = 0x19394b,
  sky = 0x29b8c3
const leaves = [0x8db83b, 0x5fb046, 0x187749, 0xaac53c, 0x41813d, 0x135d3d, 0x4f953c]
const roofs = [0xcb4826, 0xfc8850, 0x247474, 0x355463, 0xdc622f, 0x9e3e31]
const hero = {
  dehiwala: 'n12585161277',
  avissawella: 'n3416931209',
  srijayewardenepurakotte: 'w307993496',
  negombo: 'w196057979',
  galle: 'light',
  ella: 'nine',
  sigiriya: 'lion',
  mirissa: 'w229404800',
  bentota: 'bentota-beach',
  weligama: 'w1134338129',
}
export function subject(area) {
  const a = areas[area]
  const ps = inArea(area)
  return (
    get(hero[area]) ||
    ps.find((p) => p.photo) ||
    ps.filter((p) => p.area === area).sort((b, c) => b.km - c.km)[0] ||
    a
  )
}
export function seedOf(id) {
  let h = 53
  for (const s of id) h = (Math.imul(31, h) + s.charCodeAt(0)) >>> 0
  return h
}
function tree(x, y, z, h, l) {
  cone(x, y, z - 0.02, h * 0.065, h * 0.046, h * 0.68, 0x74462e, 5)
  blob(x, y, z + h * 0.72, h * 0.39, h * 0.38, h * 0.41, l, 6)
}
function relief(d, x, y) {
  return (
    d[clamp(Math.round((1e6 - y) / 200), 0, 2100) * 1301 + clamp(Math.round((x - 7950000) / 200), 0, 1300)] ||
    0
  )
}
function shade(x, y, z, w, d) {
  lid(ring(x + 0.08, y + 0.055, z + 0.012, w, 12, d), 0x558252)
}
function church(h) {
  house(0, 0, 0, 1.5, 0.82, 0.83, 0, brick, ivory)
  for (let x of [-0.61, 0.61]) {
    box(x, 0.32, 0.01, 0.39, 0.38, 1.15, cream)
    box(x, 0.32, 1.12, 0.45, 0.42, 0.07, ivory)
    cone(x, 0.32, 1.18, 0.31, 0.024, 0.63, ink, 4)
    box(x, 0.32, 1.76, 0.028, 0.028, 0.29, gold)
    box(x, 0.32, 1.93, 0.14, 0.03, 0.03, gold)
    for (let i = 0; i < 2; i++) box(x, 0.52, 0.34 + i * 0.47, 0.11, 0.02, 0.23, ink)
  }
  box(0, 0.425, 0.01, 0.26, 0.03, 0.54, 0x6f4330)
}
export function landmark(p, x, y, z, s, record) {
  const start = faces.length,
    rand = random(seedOf(p.id)),
    k = p.kind,
    n = p.name.toLowerCase(),
    type = p.id
  let roof = roofs[Math.floor(rand() * roofs.length)],
    w = 1.52 + 0.55 * rand(),
    d = 0.65 + rand() * 0.4,
    h = 0.5 + rand() * 0.35
  const outline = record?.[4]
  if (outline?.length > 3) {
    const span = (i) => Math.max(...outline.map((pt) => pt[i])) - Math.min(...outline.map((pt) => pt[i]))
    w = clamp(span(0) / 55, 1.2, 2.1)
    d = clamp(span(1) / 55, 0.64, 1.25)
  }
  const porch = (x, y, z, w, h, num = 6) => {
    for (let i = 0; i < num; i++) cone(x - w / 2 + (i * w) / (num - 1), y, z, 0.046, 0.036, h, ivory, 7)
  }
  const step = (x, y, l, w) => {
    for (let i = 0; i < l; i++) box(x, y - i * 0.09, i * 0.048, w, 0.11, 0.055, stone)
  }
  const roofed = (cx, cy, cz, w, d, h, r) => {
    house(cx, cy, cz, w, d, h, 0, r, cream)
    porch(cx, cy + d * 0.57, cz, w, h, 5)
  }
  if (p.feature === 'dam') {
    lid(ring(0, -0.4, 0.35, 1.48, 30, 0.76), 0x2496af)
    for (const side of [-1, 1]) {
      blob(1.25 * side, -0.12, 0.24, 0.48, 0.68, 0.44, 0x618346)
      tree(1.25 * side, -0.15, 0.52, 0.59, leaves[2])
    }
    box(0, 0.23, 0, 2.55, 0.4, 0.62, stone)
    for (let j = -3; j <= 3; j++) {
      box(j * 0.3, 0.44, 0, 0.21, 0.04, 0.45, ink)
      box(j * 0.3, 0.48, 0, 0.18, 0.1, 0.34, 0x83dce1)
    }
    box(0, 0.25, 0.62, 2.63, 0.46, 0.07, cream)
    house(0.79, 0.17, 0.69, 0.42, 0.27, 0.23, 0, brick, ivory)
  } else if (
    ['water', 'wetland'].includes(p.feature) ||
    /limestone pools|rangala natural pool|kalu diya wala/i.test(n)
  ) {
    const pond = (r, z, color) =>
      lid(
        ring(0, 0, z, r, 32, r * 0.71).map(([x, y, z], i) => [
          x * (1 + 0.08 * cos(i * 0.98)),
          y * (1 + 0.09 * sin(i * 0.79)),
          z,
        ]),
        color,
      )
    pond(1.42, 0.06, 0x84ac55)
    pond(1.21, 0.09, 0x48bcb4)
    pond(1.05, 0.11, 0x167e96)
    for (let i = 0; i < 16; i++) {
      const a = i * 0.25 + 2.7
      tree(cos(a) * 1.34, sin(a) * 0.96, 0.03, 0.48 + rand() * 0.71, leaves[i % 6])
    }
    for (let j = 0; j < 9; j++)
      box(rand() * 1.16 - 0.58, rand() * 0.8 - 0.4, 0.126, 0.08 + rand() * 0.18, 0.018, 0.012, 0x8ddddd)
    for (let j = 0; j < 11; j++)
      cone(
        -0.8 + rand() * 0.4,
        0.56 + rand() * 0.16,
        0.04,
        0.034,
        0.01,
        0.21 + rand() * 0.21,
        leaves[j % 5],
        5,
      )
  } else if (p.feature === 'tree' || p.feature === 'tree_row') {
    lid(ring(0, 0, 0.04, 1.3, 20, 0.97), 0x89b349)
    tree(0, 0, 0.02, 2.08, leaves[2])
    for (let j = 0; j < 8; j++)
      tree(0.51 * cos(j * 0.785), 0.51 * sin(j * 0.785), 0.02, 1 + rand() * 0.43, leaves[j % 5])
  } else if (k === 'Stadium') {
    // The local bowl, turf and floodlights have separate meshes.
    const cricket = /cricket|saravanamuttu/.test(n),
      turf = cricket ? 0x659f32 : 0x4e9e64
    const rim = (r, z) => ring(0, 0, z, r, 32, r * 0.775)
    lid(rim(1.39, 0.029), cream)
    lid(rim(1.31, 0.035), cricket ? 0xc3db7d : brick)
    lid(rim(1.17, 0.041), turf)
    if (cricket) {
      box(0, 0, 0.045, 0.22, 0.82, 0.016, 0xd6bb79, 0.08)
      for (const y of [-0.3, 0.3]) box(0, y, 0.067, 0.24, 0.025, 0.005, ivory)
    } else {
      for (let y of [-0.54, 0, 0.54]) box(0, y, 0.05, 1.57, 0.024, 0.01, ivory)
      for (let x of [-0.79, 0.79]) box(x, 0, 0.05, 0.024, 1.1, 0.01, ivory)
    }
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 12
      if (i % 6 === 0) continue
      const x = cos(angle),
        y = sin(angle)
      for (let j = 0; j < 3; j++) {
        const r = 1.21 + j * 0.085
        box(
          x * r,
          y * r * 0.775,
          0.035,
          0.39,
          0.11,
          0.08 + j * 0.085,
          [ivory, sky, ink][j],
          angle + Math.PI / 2,
        )
      }
      if (y < -0.48) box(x * 1.34, y * 1.04, 0.405, 0.397, 0.36, 0.056, ivory, angle + Math.PI / 2)
    }
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const h = 0.95 + rand() * 0.33
        cone(u * 1.14, v * 0.84, 0, 0.034, 0.019, h, ink, 6)
        box(u * 1.14, v * 0.84, h, 0.28, 0.07, 0.156, cream)
        for (let j = -1; j <= 1; j++)
          box(u * 1.14 + j * 0.084, v * 0.84 + 0.05, h + 0.044, 0.065, 0.04, 0.065, ivory)
      }
  } else if (p.model === 'tea') {
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 0.49
      box(x, 0.48, 0.01, 0.44, 1.05, 0.07 + Math.abs(x) * 0.1, 0x598c33, 0.18)
      for (let k = 0; k < 4; k++)
        blob(
          x - k * 0.045 + 0.08,
          0.12 + k * 0.28,
          0.15 + Math.abs(x) * 0.1,
          0.214,
          0.2,
          0.124,
          leaves[(k + j) % 4],
          6,
        )
    }
    house(0, -0.37, 0.04, 1.91, 0.78, 0.84, 0, 0x194f4c, cream)
    for (let i = -4; i <= 4; i++) box(i * 0.2, 0.04, 0.53, 0.124, 0.03, 0.186, ink)
    box(-0.65, -0.48, 0.84, 0.19, 0.2, 0.57, brick)
    box(-0.65, -0.48, 1.41, 0.23, 0.25, 0.069, ivory)
    for (let u of [-1, 1]) tree(1.21 * u, -0.37, 0, 0.85 + rand() * 0.65, leaves[2])
  } else if (k === 'Shopping centre' || n.includes('world trade center')) {
    if (n.includes('world trade center')) {
      for (let x of [-0.47, 0.47])
        for (let j = 0; j < 12; j++) {
          box(x, 0, j * 0.18, 0.68, 0.67, 0.176, 0x277589)
          box(x, 0, j * 0.18 + 0.145, 0.7, 0.69, 0.04, cream)
        }
    } else {
      for (let j = 0; j < 3; j++) {
        box(0, 0, j * 0.285, w + 0.35, d + 0.18, 0.27, 0x16687c)
        box(0, 0, j * 0.285 + 0.22, w + 0.46, d + 0.26, 0.066, ivory)
      }
      for (let i = -2; i <= 2; i++)
        box(i * w * 0.25, d * 0.5 + 0.12, 0, 0.074, 0.12, 0.865, i === 0 ? gold : stone)
      box(0, 0, 0.86, 0.91, 0.54, 0.09, sky)
    }
    for (let x of [-1, 1]) palm(1.24 * x, 0.57, 0, 0.81)
  } else if (k === 'Station') {
    const car = rand() > 0.5 ? 0x227ca9 : 0xb43525
    house(0, -0.43, 0.05, 2.28, 0.66, 0.55, 0, roof, cream)
    box(0, 0.04, 0, 3.1, 0.5, 0.08, stone)
    box(0, 0.06, 0.45, 2.69, 0.62, 0.062, ink)
    porch(0, 0.29, 0.08, 2.58, 0.37, 6)
    for (let i = -8; i <= 8; i++) box(i * 0.186, 0.67, 0.02, 0.099, 0.48, 0.036, 0x694635)
    for (let y of [0.54, 0.79]) box(0, y, 0.06, 3.17, 0.041, 0.048, ink)
    for (const u of [-1, 1]) {
      box(u * 0.72, 0.67, 0.11, 1.34, 0.39, 0.075, ink)
      box(u * 0.72, 0.67, 0.18, 1.34, 0.42, 0.31, car)
      box(u * 0.72, 0.67, 0.49, 1.32, 0.44, 0.06, cream)
      for (let j = -3; j <= 3; j++) box(u * 0.72 + j * 0.174, 0.886, 0.317, 0.118, 0.026, 0.113, 0x093753)
    }
  } else if (n.includes('clock tower')) {
    const wall = n.includes('galle') ? 0xb7906e : cream
    for (let i = 0; i < 3; i++) box(0, 0, i * 0.085, 1.2 - i * 0.17, 1.2 - i * 0.17, 0.092, stone)
    box(0, 0, 0.25, 0.64, 0.64, 1.61, wall)
    box(0, 0, 1.18, 0.72, 0.72, 0.093, ivory)
    box(0, 0, 1.86, 0.78, 0.78, 0.086, ivory)
    for (let i = 0; i < 4; i++) {
      const x = cos((i * Math.PI) / 2),
        y = sin((i * Math.PI) / 2)
      tube([x * 0.31, y * 0.31, 1.56], [x * 0.34, y * 0.34, 1.56], 0.21, 0.21, ink, 12)
      tube([x * 0.34, y * 0.34, 1.56], [x * 0.35, y * 0.35, 1.56], 0.178, 0.178, ivory, 12)
      tube([x * 0.36, y * 0.36, 1.56], [x * 0.36, y * 0.36, 1.69], 0.018, 0.015, ink)
      tube([x * 0.36, y * 0.36, 1.56], [x * 0.36 + y * 0.085, y * 0.36 - x * 0.085, 1.53], 0.018, 0.015, ink)
    }
    cone(0, 0, 1.94, 0.55, 0.058, 0.43, roof, 4)
  } else if (type === 'green') {
    // An illustrated seafront, with a kite above the lawn.
    box(0, 0, 0, 2.26, 1.33, 0.06, 0x85b735)
    for (let i = 0; i < 6; i++) box(-0.95 + i * 0.37, 0, 0.057, 0.185, 1.3, 0.009, 0x9bc846)
    box(0, 0.69, 0, 2.42, 0.31, 0.1, 0xead398)
    box(0, 0.85, 0, 2.44, 0.045, 0.15, ivory)
    box(0, 0.963, -0.04, 2.52, 0.23, 0.07, 0x2cbdc4)
    for (let i = 0; i < 5; i++) {
      const x = i * 0.55 - 1.1
      cone(x, 0.78, 0.07, 0.023, 0.019, 0.39, ink, 6)
      blob(x, 0.78, 0.47, 0.055, 0.055, 0.07, ivory, 6)
    }
    palm(-0.9, -0.5, 0, 1.35)
    palm(-0.55, -0.42, 0, 0.98)
    palm(0.88, -0.49, 0, 1.35)
    for (let i = 0; i < 3; i++) {
      const x = 0.42 + i * 0.26
      box(x, 0.32, 0.09, 0.2, 0.2, 0.23, ivory)
      box(x, 0.32, 0.32, 0.25, 0.26, 0.06, [brick, ink, gold][i])
    }
    tube([-0.22, 0.32, 0.06], [0.26, 0.1, 1.48], 0.012, 0.007, ivory)
    const a = [0.19, 0.1, 2.03],
      b = [0.26, 0.1, 1.42],
      c = [-0.003, 0.1, 1.76],
      d = [0.44, 0.1, 1.81]
    tri(a, c, b, brick)
    tri(a, b, d, gold)
    tube(b, [0.51, 0, 1.17], 0.015, 0.009, brick)
  } else if (type === 'lotus') {
    // Lotus Tower silhouette for the city marker
    cone(0, 0, 0, 0.45, 0.29, 0.22, cream, 12)
    cone(0, 0, 0.2, 0.19, 0.105, 1.62, 0x5e9c72, 12)
    cone(0, 0, 1.73, 0.13, 0.43, 0.26, 0x26866b, 12)
    for (let i = 0; i < 10; i++)
      blob(
        0.33 * cos(i * 0.628),
        0.33 * sin(i * 0.628),
        2.06,
        0.151,
        0.151,
        0.3,
        i % 2 ? 0xe63279 : 0xff7caa,
        6,
      )
    cone(0, 0, 2.19, 0.36, 0.26, 0.18, ink, 12)
    cone(0, 0, 2.37, 0.27, 0.08, 0.12, ivory, 12)
    cone(0, 0, 2.44, 0.043, 0.021, 0.58, brick, 7)
  } else if (k === 'Lighthouse' || n.includes('light house')) {
    let red = n.includes('pedro') ? brick : ivory
    for (let i = 0; i < 8; i++) box((i - 3.5) * 0.38, 0.6, 0, 0.36, 0.21, 0.34, stone)
    house(-0.68, 0, 0, 0.75, 0.53, 0.4, 0, brick, ivory)
    lathe(
      0.12,
      0,
      0,
      [
        [0, 0.44],
        [0.2, 0.44, ivory],
        [0.26, 0.345, stone],
        [0.85, 0.3, ivory],
        [1.21, 0.27, red],
        [1.85, 0.22, ivory],
        [1.94, 0.34, cream],
        [2, 0.34, ink],
        [2, 0.2, cream],
        [2.27, 0.19, gold],
        [2.31, 0.25, ink],
        [2.47, 0.025, 0x54443a],
      ],
      18,
    )
    for (let i = 0; i < 4; i++) box(0.12, 0.34 - i * 0.035, 0.45 + 0.39 * i, 0.08, 0.03, 0.13, ink)
    for (let i = 0; i < 12; i++) {
      let a = (i * Math.PI) / 6
      box(0.12 + 0.31 * cos(a), 0.31 * sin(a), 2, 0.022, 0.022, 0.15, ink)
    }
    join(ring(0.12, 0, 2.14, 0.324), ring(0.12, 0, 2.17, 0.324), ink)
    palm(0.84, 0.25, 0, 1.12)
  } else if (k === 'Fort' || n.includes('fort')) {
    const sides = n.includes('jaffna') ? 5 : n.includes('star') ? 6 : 4
    const pt = ring(0, 0, 0, 1.27, sides, 0.93, Math.PI / sides)
    for (let i = 0; i < sides; i++) {
      const a = pt[i],
        b = pt[(i + 1) % sides],
        v = Math.atan2(b[1] - a[1], b[0] - a[0])
      box(
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        0,
        Math.hypot(a[0] - b[0], a[1] - b[1]),
        0.23,
        0.49,
        stone,
        v,
        0xdcc799,
      )
      cone(...a, 0.37, 0.3, 0.61, 0xd8ad7e, 5)
    }
    house(0.25, -0.26, 0, 1, 0.54, 0.62, 0, brick)
    box(0, 0.85, 0, 0.66, 0.31, 0.81, ivory)
    box(0, 1.02, 0, 0.34, 0.03, 0.5, ink)
    box(0, 0.85, 0.81, 0.78, 0.39, 0.075, cream)
    cone(0, 0.85, 0.88, 0.33, 0.04, 0.23, ivory, 4)
    palm(-0.5, 0.16, 0, 1.3)
  } else if (k === 'Bridge' || k === 'Pier' || type === 'nine') {
    const m = type === 'nine' ? 9 : 6,
      dx = 3.5 / m,
      hh = k === 'Pier' ? 0.43 : 1.04
    for (let i = 0; i <= m; i++) box(-1.75 + i * dx, 0, -0.09, 0.095, 0.39, hh + 0.09, stone)
    for (let i = 0; i < m; i++)
      for (let j = 0; j < 10; j++) {
        let a = (Math.PI * j) / 10,
          b = a + Math.PI / 10
        let u = -1.75 + (i + 0.5) * dx
        for (const y of [-0.19, 0.19])
          quad(
            [u + cos(a) * dx * 0.43, y, hh - 0.45 + sin(a) * 0.37],
            [u + cos(b) * dx * 0.43, y, hh - 0.45 + sin(b) * 0.37],
            [u + cos(b) * dx * 0.43, y, hh],
            [u + cos(a) * dx * 0.43, y, hh],
            0xddbb88,
          )
      }
    box(0, 0, hh, 3.75, 0.46, 0.08, 0x88563d)
    for (const y of [-0.14, 0.14]) box(0, y, hh + 0.08, 3.7, 0.021, 0.035, ink)
    if (type === 'nine')
      for (let i = 0; i < 4; i++) {
        let x = -1 + i * 0.57
        box(x, 0, hh + 0.13, 0.54, 0.26, 0.24, 0x2079cb)
        box(x, 0, hh + 0.36, 0.57, 0.28, 0.05, ivory)
        for (let j = -2; j < 3; j++) box(x + j * 0.095, 0.137, hh + 0.23, 0.055, 0.02, 0.08, ink)
      }
  } else if (type === 'lion' || /yapahuwa|bible rock/.test(n)) {
    let a = type === 'lion' ? 2.3 : 1.66
    lathe(
      0,
      0,
      0,
      [
        [0, 1.45],
        [a * 0.26, 1.24, 0x845a40],
        [a * 0.86, 0.89, 0xae6039],
        [a, 0.78, 0xc1854c],
        [a + 0.025, 0.74, 0x94b338],
      ],
      11,
      0.69,
    )
    for (let i = 0; i < 20; i++)
      box((rand() - 0.5) * 1.9, 0.51 + rand() * 0.08, 0.24 + rand() * 1.13, 0.09, 0.12, 0.38, 0xab683d)
    for (let i = 0; i < 6; i++)
      box((rand() - 0.5) * 0.8, (rand() - 0.5) * 0.4, a + 0.03, 0.32, 0.17, 0.11, brick)
    step(0, 1.48, 10, 0.37)
  } else if (k === 'Waterfall' || type === 'ravana' || /falls|waterfall/.test(n)) {
    for (let i = 0; i < 23; i++) {
      let x = (rand() - 0.5) * 2.3
      blob(x, -rand() * 0.53, 0.4, 0.44, 0.45, rand() + 1, rand() > 0.38 ? 0x79644e : 0x52803a)
    }
    for (let i = 0; i < 5; i++)
      tube([(i - 2) * 0.086, 0, 1.63], [(i - 2) * 0.106, 0.66, 0.03], 0.058, 0.084, i % 2 ? 0x92eded : ivory)
    lid(ring(0, 0.66, 0.05, 0.8, 18, 0.39), 0x32b9c5)
  } else if (k === 'Beach' || /beach|bay|coconut tree hill/.test(n)) {
    for (let i = -2; i <= 2; i++) palm(i * 0.55, -0.28 - rand() * 0.33, 0, 1 + rand() * 0.86)
    for (let i = 0; i < 3; i++) {
      let u = (i - 1) * 0.76
      cone(u, 0.38, 0, 0.019, 0.019, 0.43, 0x8c4123)
      cone(u, 0.38, 0.43, 0.29, 0.03, 0.16, [brick, gold, 0x27acbd][i], 10)
      box(u + 0.2, 0.6, 0.04, 0.16, 0.48, 0.05, cream)
    }
  } else if (
    k === 'Buddhist temple' ||
    /dagoba|stupa|welisaya|bodhiya|thuparamaya|lankaramaya|mirisaweti|sandahiru seya|kiribath vehera/.test(n)
  ) {
    lathe(
      0,
      0,
      0,
      [
        [0, 1.05],
        [0.1, 1.05, ivory],
        [0.1, 0.88, gold],
        [0.21, 0.88, ivory],
        [0.25, 0.78, cream],
        [0.6, 0.74, ivory],
        [0.89, 0.59, ivory],
        [1.08, 0.36, ivory],
        [1.13, 0.21, ivory],
      ],
      24,
    )
    box(0, 0, 1.11, 0.42, 0.42, 0.21, ivory)
    cone(0, 0, 1.32, 0.18, 0.02, 0.8, gold)
    for (let i = 0; i < 7; i++) cone(0, 0, 1.32 + i * 0.08, 0.21 - i * 0.02, 0.19 - i * 0.02, 0.032, cream)
    step(0, 1.27, 6, 0.45)
  } else if (k === 'Hindu temple' || n.includes('kovil')) {
    roofed(0, -0.32, 0, 2, 0.85, 0.53, brick)
    for (let j = 0; j < 7; j++) {
      const w = 1.04 - j * 0.1
      box(0, 0.23, j * 0.246, w, w * 0.7, 0.25, 0x2595ae)
      box(0, 0.23, j * 0.246 + 0.21, w + 0.08, w * 0.7 + 0.06, 0.05, gold)
      for (let i = -2; i <= 2; i++)
        cone(
          i * w * 0.2,
          0.23 + w * 0.36,
          j * 0.246 + 0.035,
          0.055,
          0.02,
          0.17,
          [brick, cream, gold][(i + 2 + j) % 3],
        )
    }
    box(0, 0.62, 0, 0.27, 0.04, 0.45, ink)
    cone(0, 0.23, 1.72, 0.26, 0.12, 0.26, gold)
  } else if (k === 'Church') {
    church(h)
  } else if (k === 'Mosque') {
    box(0, 0, 0, 1.52, 0.92, 0.91, ivory)
    blob(0, 0, 0.9, 0.49, 0.49, 0.52, 0x26957c, 14, 0.01)
    for (let x of [-0.67, 0.67]) {
      cone(x, 0.3, 0, 0.13, 0.116, 1.5, cream)
      cone(x, 0.3, 1.5, 0.18, 0.018, 0.31, gold)
    }
    porch(0, 0.54, 0.04, 1, 0.77, 5)
  } else if (['Street', 'Market'].includes(k)) {
    for (const i of [-1, 1])
      for (let j = -2; j <= 2; j++) {
        const a = rand() * 0.19 + 0.35
        house(j * 0.58, i * 0.57, 0, 0.54, 0.42, a, 0, roofs[Math.floor(rand() * 5)])
        box(j * 0.58, i * 0.28, a * 0.7, 0.54, 0.21, 0.05, j % 2 ? gold : brick)
      }
  } else if (['Park', 'Garden', 'Wildlife', 'Nature', 'Viewpoint', 'Peak'].includes(k)) {
    if (['Peak', 'Viewpoint'].includes(k)) blob(0, 0, 0.43, 1, 1.04, 0.9, 0x787047)
    else {
      lid(ring(0, 0, 0.04, 1.16, 18, 0.87), cream)
      lid(ring(0, 0, 0.05, 1.05, 18, 0.76), 0x9ac552)
      porch(0, 0, 0.03, 0.74, 0.44, 4)
      cone(0, 0, 0.46, 0.65, 0.09, 0.38, brick, 8)
    }
    for (let j = 0; j < 20; j++) {
      const a = j * 0.314
      tree(1.23 * cos(a), 0.89 * sin(a), 0, 0.48 + rand() * 0.67, leaves[j % 6])
    }
  } else if (['Ruins', 'Archaeology', 'Memorial', 'Monument'].includes(k)) {
    for (let i = 0; i < 3; i++) box(0, 0, i * 0.11, 1.37 - i * 0.21, 1.22 - i * 0.2, 0.13, stone)
    if (k === 'Memorial' || k === 'Monument') {
      cone(0, 0, 0.36, 0.29, 0.1, 1.06, cream, 4)
      blob(0, 0, 1.51, 0.16, 0.16, 0.19, gold)
    } else
      for (let i = 0; i < 8; i++)
        box(((i % 4) - 1.5) * 0.28, i > 3 ? 0.27 : -0.27, 0.33, 0.13, 0.13, 0.22 + rand() * 0.62, stone)
  } else {
    roofed(0, 0, 0, w, d, h, roof)
    for (const i of [-1, 1]) house(i * w * 0.5, 0, 0, 0.44, d + 0.15, h + 0.22, 0, roof, ivory)
    box(0, 0, h + 0.12, 0.55, 0.58, 0.31, cream)
    cone(0, 0, h + 0.43, 0.46, 0.05, 0.24, roof, 4)
  }
  let top = 0
  for (let i = start; i < faces.length; i++) for (let j = 0; j < 3; j++) top = Math.max(top, faces[i][j][2])
  // Shared vertices need one transform each.
  const seen = new Set()
  for (let i = start; i < faces.length; i++)
    for (let j = 0; j < 3; j++) {
      let a = faces[i][j]
      if (seen.has(a)) continue
      seen.add(a)
      a[0] = x + a[0] * s
      a[1] = y + a[1] * s
      a[2] = z + a[2] * s
    }
  lamp(x, y, z + top * s * 0.8, 1.45)
  return [x, y, z + top * s]
}

// Bake a low-cost directional contact shadow atlas before submitting the mesh to either renderer.
export function pack(pins, quick = false) {
  const N = quick ? 100 : 340,
    depth = new Float32Array(N * N).fill(-9),
    sz = N / 14
  for (const f of faces) {
    const [a, b, c] = f
    for (let j = 0; j <= 3; j++)
      for (let k = 0; k <= 3 - j; k++) {
        let u = j / 3,
          v = k / 3,
          w = 1 - u - v,
          z = a[2] * u + b[2] * v + c[2] * w
        let i =
          Math.floor((7 + a[0] * u + b[0] * v + c[0] * w + 0.62 * z) * sz) +
          N * Math.floor((7 + a[1] * u + b[1] * v + c[1] * w + 0.36 * z) * sz)
        if (z > depth[i]) depth[i] = z
      }
  }
  const size = faces.length * 9,
    pos = new Float32Array(size),
    colors = new Uint8Array(size)
  let i = 0
  for (const f of faces) {
    for (const [x, y, z] of f.slice(0, 3)) {
      let at = Math.floor((x + 0.62 * z + 7) * sz) + Math.floor((y + 0.36 * z + 7) * sz) * N,
        h = 0
      for (const m of [at, at - 1, at + 1, at + N, at - N]) if (depth[m] > z + 0.07) h++
      let u = 1 - h * 0.082
      pos.set([x, y, z], i)
      for (let k = 0; k < 3; k++) colors[i + k] = clamp(f[3][k] * u + (1 - u) * (k === 2 ? 47 : 12), 0, 255)
      i += 3
    }
  }
  const out = { pins, lights: [...lights], mesh: { size, pos, colors } }
  reset(0)
  return out
}
export function miniature(p, recipes, dem, quick = false) {
  let seed = seedOf(p.id),
    rand = random(seed),
    area = !!areas[p.id]
  reset(seed)
  const rec = recipes[p.id] || [300, [], [], '', []]
  const [r, lines, buildings, mask] = rec,
    N = 24,
    base = relief(dem, p.x, p.y)
  const h = [],
    sea = [],
    pins = {},
    reserved = [],
    grid = (i, j) => clamp(i, 0, N) + 25 * clamp(j, 0, N)
  const point = (i, j) => [(i - 12) * 0.36, (j - 12) * 0.36, h[grid(i, j)]]
  let lo = 10000,
    hi = 0
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      let n = grid(i, j),
        z = relief(dem, p.x + ((i - 12) * r) / 12, p.y - ((j - 12) * r) / 12)
      sea[n] = !!mask && !(parseInt(mask.slice((n >> 3) * 2, (n >> 3) * 2 + 2), 16) & (128 >> n % 8))
      if (!sea[n]) {
        lo = Math.min(lo, z)
        hi = Math.max(hi, z)
      }
      h[n] = z
    }
  if (lo === 10000) lo = 0
  const nearWater = (i, j) =>
    sea[grid(i + 1, j)] || sea[grid(i - 1, j)] || sea[grid(i, j + 1)] || sea[grid(i, j - 1)]
  for (let a = 0; a < h.length; a++) {
    let i = a % 25,
      j = Math.floor(a / 25)
    h[a] = sea[a]
      ? 0.012
      : nearWater(i, j)
        ? 0.087
        : 0.115 + ((h[a] - lo) / Math.max(hi - lo, area ? 380 : 192)) * 1.84 + rand() * 0.035
  }
  function height(x, y) {
    const u = clamp(12 + x / 0.36, 0, 23.999),
      v = clamp(12 + y / 0.36, 0, 23.999),
      i = u | 0,
      j = v | 0,
      k = grid(i, j)
    return (
      (h[k] * (1 - u + i) + h[k + 1] * (u - i)) * (1 - v + j) +
      (h[k + 25] * (1 - u + i) + h[k + 26] * (u - i)) * (v - j)
    )
  }
const URBAN_IDS = new Set([
  'colombo',
  'dehiwala',
  'srijayewardenepurakotte',
  'wattala',
  'moratuwa',
  'negombo',
  'kelaniya',
  'maharagama',
  'kaduwela',
  'pettah',
  'lotus',
  'green',
  'red',
  'clock',
  'wtc',
  'fort',
])
function detectBiome(p) {
  const id = String(p?.id || '').toLowerCase()
  const areaId = String(p?.area || '').toLowerCase()
  const district = String(p?.district || '').toLowerCase()
  const name = String(p?.name || '').toLowerCase()
  if (
    URBAN_IDS.has(id) ||
    URBAN_IDS.has(areaId) ||
    district === 'colombo' ||
    /\b(colombo|pettah|kollupitiya|bambalapitiya|dehiwala|mount lavinia|kotte|fort)\b/.test(name)
  ) {
    return 'urban'
  }
  if (['jaffna', 'kilinochchi', 'mannar', 'mullaitivu', 'vavuniya'].includes(district)) return 'northern'
  if (
    ['anuradhapura', 'polonnaruwa', 'matale', 'kurunegala', 'puttalam', 'hambantota', 'ampara', 'trincomalee', 'batticaloa'].includes(
      district,
    )
  ) {
    return 'dry'
  }
  if (['nuwara eliya', 'badulla', 'kandy', 'ratnapura', 'kegalle'].includes(district)) return 'hill'
  if (['galle', 'matara', 'kalutara'].includes(district)) return 'coastal'
  return 'tropical'
}
const URBAN_FACADES = [0x2c596e, 0x4b6472, 0xc9c2b2, 0x3b6e84, 0x8d99a0, 0xd8cdb8]
const URBAN_TRIMS = [0xe4eaec, 0xf2ece1, 0xcbd5da]
  const biome = detectBiome(p)
  const water = (x, y) => sea[grid(Math.round(x / 0.36) + 12, Math.round(y / 0.36) + 12)]
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 24; i++) {
      const a = point(i, j),
        b = point(i + 1, j),
        c = point(i + 1, j + 1),
        d = point(i, j + 1)
      const landTone = () => {
        const wave = 0.33 + 0.22 * sin(i * 0.48 + seed) * cos(j * 0.4) + 0.28 * rand()
        if (biome === 'urban') return blend(0x636c70, 0x9aa09d, wave)
        if (biome === 'northern') return blend(0xdfd6be, 0xc27b55, wave)
        if (biome === 'dry') return blend(0xc48b56, 0xa89b52, wave)
        if (biome === 'hill') return blend(0x4f8c2f, 0x7cb342, wave)
        if (biome === 'coastal') return blend(0x8bb858, 0x4a8c4e, wave)
        return blend(0x9fca57, 0x287646, wave)
      }
      const color = (v) =>
        v[2] < 0.04
          ? blend(0x057e97, 0x45d9c6, 0.27 + 0.42 * rand())
          : v[2] < 0.1
            ? biome === 'urban'
              ? 0xd6caa8
              : 0xf7d99b
            : landTone()
      let blue = [a, b, c, d].filter((v) => v[2] < 0.04).length
      const tone = blue >= 3 ? color([0, 0, 0.012]) : blue > 0 ? 0xf3d699 : color(a)
      quad(a, b, c, d, tone, 1, 0.44)
      for (let [m, n] of [
        ...(!j ? [[b, a]] : []),
        ...(!i ? [[a, d]] : []),
        ...(j === 23 ? [[d, c]] : []),
        ...(i === 23 ? [[c, b]] : []),
      ]) {
        let bot = (q, z) => [q[0], q[1], z]
        quad(m, n, bot(n, -0.095), bot(m, -0.095), blue > 1 ? 0x27898b : 0xab7844)
        quad(bot(m, -0.095), bot(n, -0.095), bot(n, -0.4), bot(m, -0.4), 0x315955)
      }
    }
  function stripe(arr, width, col, offset) {
    for (let i = 1; i < arr.length; i++) {
      const a = arr[i - 1],
        b = arr[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1
      const pt = (t, u) => {
        let x = a[0] + dx * t + (u * dy) / l,
          y = a[1] + dy * t - (u * dx) / l
        return [x, y, height(x, y) + offset]
      }
      const count = Math.ceil(l / 0.18)
      for (let q = 0; q < count; q++)
        quad(
          pt(q / count, width),
          pt((q + 1) / count, width),
          pt((q + 1) / count, -width),
          pt(q / count, -width),
          col,
          1,
          0.74,
        )
    }
  }
  for (const [t, pts] of lines) {
    let a = pts.map(([u, v]) => [u * 0.00864, v * 0.00864])
    stripe(
      a,
      [0.058, 0.031, 0.051, 0.03, 0.069, 0.042][t],
      [0xffe0a6, 0xefd6a0, 0xfdf2c8, sky, 0x46c5d6, 0x505048][t],
      0.026 + t * 0.002,
    )
  }
  const places = area
    ? [subject(p.id), ...inArea(p.id).sort((a, b) => Number(!!b.photo) - Number(!!a.photo))]
    : [p]
  for (const site of places) {
    if (!site || Object.hasOwn(pins, site.id) || reserved.length >= 6) continue
    let x = ((site.x - p.x) / r) * 4.32,
      y = ((p.y - site.y) / r) * 4.32
    if (
      Math.max(Math.abs(x), Math.abs(y)) > 3.75 ||
      reserved.some((a) => Math.hypot(a[0] - x, a[1] - y) < a[2] + 0.83)
    )
      continue
    let z = height(x, y),
      s = !area ? 1.3 : reserved.length ? 0.56 : 1.03
    if (!site.kind) {
      cone(x, y, z, 0.2, 0.1, 0.48, gold)
      blob(x, y, z + 0.54, 0.25, 0.25, 0.25, brick, 12)
      pins[site.id] = [x, y, z + 0.82]
      reserved.push([x, y, 0.44])
      continue
    }
    reserved.push([x, y, s * 1.43])
    if (z < 0.17 && ['Beach', 'Lighthouse', 'Fort'].includes(site.kind)) {
      cone(x, y, -0.01, s * 1.58, s * 1.46, z + 0.06, 0xf9d79a, 15)
      z += 0.06
    }
    if (z > 0.072) shade(x, y, z, 0.96 * s, 0.7 * s)
    pins[site.id] = landmark(site, x, y, z + 0.03, s, recipes[site.id])
  }
  if (area && !reserved.length) {
    // The collection's leading sight can be a distant excursion. Keep it geographically separate.
    const focal = subject(p.id)
    if (focal && focal.id !== p.id) return miniature(focal, recipes, dem, quick)
  }
  for (let [u, v, size, a, floors] of buildings) {
    const x = u * 0.00864,
      y = v * 0.00864
    if (water(x, y) || reserved.some(([a, b, r]) => Math.hypot(a - x, b - y) < r + 0.18)) continue
    let w = clamp(size * 0.00864, 0.19, 0.63),
      z = height(x, y)
    if (biome === 'urban') {
      const storyH = 0.22 + 0.075 * Math.min(Math.max(floors || 2, 2), 16) + rand() * 0.38
      tower(
        x,
        y,
        z - 0.04,
        w,
        w * 0.72,
        storyH,
        a / 100,
        URBAN_FACADES[Math.floor(rand() * URBAN_FACADES.length)],
        URBAN_TRIMS[Math.floor(rand() * URBAN_TRIMS.length)],
      )
    } else {
      house(
        x,
        y,
        z - 0.04,
        w,
        w * 0.67,
        0.11 + 0.03 * Math.min(floors, 10) + rand() * 0.28,
        a / 100,
        roofs[Math.floor(rand() * 6)],
      )
    }
    reserved.push([x, y, w * 0.51])
  }
  // In urban zones without OSM footprints (e.g. surroundings()), populate skyline blocks instead of a forest.
  if (biome === 'urban' && buildings.length < 12) {
    for (let b = 0; b < 34; b++) {
      const x = (rand() - 0.5) * 7.6,
        y = (rand() - 0.5) * 7.6,
        z = height(x, y)
      if (z < 0.08 || water(x, y) || reserved.some(([u, v, rad]) => Math.hypot(u - x, v - y) < rad + 0.34)) continue
      const bw = 0.24 + rand() * 0.34,
        bh = 0.26 + rand() * 0.85
      tower(
        x,
        y,
        z - 0.04,
        bw,
        bw * (0.68 + rand() * 0.28),
        bh,
        rand() * 1.57,
        URBAN_FACADES[b % URBAN_FACADES.length],
        URBAN_TRIMS[b % URBAN_TRIMS.length],
      )
      reserved.push([x, y, bw * 0.6])
    }
  }
  const treeBudget =
    biome === 'urban' ? 18 : biome === 'northern' ? 36 : biome === 'dry' ? 55 : biome === 'coastal' ? 65 : 95
  for (let j = 0; j < treeBudget; j++) {
    let x = (rand() - 0.5) * 8.47,
      y = (rand() - 0.5) * 8.47,
      z = height(x, y)
    if (z < 0.04) {
      if (j % 2 === 0) box(x, y, 0.038, rand() * 0.36 + 0.09, 0.018, 0.009, 0xa8eee4)
      if (j % 18 === 0) {
        box(x, y, 0.06, 0.41, 0.14, 0.075, 0xe9722a)
        tri([x, y, 0.135], [x, y, 0.53], [x + 0.18, y, 0.15], ivory)
      }
      continue
    }
    if (water(x, y) || reserved.some(([u, v, w]) => Math.hypot(u - x, v - y) < w + 0.17)) continue
    const t = biome === 'urban' ? 0.24 + rand() * 0.26 : 0.32 + rand() * 0.73
    if (biome === 'northern') palmyra(x, y, z, t * 1.15)
    else if (biome === 'urban' || (mask && base < 125 && j % 3 === 0)) palm(x, y, z, t * 1.05)
    else tree(x, y, z - 0.055, t, leaves[Math.floor(rand() * 7)])
    if (j % 7 === 0) lamp(x, y, z + 0.3)
  }
  return pack(pins, quick)
}
// Extract a local sample from the same graph when the traveller chooses a service or a personal point.
export function surroundings(p, g, dem) {
  const { start, xy, mode } = g,
    r = 350,
    lines = []
  for (let i = 0; i < mode.length; i++) {
    if (Math.abs(xy[start[i]] - p.x) > r * 2 || Math.abs(xy[start[i] + 1] - p.y) > r * 2) continue
    let line = []
    const flush = () => {
      if (line.length >= 2) lines.push([mode[i] & 3 ? 0 : 1, line])
      line = []
    }
    for (let j = start[i]; j < start[i + 1]; j += 2) {
      const x = ((xy[j] - p.x) * 500) / r,
        y = ((p.y - xy[j + 1]) * 500) / r
      if (Math.abs(x) > 500 || Math.abs(y) > 500) {
        flush()
        continue
      }
      line.push([x, y])
    }
    flush()
  }
  return miniature(p, { [p.id]: [r, lines, [], '', []] }, dem)
}
export function routeRelief(route, choices, dem, position) {
  reset(28)
  const ps = route.legs.flatMap((l) => l.points)
  let left = Infinity,
    right = 0,
    top = 0,
    bottom = Infinity
  for (let [x, y] of [...ps, ...choices.map((p) => [p.x, p.y])]) {
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.max(top, y)
    bottom = Math.min(bottom, y)
  }
  const d = Math.max(right - left, top - bottom, 400) * 0.138,
    cx = (left + right) / 2,
    cy = (bottom + top) / 2
  const z = (x, y) => 0.1 + relief(dem, cx + x * d, cy - y * d) / 1460
  const pt = (x, y) => [(x - cx) / d, (cy - y) / d, z((x - cx) / d, (cy - y) / d)]
  for (let j = -22; j < 22; j++)
    for (let i = -22; i < 22; i++) {
      const a = (u, v) => [u / 5, v / 5, z(u / 5, v / 5)],
        q = a(i, j)
      const b = a(i + 1, j),
        c = a(i + 1, j + 1),
        e = a(i, j + 1)
      quad(q, b, c, e, q[2] <= 0.1 ? 0x148da0 : blend(0x89b951, 0x29634b, q[2]), 1, 0.4)
      for (const [u, v] of [
        ...(j === -22 ? [[b, q]] : []),
        ...(j === 21 ? [[e, c]] : []),
        ...(i === -22 ? [[q, e]] : []),
        ...(i === 21 ? [[c, b]] : []),
      ]) {
        const at = (p, z) => [p[0], p[1], z]
        quad(u, v, at(v, -0.15), at(u, -0.15), u[2] > 0.1 ? 0xa0784c : 0x126b79)
        quad(at(u, -0.15), at(v, -0.15), at(v, -0.27), at(u, -0.27), ink)
      }
    }
  let last = null
  for (let i = 0; i < ps.length; i++) {
    const b = pt(...ps[i])
    b[2] += 0.088
    if (last) {
      if (Math.hypot(last[0] - b[0], last[1] - b[1]) < 0.055 && i < ps.length - 1) continue
      tube(last, b, 0.067, 0.067, ink, 5)
      tube([last[0], last[1], last[2] + 0.04], [b[0], b[1], b[2] + 0.04], 0.044, 0.044, gold, 5)
    }
    last = b
  }
  let pins = {}
  for (const site of choices) {
    const [x, y, v] = pt(site.x, site.y)
    pins[site.id] = landmark(site, x, y, v + 0.06, 0.32)
  }
  for (const [i, p] of [ps[0], ps.at(-1)].entries()) {
    let a = pt(...p)
    cone(...a, 0.16, 0.11, 0.53, i ? gold : ivory)
    pins[route.via[i ? route.via.length - 1 : 0]] = [a[0], a[1], a[2] + 0.53]
  }
  return { ...pack(pins), project: pt }
}
