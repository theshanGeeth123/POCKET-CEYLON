import { studyThumb } from './nature.js'
import { all, get, districtOf, imageFor, credits, near, areas, inArea, corridor, travel } from './catalog.js'
import { ordered, schedule as timetable, clock, duration, dist } from './plans.js'
import { art } from '../places.js'
import { calculate } from './service.js'
import { story, field } from './guide.js'
import { highlights } from './highlights.js'
import registry from './registry.json' with { type: 'json' }
import divisions from './divisions.json' with { type: 'json' }
import { W, H, pdfFile } from './pdfFile.js'

const deep = '#073a41',
  green = '#00695f',
  muted = '#496569',
  paper = '#fcfaf3',
  gold = '#ffda85',
  white = '#ffffff'
const two = (n) => String(n).padStart(2, '0')
const fmtDate = (s) =>
  new Date(s + 'T12:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
const secret = (p) => p.custom || p.streetRef
const mapUrl = (p) =>
  'https://www.openstreetmap.org/?mlat=' +
  p.y / 1e5 +
  '&mlon=' +
  p.x / 1e5 +
  '#map=16/' +
  p.y / 1e5 +
  '/' +
  p.x / 1e5
const fmtWalk = (km) => {
  const mins = Math.max(1, Math.round((km / 5) * 60))
  return mins < 60 ? `${mins} min walk` : `${Math.floor(mins / 60)}h ${mins % 60}m walk`
}
function description(p) {
  if (p.redacted)
    return 'The address and pin have been omitted. Use the original trip on your device to find this point.'
  if (p.kind) return highlights[p.id]?.[1] || field[p.id] || story(p, areas[p.area], near(p))
  if (areas[p.id]) {
    const nearby = inArea(p.id)
      .slice(0, 3)
      .map((q) => q.name)
    if (nearby.length) return 'Around ' + p.name + '  ·  ' + nearby.join('  /  ') + '.'
  }
  if (secret(p)) return 'Your saved point. Check the final approach on the map.'
  return (
    [p.category, p.town, districtOf(p)].filter(Boolean).join('  ·  ') ||
    'Check the approach before setting out.'
  )
}
async function illustration(p, photos) {
  if (p.redacted || secret(p)) return null
  const local = photos?.get(p.id)
  const study = !local && !imageFor(p) && studyThumb(p)
  const key = imageFor(p),
    index = registry[p.id]?.[0],
    tile = index - all.length
  if (!study && !local && !key && index == null) return null
  const img = new Image()
  img.src = local || study || art(key || (tile < 0 ? 'v' + index : 'm' + Math.floor(tile / 36)))
  try {
    await img.decode()
  } catch {
    return null
  }
  const grid = !study && !local && !key && tile >= 0 ? 6 : 1
  const w = img.width / grid,
    h = img.height / grid
  return {
    img,
    w,
    h,
    x: grid === 6 ? (tile % 6) * w : 0,
    y: grid === 6 ? Math.floor((tile % 36) / 6) * h : 0,
    credit: local ? null : credits[key],
    contextual: p.contextPhoto || (!p.kind && credits[key]),
    personal: !!local,
  }
}
export async function buildGuide({ trip, route, schedule, bookmarks, photos, includePrivate = false }) {
  const list = !!bookmarks
  if (!list && !route && trip.from && trip.to) {
    try {
      route = await calculate('route', { stops: ordered(trip), walk: trip.walk, avoid: trip.avoid })
      schedule = timetable(trip, route)
    } catch {
      route = null
      schedule = null
    }
  }
  const sc = list ? null : schedule
  const entries = (list ? bookmarks.map(get) : ordered(trip))
    .map((place, i) => {
      if (!place) return null
      const p = !includePrivate && secret(place) ? { redacted: true, name: 'Private point' } : place
      const stop = list ? null : trip.stops[i - 1],
        v = sc?.visits[i - 1]
      const leg = sc && route?.legs[i - 1]
      const tag = list ? String(i + 1) : !i ? 'A' : stop ? String(i) : 'B'
      const time = sc ? (!i ? sc.start : v ? v.at : sc.end) : null
      const when = time != null ? clock(time) : ''
      const day = time != null ? 1 + Math.floor(Math.ceil(time / 60 - 1e-7) / 1440) : stop?.day
      const detail = stop
        ? [stop.via ? 'Via point' : stop.dwell + ' min visit', stop.access ? stop.access + ' min access' : '']
        : list
          ? [p.visit ? p.visit + ' min suggested' : '']
          : [!i ? 'Start' : 'Finish']
      if (leg)
        detail.push(dist(leg.meters) + ' · ' + duration(leg.seconds) + ' ' + (trip.walk ? 'walk' : 'drive'))
      return { p, i, stop, v, when, day, tag, detail: detail.filter(Boolean).join('   /   '), leg }
    })
    .filter(Boolean)
  if (!entries.length) throw Error('The guide needs at least one place')
  const hidden = entries.some((o) => o.p.redacted)
  const visible = entries.filter((o) => !o.p.redacted)
  const title = list ? 'My saved places' : trip.name.trim() || 'My Sri Lanka journey'
  const first = entries[0].p,
    last = entries.at(-1).p
  const heading = list ? 'Sri Lanka' : first.name + (entries.length > 1 ? ' to ' + last.name : '')
  const docTitle = (title === heading ? '' : title + ' · ') + heading
  const canvas = document.createElement('canvas')
  const scale = 2.5
  canvas.width = Math.round(W * scale)
  canvas.height = Math.round(H * scale)
  const c = canvas.getContext('2d', { alpha: false })
  c.scale(scale, scale)
  await Promise.allSettled(
    ['600 28px Book', '700 12px DM', '400 11px DM', '400 10px LocalSI', '400 10px LocalTA'].map((f) =>
      document.fonts.load(f),
    ),
  )
  const pages = []
  const overview = { title: list ? 'Your places' : 'Overview', page: 0, top: 0 }
  const outline = [overview]
  // Link destinations are filled after the text and photographs are measured.
  // Each visit gets its own anchor, even when a trip returns to the same place.
  for (const item of entries) {
    item.anchor = { title: item.tag + '  ·  ' + item.p.name }
    outline.push(item.anchor)
  }
  let lines = [],
    links = []
  function box(x, y, w, h, fill, r = 0) {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  function font(size, weight = 500, book = false) {
    c.font = weight + ' ' + size + 'px ' + (book ? 'Book' : 'DM') + ',LocalSI,LocalTA,sans-serif'
  }
  function txt(s, x, y, size, color = deep, weight = 500, book = false, limit = 510, align = 'left') {
    if (!s) return
    let value = String(s).replace(/\s+/g, ' ').trim()
    font(size, weight, book)
    const width = Math.min(limit, c.measureText(value).width)
    if (align === 'center') x -= width / 2
    if (align === 'right') x -= width
    c.fillStyle = color
    c.fillText(value, x, y, limit)
    lines.push({ value, x, y, width, size })
  }
  function wrap(s, width, size, weight = 500, book = false) {
    font(size, weight, book)
    const out = []
    for (const paragraph of String(s).split(/\r?\n/)) {
      let line = ''
      for (let word of paragraph.trim().split(/\s+/)) {
        if (line && c.measureText(line + ' ' + word).width > width) {
          out.push(line)
          line = ''
        }
        if (c.measureText(word).width > width) {
          let run = ''
          for (const ch of word) {
            if (c.measureText(run + ch).width > width) {
              out.push(run)
              run = ''
            }
            run += ch
          }
          word = run
        }
        line += (line ? ' ' : '') + word
      }
      if (line) out.push(line)
    }
    return out
  }
  function link(url, x, y, w, h) {
    if (!url?.startsWith('https://')) return
    try {
      links.push({ url: new URL(url).href, x, y, w, h })
    } catch {
      // Skip malformed URLs
    }
  }
  function photo(asset, x, y, w, h, r = 8) {
    if (!asset) return
    const { img, credit } = asset
    const k = Math.max(w / asset.w, h / asset.h)
    c.save()
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.clip()
    c.drawImage(
      img,
      asset.x + (asset.w - w / k) / 2,
      asset.y + (asset.h - h / k) / 2,
      w / k,
      h / k,
      x,
      y,
      w,
      h,
    )
    c.restore()
    if (credit) link(credit[5], x, y, w, h)
  }
  function byline(asset, x, y, limit, color = muted) {
    if (!asset) return
    const cr = asset.credit
    if (cr) {
      const str = (asset.contextual ? 'Area · ' : '') + cr[2] + ' · ' + cr[3] + ' · crop'
      txt(str, x, y, 7.5, color, 500, false, limit)
      link(cr[4], x, y - 9, limit, 11)
    } else
      txt(
        asset.personal ? 'Personal photograph' : 'Pocket Ceylon illustration',
        x,
        y,
        7.5,
        color,
        500,
        false,
        limit,
      )
  }
  function page() {
    lines = []
    links = []
    box(0, 0, W, H, paper)
    box(0, 0, W, 6, green)
    txt('Pocket Ceylon', 36, 43, 18, deep, 650, true)
    txt('SRI LANKA     /     TRAVEL GUIDE', 559, 42, 9, green, 800, false, 240, 'right')
    box(36, 56, 523, 0.8, '#c4d6cc')
  }
  async function finish() {
    box(36, 793, 523, 0.8, '#c4d6cc')
    txt('© OpenStreetMap contributors  ·  ODbL', 36, 814, 8, muted)
    link('https://www.openstreetmap.org/copyright', 36, 801, 171, 17)
    if (pages.length) {
      txt('Back to overview', 298, 814, 9, green, 700, false, 120, 'center')
      box(262, 817, 72, 0.55, green)
      links.push({ target: overview, x: 239, y: 799, w: 118, h: 25 })
    } else txt('Pocket Ceylon', 298, 814, 9, green, 650, true, 120, 'center')
    txt('PAGE  ' + two(pages.length + 1), 559, 814, 8, deep, 800, false, 80, 'right')
    const jpg = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.924))
    if (!jpg) throw Error('Cannot encode page')
    pages.push({
      image: new Uint8Array(await jpg.arrayBuffer()),
      lines,
      links,
      w: canvas.width,
      h: canvas.height,
    })
  }
  function number(tag, x, y, r = 11, fill = deep, color = white) {
    box(x - r, y - r, 2 * r, 2 * r, fill, r)
    txt(tag, x, y + 3.3, 9.5, color, 800, false, r * 1.5, 'center')
  }
  function map(x, y, w, h) {
    c.save()
    c.beginPath()
    c.roundRect(x, y, w, h, 13)
    c.clip()
    box(x, y, w, h, '#d7eae7')
    const line = sc && !hidden && route ? route.legs.flatMap((l) => l.points) : []
    const points = [...line, ...visible.map((o) => [o.p.x, o.p.y])]
    let l = Infinity,
      b = Infinity,
      r = -Infinity,
      t = -Infinity
    for (const [a, d] of points) {
      l = Math.min(l, a)
      r = Math.max(r, a)
      b = Math.min(b, d)
      t = Math.max(t, d)
    }
    if (!points.length) {
      l = 7964000
      r = 8188000
      b = 591500
      t = 985500
    }
    const k = Math.min((w - 63) / Math.max(49000, r - l), (h - 55) / Math.max(56000, t - b))
    const pos = (a, d) => [x + w / 2 + (a - (l + r) / 2) * k, y + h / 2 - (d - (b + t) / 2) * k]
    const path = (arr) => {
      c.beginPath()
      arr.forEach(([a, d], i) => (i ? c.lineTo(...pos(a, d)) : c.moveTo(...pos(a, d))))
    }
    for (const [name, loops] of Object.entries(divisions)) {
      for (const loop of loops) {
        path(loop)
        c.closePath()
        c.fillStyle = visible.some((o) => districtOf(o.p) === name) ? '#f2efd8' : '#faf9ed'
        c.fill()
        c.strokeStyle = '#c7d4c6'
        c.lineWidth = 0.65
        c.stroke()
      }
    }
    if (line.length) {
      path(line)
      c.lineJoin = 'round'
      c.lineCap = 'round'
      c.lineWidth = 5
      c.strokeStyle = white
      c.stroke()
      c.lineWidth = 2.7
      c.strokeStyle = green
      c.stroke()
    }
    const taken = []
    const pins = visible.map((o) => ({ ...o, xy: pos(o.p.x, o.p.y) }))
    for (const {
      xy: [u, v],
    } of pins)
      box(u - 2.4, v - 2.4, 4.8, 4.8, green, 2.4)
    for (const {
      xy: [u, v],
      tag,
      anchor,
    } of pins.sort((a, b) => Number(/[AB]/.test(b.tag)) - Number(/[AB]/.test(a.tag)))) {
      if (taken.length >= 18) break
      for (const [dx, dy] of [
        [0, 0],
        [22, 0],
        [-22, 0],
        [0, -22],
        [0, 22],
        [22, -20],
        [-22, 20],
      ]) {
        const u1 = u + dx,
          v1 = v + dy
        if (
          u1 < x + 11 ||
          u1 > x + w - 11 ||
          v1 < y + 11 ||
          v1 > y + h - 11 ||
          taken.some(([a, b]) => Math.hypot(a - u1, b - v1) < 22)
        )
          continue
        c.strokeStyle = deep
        c.lineWidth = 1
        c.beginPath()
        c.moveTo(u, v)
        c.lineTo(u1, v1)
        c.stroke()
        number(tag, u1, v1, 9.6, /[AB]/.test(tag) ? deep : '#ffcd68', /[AB]/.test(tag) ? white : deep)
        links.push({ target: anchor, x: u1 - 10, y: v1 - 10, w: 20, h: 20 })
        taken.push([u1, v1])
        break
      }
    }
    txt('N', x + w - 16, y + 22, 9, green, 800, false, 10, 'center')
    c.restore()
  }
  // Cover and route key
  page()
  const imagePlace =
    visible.find((o) => photos?.has(o.p.id)) ||
    visible.find((o) => ['Lighthouse', 'Waterfall'].includes(o.p.kind) && credits[imageFor(o.p)]) ||
    visible.find(
      (o) =>
        o.p.kind &&
        ['Lighthouse', 'Beach', 'Viewpoint', 'Fort', 'Waterfall'].includes(o.p.kind) &&
        imageFor(o.p) &&
        credits[imageFor(o.p)],
    ) ||
    visible.find((o) => o.p.kind && credits[imageFor(o.p)]) ||
    visible.find((o) => credits[imageFor(o.p)]) ||
    visible.find((o) => imageFor(o.p)) ||
    visible[0]
  const hero = imagePlace && (await illustration(imagePlace.p, photos))
  box(36, 76, 523, 217, deep, 14)
  const headW = hero ? 262 : 475
  if (hero) {
    photo(hero, 332, 90, 213, 171, 9)
    byline(hero, 333, 277, 208, '#d1e8db')
  }
  txt(
    list ? 'BOOKMARK COLLECTION' : sc ? (trip.walk ? 'WALKING ITINERARY' : 'ROAD ITINERARY') : 'TRIP DRAFT',
    56,
    108,
    9,
    gold,
    800,
  )
  let size = 31
  while (size > 15 && wrap(heading, headW, size, 600, true).length > 3) size--
  const headline = wrap(heading, headW, size, 600, true)
  const rows = headline.length > 3 ? [headline[0], headline[1], headline.slice(2).join(' ')] : headline
  rows.forEach((s, i) => txt(s, 56, 151 + i * (size + 2), size, white, 600, true, headW))
  if (rows.length < 3) {
    const totals = sc
      ? [
          trip.stops.length + (trip.stops.length === 1 ? ' stop' : ' stops'),
          sc.dwell ? duration(sc.dwell) + ' visiting' : '',
          sc.access ? duration(sc.access) + ' access' : '',
        ]
          .filter(Boolean)
          .join('   /   ')
      : entries.length + (entries.length === 1 ? ' place' : ' places')
    txt(totals, 56, rows.length === 1 ? 181 : 209, 10.2, '#deede6', 550, false, headW)
  }
  box(56, 226, 35, 1.4, gold)
  txt(title, 56, 248, 11, gold, 700, false, headW)
  txt(
    list ? 'Personal travel guide' : fmtDate(trip.date) + '  ·  Sri Lanka time',
    56,
    269,
    10.5,
    '#deede6',
    500,
    false,
    headW,
  )
  const stats = sc
    ? [
        ['DISTANCE', dist(sc.meters)],
        [trip.walk ? 'WALKING' : 'DRIVING', duration(sc.travel)],
        ['TOTAL TIME', duration(sc.elapsed)],
        ['ARRIVAL', clock(sc.end)],
      ]
    : [
        ['PLACES', String(entries.length)],
        ['DISTRICTS', String(new Set(visible.map((o) => districtOf(o.p)).filter(Boolean)).size)],
        ['GUIDE', list ? 'My places' : 'Draft'],
        ['COUNTRY', 'Sri Lanka'],
      ]
  stats.forEach(([label, value], i) => {
    const x = 36 + i * 134
    txt(label, x, 328, 8.4, green, 800)
    txt(value, x, 353, 17, deep, 750, false, 115)
  })
  box(36, 374, 523, 0.8, '#bccdc3')
  txt(list ? 'Your places' : 'At a glance', 36, 410, 22, deep, 600, true)
  txt(sc ? 'DEPART  ' + clock(sc.start) : 'LOCATION INDEX', 559, 407, 9, green, 800, false, 180, 'right')
  map(36, 430, 241, 281)
  const shown = entries.length <= 8 ? entries : [...entries.slice(0, 6), entries.at(-1)]
  shown.forEach(({ p, tag, when, anchor }, i) => {
    const y = 449 + i * 34
    links.push({ target: anchor, x: 293, y: y - 18, w: 268, h: 31 })
    number(tag, 306, y - 3, 10.5)
    txt(p.name, 324, y, 11.3, deep, 700, false, when ? 170 : 229)
    txt(when, 559, y, 10, green, 700, false, 61, 'right')
  })
  if (entries.length > 8) {
    txt('See all ' + entries.length + ' places in the guide', 296, 699, 9.5, green, 700)
    links.push({ target: entries[0].anchor, x: 296, y: 687, w: 239, h: 20 })
  } else if (shown.length <= 7) {
    txt('Select a place to jump to its details.', 296, 699, 9.4, muted)
  }
  txt(
    hidden
      ? 'Private locations and the route line are hidden.'
      : sc
        ? 'The line follows the planned road route. Pins mark visits.'
        : 'Pins show locations only. No road route has been calculated.',
    36,
    737,
    10,
    deep,
    650,
  )
  txt('Open map shows a pin online. Check access and opening hours before leaving.', 36, 755, 9, muted)
  txt(
    'Times are planning estimates without live traffic. Photographs link to sources and credit lines to licences.',
    36,
    770,
    8.7,
    muted,
  )
  await finish()
  // Measured cards keep a visit on one page. Long personal notes continue separately.
  let cursor = 0
  const notes = []
  if (!list && includePrivate && trip.note?.trim()) notes.push(['Trip notes', trip.note])
  function section(heading) {
    page()
    txt(heading, 36, 94, 24, deep, 600, true)
    txt(list ? 'MY PLACES' : fmtDate(trip.date), 559, 92, 10, green, 700, false, 200, 'right')
    cursor = 117
  }
  section(list ? 'Place guide' : 'Your itinerary')
  for (const item of entries) {
    const { tag, p, when, day, stop, leg, v, detail } = item
    const photoData = await illustration(p, photos)
    const large = photoData && entries.length <= 6
    const width = large ? 278 : photoData ? 339 : 470
    let fs = large ? 18 : 16
    while (fs > 12 && wrap(p.name, width, fs, 600, true).length > 2) fs--
    const nameRows = wrap(p.name, width, fs, 600, true)
    const text = wrap(description(p), width, 10.5)
    const warn = [
      v?.window === 'outside' ? 'Check opening hours' : null,
      leg?.toll ? 'Toll road' : null,
      leg?.steps ? 'Steps on this walk' : null,
      leg?.b.gap > 110 ? 'Road ends ' + dist(leg.b.gap) + ' from the pin' : null,
    ].filter(Boolean)
    if (!list && includePrivate && stop?.note?.trim()) notes.push([tag + '  /  ' + p.name, stop.note])
    const legSummary = leg
      ? `${dist(leg.meters)} from previous  ·  ${duration(leg.seconds)} ${trip.walk ? 'walk' : 'drive'}  ·  ${fmtWalk(leg.meters / 1000)}`
      : ''
    const detailLine = [detail, legSummary].filter(Boolean).join('  ·  ')
    const aroundStop = !p.redacted
      ? near(p)
          .filter((n) => n.id !== p.id && travel(p, n) <= 5000)
          .slice(0, 3)
          .map((n) => {
            const km = travel(p, n) / 1000
            return `${n.name} (${km.toFixed(1)} km · ${fmtWalk(km)})`
          })
          .join('  /  ')
      : ''
    const h = Math.max(
      large ? 215 : 155,
      (large ? 112 : 96) +
        nameRows.length * 18 +
        text.length * 14 +
        (aroundStop ? 18 : 0) +
        (warn.length ? 16 : 0),
    )
    if (cursor + h > 781) {
      await finish()
      section(list ? 'Place guide' : 'Your itinerary')
    }
    const y = cursor
    Object.assign(item.anchor, { page: pages.length, top: Math.max(0, y - 14) })
    box(36, y, 523, h, white, 10)
    number(tag, 54, y + 20, 11, deep, white)
    const placeType = [p.kind, districtOf(p)].filter(Boolean).join('  ·  ')
    txt(
      [day ? 'DAY ' + day : '', v && v.until > v.at ? when + ' – ' + clock(v.until) : when, placeType]
        .filter(Boolean)
        .join('   /   '),
      73,
      y + 23,
      9.5,
      green,
      750,
      false,
      width,
    )
    let y1 = y + (large ? 54 : 46)
    for (const line of nameRows) {
      txt(line, 73, y1, fs, deep, 600, true, width)
      y1 += large ? 21 : 18
    }
    if (detailLine) txt(detailLine, 73, y1, 9.1, muted, 700, false, width)
    y1 += detailLine ? (large ? 22 : 18) : 0
    for (const line of text) {
      txt(line, 73, y1, 10.5, deep, 500, false, width)
      y1 += 14
    }
    if (aroundStop) {
      txt('Nearby: ' + aroundStop, 73, y1 + 2, 8.8, green, 650, false, width)
      y1 += 16
    }
    if (warn.length) txt(warn.join('  ·  '), 73, y1 + 1, 9.4, '#96510b', 750, false, width)
    if (!p.redacted) {
      txt(
        'Open map   /   ' + (p.y / 1e5).toFixed(5) + ', ' + (p.x / 1e5).toFixed(5),
        73,
        y + h - 13,
        9.4,
        green,
        750,
      )
      box(73, y + h - 10, 46, 0.6, green)
      link(mapUrl(p), 70, y + h - 26, 206, 23)
    }
    if (photoData) {
      if (large) {
        photo(photoData, 366, y + 13, 180, h - 49, 9)
        byline(photoData, 366, y + h - 19, 180)
      } else {
        photo(photoData, 425, y + 13, 121, 100)
        byline(photoData, 425, y + 126, 121)
      }
    }
    cursor += h + 10
  }
  // Automatically list top sights along & around the planned route (even for direct A -> B drives)
  if (!list && !hidden && route?.legs?.length) {
    const routePts = route.legs.flatMap((l) => l.points)
    const startPt = entries[0]?.p
    const includedIds = new Set(entries.map((e) => e.p.id))
    const along = corridor(routePts, 8000)
      .filter((s) => s.kind && !includedIds.has(s.id))
      .sort((a, b) => Number(!!b.photo) - Number(!!a.photo))
      .slice(0, 8)
    if (along.length) {
      if (cursor + 120 > 784) {
        await finish()
        section('Places along & around your route')
      } else {
        txt('Places along & around your route', 36, cursor + 22, 19, deep, 600, true)
        cursor += 42
      }
      for (const s of along) {
        const fromStartKm = startPt ? travel(startPt, s) / 1000 : 0
        // Approximate straight-line distance to nearest sampled route point
        let offKm = Infinity
        for (let i = 0; i < routePts.length; i += Math.max(1, Math.floor(routePts.length / 80))) {
          const [rx, ry] = routePts[i]
          const d = travel({ x: rx, y: ry }, s) / 1000
          if (d < offKm) offKm = d
        }
        const safeOff = Number.isFinite(offKm) ? offKm : 0.5
        if (cursor + 48 > 782) {
          await finish()
          section('Places along & around your route')
        }
        box(36, cursor, 523, 40, white, 8)
        txt(`${s.name}  ·  ${s.kind}${districtOf(s) ? ' (' + districtOf(s) + ')' : ''}`, 48, cursor + 17, 10.5, deep, 700, false, 498)
        txt(
          `${fromStartKm.toFixed(1)} km from start  ·  ${safeOff.toFixed(1)} km off route  ·  ~${fmtWalk(safeOff)} from route`,
          48,
          cursor + 32,
          9.1,
          green,
          650,
          false,
          498,
        )
        cursor += 46
      }
    }
  }
  if (notes.length) {
    if (cursor + 80 > 784) {
      await finish()
      section('Personal notes')
    } else {
      txt('Personal notes', 36, cursor + 22, 19, deep, 600, true)
      cursor += 44
    }
    for (const [name, note] of notes) {
      if (cursor + 39 > 782) {
        await finish()
        section('Personal notes')
      }
      txt(name, 36, cursor + 10, 11, green, 750)
      cursor += 26
      for (const line of wrap(note, 508, 11)) {
        if (cursor + 15 > 782) {
          await finish()
          section('Personal notes')
        }
        txt(line, 36, cursor + 11, 11)
        cursor += 16
      }
      cursor += 12
    }
  }
  await finish()
  return pdfFile(pages, docTitle, outline)
}
export async function downloadGuide(config) {
  const file = await buildGuide(config)
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = 'Pocket-Ceylon-' + (config.bookmarks ? 'My-Places' : 'Guide-' + config.trip.date) + '.pdf'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
