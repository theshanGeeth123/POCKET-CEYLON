import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { get, gpsPoint } from '../src/atlas/catalog.js'
import { scenicNodes, raisedAtlas } from '../src/atlas/raised.js'

const mesh = JSON.parse(gunzipSync(read('public/atlas.bin')))
function example(points) {
  return {
    legs: points.slice(1).map((b, i) => {
      const a = points[i]
      return {
        a,
        b,
        points: [
          [a.x, a.y],
          [b.x, b.y],
        ],
      }
    }),
  }
}
test('A proposed marker remains distinct from numbered visits and the endpoints', () => {
  const draft = ['matara', 'w1158896222', 'w503005407', 'trincomalee'].map(get)
  const next = draft.slice()
  next.splice(2, 0, get('green'))
  const current = example(draft),
    proposed = example(next)
  const nodes = scenicNodes(proposed, next, [get('green')], 'green')
  assert.deepEqual(
    nodes.map((n) => n.number),
    ['＋', 'A', 'B', '1', '2'],
  )
  const land = raisedAtlas(proposed, current, nodes, 'green', mesh)
  assert.equal(land.sites[0].id, 'green')
  assert.ok(land.sites[0].tip[2] > land.sites[0].base[2])
  assert.deepEqual(land.sites[0].base, land.project(next[2].x, next[2].y))
  assert.deepEqual(land.road[0], land.before[0])
  assert.deepEqual(land.road.at(-1), land.before.at(-1))
  assert.ok(land.road.length > land.before.length)
  assert.ok(land.mesh.pos.every(Number.isFinite))
  assert.ok(land.limits.flat().every(Number.isFinite))
  const final = scenicNodes(proposed, next, [], null)
  assert.equal(final.find((n) => n.id === 'green').number, '2')
  assert.equal(final.find((n) => n.id === 'w503005407').number, '3')
})
test('Visited twice, one place gets two visits with independent keys', () => {
  const points = ['colombo', 'green', 'lotus', 'green', 'matara'].map(get)
  const nodes = scenicNodes(example(points), points, [], null)
  assert.deepEqual(
    nodes.filter((n) => n.id === 'green').map((n) => n.number),
    ['1', '3'],
  )
  assert.equal(new Set(nodes.map((n) => n.key)).size, points.length)
})
test('Starting with the whole island draws coastline and model geometry with no hypothetical route', () => {
  const data = raisedAtlas(null, null, scenicNodes(null, [], [], null), null, mesh)
  assert.equal(data.full, true)
  assert.ok(data.coast.length > 1)
  assert.equal(data.road.length, 0)
  assert.equal(data.before.length, 0)
  assert.ok(data.mesh.size > 1000)
  assert.ok(data.sites.every((p) => p.base.every(Number.isFinite)))
})
test('The production sources never run background watchPosition tracking. A legacy point is labelled as saved', () => {
  function inspect(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const f = dir + '/' + entry.name
      if (entry.isDirectory()) inspect(f)
      else if (/\.jsx?$/.test(f))
        assert.doesNotMatch(
          read(f, 'utf8'),
          /\b(?:watchPosition|locateDevice)\b/i,
          f,
        )
    }
  }
  inspect('src')
  const pin = gpsPoint(8054829, 594782, 18)
  assert.equal(get(pin.id).name, 'Saved pin')
  assert.equal(get(pin.id).accuracy, 18)
})
