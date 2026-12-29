// The geographic relief uses the road graph's integer coordinates (east, north).
// Vertices are mapped into a local right-handed drawing frame with Z up.
// Colours and vertical exaggeration are illustrative. Routing never reads this mesh.
import { get, classic, areas } from './catalog.js'
import { blend, clamp, random } from '../world/math.js'
import { reset, tri, quad, cone, house, tower } from './forms.js'
import { landmark, pack, subject } from './models.js'
const icons = {
  ...classic,
  matara: 'star',
  nuwaraeliya: 'lake',
  mirissa: 'w229404800',
  negombo: 'w196057979',
}
const overviewIds = [
  'jaffna',
  'colombo',
  'galle',
  'matara',
  'ella',
  'trincomalee',
  'sigiriya',
  'anuradhapura',
  'kandy',
]
const ground = [0xaacf6c, 0x86c45a, 0x75b656, 0x60a74b, 0x428c52, 0x377a46, 0x538953, 0x9fa45d, 0xdbc784]
export function scenicNodes(route, waypoints, proposals, selected) {
  const out = []
  if (route) {
    for (let i = 0; i < waypoints.length; i++) {
      const p = waypoints[i],
        snap = i ? route.legs[i - 1].b : route.legs[0].a
      if (!p || !snap) continue
      const candidate = p.id === selected && proposals.some((x) => x.id === p.id)
      out.push({
        key: 'via' + i,
        id: p.id,
        p,
        x: snap.x,
        y: snap.y,
        number: candidate
          ? '＋'
          : i === 0
            ? 'A'
            : i === waypoints.length - 1
              ? 'B'
              : String(i - out.filter((x) => x.idea).length),
        end: !i || i === waypoints.length - 1,
        idea: candidate,
      })
    }
  } else {
    // Keep empty slots while recalculating so a destination-only edit is
    // still B and existing visits never temporarily appear as extra endpoints.
    for (const [i, p] of waypoints.entries())
      if (p)
        out.push({
          key: 'via' + out.length,
          id: p.id,
          p,
          x: p.x,
          y: p.y,
          number: !i ? 'A' : i === waypoints.length - 1 ? 'B' : String(i),
          end: !i || i === waypoints.length - 1,
        })
  }
  const ideas = route ? proposals : overviewIds.map(get)
  for (const p of ideas) {
    if (!p || out.some((x) => x.id === p.id)) continue
    out.push({ id: p.id, key: 'idea' + p.id, p, x: p.x, y: p.y, idea: !!route, city: !route })
  }
  return out.sort((a, b) => rank(a) - rank(b))
  function rank(s) {
    return s.id === selected ? -2 : s.end ? -1 : s.idea ? 2 : 0
  }
}
export function raisedAtlas(route, oldRoute, nodes, selected, data) {
  const path = route?.legs.flatMap((l) => l.points) || []
  const compare = oldRoute?.legs.flatMap((l) => l.points) || []
  let west = Infinity,
    north = -Infinity,
    east = -Infinity,
    south = Infinity
  const include = ([x, y]) => {
    west = Math.min(west, x)
    east = Math.max(east, x)
    south = Math.min(south, y)
    north = Math.max(north, y)
  }
  if (!path.length) {
    include([7964000, 591500])
    include([8188000, 985500])
  } else {
    path.forEach(include)
    compare.forEach(include)
    for (let p of nodes) if (!p.idea || p.id === selected) include([p.x, p.y])
  }
  const span = Math.max(east - west, north - south)
  const full = !path.length || span > 239000
  if (full) {
    include([7964000, 591500])
    include([8188000, 985500])
  }
  const cx = (east + west) / 2,
    cy = (south + north) / 2
  const unit = Math.max(500, (east - west) / 8.4, (north - south) / 10.8)
  const rand = random(9020)
  const local = unit < 9500
  const world = (x, y, h = 0) => [(x - cx) / unit, (cy - y) / unit, h]
  const exaggerate = (h) => 0.06 + Math.pow(Math.max(0, h) / 2200, 0.78) * (local ? 1.04 : 1.53)
  const vertices = data.v.map(([x, y, h]) => world(x, y, exaggerate(h)))
  const surface = [],
    cells = new Map()
  // Build an index of visible triangles to put a route, pin or vehicle on the same surface.
  function add(a, b, c, tone, soft) {
    tri(a, b, c, tone, 1, soft)
    const x0 = Math.max(-15, Math.floor(Math.min(a[0], b[0], c[0]))),
      x1 = Math.min(15, Math.floor(Math.max(a[0], b[0], c[0])))
    const y0 = Math.max(-15, Math.floor(Math.min(a[1], b[1], c[1]))),
      y1 = Math.min(15, Math.floor(Math.max(a[1], b[1], c[1])))
    const face = [a, b, c]
    for (let i = x0; i <= x1; i++)
      for (let j = y0; j <= y1; j++) {
        const q = i * 64 + j
        if (!cells.has(q)) cells.set(q, [])
        cells.get(q).push(face)
      }
  }
  function elevation(x, y) {
    for (const [a, b, c] of cells.get(Math.floor(x) * 64 + Math.floor(y)) || []) {
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
      if (!d) continue
      const i = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d
      const j = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d
      if (i >= -1e-4 && j >= -1e-4 && i + j <= 1.0001) return i * a[2] + j * b[2] + (1 - i - j) * c[2]
    }
    return 0.025
  }
  const pt = (x, y) => {
    const [a, b] = world(x, y)
    return [a, b, elevation(a, b)]
  }
  reset(425)
  function colour(h, x, y) {
    const pattern = Math.sin(x * 2.1 + y * 1.2) * 0.44 + Math.cos(y * 3.9 - x * 2.55) * 0.22
    const k = clamp(Math.pow(h / 2000, 0.6) * 7.4 + 0.83 + pattern, 0, 7.999)
    return blend(ground[k | 0], ground[(k | 0) + 1], k % 1)
  }
  for (const [i, j, k] of data.f) {
    const a = vertices[i],
      b = vertices[j],
      c = vertices[k]
    if (
      Math.min(a[0], b[0], c[0]) > 13 ||
      Math.max(a[0], b[0], c[0]) < -13 ||
      Math.min(a[1], b[1], c[1]) > 13 ||
      Math.max(a[1], b[1], c[1]) < -13
    )
      continue
    const h = (data.v[i][2] + data.v[j][2] + data.v[k][2]) / 3
    const x = (a[0] + b[0] + c[0]) / 3,
      y = (a[1] + b[1] + c[1]) / 3
    const tint = colour(h, x, y)
    add(a, b, c, tint, 0.09)
    if (Math.abs(x) < 7 && Math.abs(y) < 6 && rand() < (local ? 0.32 : 0.024) && h < 1300)
      surface.push([x, y, (a[2] + b[2] + c[2]) / 3])
  }
  const coast = []
  for (const [start, n] of data.coast) {
    const loop = vertices.slice(start, start + n)
    coast.push(loop)
    for (let i = 0; i < n; i++) {
      const a = loop[i],
        b = loop[(i + 1) % n]
      if (Math.abs(a[0]) > 17 || Math.abs(a[1]) > 16) continue
      const at = (p, z) => [p[0], p[1], z]
      quad(a, b, at(b, -0.042), at(a, -0.042), 0xffdd92, 1, 0.82)
      quad(at(a, -0.042), at(b, -0.042), at(b, -0.146), at(a, -0.146), 0xb77f45, 1, 0.31)
      quad(at(a, -0.146), at(b, -0.146), at(b, -0.27), at(a, -0.27), 0x036b6c, 1, 0.39)
    }
  }
  const keep = [],
    pins = {}
  const props = nodes.map((s) => ({ ...s, base: pt(s.x, s.y) }))
  for (const row of props) {
    const [x, y, z] = row.base
    pins[row.key] = row.base
    if (Math.abs(x) > 7.6 || Math.abs(y) > 7.6) continue
    const active = row.id === selected
    const p = row.p
    const iconic = get(icons[row.id]) || (areas[p.id] ? subject(p.id) : p)
    const size = active ? 0.46 : row.end ? 0.31 : row.city ? 0.32 : row.idea ? 0.23 : 0.26
    const overlaps = keep.some(([u, v, r]) => Math.hypot(u - x, v - y) < (r + size) * 1.21)
    if (overlaps || keep.length >= 12) continue
    keep.push([x, y, size])
    const cap = z + (active ? 0.21 : 0.105)
    if (active || row.end || (!row.idea && !row.city)) {
      const r = size * 1.25
      cone(x, y, z - 0.085, r * 0.95, r, cap - z + 0.086, active ? 0xbd7130 : 0x175a55, 30)
      cone(x, y, cap, r, r, 0.038, active ? 0xffcd5d : 0xffedbe, 30)
      cone(x, y, cap + 0.034, r * 0.89, r * 0.89, 0.023, active ? 0xffefbb : 0x92bc75, 30)
    }
    let anchor = [x, y, cap + 0.08]
    if (icons[p.id] || p.kind || areas[p.id]) anchor = landmark(iconic, x, y, cap + 0.063, size)
    else cone(x, y, cap + 0.06, 0.095, 0.035, 0.2, 0xe46a3e, 10)
    row.tip = anchor
    row.radius = size
  }
  // Small groups of trees, urban towers (near Colombo metro), and rooflines are scenic decoration.
  const colomboArea = areas.colombo ? pt(areas.colombo.x, areas.colombo.y) : null
  for (const [x, y, z] of surface) {
    if (keep.some(([a, b, r]) => Math.hypot(x - a, y - b) < r * 1.55)) continue
    const nearColombo = colomboArea && Math.hypot(x - colomboArea[0], y - colomboArea[1]) < 0.75
    if (nearColombo) {
      if (rand() < 0.72) {
        tower(x, y, z - 0.03, 0.11, 0.09, 0.14 + rand() * 0.24, rand() * 1.57, 0x355c70, 0xdbe3e6)
      }
      continue
    }
    if (rand() < 0.08) {
      house(x, y, z - 0.035, 0.125, 0.085, 0.096, rand(), 0xd4693e, 0xffedbb)
    } else {
      for (let i = 0; i < 2 + rand() * 2; i++) {
        const u = x + rand() * 0.15 - 0.075,
          v = y + rand() * 0.15 - 0.075,
          h = 0.067 + rand() * 0.14
        const floor = elevation(u, v)
        if (floor < 0.061) continue
        cone(u, v, floor - 0.028, h * 0.33, 0.005, h, [0x217453, 0x4f954b, 0x146d54][i % 3], 5)
      }
    }
  }
  // Preserve each approach and both ends. Screen-space line widths stay legible during orbit.
  function line(samples) {
    let out = [],
      last
    for (let i = 0; i < samples.length; i++) {
      const [x, y] = samples[i]
      if (last && Math.hypot(x - last[0], y - last[1]) < unit * 0.012 && i < samples.length - 1) continue
      last = samples[i]
      out.push(pt(x, y))
    }
    return out
  }
  const road = line(path),
    before = line(compare)
  const limits = full
    ? [
        [west, north],
        [east, north],
        [east, south],
        [west, south],
      ].map(([x, y]) => pt(x, y))
    : road.concat(before)
  const extra = props.filter((p) => p.tip && (!p.idea || p.id === selected)).map((p) => p.tip)
  const baked = pack(pins, local)
  return {
    ...baked,
    road,
    before,
    coast,
    project: pt,
    origin: [cx, cy],
    sites: props,
    limits: [...limits, ...extra],
    full,
    unit,
  }
}
