import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { all, sights, get, districtOf, source } from '../src/atlas/catalog.js'
import { scenes } from '../src/atlas/studios.js'
import { miniature, subject } from '../src/atlas/models.js'
import { raster, viewOf, grade, decode } from '../src/world/render.js'
const unpack = (n) => gunzipSync(fs.readFileSync('public/' + n + '.bin'))
const recipes = JSON.parse(unpack('streets')),
  dem = new Uint16Array(Uint8Array.from(unpack('relief')).buffer)
const hash = (b) => createHash('sha256').update(b).digest('hex')
let reg = {},
  seen = new Map(),
  bad = 0,
  ledger = {},
  misses = 0
const full = process.argv.includes('--render'),
  dir = 'reports/render'
if (full) fs.mkdirSync(dir, { recursive: true })
let rows = [
  [
    'ID',
    'Name',
    'District',
    'Scope',
    'Scene origin',
    'Visual method',
    'Ground elevation m',
    'Road and water lines',
    'Neighbouring structures',
    'Subject outline',
    'Faces',
    'Mesh signature',
    'Anchors',
    'Public access tag',
    'Source',
    'Duplicate geometry',
  ],
]
for (const [i, p] of [...all, ...sights].entries()) {
  const [r, ls, bs, mask, way] = recipes[p.id]
  let model,
    method = 'Illustrated from mapped context'
  if (scenes[p.id]) {
    model = { pins: scenes[p.id], mesh: decode(Uint8Array.from(unpack(p.id)).buffer) }
    method = 'Studio model'
  } else model = miniature(p, recipes, dem, true)
  let { mesh, pins } = model
  if (
    !mesh.size ||
    !Object.keys(pins).length ||
    !mesh.pos.every(Number.isFinite) ||
    !Object.values(pins).every((pt) => pt.every(Number.isFinite))
  )
    throw Error('Invalid scene ' + p.id)
  let dig = hash(new Uint8Array(mesh.pos.buffer)).slice(0, 20),
    dup = seen.get(dig)
  if (dup) bad++
  seen.set(dig, p.id)
  let alt = Object.keys(pins)[0]
  if (!p.kind && !scenes[p.id] && Math.max(Math.abs(get(alt).x - p.x), Math.abs(get(alt).y - p.y)) > r * 0.87)
    method = 'Excursion inset'
  reg[p.id] = [i, alt, method === 'Excursion inset' ? 1 : 0]
  const home = scenes[p.id]
    ? { yaw: -0.27, pitch: 0.63, z: p.id === 'colombo' ? 0.68 : 0.39, scale: 1 }
    : { yaw: -0.32, pitch: 0.69, z: 0.5, scale: p.kind ? 1.08 : 1 }
  const project = (w, h) => {
    const v = viewOf({
      ...home,
      x: 0,
      y: 0,
      k: Math.min(w / 12.3, h / 9.85) * home.scale,
      cx: w * 0.5,
      cy: h * 0.52,
    })
    return Object.entries(pins)
      .filter(([key, pt]) => {
        if (!get(key)) throw Error('Bad link: ' + key)
        const [x, y] = v.at(...pt)
        return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x < w && y >= 0 && y < h
      })
      .map(([k]) => k)
  }
  const frames = [project(981, 692), project(390, 375)]
  if (frames.some((list) => !list.length)) misses++
  const index = i - all.length,
    origin = method === 'Excursion inset' ? get(alt) : p,
    extent = recipes[origin.id][0]
  ledger[p.id] = {
    method,
    description: p.name + ' · ' + (p.kind || 'Area') + ' near ' + get(alt).name + ' · illustrated exterior',
    source: source(p),
    rights: 'CREDITS.md',
    date: '2026-12-25',
    centre: { longitude: origin.x / 1e5, latitude: origin.y / 1e5 },
    bounds: scenes[p.id]
      ? p.bounds.map((q) => q / 1e5)
      : [origin.x - extent, origin.y - extent, origin.x + extent, origin.y + extent].map((q) => q / 1e5),
    asset: scenes[p.id] ? p.id + '.bin' : 'streets.bin + relief.bin',
    scale: scenes[p.id] ? 'artistic' : extent / 4.32 + ' E5 per unit',
    thumbnail: index < 0 ? 'art/v' + i + '.webp' : 'art/m' + Math.floor(index / 36) + '.webp',
    frame: index < 0 ? 0 : index % 36,
    pins,
    camera: home,
    lights: ['day', 'sunset', 'night'],
    inFrame: frames,
    mesh: dig,
    validation: 'mesh + references + projection',
    replicaConfirmed: false,
  }

  let elev = dem[Math.round((1000000 - p.y) / 200) * 1301 + Math.round((p.x - 7950000) / 200)]
  rows.push([
    p.id,
    p.name,
    districtOf(p),
    p.kind || 'Area',
    method === 'Excursion inset' ? alt : p.id,
    method,
    elev,
    ls.length,
    bs.length,
    way.length,
    mesh.size / 9,
    dig,
    Object.keys(pins).join(' '),
    p.accessTag || 'unknown',
    p.src,
    dup || '',
  ])
  if (full) {
    const w = i < all.length ? 320 : 180,
      h = i < all.length ? 200 : 120
    const buf = new Uint32Array(w * h).fill(0xff585217)
    let v = viewOf({
      k: w / (p.kind ? 7.9 : 11.8),
      yaw: -0.34,
      pitch: 0.685,
      x: 0,
      y: 0,
      z: 0.54,
      cx: w * 0.5,
      cy: h * 0.52,
    })
    raster(mesh, { w, h, color: buf, depth: new Float32Array(w * h).fill(-100) }, v, grade(0))
    fs.writeFileSync(dir + '/' + i + '.rgba', new Uint8Array(buf.buffer))
  }
  if (!(i % 300)) console.log(i, p.name)
}
fs.writeFileSync('reports/scenes.json', JSON.stringify(ledger))
console.log(misses, 'scenes without an in-frame initial anchor')
if (bad) throw Error('Duplicate scene geometry')
fs.writeFileSync('src/atlas/registry.json', JSON.stringify(reg))
const safeCsvCell = (v) => {
  const s = String(v ?? '')
  const neutralized = /^[=+\-@\t\r]/.test(s) ? "'" + s : s
  return '"' + neutralized.replaceAll('"', '""') + '"'
}
fs.writeFileSync(
  'reports/models.csv',
  '\ufeff' + rows.map((r) => r.map((s) => safeCsvCell(s)).join(',')).join('\n'),
)
console.log(rows.length - 1, 'scenes', bad, 'shared signatures')
