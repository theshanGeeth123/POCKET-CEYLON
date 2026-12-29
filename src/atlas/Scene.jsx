import { studyThumb } from './nature.js'
import { labelPool, sightFrame, islandSites, detailScale } from './zoom.js'
import { createAdaptivePacer, expDamp } from '../perf/frameScheduler.js'
import { shift } from '../world/camera.js'
import { bindMapInput } from '../world/input.js'
import React, { useRef, useState, useEffect } from 'react'
import { Move, Rotate3d, Plus, Minus, Scan } from 'lucide-react'
import { getRenderer, viewOf, decode, grade } from '../world/render.js'
import { unzip, loadRoads } from './service.js'
import { get } from './catalog.js'
import { lights, scenes } from './studios.js'
import { places } from '../places.js'
import { life } from '../world/life.js'
import { useText } from './i18n.js'
import registry from './registry.json' with { type: 'json' }
export const modeled = (id) => Object.hasOwn(registry, id)
let geography
async function resolveScene(city, route, choices, context) {
  if (city === 'island' || scenes[city]) {
    let mesh = decode(await unzip(city))
    return {
      mesh,
      pins: city === 'island' ? Object.fromEntries(places.map((p) => [p.id, p.label])) : scenes[city],
      lights: lights[city] || [],
    }
  }
  const kit = await import('./models.js')
  const [recipes, dem] = await (geography ??= Promise.all([
    unzip('streets').then((b) => JSON.parse(new TextDecoder().decode(b))),
    unzip('relief').then((b) => new Uint16Array(b)),
  ]).catch((e) => {
    geography = null
    throw e
  }))
  if (context) return kit.surroundings(context, await loadRoads(), dem)
  return route ? kit.routeRelief(route, choices, dem) : kit.miniature(context || get(city), recipes, dem)
}
export default function Scene({
  planner = false,
  sightIndex,
  route,
  choices,
  context,
  position,
  follow,
  city,
  selected,
  mode,
  motion,
  choose,
  failed,
  onView,
  initialView,
}) {
  const { t, name, lang } = useText(),
    island = city === 'island',
    [anchors, update] = useState({})
  const root = useRef(),
    op = useRef(),
    opts = useRef(),
    [loaded, ready] = useState(false),
    [panFirst, setPan] = useState(false)
  useEffect(() => op.current?.dirty?.(), [anchors, lang])
  opts.current = {
    sightIndex,
    panFirst,
    mode,
    motion,
    selected,
    onView,
    failed,
    position,
    follow,
    choose,
    name,
  }
  useEffect(() => {
    let dead = false,
      frame = 0,
      old = 0,
      clock = 0,
      dirty = true,
      gfx,
      w = 0,
      h = 0
    const box = root.current,
      canvas = box.querySelector('canvas'),
      overlay = box.querySelector('.fx'),
      c = overlay.getContext('2d'),
      animateLife = island ? life() : null
    let centres = {},
      lamps = [],
      project,
      prevAt,
      following = false,
      dragged = false
    const home = { yaw: -0.27, pitch: 0.63, x: 0, y: 0, z: city === 'colombo' ? 0.68 : 0.39, scale: 1 }
    if (island) Object.assign(home, { pitch: 0.84, yaw: 0.08, z: 0, y: 0 })
    else if (!scenes[city])
      Object.assign(home, {
        pitch: 0.69,
        yaw: -0.32,
        z: 0.5,
        scale: route ? 0.94 : get(city)?.kind ? 1.08 : 1,
      })
    const cam = { ...(initialView || home) }
    if (!initialView && opts.current.motion) {
      cam.scale *= 0.79
      cam.yaw -= 0.27
    }

    let dest = null,
      last = Symbol(),
      mood = -1
    function resize() {
      w = overlay.width = box.clientWidth
      h = overlay.height = box.clientHeight
      dirty = true
    }
    const ro = new ResizeObserver(resize)
    ro.observe(box)
    resize()
    const clamp = (x, l, u) => Math.min(u, Math.max(x, l))
    const layer = box.querySelector('.sightLayer')
    layer.replaceChildren()
    const extras = labelPool(layer, (p) => opts.current.choose(p))
    const scaleFactor = () => (island ? Math.min(w / 15, h / 19.9) : Math.min(w / 12.3, h / 9.85))
    const cy = () => h * (w < 375 && h < 360 ? 0.56 : 0.52)
    function pan(dx, dy) {
      if (!w || !h) return
      // Translate in screen axes even when the model has turned through 90°.
      const proxy = { ...cam, k: scaleFactor() * cam.scale, cx: w * 0.5, cy: cy() }
      shift(proxy, dx, dy)
      cam.x = proxy.x
      cam.y = proxy.y
      dragged = true
      dirty = true
      dest = null
    }
    function zoom(n, px = w * 0.5, py = cy()) {
      dest = null
      const prev = cam.scale
      cam.scale = clamp(prev * n, 0.58, island ? 9 : planner ? 5 : 3.8)
      pan((px - w * 0.5) * (1 - cam.scale / prev), (py - cy()) * (1 - cam.scale / prev))
    }
    op.current = {
      dirty: () => {
        dirty = true
      },
      zoom,
      home: () => {
        setPan(false)
        dest = { ...home }
      },
    }
    const unbind = bindMapInput(canvas, {
      parent: box,
      pin: '.cityPin,.localSight,.sightDot',
      controls: planner ? 'model' : island ? 'island' : 'miniature',
      panFirst: () => opts.current.panFirst,
      start() {
        dragged = true
        dest = null
      },
      pan,
      zoom,
      orbit(dx, dy) {
        cam.yaw += dx * 0.007
        cam.pitch = clamp(cam.pitch + dy * 0.005, 0.21, 1.32)
        dirty = true
      },
    })
    const ev = {
      keydown: (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-', '=', 'r', 'R'].includes(e.key))
          return
        e.preventDefault()
        dest = null
        dirty = true
        if (e.shiftKey && e.key.startsWith('Arrow'))
          return pan(
            24 * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
            24 * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp')),
          )
        if (e.key === 'ArrowLeft') cam.yaw -= 0.16
        if (e.key === 'ArrowRight') cam.yaw += 0.16
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
          cam.pitch = clamp(cam.pitch + (e.key === 'ArrowUp' ? 0.1 : -0.1), 0.21, 1.32)
        if ('+-='.includes(e.key)) zoom(e.key === '-' ? 0.8 : 1.25)
        if (e.key.toLowerCase() === 'r') op.current.home()
      },
      webglcontextlost: () => opts.current.failed(),
    }
    for (let [k, f] of Object.entries(ev)) canvas.addEventListener(k, f, { passive: false })
    let pacer = null
    function animate(t) {
      if (dead) return
      frame = requestAnimationFrame(animate)
      if (!w || !h || document.hidden) {
        pacer?.reset()
        return
      }
      if (!pacer) pacer = createAdaptivePacer({ isCpu: gfx?.name !== 'WebGL 2' })
      const o = opts.current
      const isActive = Boolean(dest || dirty || (project && o.position))
      const paced = pacer.beginFrame(t, { active: isActive, dirty })
      if (!paced.shouldRender) return
      const dt = paced.dt
      const drawStart = performance.now()
      if (o.motion) clock += Math.min(0.05, dt)
      old = t
      if (last !== o.selected) {
        if (typeof last !== 'symbol') dragged = false
        const p =
          centres[o.selected] ||
          (city === 'colombo' && get(o.selected)?.zone === 'Pettah' ? centres.pettah : null)
        if (!dragged && (!initialView || typeof last !== 'symbol'))
          dest = p
            ? {
                ...home,
                x: p[0] * 0.89,
                y: p[1] * 0.87,
                z: p[2] * 0.47,
                pitch: 0.56,
                scale: island ? 1 : route ? 1.15 : o.selected === 'lotus' ? 1.42 : 1.61,
              }
            : home
        last = o.selected
      }
      const moving = project && o.position,
        car = moving && project(moving.x, moving.y)
      if (following !== o.follow) {
        following = o.follow
        dragged = false
        if (!following) dest = home
      }
      if (moving && following && !dragged && prevAt !== moving.at)
        dest = { ...home, x: car[0] * 0.9, y: car[1] * 0.9, z: car[2], scale: 1.95, pitch: 0.68 }
      if (dest) {
        let done = true
        const step = o.motion ? expDamp(8.2, dt) : 1
        for (let key in dest) {
          let d = dest[key] - cam[key]
          cam[key] += d * step
          if (Math.abs(d) > 0.002) done = false
        }
        if (done) dest = null
        dirty = true
      }
      if (mood !== o.mode) {
        mood = o.mode
        dirty = true
      }
      if (
        !dirty &&
        (!moving || prevAt === moving.at) &&
        (!o.motion || (!island && !scenes[city] && mood === o.mode))
      )
        return
      const V = viewOf({
        ...cam,
        k: scaleFactor() * cam.scale,
        cx: w * 0.5,
        cy: cy(),
      })
      if (dirty || (island && o.motion)) {
        const baseD = Math.min(gfx.name === 'WebGL 2' ? 2.25 : 1.35, devicePixelRatio || 1)
        const d = Math.max(0.75, baseD * paced.dprScale)
        gfx.draw(
          V,
          animateLife ? animateLife(clock, cam.scale) : [],
          grade(o.mode),
          Math.round(w * d),
          Math.round(h * d),
          d,
          dirty,
        )
        pacer.endFrame(performance.now() - drawStart, { active: isActive })
        canvas.dataset.yaw = cam.yaw.toFixed(4)
        canvas.dataset.pitch = cam.pitch.toFixed(4)
        canvas.dataset.zoom = cam.scale.toFixed(3)
        canvas.dataset.frames = String((+canvas.dataset.frames || 0) + 1)
        const pins = [...box.querySelectorAll('.cityPin')].sort(
          (a, b) => Number(b.dataset.spot === o.selected) - Number(a.dataset.spot === o.selected),
        )
        const projected =
          island &&
          dirty &&
          sightFrame(V, cam.scale, w, h, cam.scale >= detailScale ? islandSites() : [], {
            index: o.sightIndex?.current,
            anchors: [{ p: get('yala'), base: centres.yala }],
          })
        const taken = []
        const indexBtn = box.parentElement.querySelector('.mapPlaces:not([hidden])')
        const control = indexBtn && [
          indexBtn.offsetLeft,
          indexBtn.offsetTop,
          indexBtn.offsetWidth,
          indexBtn.offsetHeight,
        ]
        for (let el of pins) {
          const id = el.dataset.spot,
            pt = centres[id],
            [x, y] = V.at(...(pt || [0, 0, 0]))
          if (!pt) continue
          const ww = el.offsetWidth,
            xx = clamp(x, ww * 0.5 + 6, w - ww * 0.5 - 6),
            yy = w < 375 && h > 210 && id === 'lotus' ? Math.max(48, y - 44) : y - 44
          const hidden =
            (xx - ww / 2 < (planner ? 380 : 168) && yy < (planner ? 74 : 62)) ||
            (control &&
              xx - ww / 2 < control[0] + control[2] + 6 &&
              yy + 35 > control[1] &&
              yy < control[1] + control[3] + 5) ||
            (xx + ww / 2 > w - 65 && yy > h * 0.28 && yy < h * 0.72) ||
            yy < 8 ||
            y > h - 23 ||
            x < 0 ||
            x > w ||
            taken.some(([u, v, j]) => Math.abs(xx - u) < (j + ww) * 0.5 + 5 && Math.abs(v - yy) < 39)
          el.style.visibility = hidden ? 'hidden' : 'visible'
          if (hidden) continue
          el.style.transform = 'translate(' + Math.round(xx - ww * 0.5) + 'px,' + Math.round(yy) + 'px)'
          taken.push([xx, yy, ww])
        }
        if (projected) {
          const busy = taken.map(([x, y, ww]) => [x - ww / 2, y, x + ww / 2, y + 45])
          busy.push([0, 0, 185, 70], [w - 70, h * 0.2, w, h * 0.85], [0, h - 60, w, h])
          extras(projected, busy, o.name)
        }
        o.onView?.({ ...cam })
        dirty = false
      }
      c.clearRect(0, 0, w, h)
      if (moving) {
        prevAt = moving.at
        const [x, y] = V.at(car[0], car[1], car[2] + 0.18)
        c.save()
        c.translate(x, y)
        c.rotate(moving.angle + cam.yaw)
        c.fillStyle = '#083949'
        c.strokeStyle = '#fff4d8'
        c.lineWidth = 2.5
        c.shadowBlur = 5
        c.shadowColor = '#004046'
        c.beginPath()
        c.roundRect(-12, -7.5, 24, 15, 5)
        c.fill()
        c.stroke()
        c.fillStyle = '#ffbc4f'
        c.fillRect(-8, -5, 14, 10)
        c.fillStyle = '#126775'
        c.fillRect(2, -4, 3, 8)
        c.fillStyle = 'white'
        c.fillRect(8, -5, 2, 3)
        c.fillRect(8, 2, 2, 3)
        c.restore()
      }
      if (city === 'colombo') {
        const a = V.at(-2.31, 1.89, 0.23),
          b = V.at(-2.08 + Math.sin(clock * 1.42) * 0.15, 2.08, 1.55 + Math.cos(clock * 1.9) * 0.12)
        c.beginPath()
        c.moveTo(a[0], a[1])
        c.quadraticCurveTo(a[0] + 10, a[1] - 13, b[0], b[1])
        c.strokeStyle = '#fff9ceaa'
        c.stroke()
        c.save()
        c.translate(b[0], b[1])
        c.rotate(-0.38 + Math.sin(clock) * 0.2)
        for (let i of [-1, 1]) {
          c.beginPath()
          c.moveTo(0, -11)
          c.lineTo(i * 9, -3)
          c.lineTo(0, 13)
          c.closePath()
          c.fillStyle = i > 0 ? '#ff6045' : '#ffda57'
          c.fill()
        }
        c.restore()
      }
      if (o.mode > 0)
        for (const [x, y, z, r] of lamps) {
          const [a, b] = V.at(x, y, z),
            size = V.k * 0.24 * r
          const glow = c.createRadialGradient(a, b, 0, a, b, size)
          glow.addColorStop(0, '#fff7b8')
          glow.addColorStop(0.33, '#ffad4299')
          glow.addColorStop(1, '#ff6e1900')
          c.fillStyle = glow
          c.fillRect(a - size, b - size, size * 2, size * 2)
        }
      if (city === 'nuwaraeliya')
        for (let i = 0; i < 10; i++) {
          let [a, b] = V.at(((i * 1.32 + clock * 0.19) % 12) - 6, -2.35, 1 + (i % 3) * 0.5)
          let f = c.createRadialGradient(a, b, 0, a, b, V.k * 1.2)
          f.addColorStop(0, '#ffffff67')
          f.addColorStop(1, '#ffffff00')
          c.fillStyle = f
          c.fillRect(a - V.k * 1.2, b - V.k * 1.2, V.k * 2.4, V.k * 2.4)
        }
    }
    ready(false)
    resolveScene(city, route, choices, context)
      .then((m) => {
        if (dead) return
        centres = m.pins
        project = m.project
        lamps = m.lights
        update(centres)
        return getRenderer(canvas, m.mesh)
      })
      .then((g) => {
        if (dead) {
          g?.dispose()
          return
        }
        gfx = g
        ready(true)
        frame = requestAnimationFrame(animate)
      })
      .catch(() => !dead && opts.current.failed())
    return () => {
      dead = true
      cancelAnimationFrame(frame)
      gfx?.dispose()
      unbind()
      ro.disconnect()
      for (const [k, f] of Object.entries(ev)) canvas.removeEventListener(k, f)
    }
  }, [city, route, context?.id, planner])
  return (
    <div ref={root} className={'diorama ' + (loaded ? 'done' : '')}>
      <canvas
        key={city}
        tabIndex={0}
        aria-label={(context?.name || get(city)?.name || (island ? 'Sri Lanka' : 'Road')) + ' miniature'}
      />
      <canvas className="fx" />
      <div className="sightLayer" />
      {Object.keys(anchors).map((id) => (
        <button
          key={id}
          data-spot={id}
          className={'cityPin ' + (selected === id ? 'active' : '')}
          onClick={() => choose(get(id) || context)}
        >
          {island && id === 'yala' && (
            <img className="yalaWild" alt="" draggable={false} src={studyThumb(get(id))} />
          )}
          {route && route.via.indexOf(id) >= 0
            ? id === route.via[0]
              ? 'A · '
              : id === route.via.at(-1)
                ? 'B · '
                : route.via.indexOf(id) + ' · '
            : ''}
          {{
            red: 'Red Mosque',
            pettah: 'Pettah',
            mfort: 'Matara Fort',
            mbeach: 'Beach Park',
            'dondra-head': 'Dondra',
            yala: 'Yala',
            lake: 'Gregory Lake',
          }[id] ||
            name(get(id) || context) ||
            'Location'}
        </button>
      ))}
      <div className="mapkeys">
        <button onClick={() => op.current.zoom(1.25)} aria-label="Zoom in">
          <Plus />
        </button>
        <button onClick={() => op.current.zoom(0.8)} aria-label="Zoom out">
          <Minus />
        </button>
        {(planner || island) && (
          <button
            className={island ? 'islandPan' : 'mode42'}
            aria-label={t(
              island ? (panFirst ? 'Rotate map' : 'Pan map') : panFirst ? 'Rotate model' : 'Pan model',
            )}
            title={t(
              island ? (panFirst ? 'Rotate map' : 'Pan map') : panFirst ? 'Rotate model' : 'Pan model',
            )}
            aria-pressed={panFirst}
            onClick={() => setPan((x) => !x)}
          >
            {panFirst ? <Rotate3d /> : <Move />}
          </button>
        )}
        <button onClick={() => op.current.home()} aria-label="Reset town">
          <Scan />
        </button>
      </div>
      <div className="miniCaption">
        {panFirst ? <Move size={17} /> : <Rotate3d size={17} />}
        {loaded ? (
          <>
            {t(panFirst ? 'Drag to move' : 'Drag to rotate')} ·{' '}
            {!panFirst && !island && <span className="fine61">{t('Right-drag to move')} · </span>}
            {t(
              context
                ? '3D surroundings · Approximate'
                : registry[city]?.[2]
                  ? 'Nearby excursion · Illustrated miniature'
                  : 'Illustrated miniature',
            )}
          </>
        ) : (
          t('Opening miniature…')
        )}
      </div>
    </div>
  )
}
