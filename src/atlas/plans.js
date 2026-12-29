import { priority } from './highlights.js'
import { windowStatus } from './windows.js'
import { get, byId, group, classic } from './catalog.js'
export function nowLK() {
  return new Date(Date.now() + 19800000).toISOString().slice(0, 10)
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
export const fresh = () => ({
  anytime: false,
  coastal: false,
  priorAvoid: false,
  retainPin: false,
  uid: uid(),
  name: 'My Sri Lanka journey',
  from: '',
  to: '',
  stops: [],
  date: nowLK(),
  time: '08:00',
  by: '',
  days: 1,
  budget: 45,
  interest: 'All',
  walk: false,
  avoid: false,
  note: '',
  walkLimit: 60,
})
export function visit(id, day = 1, options = {}) {
  const p = get(id)
  return {
    id,
    uid: uid(),
    day,
    dwell: p?.visit ?? 15,
    access: p?.accessTime ?? (p?.kind ? 10 : 0),
    note: '',
    locked: false,
    via: false,
    ...options,
  }
}
export const compose = (ids, name, walk = false) => ({
  ...fresh(),
  name,
  from: ids[0],
  to: ids.at(-1),
  walk,
  stops: ids.slice(1, -1).map((id) => visit(id, 1, { access: walk ? 0 : undefinedAccess(id) })),
})
const undefinedAccess = (id) => get(id)?.accessTime ?? 10
export const seconds = (t) => Number(t.slice(0, 2)) * 3600 + Number(t.slice(3, 5)) * 60
export const duration = (sec) => {
  const m = Math.ceil(sec / 60 - 1e-7)
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '')
}
export const dist = (m) => (m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km')
export function clock(sec) {
  const m = Math.ceil(sec / 60 - 1e-7),
    day = Math.floor(m / 1440)
  return (
    [Math.floor(m / 60) % 24, m % 60].map((n) => ('0' + n).slice(-2)).join(':') +
    (day > 0 ? ' +' + day + 'd' : '')
  )
}
export const timeAdded = (drive, walk, visit) => drive + (walk + visit) * 60
export const fits = (extra, remaining) => extra <= remaining + 1e-5
export function ordered(t) {
  return [t.from, ...t.stops.map((p) => p.id), t.to].map(get)
}
export const fingerprint = (t) => [t.from, ...t.stops.map((p) => p.id), t.to, t.walk, t.avoid].join('|')
export function schedule(t, r) {
  const start = seconds(t.time),
    events = [],
    visits = [],
    all = ordered(t)
  let travel = 0,
    dwell = 0,
    access = 0,
    meters = 0,
    overnight = 0,
    elapsed = 0
  r.legs.forEach((l, i) => {
    const stop = t.stops[i]
    events.push({ type: 'leg', i, start: elapsed, end: elapsed + l.seconds, meters, p: all[i + 1], leg: l })
    elapsed += l.seconds
    travel += l.seconds
    meters += l.meters
    if (stop) {
      const wait = Math.max(0, 86400 * (stop.day - 1) - elapsed)
      if (wait) {
        events.push({ type: 'night', i, start: elapsed, end: elapsed + wait, meters, p: all[i + 1] })
        overnight += wait
        elapsed += wait
      }
      const length = (stop.dwell + stop.access) * 60
      visits.push({
        stop,
        at: start + elapsed,
        until: start + elapsed + length,
        window: windowStatus(all[i + 1].hours, t.date, start + elapsed, length),
      })
      if (length)
        events.push({ type: 'visit', i, start: elapsed, end: elapsed + length, meters, p: all[i + 1], stop })
      elapsed += length
      access += stop.access * 60
      dwell += stop.dwell * 60
    }
  })
  const end = start + elapsed,
    margin = t.by ? seconds(t.by) + (t.days - 1) * 86400 - end : Infinity
  return { travel, dwell, access, meters, overnight, start, end, elapsed, events, visits, margin }
}
export function moment(s, progress) {
  const at = Math.max(0, Math.min(s.elapsed, progress * s.elapsed))
  const e = s.events.find((q) => q.end > at) || s.events.at(-1)
  let meters = e.meters,
    x = e.p.x,
    y = e.p.y,
    angle = 0
  if (e.type === 'leg') {
    let ps = e.leg.points,
      i = 1,
      j = ps.length - 1,
      t = at - e.start
    if (ps.length < 2) {
      x = ps[0][0]
      y = ps[0][1]
    } else {
      while (i < j) {
        let m = (i + j) >> 1
        if (ps[m][3] < t) i = m + 1
        else j = m
      }
      const a = ps[i - 1],
        b = ps[i],
        f = Math.max(0, Math.min(1, (t - a[3]) / (b[3] - a[3] || 1)))
      x = a[0] + (b[0] - a[0]) * f
      y = a[1] + (b[1] - a[1]) * f
      angle = Math.atan2(a[1] - b[1], b[0] - a[0])
      meters += a[2] + (b[2] - a[2]) * f
    }
  } else {
    const l = s.events.find((q) => q.type === 'leg' && q.i === e.i).leg
    x = l.b.x
    y = l.b.y
  }
  return { x, y, angle, meters, e, at, clock: clock(s.start + at), left: Math.max(0, s.meters - meters) }
}
// Keep the vehicle at the same road position when inserting a waypoint during preview.
export function resumeProgress(sc, prev) {
  if (!sc || !prev || !sc.elapsed) return 0
  const hold = prev.uid && sc.events.find((e) => e.stop?.uid === prev.uid)
  if (hold) return (hold.start + (hold.end - hold.start) * prev.ratio) / sc.elapsed
  let best = Infinity,
    elapsed = 0
  for (const e of sc.events) {
    if (e.type !== 'leg') continue
    const ps = e.leg.points
    for (let i = 0; i < ps.length - 1; i++) {
      const [x, y, m, s] = ps[i],
        [u, v, k, t] = ps[i + 1],
        dx = u - x,
        dy = v - y
      const f = Math.max(0, Math.min(1, ((prev.x - x) * dx + (prev.y - y) * dy) / (dx * dx + dy * dy || 1)))
      const turn = Number.isFinite(prev.angle) ? 1 - Math.cos(Math.atan2(dy, dx) - prev.angle) : 0
      const score =
        Math.hypot(x + f * dx - prev.x, y + f * dy - prev.y) +
        Math.abs(e.meters + m + f * (k - m) - prev.meters) * 0.003 +
        turn * 20
      if (score < best) {
        best = score
        elapsed = e.start + s + f * (t - s)
      }
    }
  }
  return Math.min(1, elapsed / sc.elapsed)
}
export function offers(list, t, sc, baseline) {
  const used = Math.max(0, sc.travel - baseline) + sc.access + sc.dwell
  const remaining = Math.min(t.anytime ? Infinity : t.budget * 60 - used, sc.margin)
  const selected = list
    .map((rec) => {
      const p = get(rec.id),
        known = p.accessTime != null || (t.walk && rec.gap < 22) || Number.isFinite(rec.walkingSeconds)
      const access = t.walk
        ? 0
        : (p.accessTime ??
          (Number.isFinite(rec.walkingSeconds)
            ? 5 + Math.ceil(rec.walkingSeconds / 60)
            : Math.max(8, Math.ceil((rec.gap * 2) / 65) + 5)))
      const total = timeAdded(rec.extra, access, p.visit)
      const leg = sc.events.find((e) => e.type === 'leg' && e.i === rec.leg)
      const window = windowStatus(
        p.hours,
        t.date,
        sc.start + (leg?.start || 0) + rec.reach,
        (access + p.visit) * 60,
      )
      const confident =
        window !== 'outside' &&
        p.kind !== 'Peak' &&
        known &&
        rec.gap < 125 &&
        !p.island &&
        !p.confirmVisit &&
        !['private', 'no', 'customers'].includes(p.accessTag) &&
        access <= t.walkLimit
      return {
        ...rec,
        p,
        access,
        total,
        window,
        confident,
        fit: confident && fits(total, remaining),
        score:
          total -
          priority(p) * 860 -
          (window === 'within' ? 200 : 0) -
          (p.photo ? 60 : 0) -
          (p.accessTime != null ? 310 : 0),
      }
    })
    .filter(
      (r) =>
        t.interest === 'All' ||
        group(r.p) === t.interest ||
        t.interest === r.p.kind ||
        (t.interest === 'Family' && ['Garden', 'Museum', 'Beach', 'Park'].includes(r.p.kind)) ||
        (t.interest === 'Food' && ['Market', 'Street'].includes(r.p.kind)),
    )
    .sort((a, b) => a.score - b.score)
  const sorted = (rows) => rows.sort((a, b) => a.along - b.along)
  const diversify = (rows) => {
    const kinds = new Map(),
      chosen = []
    for (const q of rows) {
      const hits = kinds.get(q.p.kind) || 0
      if (hits >= 2 && priority(q.p) < 5) continue
      if (!priority(q.p) && chosen.length >= 3) continue
      chosen.push(q)
      kinds.set(q.p.kind, hits + 1)
      if (chosen.length === 7) break
    }
    return sorted(chosen)
  }
  return {
    all: sorted([...selected]),
    featured: diversify(selected.filter((q) => q.window !== 'outside' && priority(q.p) >= 3)),
    used,
    remaining,
    fit: diversify(selected.filter((r) => r.fit)),
    more: sorted(
      selected
        .filter((r) => !r.fit)
        .sort((a, b) => a.score - b.score)
        .slice(0, 12),
    ),
    min: Math.min(...selected.filter((r) => r.confident).map((r) => r.total)),
  }
}
export function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem('pc-' + k) ?? 'null') ?? f
  } catch {
    return f
  }
}
export function write(k, v) {
  try {
    localStorage.setItem('pc-' + k, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
export function migrate(ids) {
  return Array.isArray(ids)
    ? [
        ...new Set(
          ids.map((i) => (Object.hasOwn(classic, i) ? classic[i] : i)).filter((i) => byId.get(i)?.kind),
        ),
      ]
    : []
}
export function validate(raw) {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !Array.isArray(raw.stops) ||
    raw.stops.length > 60 ||
    typeof raw.name !== 'string' ||
    raw.name.length > 80 ||
    ![raw.from, raw.to].every((k) => k === '' || get(k)) ||
    !/^\d{4}-\d\d-\d\d$/.test(raw.date) ||
    !Number.isFinite(Date.parse(raw.date)) ||
    new Date(raw.date).toISOString().slice(0, 10) !== raw.date ||
    ![raw.time, raw.by || '00:00'].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))
  )
    throw Error('Invalid trip file')
  let t = fresh()
  for (let k of Object.keys(t)) if (typeof t[k] === typeof raw[k]) t[k] = raw[k]
  t.note = String(t.note || '').slice(0, 10000)
  t.interest = String(t.interest || '').slice(0, 40)
  for (let [v, mn, mx] of [
    [t.budget, 0, 10080],
    [t.days, 1, 31],
    [t.walkLimit, 0, 600],
  ])
    if (!Number.isInteger(v) || v < mn || v > mx) throw Error('Invalid trip settings')
  let day = 1
  t.stops = raw.stops.map((s) => {
    if (
      typeof s.id !== 'string' ||
      !get(s.id) ||
      !Number.isInteger(s.day) ||
      s.day < day ||
      s.day > t.days ||
      ![s.dwell, s.access].every((v) => Number.isInteger(v) && v >= 0 && v <= 1440)
    )
      throw Error('Invalid stop')
    day = s.day
    return visit(s.id, s.day, {
      dwell: s.dwell,
      access: s.access,
      note: String(s.note || '').slice(0, 3000),
      locked: s.locked === true,
      via: s.via === true,
      uid: typeof s.uid === 'string' && s.uid.length > 0 && s.uid.length <= 64 ? s.uid : uid(),
    })
  })
  if (new Set(t.stops.map((s) => s.uid)).size !== t.stops.length) throw Error('Duplicate visit ID')
  return t
}
export function importTrip(s) {
  const data = JSON.parse(s)
  if (data.version !== 2) throw Error('Expected Pocket Ceylon version 2')
  return { ...validate(data.trip), uid: uid() }
}
export function sanitise(t, keep = t.retainPin, notes = true) {
  const permitted = (id) => keep || (!get(id)?.custom && !get(id)?.streetRef)
  return {
    ...t,
    from: permitted(t.from) ? t.from : '',
    to: permitted(t.to) ? t.to : '',
    note: notes ? t.note : '',
    retainPin: !!keep,
    stops: t.stops.filter((v) => permitted(v.id)).map((v) => ({ ...v, note: notes ? v.note : '' })),
  }
}
export function textPlan(t, sc, privateNotes = true) {
  const name = (id) =>
    !privateNotes && (get(id)?.custom || get(id)?.streetRef)
      ? 'Private point'
      : get(id)?.name || 'Choose a point'
  return [
    t.name,
    t.date + ' · Sri Lanka time · ' + (t.walk ? 'Walking' : 'Driving'),
    t.time + '  ' + name(t.from),
    ...t.stops.map(
      (p, i) =>
        'Day ' +
        p.day +
        '  ' +
        (sc ? clock(sc.visits[i].at) + '  ' : '') +
        name(p.id) +
        ' · ' +
        p.dwell +
        ' min + ' +
        p.access +
        ' min access' +
        (privateNotes && p.note ? ' — ' + p.note : ''),
    ),
    (sc ? clock(sc.end) + '  ' : '') + name(t.to),
    sc
      ? dist(sc.meters) + ' · ' + duration(sc.travel) + ' travel · ' + duration(sc.elapsed) + ' total'
      : 'Unrouted draft',
    privateNotes ? t.note : '',
    ...ordered(t)
      .filter((p) => p && (privateNotes || (!p.custom && !p.streetRef)))
      .map((p) => p.name + '  https://www.openstreetmap.org/?mlat=' + p.y / 1e5 + '&mlon=' + p.x / 1e5),
    'Planning estimates · © OpenStreetMap contributors · 23 Dec 2026 · no traffic data',
  ].join('\n')
}
export function download(body, filename, mime = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type: mime + ';charset=utf-8' }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}
