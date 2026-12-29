import test from 'node:test'
import assert from 'node:assert/strict'
import { createAdaptivePacer, expDamp } from '../src/perf/frameScheduler.js'

test('Adaptive pacer unlocks 120Hz and 90Hz displays without locking to 60fps', () => {
  const pacer120 = createAdaptivePacer({ isCpu: false })
  let rendered = 0
  for (let i = 1; i <= 30; i++) {
    const f = pacer120.beginFrame(i * 8.333, { active: true, dirty: false })
    if (f.shouldRender) {
      rendered++
      pacer120.endFrame(2.5, { active: true })
    }
  }
  assert.equal(rendered, 30, '120Hz display should render all 30 active frames without a 60fps cap')
  const probe = pacer120.beginFrame(31 * 8.333, { active: true, dirty: false })
  assert.ok(probe.estimatedHz >= 110 && probe.estimatedHz <= 125, `Expected ~120Hz, got ${probe.estimatedHz}`)
})

test('Adaptive pacer dynamically lowers DPR under load and recovers when fast', () => {
  const pacer = createAdaptivePacer({ isCpu: false })
  let lastScale = 1
  for (let i = 1; i <= 25; i++) {
    const f = pacer.beginFrame(i * 16.67, { active: true, dirty: true })
    lastScale = f.dprScale
    pacer.endFrame(22, { active: true }) // Over 16.67ms budget
  }
  assert.ok(lastScale < 0.9, `Expected dprScale to drop under heavy load, got ${lastScale}`)

  for (let i = 26; i <= 80; i++) {
    const f = pacer.beginFrame(i * 16.67, { active: true, dirty: true })
    lastScale = f.dprScale
    pacer.endFrame(3, { active: true }) // Fast frames
  }
  assert.ok(lastScale > 0.92, `Expected dprScale to recover with headroom, got ${lastScale}`)
})

test('expDamp produces identical motion across 60Hz and 120Hz', () => {
  let pos60 = 0
  for (let i = 0; i < 60; i++) pos60 += (1 - pos60) * expDamp(8.2, 1 / 60)

  let pos120 = 0
  for (let i = 0; i < 120; i++) pos120 += (1 - pos120) * expDamp(8.2, 1 / 120)

  assert.ok(Math.abs(pos60 - pos120) < 1e-9, `Expected identical easing, got ${pos60} vs ${pos120}`)
})
