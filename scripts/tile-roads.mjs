// Regional Road-Graph Tiler for Pocket Ceylon (Phase 2 Performance Architecture)
// Reads public/roads.bin (9.4 MB gzipped) and produces:
//   1. public/roads-skeleton.bin  — National highway & primary/secondary road skeleton (< 1.5 MB)
//   2. public/roads-tiles/<region>.bin — 4 regional quadrants (north, central, west, south-east)
//   3. public/roads-tiles/manifest.json — Tile bounds & byte sizes for lazy mobile loading
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

function decodeGraph(buf) {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  const headerLen = view.getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + headerLen)))
  const data = buf.subarray(4 + headerLen)
  let pos = 0
  const next = () => {
    let x = 0,
      s = 0,
      c
    do {
      c = data[pos++]
      x |= (c & 127) << s
      s += 7
    } while (c & 128)
    return x
  }
  const delta = () => {
    const x = next()
    return (x >>> 1) ^ -(x & 1)
  }
  const edges = []
  let prev = 0,
    cx = 0,
    cy = 0
  for (let e = 0; e < header.count; e++) {
    const a = (prev += delta())
    const b = (prev += delta())
    const mode = data[pos++]
    const speed = data[pos++]
    const m = next()
    const pts = new Int32Array(m * 2)
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity
    for (let j = 0; j < m; j++) {
      cx += delta()
      cy += delta()
      pts[j * 2] = cx
      pts[j * 2 + 1] = cy
      if (cx < minX) minX = cx
      if (cx > maxX) maxX = cx
      if (cy < minY) minY = cy
      if (cy > maxY) maxY = cy
    }
    edges.push({ a, b, mode, speed, pts, minX, maxX, minY, maxY })
  }
  return { header, edges }
}

function encodeGraph(selectedEdges, date) {
  // Remap node IDs densely 0..N-1
  const nodeMap = new Map()
  let nextNode = 0
  const getNode = (id) => {
    let mapped = nodeMap.get(id)
    if (mapped === undefined) {
      mapped = nextNode++
      nodeMap.set(id, mapped)
    }
    return mapped
  }
  let totalPts = 0
  const remapped = selectedEdges.map((e) => {
    totalPts += e.pts.length / 2
    return { a: getNode(e.a), b: getNode(e.b), mode: e.mode, speed: e.speed, pts: e.pts }
  })

  const outBytes = []
  const writeVar = (v) => {
    let x = v >>> 0
    while (x >= 128) {
      outBytes.push((x & 127) | 128)
      x >>>= 7
    }
    outBytes.push(x)
  }
  const writeDelta = (d) => {
    writeVar((d << 1) ^ (d >> 31))
  }

  let prev = 0,
    cx = 0,
    cy = 0
  for (const e of remapped) {
    writeDelta(e.a - prev)
    prev = e.a
    writeDelta(e.b - prev)
    prev = e.b
    outBytes.push(e.mode & 255)
    outBytes.push(e.speed & 255)
    const m = e.pts.length / 2
    writeVar(m)
    for (let j = 0; j < m; j++) {
      const x = e.pts[j * 2]
      const y = e.pts[j * 2 + 1]
      writeDelta(x - cx)
      writeDelta(y - cy)
      cx = x
      cy = y
    }
  }

  const headerBuf = Buffer.from(
    JSON.stringify({
      n: nextNode,
      count: remapped.length,
      size: totalPts,
      date,
      bans: [],
    }),
  )
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32LE(headerBuf.length, 0)
  const bodyBuf = Buffer.from(outBytes)
  const raw = Buffer.concat([lenBuf, headerBuf, bodyBuf])
  return zlib.gzipSync(raw, { level: 9 })
}

const rawGzip = fs.readFileSync('public/roads.bin')
const inflated = zlib.gunzipSync(rawGzip)
const { header, edges } = decodeGraph(inflated)

// 1. National Highway Skeleton (road class <= 2: expressways, trunk, primary, secondary)
const skeletonEdges = edges.filter((e) => (e.mode >> 4) <= 2)
const skeletonGz = encodeGraph(skeletonEdges, header.date)
fs.writeFileSync('public/roads-skeleton.bin', skeletonGz)

// 2. 4 Regional Tiles covering Sri Lanka (coords in 1e-5 degrees: lon ~7960000..8190000, lat ~590000..990000)
const REGIONS = [
  { id: 'north', name: 'Northern & North Central', minX: 7950000, maxX: 8200000, minY: 800000, maxY: 1000000 },
  { id: 'west', name: 'Western & North Western', minX: 7950000, maxX: 8045000, minY: 640000, maxY: 810000 },
  { id: 'central-east', name: 'Central, Uva & Eastern', minX: 8035000, maxX: 8200000, minY: 660000, maxY: 810000 },
  { id: 'south', name: 'Southern & Sabaragamuwa', minX: 7950000, maxX: 8200000, minY: 580000, maxY: 675000 },
]

const tileDir = path.resolve('public/roads-tiles')
fs.mkdirSync(tileDir, { recursive: true })
const manifest = {
  date: header.date,
  fullBytes: rawGzip.length,
  skeleton: {
    file: '/roads-skeleton.bin',
    bytes: skeletonGz.length,
    edges: skeletonEdges.length,
  },
  regions: [],
}

for (const r of REGIONS) {
  const regionEdges = edges.filter(
    (e) => e.maxX >= r.minX && e.minX <= r.maxX && e.maxY >= r.minY && e.minY <= r.maxY,
  )
  const gz = encodeGraph(regionEdges, header.date)
  const outFile = path.join(tileDir, `${r.id}.bin`)
  fs.writeFileSync(outFile, gz)
  manifest.regions.push({
    id: r.id,
    name: r.name,
    file: `/roads-tiles/${r.id}.bin`,
    bytes: gz.length,
    edges: regionEdges.length,
    bounds: [r.minX, r.minY, r.maxX, r.maxY],
  })
}

fs.writeFileSync(path.join(tileDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log(
  `Full roads.bin: ${(rawGzip.length / 1024 / 1024).toFixed(2)} MB | Skeleton: ${(skeletonGz.length / 1024).toFixed(0)} KB (${skeletonEdges.length} edges)`,
)
for (const r of manifest.regions) {
  console.log(`  Tile ${r.id}: ${(r.bytes / 1024 / 1024).toFixed(2)} MB (${r.edges} edges)`)
}
