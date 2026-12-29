import { labelPool, sightFrame, reliefSites, detailScale } from './zoom.js'
import { bindMapInput, anchoredOffset } from '../world/input.js'
import React, { useState, useRef, useEffect, useMemo } from 'react'
import { Compass, Plus, Minus, Scan, Rotate3d, Move, ArrowUpRight } from 'lucide-react'
import { getRenderer, viewOf, grade } from '../world/render.js'
import { clamp } from '../world/math.js'
import { rememberFrame, restoreFrame } from './routeCamera.js'
import { scenicNodes, raisedAtlas } from './raised.js'
import { useText } from './i18n.js'

import { unzip } from './service.js'
let reliefData
const load = () =>
  (reliefData ??= unzip('atlas')
    .then((b) => JSON.parse(new TextDecoder().decode(b)))
    .catch((err) => {
      reliefData = null
      throw err
    }))

const path2 = (V, list, closed = false, z = 0) => {
  const path = new Path2D()
  for (let i = 0; i < list.length; i++) {
    const p = list[i],
      q = V.at(p[0], p[1], p[2] + z)
    if (i) path.lineTo(q[0], q[1])
    else path.moveTo(q[0], q[1])
  }
  if (closed) path.closePath()
  return path
}
function fit(terrain, w, h, hasCard) {
  const portrait = w < h * 1.02,
    low = h < 390,
    card = hasCard && innerWidth > 1230 && innerHeight > 620 && w >= 816 && h > 515
  const freeLeft = card ? Math.min(w * 0.36, 345) : 0
  const angle = { yaw: terrain.full ? 0.085 : -0.095, pitch: portrait ? 0.99 : 0.91 }
  const V = viewOf({ ...angle, x: 0, y: 0, z: 0, cx: 0, cy: 0, k: 1 })
  const pts = terrain.limits
  let west = Infinity,
    east = -Infinity,
    south = -Infinity,
    north = Infinity
  for (const p of pts) {
    const [u, v] = V.at(...p)
    west = Math.min(west, u)
    east = Math.max(east, u)
    south = Math.max(south, v)
    north = Math.min(north, v)
  }
  const compact = w < 580
  const safeTop = compact ? 64 : low ? 45 : portrait ? 62 : 70
  const bottom = compact ? 69 : low ? 45 : portrait ? 68 : 91
  const right = portrait ? 47 : 76
  const scale = Math.max(
    1,
    Math.min(
      (w - freeLeft - right - (portrait ? 34 : 50)) / Math.max(east - west, 2.1),
      Math.max(86, h - safeTop - bottom) / Math.max(south - north, 3.25),
    ),
  )
  const layerX = (freeLeft + w - (portrait ? 24 : 10)) * 0.5
  const layerY = (safeTop + h - bottom) * 0.5
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity
  for (const p of pts) {
    minX = Math.min(minX, p[0])
    maxX = Math.max(maxX, p[0])
    minY = Math.min(minY, p[1])
    maxY = Math.max(maxY, p[1])
  }
  const wx = Number.isFinite(minX) ? (minX + maxX) * 0.5 : 0
  const wy = Number.isFinite(minY) ? (minY + maxY) * 0.5 : 0
  return { ...angle, scale, layerX, layerY, wx, wy, ox: -(west + east) * 0.5, oy: -(north + south) * 0.5 }
}
function drawSurface(el, w, h, d) {
  const c = el.getContext('2d')
  const W = Math.round(w * d),
    H = Math.round(h * d)
  if (el.width !== W || el.height !== H) {
    el.width = W
    el.height = H
  }
  c.setTransform(d, 0, 0, d, 0, 0)
  c.clearRect(0, 0, w, h)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  return c
}
function stroke(c, path, color, width) {
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke(path)
}
function paintSea(c, V, terrain, mode) {
  const shape = new Path2D()
  for (let line of terrain.coast) shape.addPath(path2(V, line, true, -0.26))
  c.save()
  c.shadowColor = '#002832a8'
  c.shadowBlur = 19
  c.shadowOffsetX = 5
  c.shadowOffsetY = 19
  c.fillStyle = mode === 2 ? '#021d34' : '#075b65'
  c.fill(shape)
  c.restore()
  if (mode !== 2) {
    stroke(c, shape, '#64ede824', 29)
    stroke(c, shape, '#53ead94d', 14)
    stroke(c, shape, '#acfff091', 4)
  } else stroke(c, shape, '#2dbdc575', 7)
}
function paintRoad(c, V, model, selected, w, h) {
  const width = w > 640 ? 6 : 4.5
  if (model.before.length) {
    const old = path2(V, model.before, false, 0.03)
    stroke(c, old, '#0c3a497a', width + 1)
    c.setLineDash([5, 6])
    stroke(c, old, '#fff7db', width - 1.3)
    c.setLineDash([])
  }
  if (model.road.length) {
    const road = path2(V, model.road, false, 0.048)
    c.save()
    c.shadowColor = '#072831b0'
    c.shadowBlur = 7
    c.shadowOffsetY = 3
    stroke(c, road, '#073742', width + 4)
    c.restore()
    stroke(c, road, '#fff9ca', width + 1)
    stroke(c, road, '#ff9d29', width - 1.75)
  }
  // Each approach remains visible, including ones too close for another label.
  for (const site of model.sites.slice().reverse()) {
    const { base, id, city, idea } = site
    const [x, y] = V.at(...base)
    if (x < 0 || x > w || y < 0 || y > h) continue
    if (city && id !== selected) continue
    c.beginPath()
    const r = id === selected ? 9 : idea ? 4 : 6
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = id === selected ? '#ffb844' : idea ? '#fff6be' : '#063946'
    c.fill()
    c.strokeStyle = '#fff9e5'
    c.lineWidth = 2
    c.stroke()
    if (id === selected) {
      c.beginPath()
      c.arc(x, y, 15, 0, Math.PI * 2)
      c.lineWidth = 2
      c.strokeStyle = '#ffc249'
      c.stroke()
    }
  }
}
function layout(c, V, w, h, layer, model, opts) {
  const nodes = layer.querySelectorAll('.raisedPin')
  const occupied = []
  const avoid = (el) => {
    if (!el || !el.offsetWidth) return
    const r = el.getBoundingClientRect(),
      b = layer.getBoundingClientRect()
    occupied.push([r.left - b.left - 5, r.top - b.top - 4, r.right - b.left + 5, r.bottom - b.top + 5])
  }
  for (const el of layer.parentNode.querySelectorAll(
    '.atlasSwitch,.mapPlaces,.mapkeys,.routeCard,.floatRoute,.reliefNote,.miniatureAction,.routeLegend,.atlasHelp,.credits41,.bubble',
  ))
    avoid(el)
  const phone = w < 580,
    limit = phone ? (h < 310 ? 3 : 5) : h < 490 ? 6 : 11
  let count = 0
  const rank = (el) => {
    const item = model.sites.find((s) => s.key === el.dataset.key)
    return item?.end ? 4 : el.dataset.spot === opts.selected ? 3 : item?.idea ? 1 : 2
  }
  const sorted = [...nodes].sort((a, b) => rank(b) - rank(a))
  for (const el of sorted) {
    const item = model.sites.find((s) => s.key === el.dataset.key)
    el.style.visibility = 'hidden'
    if (!item || count >= limit) continue
    const active = item.id === opts.selected
    const [x, y] = V.at(...item.base)
    const [u, v] = V.at(...(item.tip || item.base))
    const ht = el.offsetHeight,
      ww = el.offsetWidth
    if (x < 0 || x > w || y < 0 || y > h) continue
    const offset = clamp((item.radius || 0.14) * V.k + 8, 17, 79)
    const right = x > w * 0.55 ? false : true
    const sides = [
      [x + offset, y - ht - 10],
      [x - offset - ww, y - ht - 10],
    ]
    if (!right) sides.reverse()
    const positions = [...sides, [u - ww / 2, v - ht - 12], ...sides.map(([a, b]) => [a, b + ht + 14])]
    if (active || item.end || (!item.idea && !item.city)) {
      for (let delta = 1; delta <= 4; delta++) {
        for (let sign of [-1, 1]) for (let [a, b] of sides) positions.push([a, b + sign * delta * (ht + 6)])
      }
    }
    if (item.end) {
      for (let side of [1, -1])
        for (let row of [-1, 1, -2, 2, 0])
          positions.push([x - ww / 2 + side * (ww + 20), y - ht / 2 + row * (ht + 10)])
    }
    for (let [xx, yy] of positions) {
      xx = clamp(xx, 7, w - ww - 7)
      yy = clamp(yy, 5, h - ht - (phone ? 29 : 6))
      if (
        xx < 0 ||
        yy < 0 ||
        occupied.some(([l, t, r, b]) => xx - 5 < r && xx + ww + 5 > l && yy - 4 < b && yy + ht + 4 > t)
      )
        continue
      const endX = clamp(x, xx, xx + ww),
        endY = clamp(y, yy + 7, yy + ht - 7)
      if (Math.hypot(endX - x, endY - y) < 7) continue
      el.style.visibility = 'visible'
      el.style.transform = 'translate3d(' + Math.round(xx) + 'px,' + Math.round(yy) + 'px,0)'
      occupied.push([xx, yy, xx + ww, yy + ht])
      c.beginPath()
      c.moveTo(endX, endY)
      const dir = Math.sign(endX - x)
      c.lineTo(endX - dir * 6, endY)
      c.lineTo(x, y)
      c.lineWidth = 3
      c.strokeStyle = '#033e4f66'
      c.stroke()
      c.lineWidth = active ? 2 : 1.15
      c.strokeStyle = active ? '#ffda76' : '#fffcdf'
      c.stroke()
      count++
      break
    }
  }
  return occupied
}
const start = () => ({ spin: 0, tilt: 0, zoom: 1, tx: 0, ty: 0, dx: 0, dy: 0 })
export default function Relief({
  planner = false,
  route,
  comparison,
  bubble,
  sightIndex,
  waypoints,
  proposals,
  selected,
  mode,
  motion,
  card,
  choose,
  failed,
  position,
  follow,
  initialView,
  initialFrame,
  onView,
}) {
  const { t, name, lang } = useText()
  const holder = useRef(),
    op = useRef(),
    config = useRef(),
    [done, setDone] = useState(false),
    [moving, setMove] = useState(planner)
  const lastView = useRef(null),
    manualFrame = useRef(initialFrame || null)
  const ends =
    planner && waypoints[0] && waypoints.at(-1)
      ? JSON.stringify([waypoints[0].id, waypoints.at(-1).id])
      : null
  const itineraryKey = JSON.stringify(waypoints.map((p) => p?.id))
  const key = waypoints.map((x) => x?.id ?? '').join('/') + ' ' + proposals.map((x) => x.id).join('/')
  // Only a route suggestion changes the geometry. Selecting another sight must keep the current camera.
  const activeSite = proposals.some((p) => p.id === selected) ? selected : null
  const nodes = useMemo(() => scenicNodes(route, waypoints, proposals, activeSite), [route, key, activeSite])
  config.current = {
    bubble,
    sightIndex,
    selected,
    mode,
    card,
    choose,
    failed,
    position,
    follow,
    onView,
    motion,
    moving,
    name,
  }
  useEffect(() => {
    op.current?.refresh()
  }, [mode, moving, card, lang, follow, selected, bubble])
  useEffect(() => {
    const root = holder.current,
      land = root.querySelector('canvas.land'),
      sea = root.querySelector('canvas.water'),
      over = root.querySelector('canvas.raisedInk'),
      tracker = root.querySelector('.rider')
    if (manualFrame.current?.ends !== ends) manualFrame.current = null
    let restore = !!(ends && manualFrame.current)
    let gfx,
      model,
      view,
      cam = { ...(lastView.current?.key === itineraryKey ? lastView.current.cam : initialView || start()) },
      lastW = 0,
      lastH = 0,
      raf = 0,
      obsolete = false
    const layer = root.querySelector('.sightLayer')
    layer.replaceChildren()
    const extras = labelPool(layer, (p) => config.current.choose({ p, id: p.id, extra: true }))
    let sites
    let dirty = true
    function refresh(full = true) {
      dirty ||= full
      if (!obsolete && !raf) raf = requestAnimationFrame(draw)
    }
    function draw() {
      raf = 0
      const w = root.clientWidth,
        h = root.clientHeight,
        opts = config.current
      if (obsolete || !gfx || !model || w < 38 || h < 40 || document.hidden) return
      const base = fit(model, w, h, opts.card)
      if (restore) {
        cam = restoreFrame(manualFrame.current.frame, model, base, w, h)
        cam.dx = 0
        cam.dy = 0
        restore = false
      }
      const ride = opts.position && model.project(opts.position.x, opts.position.y)
      const chase = ride && opts.follow
      if (dirty || w !== lastW || h !== lastH || chase) {
        const zoom = cam.zoom * (chase ? 2.35 : 1),
          k = base.scale * zoom
        // World-space target pivot so rotating always orbits around the viewport center (not fixed origin 0,0,0)
        const tx = cam.tx ?? 0,
          ty = cam.ty ?? 0
        const x = chase ? ride[0] : base.wx + tx,
          y = chase ? ride[1] : base.wy + ty,
          z = chase ? ride[2] : 0
        const cx = base.layerX + (chase ? 0 : (cam.dx || 0) * w),
          cy = base.layerY + (chase ? 0 : (cam.dy || 0) * h)
        const V = viewOf({
          k,
          cx,
          cy,
          x,
          y,
          z,
          yaw: base.yaw + cam.spin,
          pitch: clamp(base.pitch + cam.tilt, 0.31, 1.49),
        })
        const d = Math.min(2, window.devicePixelRatio || 1),
          ratio = gfx.name === 'WebGL 2' ? d : Math.min(d, 1.22)
        gfx.draw(V, [], grade(opts.mode), Math.round(w * ratio), Math.round(h * ratio), ratio, true)
        land.dataset.frames = String(Number(land.dataset.frames || 0) + 1)
        paintSea(drawSurface(sea, w, h, d), V, model, opts.mode)
        const ctx = drawSurface(over, w, h, d)
        paintRoad(ctx, V, model, opts.selected, w, h)
        land.dataset.zoom = cam.zoom.toFixed(3)
        land.dataset.yaw = (base.yaw + cam.spin).toFixed(4)
        let projected
        if (planner) {
          const detail = zoom < detailScale ? zoom : Math.min(zoom * 1.22, zoom + 0.55)
          if (detail >= detailScale) sites ??= reliefSites(model)
          projected = sightFrame(V, detail, w, h, sites || [], {
            index: opts.sightIndex?.current,
            selected: opts.bubble,
            anchors: model.sites,
          })
        }
        const occupied = layout(ctx, V, w, h, root, model, opts)
        if (projected) {
          for (const site of model.sites) {
            const [x, y] = V.at(...site.base)
            if (x > 0 && y > 0 && x < w && y < h) occupied.push([x - 12, y - 12, x + 12, y + 12])
          }
          extras(projected, occupied, opts.name)
        }
        root.querySelector('.northPointer').style.transform = 'rotate(' + -(base.yaw + cam.spin) + 'rad)'
        if (route && ends) {
          manualFrame.current =
            cam.zoom >= detailScale ? { ends, frame: rememberFrame(V, model, w, h) } : null
        }
        view = V
        lastW = w
        lastH = h
        dirty = false
        opts.onView?.({ ...cam }, manualFrame.current)
      }
      tracker.hidden = !ride
      if (ride) {
        const [x, y] = view.at(ride[0], ride[1], ride[2] + 0.045)
        tracker.style.transform =
          'translate(' + x + 'px,' + y + 'px) rotate(' + ((opts.position.angle || 0) - cam.spin) + 'rad)'
      }
    }
    function pan(dx, dy) {
      const w = root.clientWidth,
        h = root.clientHeight
      if (!w || !h || !model) return
      const base = fit(model, w, h, config.current.card)
      const k = base.scale * cam.zoom
      const V = viewOf({
        k,
        cx: base.layerX,
        cy: base.layerY,
        x: base.wx + (cam.tx ?? 0),
        y: base.wy + (cam.ty ?? 0),
        z: 0,
        yaw: base.yaw + cam.spin,
        pitch: clamp(base.pitch + cam.tilt, 0.31, 1.49),
      })
      const bound = 9.5
      cam.tx = clamp((cam.tx ?? 0) - (V.c * dx - (V.s * dy) / V.v) / k, -bound, bound)
      cam.ty = clamp((cam.ty ?? 0) - (V.s * dx + (V.c * dy) / V.v) / k, -bound, bound)
      cam.dx = 0
      cam.dy = 0
      refresh()
    }
    const zoom = (n, px, py) => {
      const w = root.clientWidth,
        h = root.clientHeight
      if (!model || !w || !h) return
      const base = fit(model, w, h, config.current.card),
        prev = cam.zoom
      const maxZoom = planner ? 13 : 5
      cam.zoom = clamp(prev * n, 0.52, maxZoom)
      const factor = cam.zoom / prev
      const ax = px ?? base.layerX,
        ay = py ?? base.layerY
      pan((ax - base.layerX) * (1 - factor), (ay - base.layerY) * (1 - factor))
    }
    function reset() {
      setMove(planner)
      restore = false
      manualFrame.current = null
      cam = start()
      refresh()
    }
    op.current = { refresh, zoom, reset }
    const unbind = bindMapInput(land, {
      parent: root,
      pin: '.raisedPin,.localSight,.sightDot',
      controls: planner ? 'planner' : 'relief',
      panFirst: () => config.current.moving,
      zoom,
      pan,
      orbit(dx, dy) {
        cam.spin += dx * 0.006
        cam.tilt = clamp(cam.tilt + dy * 0.005, -0.62, 0.51)
        refresh()
      },
      tap(x, y) {
        if (!model || !view) return false
        let closest = 29,
          found
        for (const site of model.sites) {
          const [a, b] = view.at(...site.base),
            [c, d] = view.at(...(site.tip || site.base))
          const dist = Math.hypot((a + c) / 2 - x, (b + d) / 2 - y)
          if (dist < closest) {
            closest = dist
            found = site
          }
        }
        if (found) config.current.choose(found)
        return !!found
      },
    })
    const events = {
      keydown: (e) => {
        if (!['+', '-', '=', 'r', 'R', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
          return
        e.preventDefault()
        if (e.key === 'r' || e.key === 'R') reset()
        else if ('+-='.includes(e.key)) zoom(e.key === '-' ? 0.84 : 1.19)
        else {
          const x = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0,
            y = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
          if (e.shiftKey || config.current.moving) {
            pan(x * root.clientWidth * 0.06, y * root.clientHeight * 0.06)
          } else {
            cam.spin += x * 0.14
            cam.tilt = clamp(cam.tilt + y * 0.105, -0.62, 0.51)
          }
        }
        refresh()
      },
      webglcontextlost: () => config.current.failed(),
    }
    const request = () => refresh()
    for (const [k, f] of Object.entries(events)) land.addEventListener(k, f, { passive: false })
    const observer = new ResizeObserver(request)
    observer.observe(root)
    document.addEventListener('visibilitychange', request)
    setDone(false)
    load()
      .then((mesh) => (obsolete ? null : raisedAtlas(route, comparison, nodes, activeSite, mesh)))
      .then((data) => {
        if (obsolete) return
        model = data
        return getRenderer(land, data.mesh)
      })
      .then((renderer) => {
        if (obsolete) {
          renderer?.dispose()
          return
        }
        gfx = renderer
        setDone(true)
        refresh()
        document.fonts.ready.then(request)
      })
      .catch((e) => {
        if (!obsolete) {
          console.warn('Relief unavailable', e)
          config.current.failed()
        }
      })
    return () => {
      lastView.current = { key: itineraryKey, cam }
      obsolete = true
      if (raf) cancelAnimationFrame(raf)
      unbind()
      observer.disconnect()
      document.removeEventListener('visibilitychange', request)
      for (const [k, f] of Object.entries(events)) land.removeEventListener(k, f)
      gfx?.dispose()
    }
  }, [route, comparison, nodes, planner])
  useEffect(() => {
    op.current?.refresh(false)
  }, [position?.at])
  return (
    <div ref={holder} className={'reliefStage diorama ' + (done ? 'done' : '')}>
      <canvas className="land" tabIndex={0} aria-label={t('3D route map')} />
      <div className="sightLayer" />
      <canvas className="water" aria-hidden="true" />
      <canvas className="raisedInk" aria-hidden="true" />
      <span className="rider" hidden aria-hidden="true">
        <i />
      </span>
      {nodes.map((o) => (
        <button
          type="button"
          key={o.key}
          data-spot={o.id}
          data-key={o.key}
          className={
            'raisedPin ' + (o.id === selected ? 'chosen ' : o.idea ? 'idea ' : o.city ? 'city ' : 'via ')
          }
          title={name(o.p)}
          onClick={() => choose(o)}
        >
          {o.number && <i>{o.number}</i>}
          <span>{name(o.p)}</span>
          {o.id === selected && <ArrowUpRight size={14} />}
        </button>
      ))}
      <aside className="mapkeys" aria-label={t('3D route map')}>
        <button title={t('Reset view')} aria-label={t('Reset view')} onClick={() => op.current?.reset()}>
          <Compass className="northPointer" />
        </button>
        <button aria-label={t('Zoom in')} onClick={() => op.current?.zoom(1.27)}>
          <Plus />
        </button>
        <button aria-label={t('Zoom out')} onClick={() => op.current?.zoom(0.79)}>
          <Minus />
        </button>
        <button
          className="mode42"
          aria-label={t(planner ? 'Rotate map' : 'Pan map')}
          title={t(moving ? 'Rotate map' : 'Pan map')}
          aria-pressed={planner ? !moving : moving}
          onClick={() => setMove((x) => !x)}
        >
          {moving ? <Rotate3d /> : <Move />}
        </button>
        <button aria-label={t('Fit map')} title={t('Fit map')} onClick={() => op.current?.reset()}>
          <Scan />
        </button>
      </aside>
      <div className="reliefNote">
        {moving ? <Move size={17} /> : <Rotate3d size={17} />} {t(moving ? 'Drag to move' : 'Drag to rotate')}{' '}
        {planner && (
          <span className="fine42"> · {t(moving ? 'Right-drag to rotate' : 'Shift-drag to move')}</span>
        )}
      </div>
      <small className="credits41">{t('Illustrated terrain')} · © OpenStreetMap · Mapzen</small>
    </div>
  )
}
