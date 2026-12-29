import { labelPool, sightFrame, islandSites, detailScale } from '../atlas/zoom.js'
import { createAdaptivePacer } from '../perf/frameScheduler.js'
import { bindMapInput } from './input.js'
import { decode, getRenderer, viewOf, grade } from './render.js'
import { home, interpolate, shift, dock } from './camera.js'
import { life } from './life.js'
import { abs, sin, cos, clamp, round, smooth, hypot, min, max, tau } from './math.js'
import lights from './lamps.json'
import { places, indexed, media } from '../places.js'
let stored
async function terrain() {
  if (!stored)
    stored = (async () => {
      const resp = await fetch(media('/island.bin'))
      if (!resp.ok) throw Error('Missing island file')
      const bytes = await resp.arrayBuffer()
      if (new Uint8Array(bytes)[0] !== 31) return decode(bytes)
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      return decode(await new Response(stream).arrayBuffer())
    })().catch((error) => {
      stored = null
      throw error
    })
  return stored
}
// Camera flights respect the browser's reduced motion preference.
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function start(root, cmd, initial) {
  const gfx = root.querySelector('.mesh'),
    reef = root.querySelector('.reef')
  const overlay = root.querySelector('.light-layer'),
    fx = overlay.getContext('2d')
  let points = initial.points || places,
    pins = []
  function sync() {
    pins = points.map((p) => root.querySelector('[data-pin="' + p.id + '"]'))
  }
  sync()
  const layer = root.querySelector('.labels .sightLayer')
  layer.replaceChildren()
  const fixedLabels = new Set(['matara', 'nuwaraeliya'])
  const extras = labelPool(layer, (p) => cmd.current.open(p.id))
  const compass = root.querySelector('.needle'),
    animate = life()
  let options = initial,
    cam,
    renderer,
    pacer = null,
    dirty = true,
    settled = false,
    lastView = 0,
    dead = false,
    raf = 0,
    elapsed = 1.83,
    flight = null,
    phase = initial.mood
  let w,
    h,
    pressed = false,
    spin = 0,
    prev = 0
  const stage = document.createElement('canvas')
  stage.setAttribute('aria-hidden', 'true')
  gfx.replaceChildren(stage)
  const target = () => home(w, h, indexed[options.detail], options.quiet)
  const fullScale = () => home(w, h, null, options.quiet).k
  function to(next, ms = 940) {
    if (reduced() || !options.motion || ms < 1) {
      cam = next
      flight = null
    } else flight = { from: { ...cam }, to: next, start: performance.now(), ms }
    dirty = true
  }
  function resize() {
    const bounds = root.getBoundingClientRect()
    const nw = round(bounds.width),
      nh = round(bounds.height)
    if (!(nw && nh) || (w === nw && h === nh)) return
    w = nw
    h = nh
    overlay.width = w
    overlay.height = h
    cam = target()
    flight = null
    dirty = true
  }
  const ro = new ResizeObserver(resize)
  ro.observe(root)
  resize()
  function gesture() {
    flight = null
    dirty = true
    spin = 0
    cmd.current.interrupt()
  }
  function zoom(f, x = cam.cx, y = cam.cy) {
    gesture()
    const old = cam.k,
      scale = fullScale()
    const next = clamp(old * f, scale * 0.67, scale * 8.3)
    const factor = next / old
    cam.k = next
    shift(cam, (x - cam.cx) * (1 - factor), (y - cam.cy) * (1 - factor))
  }
  function set(config) {
    if (config.points && points !== config.points) {
      points = config.points
      sync()
    }
    const prev = options
    options = config
    if (options.detail !== prev.detail || options.quiet !== prev.quiet || options.inspect !== prev.inspect) {
      spin = 0
      to(options.restore || target(), options.detail ? 1190 : 920)
    }
    if (options.mood !== prev.mood && reduced()) phase = options.mood
    dirty = true
  }
  function control(name) {
    gesture()
    if (name === 'reset') to(target(), 650)
    else if (name === 'in' || name === 'out') {
      const k = fullScale()
      to({ ...cam, k: clamp(cam.k * (name === 'in' ? 1.35 : 1 / 1.35), 0.67 * k, 8.3 * k) }, 305)
    } else if (name === 'left' || name === 'right')
      to({ ...cam, yaw: cam.yaw + (name === 'left' ? -0.33 : 0.33) }, 330)
    else if (name === 'up' || name === 'down')
      to({ ...cam, pitch: clamp(cam.pitch + (name === 'up' ? 0.12 : -0.12), 0.32, 1.39) }, 320)
  }
  const unbind = bindMapInput(gfx, {
    parent: root,
    pin: '.labels .pin,.labels .localSight,.labels .sightDot',
    controls: 'island',
    start() {
      pressed = true
      spin = 0
      gfx.classList.add('moving')
    },
    end(cancel) {
      pressed = false
      gfx.classList.remove('moving')
      if (cancel || performance.now() - prev > 75 || reduced() || !options.motion) spin = 0
    },
    zoom,
    pan(dx, dy) {
      gesture()
      shift(cam, dx, dy)
    },
    orbit(dx, dy) {
      const prevSpin = spin
      gesture()
      const step = dx * (w < 700 ? 0.0072 : 0.0054)
      cam.yaw += step
      cam.pitch = clamp(cam.pitch + dy * 0.0037, 0.32, 1.39)
      spin = prevSpin * 0.33 + step * 0.25
      prev = performance.now()
    },
    tap(x, y) {
      if (options.detail || options.quiet) return false
      const V = viewOf(cam)
      const pt = points
        .filter((p) => !p.level || cam.k / fullScale() >= p.level)
        .map((place) => {
          const [px, py] = V.at(...place.position)
          return [place.id, hypot(x - px, y - py)]
        })
        .sort((a, b) => a[1] - b[1])[0]
      if (pt?.[1] < clamp(cam.k * 0.72, 14, 64)) {
        cmd.current.open(pt[0])
        return true
      }
      return false
    },
  })
  function project(V) {
    const { k, c, s, v, ox, oy } = V
    const ax = k * c,
      ay = -k * s * v,
      bx = k * s,
      by = k * c * v
    reef.style.transform =
      'matrix(' +
      [ax * 0.01, ay * 0.01, bx * 0.01, by * 0.01, ox - 9 * ax - 13 * bx, oy - 9 * ay - 13 * by].join(',') +
      ')'
    if (compass) compass.style.transform = 'rotate(' + -cam.yaw + 'rad)'
    root.toggleAttribute('data-magnified', cam.k > fullScale() * 1.12)
    const compact = w < 790,
      slim = compact && h > w,
      guard = slim ? (h <= 700 ? 126 : Math.max(191, 155 + w * 0.125)) : h < 616 ? 40 : compact ? 61 : 82
    // Keep the full action strip clear of labels, even on short landscape screens.
    const level = cam.k / fullScale()
    const projected =
      !options.detail &&
      !options.quiet &&
      !options.inspect &&
      options.showNames &&
      sightFrame(V, level, w, h, level >= detailScale ? islandSites() : [], {
        index: cmd.current.sightIndex?.current,
        skip: fixedLabels,
      })
    const occupied = []
    if (projected?.control) {
      const [left, top, right, bottom] = projected.control
      occupied.push([left, top, right - left, bottom - top])
    }
    const actions = !slim && root.querySelector('.quickLaunch')
    if (actions) {
      const r = actions.getBoundingClientRect()
      occupied.push([r.x, r.y, r.width, r.height])
    }
    const headerZone = w >= 790 && !options.quiet && !options.detail && !options.inspect
    points.forEach((place, i) => {
      const el = pins[i]
      if (!el) return
      if (place.level && cam.k / fullScale() < place.level) {
        el.style.visibility = 'hidden'
        return
      }
      const pos = dock(place, V, w, h, compact)
      const { x, y } = pos
      let sign = pos.sign
      const rw = el.offsetWidth || 88,
        hr = el.offsetHeight || 32
      if (x < -16 || x > w + 16 || y < guard || y > h - 16 || (headerZone && x < w * 0.325 && y < h * 0.81)) {
        el.style.visibility = 'hidden'
        return
      }
      let tx = pos.endX - (sign > 0 ? 0 : rw),
        ty = pos.endY - hr * 0.5
      const leftEdge = slim ? 6 : headerZone ? w * (w < 980 ? 0.35 : 0.333) : 12,
        rightEdge = w - (slim ? 6 : 57)
      if (sign < 0 && tx < leftEdge && x + rw + pos.stem < rightEdge && !slim && x - rw < leftEdge - 24) {
        sign = 1
        tx = x + pos.stem
      }
      if (slim) {
        tx = sign === 1 ? max(x + 6, w - rw - 9) : min(x - rw - 7, 9)
      }
      tx = clamp(tx, leftEdge, max(leftEdge, rightEdge - rw))
      if (slim && Math.abs(tx + rw / 2 - x) < rw / 2 + 9) ty = y - hr - 11
      ty = clamp(ty, guard, h - hr - (slim ? 87 : 26))
      const fits = (y0) =>
        !occupied.some(
          ([a, b, c, d]) => tx + rw + 4 > a && tx - 4 < a + c && y0 + hr + 4 > b && y0 - 4 < b + d,
        )
      if (!fits(ty)) {
        const options = [ty - hr - 9, ty + hr + 9, ty - hr * 1.7, ty + hr * 1.7]
        const good = options.find((s) => s > guard - 3 && s < h - hr - (slim ? 87 : 12) && fits(s))
        if (good === undefined) {
          el.style.visibility = 'hidden'
          return
        }
        ty = good
      }
      occupied.push([tx, ty, rw, hr])
      el.style.visibility = 'visible'
      el.style.transform = 'translate3d(' + round(tx) + 'px,' + round(ty) + 'px,0)'
      const arrow = el.firstElementChild
      const u = x - tx,
        vv = y - ty,
        dx = clamp(u, 8, rw - 8) - u,
        dy = hr * 0.5 - vv
      arrow.style.cssText =
        'left:' +
        u +
        'px;top:' +
        vv +
        'px;width:' +
        hypot(dx, dy) +
        'px;transform:rotate(' +
        Math.atan2(dy, dx) +
        'rad)'
    })
    if (projected) {
      const clear = occupied.map(([x, y, w, h]) => [x, y, x + w, y + h])
      clear.push([0, 0, w, guard], [0, h - (slim ? 92 : 45), w, h], [w - 68, h * 0.23, w, h * 0.8])
      if (headerZone) clear.push([0, 0, w * 0.34, h * 0.84])
      extras(projected, clear, (p) => p[options.lang] || p.name)
    }
  }
  const gleams = Array.from({ length: 120 }, (_, i) => [(i * 3.38447) % 1, (i * 8.237756) % 1, i * 7.33])
  function effects(V, fxScale = 1) {
    fx.clearRect(0, 0, w, h)
    const light = smooth(0.7, 1.69, phase)
    fx.globalCompositeOperation = 'lighter'
    const gleamLimit = Math.max(24, round(gleams.length * fxScale))
    for (let gi = 0; gi < gleamLimit; gi++) {
      const [a, b, t] = gleams[gi]
      const x = w * a,
        y = h * b
      if (a > 0.32 && a < 0.88 && b > 0.15 && b < 0.93) continue
      const peak = max(0, sin(elapsed * 0.99 + t)) ** 14
      if (peak < 0.02) continue
      fx.globalAlpha = (0.09 + 0.26 * a) * peak
      fx.fillStyle = phase > 0.57 ? '#ffca6e' : '#f4ffff'
      fx.beginPath()
      fx.ellipse(x, y, 2.4 * peak, 0.81, 0, 0, tau)
      fx.fill()
    }
    if (light > 0.01) {
      for (const [x, y, z, r] of lights) {
        const [a, b] = V.at(x, y, z)
        if (a < 0 || a > w || b < 0 || b > h) continue
        const radius = clamp(r * V.k * 0.196, 2.22, 29)
        fx.globalAlpha = light * (0.82 + 0.14 * cos(x * 63 + y * 15 + elapsed * 2.7))
        const glow = fx.createRadialGradient(a, b, 0, a, b, radius)
        glow.addColorStop(0, '#fff7ce')
        glow.addColorStop(0.18, '#ffb839e2')
        glow.addColorStop(0.54, '#ef70175c')
        glow.addColorStop(1, '#dc4c0800')
        fx.fillStyle = glow
        fx.fillRect(a - radius, b - radius, radius * 2, radius * 2)
      }
      const [a, b] = V.at(-2.79, 8.71, 1.98),
        beam = elapsed * 0.83
      const radius = V.k * 3.6
      const glow = fx.createRadialGradient(a, b, 1, a, b, radius)
      glow.addColorStop(0, '#ffe798')
      glow.addColorStop(1, '#ffc95900')
      fx.fillStyle = glow
      fx.globalAlpha = light * 0.66
      fx.beginPath()
      fx.moveTo(a, b)
      fx.arc(a, b, radius, beam - 0.115, beam + 0.115)
      fx.fill()
    }
    fx.globalAlpha = 1
    fx.globalCompositeOperation = 'source-over'
    if (options.route?.length > 1) {
      fx.save()
      fx.lineCap = 'round'
      fx.strokeStyle = '#fff7da'
      fx.shadowColor = '#132c39'
      fx.shadowBlur = 3
      fx.globalAlpha = options.detail ? 0.42 : 1
      fx.lineWidth = 2.5
      fx.setLineDash([3, 7])
      fx.lineDashOffset = -elapsed * 7
      fx.beginPath()
      for (const id of options.route) {
        const [x, y] = V.at(...indexed[id].label)
        fx.lineTo(x, y)
      }
      fx.stroke()
      fx.restore()
    }
  }
  function paint(ms) {
    if (dead) return
    raf = requestAnimationFrame(paint)
    if (!renderer || !w || document.hidden || options.paused) {
      pacer?.reset()
      return
    }
    const isCpu = renderer.name !== 'WebGL 2'
    if (!pacer) pacer = createAdaptivePacer({ isCpu })
    const isInteracting =
      Boolean(flight || pressed || abs(spin) > 0.001 || abs(phase - options.mood) > 0.002) ||
      (options.touring && options.motion)
    const frame = pacer.beginFrame(ms, { active: isInteracting, dirty })
    if (!frame.shouldRender) return
    const delta = frame.dt
    const drawStart = performance.now()
    if (options.motion) elapsed += delta
    if (flight) {
      const progress = clamp((ms - flight.start) / flight.ms)
      cam = interpolate(flight.from, flight.to, progress)
      dirty = true
      if (progress >= 1) flight = null
    } else if (!pressed) {
      if (abs(spin) > 0.001) {
        cam.yaw += clamp(spin, -0.14, 0.14) * min(1.4, delta * 51)
        spin *= Math.exp(-delta * 8)
        dirty = true
      }
      if (options.touring && options.motion) {
        cam.yaw += delta * 0.028
        dirty = true
      }
    }
    if (abs(phase - options.mood) > 0.002) {
      phase += clamp(options.mood - phase, -delta * 2.1, delta * 2.1)
      dirty = true
    }
    const V = viewOf(cam)
    if (dirty) lastView = ms
    if (!dirty && settled && !options.motion) return
    const moving = flight || pressed || ms - lastView < 148 || (options.touring && options.motion)
    const baseDpr = isCpu
      ? min(
          moving ? (options.touring ? 1.13 : 0.83) : 1.74,
          Math.sqrt((moving ? (options.touring ? 1280000 : 770000) : 2900000) / (w * h)),
        )
      : min(2.25, Math.max(1.15, devicePixelRatio || 1), Math.sqrt(5600000 / (w * h)))
    const dpr = max(0.75, baseDpr * frame.dprScale)
    settled = !moving
    if (dirty) project(V)
    renderer.draw(
      V,
      animate(elapsed, cam.k / fullScale()),
      grade(phase),
      round(w * dpr),
      round(h * dpr),
      dpr,
      dirty,
    )
    effects(V, frame.fxScale)
    pacer.endFrame(performance.now() - drawStart, { active: isInteracting })
    dirty = false
  }
  function reboot() {
    if (!dead) cmd.current.retry()
  }
  stage.addEventListener('webglcontextlost', reboot)
  terrain()
    .then(async (land) => {
      if (dead) return
      renderer = await getRenderer(stage, land)
      if (dead) {
        renderer.dispose()
        return
      }
      document.fonts.ready.then(() => {
        dirty = true
      })
      paint(performance.now())
      cmd.current.ready(renderer.name)
    })
    .catch((e) => {
      if (!dead) {
        console.error(e)
        cmd.current.error()
      }
    })
  return {
    set,
    relayout: () => {
      dirty = true
    },
    snapshot: () => ({ ...cam }),
    restore: (v) => to({ ...v }, 400),
    control,
    dispose() {
      dead = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      stage.removeEventListener('webglcontextlost', reboot)
      unbind()
      renderer?.dispose()
      stage.remove()
    },
  }
}
