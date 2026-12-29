import { sin, cos, clamp, smooth, min, max, ceil, floor } from './math.js'
export function decode(buffer) {
  const view = new DataView(buffer),
    tris = view.getUint32(0, true)
  if (4 + tris * 24 !== buffer.byteLength) throw Error('Incomplete island mesh')
  const pos = new Float32Array(tris * 9),
    colors = new Uint8Array(tris * 9)
  let p = 0,
    off = 4
  for (let i = 0; i < tris; i++) {
    const red = view.getUint8(off + 21),
      green = view.getUint8(off + 22),
      blue = view.getUint8(off + 23)
    for (let j = 0; j < 3; j++) {
      const light = view.getUint8(off + 6) / 255,
        shade = 1 - light
      pos[p] = view.getInt16(off, true) / 2048
      pos[p + 1] = view.getInt16(off + 2, true) / 2048
      pos[p + 2] = view.getInt16(off + 4, true) / 2048
      colors[p] = min(255, red * light + shade * 4)
      colors[p + 1] = min(255, green * light + shade * 14)
      colors[p + 2] = min(255, blue * light + shade * 26)
      off += 7
      p += 3
    }
    off += 3
  }
  return { pos, colors, size: p }
}
export function viewOf({ k, yaw, pitch, x, y, z, cx, cy }) {
  const c = cos(yaw),
    s = sin(yaw),
    v = sin(pitch),
    w = cos(pitch)
  const ox = cx - k * (x * c + y * s),
    oy = cy - k * ((y * c - x * s) * v - z * w)
  return {
    k,
    c,
    s,
    v,
    w,
    ox,
    oy,
    at: (x, y, z = 0) => [
      ox + k * (x * c + y * s),
      oy + k * ((y * c - x * s) * v - z * w),
      (y * c - x * s) * w + z * v,
    ],
  }
}
// Colour grading is evaluated identically in the hardware and software paths.
export function grade(t) {
  const dusk = smooth(0.0, 1, t),
    night = smooth(1, 2, t)
  return [
    1 + 0.139 * dusk - 0.866 * night,
    1 - 0.187 * dusk - 0.465 * night,
    1 - 0.32 * dusk - 0.021 * night,
    12 * dusk - 13 * night,
    -2 * dusk + 10 * night,
    6 * dusk + 23 * night,
  ]
}
// CPU triangle rasterizer. It retains a depth map so a live train can pass behind a hill even on devices without WebGL.
export function raster(scene, screen, viewport, filter, pixelRatio = 1) {
  const { pos: P, colors: C, size } = scene,
    { w: W, h: H, depth, color } = screen
  const { c, s, v, w } = viewport,
    k = viewport.k * pixelRatio,
    ox = viewport.ox * pixelRatio,
    oy = viewport.oy * pixelRatio
  const [rm, gm, bm, ra, ga, ba] = filter
  let l = W,
    r = 0,
    t = H,
    b = 0
  for (let p = 0; p < size; p += 9) {
    const a = P[p],
      d = P[p + 1],
      h = P[p + 2],
      a1 = P[p + 3],
      d1 = P[p + 4],
      h1 = P[p + 5],
      a2 = P[p + 6],
      d2 = P[p + 7],
      h2 = P[p + 8]
    const x0 = ox + k * (a * c + d * s),
      x1 = ox + k * (a1 * c + d1 * s),
      x2 = ox + k * (a2 * c + d2 * s)
    const xlo = max(0, ceil(min(x0, x1, x2))),
      xhi = min(W - 1, floor(max(x0, x1, x2)))
    if (xhi < xlo) continue
    const r0 = d * c - a * s,
      r1 = d1 * c - a1 * s,
      r2 = d2 * c - a2 * s
    const y0 = oy + k * (r0 * v - h * w),
      y1 = oy + k * (r1 * v - h1 * w),
      y2 = oy + k * (r2 * v - h2 * w)
    const ylo = max(0, ceil(min(y0, y1, y2))),
      yhi = min(H - 1, floor(max(y0, y1, y2)))
    if (yhi < ylo) continue
    const ab = x1 - x0,
      ac = x2 - x0,
      db = y1 - y0,
      dc = y2 - y0
    const det = ab * dc - ac * db
    if (det === 0) continue
    l = min(l, xlo)
    t = min(t, ylo)
    r = max(r, xhi)
    b = max(b, yhi)
    const z0 = r0 * w + h * v,
      z1 = r1 * w + h1 * v - z0,
      z2 = r2 * w + h2 * v - z0
    const i = dc / det,
      u = -ac / det,
      j = -db / det,
      a3 = ab / det
    const cr = C[p],
      cg = C[p + 1],
      cb = C[p + 2]
    const dr = C[p + 3] - cr,
      dg = C[p + 4] - cg,
      dbb = C[p + 5] - cb,
      er = C[p + 6] - cr,
      eg = C[p + 7] - cg,
      eb = C[p + 8] - cb
    for (let y = ylo; y <= yhi; y++) {
      let tu = (xlo - x0) * i + (y - y0) * u,
        tv = (xlo - x0) * j + (y - y0) * a3,
        idx = y * W + xlo
      for (let x = xlo; x <= xhi; x++, idx++, tu += i, tv += j) {
        if (tu < -0.00002 || tv < -0.00002 || tu + tv > 1.00002) continue
        const z = z0 + tu * z1 + tv * z2
        if (z < depth[idx]) continue
        depth[idx] = z
        const R = clamp((cr + dr * tu + er * tv) * rm + ra, 0, 255) | 0
        const G = clamp((cg + dg * tu + eg * tv) * gm + ga, 0, 255) | 0
        const B = clamp((cb + dbb * tu + eb * tv) * bm + ba, 0, 255) | 0
        color[idx] = R | (G << 8) | (B << 16) | 0xff000000
      }
    }
  }
  return [l, t, r, b]
}
function software(canvas, land) {
  const ctx = canvas.getContext('2d', { alpha: true })
  let depth,
    raw,
    base,
    img,
    screen,
    dirty = [],
    W,
    H
  return {
    name: 'Software 3D',
    draw(view, groups, filter, width, height, dpr, reset) {
      if (W !== width || H !== height) {
        W = canvas.width = width
        H = canvas.height = height
        img = ctx.createImageData(W, H)
        base = new Uint32Array(W * H)
        depth = new Float32Array(W * H)
        raw = new Uint32Array(img.data.buffer)
        screen = { color: raw, depth: new Float32Array(W * H), w: W, h: H }
        reset = true
      }
      if (reset) {
        screen.depth.fill(-100)
        raw.fill(0)
        raster(land, screen, view, filter, dpr)
        depth.set(screen.depth)
        base.set(raw)
        dirty = []
      } else
        for (let [x, y, r, b] of dirty)
          for (let j = y; j <= b; j++) {
            const low = j * W + x,
              high = j * W + r + 1
            screen.depth.set(depth.subarray(low, high), low)
            raw.set(base.subarray(low, high), low)
          }
      const next = []
      for (const geo of groups) {
        const rect = raster(geo, screen, view, filter, dpr)
        if (rect[2] >= rect[0] && rect[3] >= rect[1]) next.push(rect)
      }
      if (reset) ctx.putImageData(img, 0, 0)
      else
        for (const [x, y, r, b] of [...dirty, ...next])
          ctx.putImageData(img, 0, 0, x, y, r - x + 1, b - y + 1)
      dirty = next
    },
    dispose() {},
  }
}
export async function getRenderer(canvas, land) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: false })
  if (context && !context.isContextLost?.() && context.getContextAttributes?.()) {
    try {
      const { gpu } = await import('./webgl.js')
      return gpu(canvas, context, land)
    } catch {
      // Fall back to software renderer if WebGL initialization fails
    }
  }
  return software(canvas, land)
}
