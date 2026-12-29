import { useState, useEffect, useRef, useMemo, createContext, useContext } from 'react'
import {
  fresh,
  read,
  write,
  validate,
  sanitise,
  ordered,
  fingerprint,
  schedule,
  offers,
  visit,
  migrate,
  moment,
  resumeProgress,
} from './plans.js'
import { areas, get, corridor } from './catalog.js'
import { shouldSetAside } from './detours.js'
import { endpointPatch } from './endpoints.js'
import { calculate } from './service.js'
export const State = createContext(null)
export const useAtlas = () => useContext(State)
export const areaPage = (id, zone = 'All', extra = {}) => ({
  page: 'area',
  id,
  zone,
  scene: !!areas[id],
  ...extra,
})
const VIEW_KEY = 'pc-last-view'
const VALID_PAGES = new Set([
  'island',
  'browse',
  'trip',
  'plan',
  'preview',
  'area',
  'place',
  'guide',
  'wonders',
  'privacy',
  'cookies',
  'terms',
  'third-party',
])
const path = (v) =>
  '#' + v.page + (v.id && ['area', 'place', 'wonders', 'guide'].includes(v.page) ? '/' + v.id : '')
function validView(v) {
  if (!v || typeof v !== 'object' || !VALID_PAGES.has(v.page)) return false
  if (v.page === 'area' || v.page === 'guide') return Boolean(areas[v.id]?.id)
  if (v.page === 'place') return Boolean(get(v.id)?.kind)
  return true
}
function loadSavedView() {
  try {
    const raw = sessionStorage.getItem(VIEW_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && validView(parsed.v)) return parsed
  } catch {}
  return null
}
function saveView(v) {
  try {
    if (validView(v)) sessionStorage.setItem(VIEW_KEY, JSON.stringify({ hash: path(v), v }))
  } catch {}
}
const starts = (fromPop = false) => {
  const hash = typeof location !== 'undefined' ? location.hash : ''
  const [page, id] = hash.slice(1).split('/')
  const saved = loadSavedView()
  if (hash && saved && saved.hash === hash) return saved.v
  if (!hash && !fromPop && saved) return saved.v
  if (page === 'area' && areas[id]?.id) return areaPage(id)
  if (page === 'place' && get(id)?.kind) return { page, id, scene: true }
  if (page === 'guide' && areas[id]?.id) return { page, id }
  if (page === 'wonders') return id ? { page, id } : { page }
  return {
    page: ['island', 'browse', 'trip', 'plan', 'preview', 'privacy', 'cookies', 'terms', 'third-party'].includes(page)
      ? page
      : 'island',
  }
}
function loadBookmarks(prefix) {
  const ids = read(prefix + 'bookmarks-v3', null)
  return Array.isArray(ids)
    ? [...new Set(ids.filter((id) => typeof id === 'string' && (areas[id] || get(id)?.kind)))]
    : prefix
      ? []
      : migrate(read('bookmarks-v2', read('trip', [])))
}
function loadTrips(prefix) {
  const saved = read(prefix + 'trips-v2', [])
  return Array.isArray(saved)
    ? saved.slice(0, 100).flatMap((a) => {
        try {
          return [validate(a)]
        } catch {
          return []
        }
      })
    : []
}
function loadDraft(prefix) {
  try {
    const raw = read(prefix + 'draft-v2')
    const old = validate(raw)
    if (ordered(old).some((p) => p?.custom) && !Object.hasOwn(raw, 'retainPin')) old.retainPin = true
    return old
  } catch {
    return fresh()
  }
}
export function useSession(say) {
  const prefix = ''
  const [includePrivate, setIncludePrivate] = useState(false)
  const [v, setV] = useState(starts),
    [sheet, setSheet] = useState(1),
    [lang, setLang] = useState(() => read('lang', 'en'))
  const [book, setBook] = useState(() => loadBookmarks(prefix))
  const activeDraft = useRef(),
    revision = useRef(0)
  const [staging, setStaging] = useState(false)
  const pending = useRef(false)
  function cancelProposal() {
    revision.current++
    pending.current = false
    setStaging(false)
  }
  const [trips, setTrips] = useState(() => loadTrips(prefix))
  const [t, setT] = useState(() => loadDraft(prefix))
  const [previousRoute, setPreviousRoute] = useState(null)
  const [undo, setUndo] = useState(null),
    [available, setAvailable] = useState(true),
    [routeState, result] = useState({}),
    [serial, retry] = useState(0)
  const [dropping, drop] = useState(''),
    [progress, seek] = useState(0),
    [running, play] = useState(false),
    [speed, setSpeed] = useState(1),
    [follow, setFollow] = useState(false)
  const index = useRef(0),
    memory = useRef({}),
    view = useRef({}),
    stack = useRef(new Map()),
    nav = useRef(v)
  const sheetRef = useRef(sheet),
    resume = useRef(null),
    drafts = useRef(new Map()),
    currentDraft = useRef(t.uid)
  activeDraft.current = t
  currentDraft.current = t.uid
  drafts.current.set(t.uid, t)
  sheetRef.current = sheet
  // A direct Home, Wonders, or Legal page visit never needs to start the routing worker.
  const hold = useRef(['wonders', 'home', 'privacy', 'cookies', 'terms', 'third-party'].includes(v.page))
  if (!['wonders', 'home', 'privacy', 'cookies', 'terms', 'third-party'].includes(v.page)) hold.current = false
  const deferred = hold.current
  const shape = fingerprint(t),
    route = routeState.shape === shape ? routeState.route : null,
    err = routeState.shape === shape ? routeState.err : null
  const busy = !!(t.from && t.to && !route && !err)
  const sc = useMemo(() => (route ? schedule(t, route) : null), [route, t])
  useEffect(() => {
    if (sc && resume.current) {
      const p = resume.current
      resume.current = null
      if ((v.page === 'preview' || v.returnPreview) && p.shape === shape) seek(resumeProgress(sc, p))
    }
  }, [sc])
  const options = useMemo(
    () => (sc ? offers(routeState.list || [], t, sc, routeState.base) : null),
    [routeState, t, sc],
  )
  function store() {
    const el = document.querySelector('.body-scroll')
    stack.current.set(index.current, {
      v: nav.current,
      m: {
        ...view.current,
        draftId: currentDraft.current,
        scroll: el?.scrollTop || 0,
        sheet: sheetRef.current,
      },
    })
  }
  function show(n, i, m = {}) {
    cancelProposal()
    index.current = i
    if (n.page !== 'trip' && n.page !== 'wonders') setIncludePrivate(false)
    nav.current = n
    memory.current = m
    view.current = {}
    setV(n)
    setSheet(m.sheet ?? 1)
    drop('')
    play(false)
  }
  function go(n, replace = false) {
    if (typeof n === 'string') n = { page: n }
    if (!replace) store()
    let i = index.current + (replace ? 0 : 1)
    history[replace ? 'replaceState' : 'pushState']({ pc: i }, '', path(n))
    show(n, i)
  }
  function patch(o) {
    setV((r) => {
      const n = { ...r, ...o }
      nav.current = n
      return n
    })
  }
  function back() {
    if (index.current > 0) history.back()
    else if (v.page === 'wonders' && v.id) go('wonders', true)
    else if (v.page === 'place') go(areaPage(get(v.id).area), true)
    else go('island', true)
  }
  useEffect(() => {
    history.replaceState({ pc: 0 }, '', path(v))
    const pop = (e) => {
      store()
      const i = e.state?.pc ?? index.current + 1,
        a = e.state?.pc == null ? undefined : stack.current.get(i)
      const saved = drafts.current.get(a?.m.draftId)
      if (saved && saved.uid !== currentDraft.current) {
        setT(saved)
        setUndo(null)
        seek(0)
      }
      show(a?.v || starts(true), i, a?.m)
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])
  useEffect(() => {
    saveView(v)
  }, [v])
  useEffect(() => {
    write('lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  // Re-hydrate user-scoped bookmarks, saved trips, and draft cleanly when switching accounts.
  const prevPrefix = useRef(prefix)
  useEffect(() => {
    if (prevPrefix.current === prefix) return
    prevPrefix.current = prefix
    drafts.current.clear()
    setBook(loadBookmarks(prefix))
    setTrips(loadTrips(prefix))
    setT(loadDraft(prefix))
    setUndo(null)
  }, [prefix])
  useEffect(() => {
    const ok =
      write(prefix + 'bookmarks-v3', book) &&
      (prefix
        ? true
        : write(
            'bookmarks-v2',
            book.filter((id) => get(id)?.kind),
          )) &&
      write(prefix + 'draft-v2', sanitise(t))
    setAvailable(ok)
  }, [book, t, prefix])
  useEffect(() => {
    if (deferred) return
    let live = true
    if (!t.from || !t.to) {
      result({})
      return
    }
    const stops = ordered(t),
      walk = t.walk,
      avoid = t.avoid
    if (stops.some((p) => !p)) {
      result({ shape, err: 'Check both endpoints.' })
      return
    }
    let timer = setTimeout(async () => {
      try {
        const r = await calculate('route', { stops, walk, avoid })
        if (!live) return
        let direct = !t.stops.length ? r : null
        let base = r.legs.reduce((s, l) => s + l.seconds, 0)
        result({ shape, route: r, base, direct, loading: true })
        if (t.stops.some((p) => !p.via)) {
          const primary = await calculate('route', {
            stops: [stops[0], ...t.stops.filter((p) => p.via).map((p) => get(p.id)), stops.at(-1)],
            walk,
            avoid,
          }).catch(() => null)
          if (!live) return
          if (primary) {
            base = primary.legs.reduce((s, l) => s + l.seconds, 0)
            if (primary.legs.length === 1) direct = primary
          }
        }
        if (!direct && t.stops.some((p) => p.via) && v.page !== 'preview') {
          direct = await calculate('route', { stops: [stops[0], stops.at(-1)], walk, avoid }).catch(
            () => null,
          )
          if (!live) return
        }
        if (direct && direct !== r) result({ shape, route: r, base, direct, loading: true })
        const pool = corridor(r, new Set(stops.map((p) => p.id)), walk)
        const list = await calculate('suggest', {
          route: { legs: r.legs.map(({ a, b, seconds }) => ({ a, b, seconds })) },
          pool,
          walk,
          avoid,
        })
        if (live) result({ shape, route: r, direct, base, list })
      } catch (e) {
        if (live)
          result((prev) =>
            prev.shape === shape && prev.route
              ? { ...prev, loading: false, warning: e.message }
              : { shape, err: e.message },
          )
      }
    }, 100)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [shape, serial, deferred])
  useEffect(() => {
    if (!running || !sc || v.page !== 'preview') return
    let frame,
      last = 0,
      acc = progress
    const run = (ms) => {
      if (!document.hidden && last && ms > last) {
        acc += (Math.min(0.18, (ms - last) / 1000) * speed) / Math.min(80, Math.max(22, sc.elapsed / 330))
        seek(Math.min(1, acc))
        last = ms
      }
      if (!last || document.hidden) last = ms
      if (acc >= 1) {
        play(false)
        return
      }
      frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [running, sc, speed, v.page])
  function edit(o, quiet = false) {
    if (pending.current) cancelProposal()
    const next = { ...t, ...o }
    if (!quiet) setUndo(t)
    if (fingerprint(next) !== shape) {
      if (sc && (v.page === 'preview' || v.returnPreview)) {
        const z = moment(sc, progress)
        resume.current = {
          ...z,
          uid: z.e.stop?.uid,
          shape: fingerprint(next),
          ratio: (z.at - z.e.start) / (z.e.end - z.e.start || 1),
        }
      }
      play(false)
      if (!quiet && v.page !== 'preview' && v.page !== 'place') seek(0)
    }
    if (next.stops.length) setPreviousRoute(null)
    setT(next)
  }
  function begin(a) {
    setPreviousRoute(null)
    setUndo(t)
    setT(a)
    seek(0)
    go('plan')
  }
  function resetRoute() {
    // Don't leave a hidden copy in a preview, history entry, in-flight detour, or camera.
    cancelProposal()
    const blank = fresh()
    resume.current = null
    drafts.current.clear()
    for (const [i, item] of stack.current) {
      const page = item.v.page
      if (['plan', 'preview', 'trip'].includes(page)) {
        stack.current.set(i, { v: { page: page === 'trip' ? 'trip' : 'plan' }, m: {} })
      } else {
        delete item.m.draftId
        delete item.v.returnPreview
      }
    }
    activeDraft.current = blank
    currentDraft.current = blank.uid
    setPreviousRoute(null)
    setT(blank)
    setUndo(null)
    setIncludePrivate(false)
    seek(0)
    setSpeed(1)
    setFollow(false)
    result({})
    go('plan', true)
    document.querySelector('.body-scroll')?.scrollTo(0, 0)
  }
  function saveTrip(a = t) {
    if (!a.name.trim()) {
      say('Give your trip a name.')
      return
    }
    if (ordered(a).some((p) => p?.custom || p?.streetRef) && !a.retainPin) {
      const keep = window.confirm(
        'Include exact private points in this saved trip? Cancel saves a redacted draft.',
      )
      a = sanitise(a, keep)
    }
    const list = [a, ...trips.filter((j) => j.uid !== a.uid)].slice(0, 100)
    setTrips(list)
    if (!write(prefix + 'trips-v2', list)) {
      setAvailable(false)
      say('In memory only. Export a copy.')
    } else say('Trip saved on this device')
  }
  function open(p) {
    if (!p) return
    if (p.kind) go({ page: 'place', id: p.id, scene: true, returnPreview: v.page === 'preview' })
    else if (p.d) go(areaPage(p.id))
    else {
      say('Select this location in the route planner.')
    }
  }
  function toggle(id) {
    const has = book.includes(id)
    setBook(has ? book.filter((i) => i !== id) : [...book, id])
    say(has ? 'Bookmark removed' : 'Place bookmarked')
  }
  function updateEndpoints(changes, reverse = false) {
    const o = endpointPatch(t, changes, reverse)
    if (!o) {
      say('Choose two different places')
      return false
    }
    if (o.from !== t.from || o.to !== t.to || reverse) {
      if (shouldSetAside(t, o, reverse)) {
        setPreviousRoute(t)
        o.stops = []
      }
      edit(o)
      if (v.page === 'plan')
        patch({
          pick: undefined,
          context: undefined,
          tab: 'Overview',
          discovery: undefined,
          overview: false,
          fly: false,
          routeFit: (v.routeFit || 0) + 1,
        })
    }
    drop('')
    if (v.page !== 'plan' || v.discovery) go('plan')
    return true
  }
  function endpoint(which, p) {
    return updateEndpoints({ [which]: p.id })
  }
  async function add(id, suggestion, day, via = false) {
    if (!day)
      suggestion =
        options?.all?.find((q) => q.id === id) || suggestion || routeState.list?.find((q) => q.id === id)
    if (t.stops.length + (day ? 2 : 1) > 60) {
      say('This plan has reached 60 visits.')
      return
    }
    const p = get(id)
    if (!p) return
    let stops = t.stops.slice(),
      i = suggestion?.leg ?? stops.length
    let d = day || stops[i - 1]?.day || 1
    const q = visit(id, d, {
      access: t.walk ? 0 : (suggestion?.access ?? p.accessTime ?? (p.kind ? 10 : 0)),
      ...(via ? { via: true, locked: true, access: 0, dwell: 0 } : {}),
    })
    stops.splice(i, 0, q)
    let patch = { stops, days: Math.max(d, t.days) }
    if (day && t.to && id !== t.to) {
      stops.splice(i, 1, visit(t.to, d, { dwell: 0, access: 0, note: 'Arrival at base' }), q)
    }
    if (sc) {
      if (pending.current) return false
      pending.current = true
      const test = ++revision.current
      setStaging(true)
      try {
        const proposal = { ...t, ...patch }
        const testRoad = await calculate('route', { stops: ordered(proposal), walk: t.walk, avoid: t.avoid })
        schedule(proposal, testRoad)
        if (test !== revision.current || activeDraft.current !== t) return false
      } catch (e) {
        if (test === revision.current) say(e.message)
        return false
      } finally {
        if (test === revision.current) {
          pending.current = false
          setStaging(false)
        }
      }
    }
    edit(patch)
    say(p.name + ' · Stop added · Undo')
    return true
  }
  function preview(motion) {
    if (!sc) return
    seek(0)
    go('preview')
    play(motion)
    setFollow(false)
  }
  return {
    v,
    sheet,
    setSheet,
    lang,
    setLang,
    book,
    setBook,
    t,
    trips,
    setTrips,
    undo,
    prior: previousRoute?.uid === t.uid && !t.stops.length ? previousRoute : null,
    directRoute: routeState.shape === shape ? routeState.direct : null,
    applyVisits: (stops, source = t) => {
      if (!stops.length && t.stops.length) setPreviousRoute(t)
      else setPreviousRoute(null)
      edit({
        stops,
        days: Math.max(t.days, ...stops.map((s) => s.day)),
        retainPin: t.retainPin || (!!source.retainPin && stops.some((s) => get(s.id)?.custom)),
      })
      patch({ pick: undefined, context: undefined, routeFit: (v.routeFit || 0) + 1, tab: 'Overview' })
    },
    dismissPrior: () => setPreviousRoute(null),
    revert: () => {
      if (undo) {
        cancelProposal()
        setPreviousRoute(null)
        setT(undo)
        if (v.page === 'plan') patch({ pick: undefined, context: undefined, routeFit: (v.routeFit || 0) + 1 })
        setUndo(null)
        say('Edit undone')
      }
    },
    includePrivate,
    setIncludePrivate,
    available,
    staging,
    err,
    busy,
    route,
    routeState,
    sc,
    options,
    retry: () => {
      result({})
      retry((x) => x + 1)
    },
    dropping,
    drop,
    progress,
    seek,
    running,
    play,
    speed,
    setSpeed,
    follow,
    setFollow,
    index: index.current,
    memory: memory.current,
    view,
    returnToWonders(pair) {
      const prev = stack.current.get(index.current - 1)
      if (prev?.v.page === 'wonders' && !prev.v.id && prev.m?.wonders) {
        prev.m.wonders.pair = pair
        history.back()
      } else go({ page: 'wonders', pair }, true)
    },
    go,
    patch,
    back,
    edit,
    begin,
    saveTrip,
    resetRoute,
    open,
    toggle,
    endpoint,
    updateEndpoints,
    add,
    preview,
    say,
  }
}
