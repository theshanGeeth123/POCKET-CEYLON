import { AudioGuide } from '../AudioGuide.jsx'
import GuidePhotos from './GuidePhotos.jsx'
import { compareStops } from './detours.js'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  FileDown,
  Plus,
  Map as MapIcon,
  Route,
  Play,
  Pause,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Flag,
  MapPin,
  ArrowUpDown,
  RotateCcw,
  X,
  Footprints,
  SlidersHorizontal,
  SkipBack,
  SkipForward,
  LockKeyhole,
  LockKeyholeOpen,
  Trash2,
  Download,
  Upload,
  Printer,
  Compass,
  ExternalLink,
  Undo2,
  Save as SaveIcon,
  FastForward,
  Share2,
} from 'lucide-react'
import { FeatureRail, CoastCompare } from './Journey.jsx'
import { Directory, DirectoryButton } from './Directory.jsx'
import { useAtlas, areaPage } from './state.js'
import {
  get,
  areas,
  find,
  locate,
  source,
  point,
  validPoint,
  labels,
  travel,
  inArea,
  address,
  coordinate,
  parseCoordinates,
  hasRoad,
} from './catalog.js'
import {
  ordered,
  clock,
  dist,
  duration,
  compose,
  fresh,
  schedule,
  textPlan,
  importTrip,
  write,
  download,
  visit,
  moment,
} from './plans.js'
import { useText } from './i18n.js'
import registry from './registry.json' with { type: 'json' }
import { Button, Save, Art, Row, Chips } from './UI.jsx'
import { story } from './guide.js'
import { sunset } from './windows.js'
import { localAddresses, matches } from './locations.js'
import { sanitise } from './plans.js'
import { exactEndpoint } from './endpoints.js'
import { calculate } from './service.js'
const examples = [
  ['matara', 'nuwaraeliya'],
  ['matale', 'nuwaraeliya'],
  ['kandy', 'galle'],
  ['jaffna', 'trincomalee'],
]
const numeric = (val, max = 1440, min = 0) => Math.min(max, Math.max(min, Math.round(+val || 0)))
function Endpoint({ which, value, choose, editor }) {
  const { t, name } = useText(),
    [active, setActive] = useState(false),
    [localQuery, setLocal] = useState(null),
    ref = useRef(),
    ignoreBlur = useRef(false),
    p = get(value)
  const q = editor ? editor.text : localQuery
  const change = editor ? editor.change : setLocal
  const expanded = active && q !== null
  function dismiss() {
    setActive(false)
    ignoreBlur.current = true
    ref.current.blur()
    ignoreBlur.current = false
  }
  function cancel() {
    dismiss()
    change(null)
  }
  const [index, loaded] = useState(null),
    [browse, setBrowse] = useState(null)
  const { t: trip } = useAtlas()
  useEffect(() => {
    let active = true
    if (which === 'from' || q !== null)
      localAddresses()
        .then((data) => active && loaded(data))
        .catch(() => {})
    return () => {
      active = false
    }
  }, [q === null])
  const pasted = parseCoordinates(q)
  const results = useMemo(() => {
    if (q === null) return []
    if (pasted) return [pasted]
    const matchesHere = find(q, true, 26)
    const addr = matches(q, index, 12)
    matchesHere.splice(5, 0, ...addr)
    return matchesHere
  }, [q, index])
  function browseNow() {
    setBrowse(q ?? '')
    cancel()
  }
  const label = which === 'from' ? 'From' : which === 'to' ? 'To' : which === 'via' ? 'Via town' : 'Add stop'
  function pick(r) {
    if (!r) return
    dismiss()
    if (!editor) change(null)
    choose(r)
  }
  return (
    <div
      className="endpoint"
      data-end={which}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget) || ignoreBlur.current) return
        setActive(false)
        if (!editor) change(null)
        else if (q !== null && !e.relatedTarget?.closest('[data-route-action]')) editor.leave()
      }}
    >
      <div className="endpointField">
        <label>
          {which === 'from' ? <Flag size={17} /> : <MapPin size={17} />}
          <span>
            {t(label)}
            <input
              ref={ref}
              placeholder={t('Choose a place')}
              value={q ?? name(p) ?? ''}
              aria-label={label}
              autoComplete="off"
              aria-invalid={editor?.invalid || undefined}
              aria-describedby={editor?.invalid ? 'routeFieldError' : undefined}
              onFocus={(e) => {
                setActive(true)
                if (!editor) change('')
                else if (q === null) e.currentTarget.select()
              }}
              onChange={(e) => change(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return
                // Tab first moves to the map button inside this same field, so
                // the surrounding blur listener won't see a field exit yet.
                if (e.key === 'Tab' && editor && q !== null) editor.leave()
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  cancel()
                }
                if (e.key === 'Enter') {
                  e.preventDefault()
                  const match = editor && q !== null ? exactEndpoint(q) : null
                  if (editor && q === null && p) dismiss()
                  else if (match) pick(match)
                  else if (q?.trim() && results[0]) pick(results[0])
                  else browseNow()
                }
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  if (q === null) change('')
                  else ref.current.closest('.endpoint').querySelector('.results .instantPick')?.focus()
                }
              }}
            />
          </span>
        </label>
        <button
          className="openDirectory"
          type="button"
          title={t('Browse 25 districts')}
          aria-label={'Browse ' + label}
          onMouseDown={(e) => e.preventDefault()}
          onClick={browseNow}
        >
          <MapIcon size={18} />
        </button>
      </div>
      {browse !== null && (
        <Directory which={which} initial={browse} close={() => setBrowse(null)} choose={pick} />
      )}
      {expanded && (
        <div
          className="results"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              cancel()
              return
            }
            if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
            e.preventDefault()
            const next = e.key === 'ArrowDown' ? e.target.nextElementSibling : e.target.previousElementSibling
            if (next && next.tagName === 'BUTTON') next.focus()
            else if (e.key === 'ArrowUp') ref.current.focus()
          }}
        >
          <button className="seeDirectory" onMouseDown={(e) => e.preventDefault()} onClick={browseNow}>
            <MapIcon size={17} />
            {t('Browse 25 districts')} · {t('List & map')}
          </button>
          {results.map((r) => (
            <button
              className="instantPick"
              key={r.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(r)}
            >
              <strong>{name(r)}</strong>
              <small>
                {address(r)}
                {!hasRoad(r, trip.walk) ? ' · ' + t('Map only') : ''}
              </small>
            </button>
          ))}
          {!results.length && <p>No matches. Try a town, street, public address or map pin.</p>}
        </div>
      )}
    </div>
  )
}
function Settings({ expanded = false }) {
  const { t: trip, edit } = useAtlas(),
    { t } = useText()
  return (
    <details className="pcDetails" open={expanded}>
      <summary>
        <SlidersHorizontal size={16} /> {t('Trip settings')} · {trip.time}
      </summary>
      <div className="pair">
        <label>
          {t('Date')}
          <input
            type="date"
            value={trip.date}
            onChange={(e) => e.target.value && edit({ date: e.target.value })}
          />
        </label>
        <label>
          {t('Departure')}
          <input
            type="time"
            value={trip.time}
            onChange={(e) => e.target.value && edit({ time: e.target.value })}
          />
        </label>
      </div>
      <div className="pair">
        <label>
          {t('Arrive by')}
          <input type="time" value={trip.by} onChange={(e) => edit({ by: e.target.value })} />
        </label>
        <label>
          {t('Days')}
          <input
            type="number"
            min={1}
            max={31}
            value={trip.days}
            onChange={(e) =>
              edit({ days: numeric(e.target.value, 31, Math.max(1, ...trip.stops.map((x) => x.day))) })
            }
          />
        </label>
      </div>
      <label>
        Maximum access allowance · min
        <input
          type="number"
          min={0}
          max={600}
          value={trip.walkLimit}
          onChange={(e) => edit({ walkLimit: numeric(e.target.value, 600) })}
        />
      </label>
      <Chips
        values={['Driving', 'Walking']}
        value={trip.walk ? 'Walking' : 'Driving'}
        set={(k) =>
          edit({
            walk: k === 'Walking',
            stops: trip.stops.map((s) => ({
              ...s,
              access: k === 'Walking' ? 0 : get(s.id).accessTime || 10,
            })),
          })
        }
      />
      {!trip.walk && (
        <label className="check">
          <input type="checkbox" checked={trip.avoid} onChange={(e) => edit({ avoid: e.target.checked })} />
          Avoid mapped toll roads
        </label>
      )}
      <p className="sub">
        All times are in Sri Lanka. Road estimates use the offline network, without live traffic or closure
        updates.
      </p>
    </details>
  )
}
function Points() {
  const { t: r, v, patch, edit, err, updateEndpoints } = useAtlas()
  const { t, name } = useText()
  const [picker, setPicker] = useState(null)
  const [draft, setDraft] = useState({})
  const [problem, setProblem] = useState(null)
  const fields = useRef(null)
  const here = get(r.from)
  const complete = !!(here && get(r.to))
  const editing = !complete || !!v.editEndpoints || (!!err && v.editEndpoints !== false)
  // External changes (map pin, Undo, another trip) must supersede pending text.
  useEffect(() => {
    setDraft({})
    setProblem(null)
  }, [r.uid, r.from, r.to])

  function resolve(action, selected, key) {
    const changes = {}
    function invalid(field, message) {
      setProblem({ field, message })
      if (action === 'blur') return
      fields.current?.querySelector('[data-end="' + field + '"] input')?.focus()
    }
    for (const field of ['from', 'to']) {
      if (field === key) changes[field] = selected.id
      else if (draft[field] != null) {
        const point = exactEndpoint(draft[field])
        if (!point) return invalid(field, 'Choose a matching place from the list.')
        changes[field] = point.id
      }
    }
    const next = { ...r, ...changes }
    if (next.from && next.from === next.to)
      return invalid(key || (draft.to != null ? 'to' : 'from'), 'Choose two different places')
    if (!updateEndpoints(changes, action === 'reverse')) return
    setProblem(null)
    setDraft({})
    if (action === 'done') patch({ editEndpoints: false })
  }
  function editor(field) {
    return {
      text: draft[field] ?? null,
      invalid: problem?.field === field,
      change(text) {
        setProblem(null)
        setDraft((prev) => ({ ...prev, [field]: text }))
      },
      leave() {
        resolve('blur')
      },
    }
  }
  return (
    <>
      {complete && (
        <button
          className="endpointStrip"
          data-route-action=""
          aria-label={editing ? t('Done') : 'Edit route'}
          aria-expanded={editing}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => (editing ? resolve('done') : patch({ editEndpoints: true }))}
        >
          <strong aria-live="polite">
            {name(here)} → {name(get(r.to))}
          </strong>
          <span>{t(editing ? 'Done' : 'Edit')}</span>
        </button>
      )}
      {editing && (
        <>
          <div className="points" ref={fields}>
            {['from', 'to'].map((field) => (
              <Endpoint
                key={field}
                which={field}
                value={r[field]}
                editor={editor(field)}
                choose={(p) => resolve('choose', p, field)}
              />
            ))}
            <button
              type="button"
              className="swap"
              data-route-action=""
              title="Swap endpoints and reverse stops"
              aria-label="Reverse journey"
              disabled={!r.from && !r.to && !draft.from && !draft.to}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => resolve('reverse')}
            >
              <ArrowUpDown size={18} />
            </button>
            {problem && (
              <div className="routeFieldError">
                <span id="routeFieldError" role="alert">
                  {t(problem.message)}
                </span>
                <button
                  type="button"
                  className="link"
                  data-route-action=""
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setDraft({})
                    setProblem(null)
                  }}
                >
                  {t('Cancel')}
                </button>
              </div>
            )}
          </div>
          <div className="pinPair">
            <button type="button" onClick={() => setPicker('from')}>
              <MapPin size={16} />
              {t('Pin start')}
            </button>
            <button type="button" onClick={() => setPicker('to')}>
              <Flag size={16} />
              {t('Pin destination')}
            </button>
          </div>
          {(here?.custom || get(r.to)?.custom || r.stops.some((q) => get(q.id)?.custom)) && (
            <label className="check">
              <input
                type="checkbox"
                checked={r.retainPin}
                onChange={(e) => edit({ retainPin: e.target.checked })}
              />
              {t('Remember exact points on this device')}
            </label>
          )}
          {picker && (
            <Directory which={picker} origin={get(r[picker]) || null} startDrop close={() => setPicker(null)} />
          )}
          <DirectoryButton />
        </>
      )}
    </>
  )
}
export function Summary({ compact }) {
  const { sc, t: trip, route } = useAtlas(),
    { t } = useText()
  if (!sc) return null
  return (
    <div className="routeSummary">
      <div>
        <small>{t('Distance')}</small>
        <strong>{dist(sc.meters)}</strong>
      </div>
      <div>
        <small>{t(trip.walk ? 'Walking' : 'Driving')}</small>
        <strong>{duration(sc.travel)}</strong>
      </div>
      <div>
        <small>{t('Arrival')}</small>
        <strong>{clock(sc.end)}</strong>
      </div>
      {!compact && (
        <p>
          {duration(sc.dwell)} {t('visits')} · {duration(sc.access)} {t('access')} · {duration(sc.elapsed)}{' '}
          {t('total')}{' '}
          {trip.by && (
            <b className={sc.margin < 0 ? 'warn' : ''}>
              {' '}
              · {duration(Math.abs(sc.margin))}
              {sc.margin < 0 ? ' late' : ' to spare'}
            </b>
          )}
        </p>
      )}
    </div>
  )
}
export function mappedTowns(route) {
  if (!route) return []
  const paths = route.legs.flatMap((l) => l.points),
    box = [Infinity, Infinity, -Infinity, -Infinity]
  for (let [x, y] of paths) {
    box[0] = Math.min(box[0], x)
    box[1] = Math.min(box[1], y)
    box[2] = Math.max(box[2], x)
    box[3] = Math.max(box[3], y)
  }
  const towns = []
  for (let p of labels) {
    if (
      !['city', 'town'].includes(p.town) ||
      p.x < box[0] - 2000 ||
      p.x > box[2] + 2000 ||
      p.y < box[1] - 2000 ||
      p.y > box[3] + 2000
    )
      continue
    let best = 1700 ** 2,
      j = 0
    for (let i = 0; i < paths.length; i += 2) {
      const d = (p.x - paths[i][0]) ** 2 + (p.y - paths[i][1]) ** 2
      if (d < best) {
        best = d
        j = i
      }
    }
    if (j > 4 && j < paths.length - 5) towns.push({ p, i: j })
  }
  return towns
    .sort((a, b) => a.i - b.i)
    .filter((v, i, z) => !i || v.i - z[i - 1].i > paths.length / 18)
    .map((r) => r.p)
}
function Alternative() {
  const a = useAtlas(),
    { t, sc, route, edit, say } = a,
    [opt, set] = useState(null)
  const townList = useMemo(() => mappedTowns(route), [route])
  const via = t.stops.find((s) => s.via)
  const hasElla = ordered(t).some((p) => p?.id === 'ella')
  const can =
    !t.walk && !via && !hasElla && sc.meters > 70000 && ordered(t).some((p) => travel(p, get('ella')) < 132000)
  const [chosen, town] = useState('')
  const selected = get(chosen) || get('ella')
  const viaName = via && get(via.id).name
  async function check(ella = get('ella')) {
    if (ordered(t).some((p) => p?.id === ella.id)) {
      say('Choose a different waypoint.')
      return
    }
    town(ella.id)
    set({ busy: true })
    try {
      let best = Infinity,
        at = 0,
        ps = ordered(t)
      for (let i = 1; i < ps.length; i++) {
        let d = travel(ps[i - 1], ella) + travel(ella, ps[i]) - travel(ps[i - 1], ps[i])
        if (d < best) {
          at = i - 1
          best = d
        }
      }
      const stops = t.stops.slice()
      stops.splice(
        at,
        0,
        visit(ella.id, stops[at - 1]?.day || 1, { via: true, dwell: 0, access: 0, locked: true }),
      )
      const draft = { ...t, stops },
        r = await calculate('route', { stops: ordered(draft), walk: false, avoid: t.avoid })
      const s = schedule(draft, r)
      set(Math.abs(s.meters - sc.meters) < 60 ? { same: true } : { stops, s })
    } catch (e) {
      say(e.message)
      set(null)
    }
  }
  return (
    <>
      <div className="viaText">
        {townList.length > 0 && (
          <>
            Near{' '}
            {townList
              .slice(0, 9)
              .map((p) => p.name)
              .join(' · ')}
          </>
        )}
      </div>
      {!t.walk && (
        <div className="sectionline">
          <small>
            {via ? 'Via ' + viaName : t.stops.length ? 'Your chosen route' : 'Quickest in this network'}
          </small>
          {can && (
            <button className="link" disabled={opt?.busy} onClick={() => check()}>
              {opt?.busy ? 'Comparing…' : 'Via Ella'} <Route size={16} />
            </button>
          )}
          {via && !t.coastal && (
            <button className="link" onClick={() => edit({ stops: t.stops.filter((s) => !s.via) })}>
              Remove via {viaName}
            </button>
          )}
        </div>
      )}
      {!t.walk && !via && !opt?.busy && (
        <details className="pcDetails">
          <summary>Compare a route via another place</summary>
          <Endpoint which="via" value={chosen} choose={check} />
        </details>
      )}
      {opt?.same && <p className="sub">The current road already passes through {selected.name}.</p>}
      {opt?.s && (
        <div className="walkCard">
          <strong>
            Via {selected.name} · {dist(opt.s.meters)} · {duration(opt.s.travel)}
          </strong>
          <p>
            Visit {selected.name}. {dist(Math.abs(opt.s.meters - sc.meters))}{' '}
            {opt.s.meters >= sc.meters ? 'farther' : 'shorter'} · {duration(Math.abs(opt.s.travel - sc.travel))}{' '}
            {opt.s.travel >= sc.travel ? 'longer' : 'faster'}. Visits extra.
          </p>
          <Button kind="gold" onClick={() => edit({ stops: opt.stops })}>
            Use route via {selected.name}
          </Button>
        </div>
      )}
    </>
  )
}
function StopList() {
  const a = useAtlas(),
    { t: r, edit, open, say, sc } = a,
    { t } = useText(),
    [drag, setDrag] = useState(-1),
    [pending, setPending] = useState(null),
    [addOpen, show] = useState(false)
  async function move(i, j) {
    if (i === j || i < 0 || j < 0 || j >= r.stops.length) return
    const stops = r.stops.slice()
    if (stops.slice(Math.min(i, j), Math.max(i, j) + 1).some((s) => s.locked))
      return say('Unlock the stop before moving it.')
    stops.splice(j, 0, ...stops.splice(i, 1))
    stops.forEach((s, k) => (stops[k] = { ...s, day: r.stops[k].day }))
    if (!sc) {
      edit({ stops })
      return
    }
    setPending({ busy: true })
    try {
      const next = { ...r, stops }
      const rt = await calculate('route', { stops: ordered(next), walk: r.walk, avoid: r.avoid })
      setPending({ stops, end: clock(schedule(next, rt).end) })
    } catch (e) {
      say(e.message)
      setPending(null)
    }
  }
  function setStop(i, o) {
    edit({ stops: r.stops.map((s, j) => (j === i ? { ...s, ...o } : s)) }, 'note' in o)
  }
  return (
    <>
      <div className="sectionline">
        <h3>
          {t('My route')} · {r.stops.length}
        </h3>
        <button className="link" onClick={() => show(!addOpen)}>
          <Plus size={16} />
          {t('Add stop')}
        </button>
      </div>
      {addOpen && (
        <Endpoint
          which="stop"
          value=""
          choose={(p) => {
            a.add(
              p.id,
              a.routeState.list?.find((s) => s.id === p.id),
            )
            show(false)
          }}
        />
      )}
      {pending && (
        <div className="noteCard">
          {pending.busy ? (
            'Calculating…'
          ) : (
            <>
              New arrival {pending.end} instead of {clock(sc.end)}
              <div className="pair">
                <Button onClick={() => setPending(null)}>Cancel</Button>
                <Button
                  kind="gold"
                  onClick={() => {
                    edit({ stops: pending.stops })
                    setPending(null)
                  }}
                >
                  Apply
                </Button>
              </div>
            </>
          )}
        </div>
      )}
      {!r.stops.length && <p className="sub">Direct journey. Add a suggested place or choose any stop.</p>}
      {r.stops.map((s, i) => {
        const p = get(s.id),
          slot = sc?.visits[i]
        return (
          <div
            key={s.uid}
            draggable={!s.locked}
            onDragStart={() => setDrag(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              move(drag, i)
              setDrag(-1)
            }}
            className="visitStep"
          >
            <div className="sectionline">
              <button
                className="visitTitle"
                onClick={() => {
                  if (p.kind || p.d) open(p)
                  else a.patch({ context: p.id, scene: true })
                }}
              >
                <i>{i + 1}</i>
                <span>
                  {p.name}
                  <small>
                    Day {s.day} · {slot && clock(slot.at) + ' · '}
                    {s.via ? 'Via point' : s.dwell + s.access + ' min'}
                  </small>
                </span>
              </button>
              <button
                type="button"
                aria-label={s.locked ? 'Unlock stop' : 'Lock stop'}
                aria-pressed={s.locked}
                title={s.locked ? 'Unlock stop' : 'Lock stop'}
                onClick={() => setStop(i, { locked: !s.locked })}
              >
                {s.locked ? <LockKeyhole size={17} /> : <LockKeyholeOpen size={17} />}
              </button>
              <button
                type="button"
                aria-label="Remove stop"
                title="Remove stop"
                disabled={s.locked}
                onClick={() => edit({ stops: r.stops.filter((q) => q !== s) })}
              >
                <X size={17} />
              </button>
            </div>
            <details>
              <summary>{t('Visit time, day & notes')}</summary>
              <div className="triple">
                {[
                  ['Day', 'day'],
                  ['Visit · min', 'dwell'],
                  ['Access · min', 'access'],
                ].map(([label, k]) => (
                  <label key={k}>
                    {label}
                    <input
                      type="number"
                      value={s[k]}
                      onChange={(e) =>
                        setStop(i, {
                          [k]:
                            k === 'day'
                              ? numeric(e.target.value, r.stops[i + 1]?.day || r.days, r.stops[i - 1]?.day || 1)
                              : numeric(e.target.value),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              <input
                className="plainInput"
                placeholder="Note or meal break"
                value={s.note}
                onChange={(e) => setStop(i, { note: e.target.value })}
              />
              <div className="pair">
                <Button icon={ChevronUp} disabled={!i || s.locked} onClick={() => move(i, i - 1)}>
                  Earlier
                </Button>
                <Button
                  icon={ChevronDown}
                  disabled={i === r.stops.length - 1 || s.locked}
                  onClick={() => move(i, i + 1)}
                >
                  Later
                </Button>
              </div>
              <Button onClick={() => setStop(i, { dwell: Math.min(1440, s.dwell + 20) })}>+20 min rest</Button>
            </details>
          </div>
        )
      })}
    </>
  )
}
function ShortWalk() {
  const { t, edit, sc, say } = useAtlas()
  const [minutes, limit] = useState(30),
    [preview, set] = useState(null)
  async function tryShorter() {
    set({ busy: true })
    try {
      let stops = t.stops.slice()
      const keep = stops.filter((q) => q.locked)
      while (stops.length > keep.length) {
        // Drop the last optional stop so the start, destination and locked visits survive.
        const i = stops.findLastIndex((q) => !q.locked)
        stops.splice(i, 1)
        const candidate = { ...t, stops }
        const r = await calculate('route', { stops: ordered(candidate), walk: true })
        const next = schedule(candidate, r)
        if (next.elapsed <= minutes * 60) {
          set({ stops, next })
          return
        }
      }
      set({ empty: true })
    } catch (e) {
      set(null)
      say(e.message)
    }
  }
  if (!t.walk || !t.stops.length) return null
  return (
    <details className="pcDetails">
      <summary>Shorten this walk</summary>
      <p>
        Keep both endpoints and locked visits. Times include walking and intermediate visits. Add time at the
        first and last sight separately.
      </p>
      <Chips
        value={minutes}
        values={[15, 30, 45, 60]}
        labels={{ 15: '15 min', 30: '30 min', 45: '45 min', 60: '1 h' }}
        set={(m) => {
          limit(m)
          set(null)
        }}
      />
      {sc.elapsed <= minutes * 60 ? (
        <p>The current walk fits this time.</p>
      ) : (
        <Button disabled={preview?.busy} onClick={tryShorter}>
          {preview?.busy ? 'Checking paths…' : 'Find a shorter walk'}
        </Button>
      )}
      {preview?.empty && <p>These endpoints and locked visits need more time.</p>}
      {preview?.next && (
        <div className="noteCard">
          {ordered({ ...t, stops: preview.stops })
            .map((p) => p.name)
            .join(' → ')}
          <p>
            {dist(preview.next.meters)} · {duration(preview.next.elapsed)} · arrive {clock(preview.next.end)}
          </p>
          <Button kind="gold" onClick={() => edit({ stops: preview.stops })}>
            Use shorter walk
          </Button>
        </div>
      )}
    </details>
  )
}
function Suggestions() {
  const a = useAtlas(),
    { options: o, sc, t: r, routeState, edit, add, open } = a,
    { t } = useText()
  const times = [15, 30, 45, 60, 120]
  function card(q) {
    const at = sc.events.find((e) => e.type === 'leg' && e.i === q.leg)
    return (
      <div className="suggestion" key={q.id}>
        <Row
          p={q.p}
          onClick={() => a.go({ page: 'plan', discovery: q.id, fly: a.motion })}
          sub={q.p.kind + ' · ' + clock(sc.start + at.start + q.reach) + ' arrival'}
          action={
            <button
              className="circleAdd"
              aria-label={'Add stop ' + q.p.name}
              title="Add stop"
              onClick={() => add(q.id, q)}
            >
              <Plus size={18} />
            </button>
          }
        />
        <AudioGuide place={q.p} />
        <p className="idea">{story(q.p, areas[q.p.area], []).split(/(?<=\.) /)[0]}</p>
        <div className="why">
          <strong>+{duration(q.total)}</strong> · {duration(q.extra)} extra {r.walk ? 'walk' : 'drive'} ·{' '}
          {(() => {
            const fromOrigin = r.from && get(r.from) ? travel(get(r.from), q.p) / 1000 : null
            const walkAccessMin = Math.max(
              1,
              Math.round(Number.isFinite(q.walkingSeconds) ? q.walkingSeconds / 60 : (q.p.km || 0.5) * 12),
            )
            return (
              <>
                {fromOrigin != null ? `${fromOrigin.toFixed(1)} km from start · ` : ''}
                {walkAccessMin} min walk · {q.p.visit} min visit
              </>
            )
          })()}
        </div>
        <div className="sectionline">
          <button className="link" onClick={() => a.go({ page: 'plan', discovery: q.id, fly: a.motion })}>
            {t('View in 3D')}
          </button>
          <small>
            {t('Arrival')} ≈ {clock(sc.end + q.total)}
          </small>
          <Save p={q.p} />
        </div>
        {!r.walk && q.p.accessTime == null && Number.isFinite(q.walkingSeconds) && (
          <small>Access includes {duration(q.walkingSeconds)} walking both ways and 5 min for transfer.</small>
        )}
        {q.window === 'outside' ? (
          <small>Outside mapped opening hours · check a different time</small>
        ) : (
          !q.confident && <small>Confirm access first · allowance provisional</small>
        )}
      </div>
    )
  }
  return (
    <>
      <DirectoryButton which="stop">{t('Useful stops')}</DirectoryButton>
      <div className="sectionline">
        <h3>{t('One more stop')}</h3>
        <span className="eyetime">
          {Number.isFinite(o.remaining) ? duration(Math.max(0, o.remaining)) + ' ' + t('left') : t('Any time')}
        </span>
      </div>
      <Chips
        values={['Any time', ...times]}
        value={r.anytime ? 'Any time' : r.budget}
        set={(budget) => edit(budget === 'Any time' ? { anytime: true } : { budget, anytime: false })}
        labels={Object.fromEntries(times.map((i) => [i, duration(i * 60)]))}
      />
      <div className="pair">
        <label>
          {t('Spare time')} · min
          <input
            type="number"
            value={r.budget}
            onChange={(e) => edit({ anytime: false, budget: numeric(e.target.value, 10080) }, true)}
          />
        </label>
        <label>
          {t('Interests')}
          <select
            aria-label="Interests"
            value={r.interest}
            onChange={(e) => edit({ interest: e.target.value })}
          >
            {[
              'All',
              'Nature',
              'Waterfall',
              'Viewpoint',
              'Coast',
              'City',
              'Food',
              'Heritage',
              'Culture',
              'Family',
              'Market',
              'Beach',
            ].map((k) => (
              <option key={k} value={k}>
                {t(k)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <h3>{t('Along the way')}</h3>
      {routeState.loading ? (
        <p className="sub">Checking detours on both sides of the road…</p>
      ) : routeState.warning ? (
        <p>{routeState.warning}</p>
      ) : o.fit.length ? (
        <>
          <p className="sub">
            Estimated fits in travel order. Access allowances can be edited. Check local conditions.
          </p>
          {o.fit.map(card)}
        </>
      ) : (
        <p className="sub">
          No confirmed time match.{' '}
          {Number.isFinite(o.min) && sc.margin >= o.min
            ? 'Allow ' + duration(o.used + o.min) + ' extra in total.'
            : 'Try another interest or save stops for a later trip.'}
        </p>
      )}
      {!!o.all.length && (
        <details
          className="pcDetails"
          open={!!a.v.allStops}
          onToggle={(e) => {
            if (e.currentTarget.open !== !!a.v.allStops) a.patch({ allStops: e.currentTarget.open })
          }}
        >
          <summary>
            {t('See all on this route')} · {o.all.length}
          </summary>
          {a.v.allStops &&
            o.all.map((q) => (
              <div key={q.id}>
                <small>{t(q.fit ? 'Fits your time' : q.confident ? 'Longer stop' : 'Check access')}</small>
                {card(q)}
              </div>
            ))}
        </details>
      )}
      {!!o.more.length && (
        <details className="pcDetails">
          <summary>
            {t('Worth a detour')} · {o.more.length}
          </summary>
          <p className="sub">Over budget or access time uncertain</p>
          {o.more.map(card)}
        </details>
      )}
    </>
  )
}
function PdfButton({ bookmarks = false, saved = null }) {
  const a = useAtlas(),
    { t } = useText()
  const [custom, setCustom] = useState(() => new Map()),
    [loading, change] = useState(false)
  const [working, setWorking] = useState(false)
  const label = bookmarks ? 'Download places PDF' : 'Download guide PDF'
  async function exportFile() {
    if (working) return
    setWorking(true)
    try {
      const { downloadGuide } = await import('./guidePdf.js')
      await downloadGuide({
        trip: saved || a.t,
        photos: custom,
        route: saved ? null : a.route,
        schedule: saved ? null : a.sc,
        bookmarks: bookmarks ? a.book : null,
        includePrivate: !saved && a.includePrivate,
      })
      a.say(t('Guide ready'))
    } catch (err) {
      console.warn('PDF export failed', err)
      a.say(t('Could not create the PDF. Please try again.'))
    } finally {
      setWorking(false)
    }
  }
  return (
    <>
      {' '}
      <button
        type="button"
        className={saved ? 'savedPdf' : 'pdfAction'}
        disabled={loading || working || (!bookmarks && !saved && a.busy)}
        aria-busy={working}
        aria-label={saved ? t(label) + ' · ' + saved.name : t(label)}
        title={t(label)}
        onClick={exportFile}
      >
        <FileDown size={18} />
        {saved ? (working ? '…' : 'PDF') : t(working ? 'Preparing PDF…' : label)}
      </button>
      {!saved && (
        <GuidePhotos
          places={bookmarks ? a.book.map(get) : ordered(a.t)}
          {...{ custom, setCustom, loading, working, change }}
        />
      )}
    </>
  )
}
function RouteReset() {
  const { resetRoute, say } = useAtlas(),
    { t } = useText()
  const modal = useRef()
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (confirming) modal.current?.showModal()
  }, [confirming])
  return (
    <>
      <button
        data-route-action=""
        className="link resetRoute"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setConfirming(true)}
      >
        <RotateCcw size={15} />
        {t('Reset route')}
      </button>
      {confirming && (
        <dialog
          ref={modal}
          onClose={() => setConfirming(false)}
          className="resetDialog"
          aria-labelledby="clearTitle"
          aria-describedby="clearText"
        >
          <h3 id="clearTitle">{t('Reset this route?')}</h3>
          <p id="clearText">
            {t(
              'This clears both endpoints, stops, notes and route settings. Saved trips and bookmarks stay on this device.',
            )}
          </p>
          <div className="pair">
            <Button label="Cancel" autoFocus onClick={() => modal.current.close()} />
            <Button
              kind="gold"
              label="Reset route"
              onClick={() => {
                modal.current.close()
                resetRoute()
                say(t('Route reset'))
              }}
            />
          </div>
        </dialog>
      )}
    </>
  )
}
function RouteChoices() {
  const { t: trip, route, prior, directRoute, applyVisits, dismissPrior } = useAtlas()
  const { name, t } = useText()
  const [kept, keep] = useState(null)
  const source = prior || trip
  const review = useMemo(
    () => compareStops(trip, source.stops, directRoute),
    [directRoute, source.stops, trip.walk, trip.from, trip.to],
  )
  if (!source.stops.length || !trip.from || !trip.to || (kept === route && route && !prior)) return null
  const count = source.stops.length
  const far = review?.far[0]
  const extra = route && review ? route.legs.reduce((n, l) => n + l.meters, 0) / 1000 - review.km : 0
  if (!prior && (!far || extra < (trip.walk ? 1.5 : 25))) return null
  const n = review?.matches.length
  const frozen = source.stops.some((x) => x.locked && !review?.matches.includes(x))
  return (
    <section className="detour71" aria-label={t('Review stops')}>
      <div>
        <strong>
          {prior
            ? t('Direct route') +
              ' · ' +
              count +
              ' ' +
              t(count === 1 ? 'previous stop set aside' : 'previous stops set aside')
            : '+' + extra.toFixed(1) + ' km ' + t('with your stops')}
        </strong>
        <button
          type="button"
          title={prior ? t('Dismiss') : t('Keep this route')}
          aria-label={prior ? t('Dismiss') : t('Keep this route')}
          onClick={() => (prior ? dismissPrior() : keep(route))}
        >
          <X size={17} />
        </button>
      </div>
      {far && (
        <p>
          {name(far.p)}
          {review.far.length > 1 ? ' + ' + (review.far.length - 1) : ''} · {Math.round(far.distance / 1000)} km{' '}
          {t('from the direct route')}. {frozen ? t('Some stops are locked.') : ''}
        </p>
      )}
      <div>
        {!prior && (
          <button type="button" onClick={() => applyVisits([])}>
            {t('Direct route')} · {review.km.toFixed(1)} km
          </button>
        )}
        {n > 0 && n < count && (
          <button type="button" onClick={() => applyVisits(review.matches, source)}>
            {t('Keep')} {n} {t('on the way')}
          </button>
        )}
        {prior && (
          <button type="button" onClick={() => applyVisits(source.stops, source)}>
            {t('Restore all')} {count}
          </button>
        )}
      </div>
    </section>
  )
}

export function Planner() {
  const a = useAtlas(),
    { v, t: r, sc, route, go, patch, err, busy, edit, undo, begin, open, preview, motion } = a,
    { t } = useText()
  const tab = v.tab || 'Overview'
  return (
    <>
      <div className="sectionline planHeader">
        <h2>{t('Plan a route')}</h2>
        <div className="editTools">
          <button title="Undo last change" className="link" disabled={!undo} onClick={a.revert}>
            <Undo2 size={17} />
            {t('Undo')}
          </button>
          <RouteReset />
        </div>
      </div>
      {!sc && !busy && !err && (
        <p className="taskHint">{t('Choose a start and destination. Your route appears automatically.')}</p>
      )}
      <Points />
      <RouteChoices />
      {!sc && !busy && <Settings />}
      {!sc && !busy && (r.from || r.to || r.stops.length > 0) && <PdfButton />}
      {busy && (
        <div className="noteCard" role="status">
          Tracing roads on your device…
        </div>
      )}
      {err && (
        <div className="noteCard" role="alert">
          {err}
          <div className="pair">
            <Button label="Try again" onClick={a.retry} />
            <Button label="Save trip" onClick={() => a.saveTrip()} />
          </div>
        </div>
      )}
      {!sc && !busy && (
        <>
          <Button
            kind="gold wide"
            icon={Route}
            label={err ? 'Edit route' : r.from ? 'Choose destination' : 'Choose start'}
            onClick={() => {
              if (err) patch({ editEndpoints: true })
              requestAnimationFrame(() => document.querySelectorAll('.endpoint input')[r.from ? 1 : 0]?.focus())
            }}
          />
          <div className="sectionline exampleHead">
            <h3>{t('Try a journey')}</h3>
            <button className="link" onClick={() => a.setQuick('trips')}>
              {t('Day trips')} <ChevronRight size={15} />
            </button>
          </div>
          <button
            className="sampleRoute coastSample"
            onClick={() => begin(compose(['matara', 'colombo'], 'Matara to Colombo'))}
          >
            <span className="thumb">
              <Art p={get('light')} />
            </span>
            <span>Matara → Colombo</span>
            <ChevronRight size={16} />
          </button>
          {examples.map((ids) => (
            <button
              className="sampleRoute"
              key={ids[0]}
              onClick={() => begin(compose(ids, ids.map((id) => get(id).name).join(' to ')))}
            >
              <span className="thumb">
                <Art p={get(ids[1])} />
              </span>
              <span>
                {get(ids[0]).name} → {get(ids[1]).name}
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          <Button
            label="Self-guided walks"
            icon={Footprints}
            onClick={() => go({ page: 'guide', id: 'colombo' })}
          />
          <StopList />
        </>
      )}
      {sc && (
        <>
          <Summary />
          <div className="paceLine">
            {t(
              r.walk
                ? 'Walking'
                : r.coastal
                  ? 'Coastal via Galle'
                  : r.stops.length
                    ? 'My route'
                    : 'Fastest available',
            )}{' '}
            · {t(route.legs.some((l) => l.toll) ? 'Tolls on route' : 'No tolls marked')}
          </div>
          {a.staging && <div role="status">{t('Checking detours…')}</div>}
          <Chips
            values={['Overview', 'My route', 'Trip settings']}
            value={tab}
            set={(tab) => patch({ tab })}
            labels={{ 'My route': t('My route') + ' (' + r.stops.length + ')' }}
          />
          {tab === 'Overview' && (
            <p className="taskHint mapHint">{t('Zoom in to find places. Select a pin to add a stop.')}</p>
          )}
          {tab === 'Overview' && <FeatureRail />}
          {(route.legs[0].a.gap > 110 || route.legs.some((l) => l.b.gap > 110)) && (
            <p className="warn">A road approach is over 110 m from its pin. Check access points below.</p>
          )}
          <div className="pair">
            <Button kind="gold grow" icon={Play} label="Preview journey" onClick={() => preview(motion)} />
            <Button icon={SaveIcon} label="Save trip" onClick={() => a.saveTrip()} />
          </div>
          <PdfButton />
          {tab === 'Overview' && (
            <>
              <CoastCompare />
              <ShortWalk key={'walk-' + JSON.stringify(r)} />
              <Alternative key={'choice-' + JSON.stringify(r)} />
            </>
          )}
          {tab === 'Overview' ? (
            <Suggestions />
          ) : tab === 'My route' ? (
            <StopList key={r.stops.map((s) => s.id).join(':')} />
          ) : (
            <>
              <Settings key="settings" expanded />
              <TripFields />
            </>
          )}
          {sc.visits
            .filter((q) => q.window === 'outside')
            .map((q) => (
              <p className="warn" key={q.stop.uid}>
                {get(q.stop.id).name} falls outside mapped hours. Check before visiting.
              </p>
            ))}
          {r.walk && r.to === 'green' && sc.elapsed < 21600 && (
            <button
              className="walkCard"
              onClick={() => edit({ time: clock(sunset(r.date, get('green')) - sc.elapsed - 15 * 60) })}
            >
              <strong>Finish by sunset · about {clock(sunset(r.date, get('green')))}</strong>
              <p>
                Set departure to {clock(sunset(r.date, get('green')) - sc.elapsed - 15 * 60)} for 15 minutes of
                daylight at the green. Weather and local conditions can change the view.
              </p>
            </button>
          )}
          {sc.margin < 0 && (
            <p className="warn">
              This plan runs past your deadline. Shorten a visit or move an optional stop to another day.
            </p>
          )}
          <details className="pcDetails">
            <summary>
              {t('Before leaving')} · {get(r.from).name}
            </summary>
            {!registry[r.from] && (
              <Button label="View in 3D" onClick={() => a.patch({ context: r.from, scene: true })} />
            )}
            {inArea(locate(get(r.from)))
              .slice(0, 5)
              .map((p) => (
                <Row key={p.id} p={p} />
              ))}
            <DirectoryButton nearby={get(r.from)} which="stop">
              {t('Explore nearby')}
            </DirectoryButton>
          </details>
          <details className="pcDetails">
            <summary>
              {t('After arrival')} · {get(r.to).name}
            </summary>
            {!registry[r.to] && (
              <Button label="View in 3D" onClick={() => a.patch({ context: r.to, scene: true })} />
            )}
            {inArea(locate(get(r.to)))
              .slice(0, 6)
              .map((p) => (
                <Row key={p.id} p={p} />
              ))}
            <DirectoryButton nearby={get(r.to)} which="stop">
              {t('Explore nearby')}
            </DirectoryButton>
            <Button label="See all places" onClick={() => go(areaPage(locate(get(r.to))))} />
          </details>
          <Button
            kind="wide"
            icon={Compass}
            label="Local guide"
            onClick={() => go({ page: 'guide', id: locate(get(r.to)) })}
          />
          <details className="pcDetails">
            <summary>{t('Road data & access points')}</summary>
            {route.legs.map((l, i) => (
              <p key={i}>
                {ordered(r)[i].name} → {ordered(r)[i + 1].name} · {dist(l.meters)} · {duration(l.seconds)}. Road
                ends {l.b.gap} m from the marker. {l.steps ? 'Steps on this walk. ' : ''}
                {l.toll ? 'Toll road.' : ''}
              </p>
            ))}
            <p>
              Calculated {new Date(route.calculatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })} ·
              Sri Lanka. First approach {route.legs[0].a.gap} m from the marker.
            </p>
            <Button icon={RotateCcw} onClick={a.retry}>
              Refresh estimates
            </Button>
            <p>
              Check missing final access on foot. Stops include editable transfer allowances. The first and
              final markers are road approaches. No waiting or entry time is included there.
            </p>
          </details>
        </>
      )}
      <p className="sub">
        Local road estimates · © OpenStreetMap contributors · 23 Dec 2026. No live traffic. For planning only.
      </p>
    </>
  )
}
export function TripFields() {
  const { t: r, edit } = useAtlas(),
    { t } = useText()
  return (
    <>
      <label>
        {t('Trip name')}
        <input value={r.name} maxLength={80} onChange={(e) => edit({ name: e.target.value }, true)} />
      </label>
      <label>
        {t('Trip notes')}
        <textarea
          rows={3}
          placeholder="Write a note…"
          value={r.note}
          onChange={(e) => edit({ note: e.target.value }, true)}
        />
      </label>
    </>
  )
}
export function Trips() {
  const a = useAtlas(),
    { v, t: r, book, trips, sc, available, patch, go, begin, say, saveTrip, personal } = a,
    { t } = useText()
  const ref = useRef(),
    tab = v.tab || 'Bookmarks',
    draft = r.from || r.to || r.stops.length > 0
  function reorder(i, j) {
    if (j < 0 || j >= book.length) return
    const next = book.slice()
    next.splice(j, 0, ...next.splice(i, 1))
    a.setBook(next)
  }
  async function load(e) {
    try {
      const f = e.target.files[0]
      if (!f) return
      if (f.size > 1500000) throw Error('File too large')
      const n = importTrip(await f.text())
      saveTrip(n)
      patch({ tab: 'Saved trips' })
    } catch {
      say('Invalid trip file. Your plan is unchanged.')
    } finally {
      e.target.value = ''
    }
  }
  async function share() {
    try {
      const txt = textPlan(r, sc, false)
      if (navigator.share) await navigator.share({ title: r.name, text: txt })
      else {
        await navigator.clipboard.writeText(txt)
        say('Summary copied. Private notes omitted.')
      }
    } catch (err) {
      if (err.name !== 'AbortError') download(textPlan(r, sc, false), 'Pocket-Ceylon-summary.txt')
    }
  }
  return (
    <>
      <div className="sectionline">
        <h2>{t('My trip')}</h2>
        <button className="link" onClick={() => begin(fresh())}>
          <Plus size={16} />
          {t('New trip')}
        </button>
      </div>
      <p className="taskHint">
        {available
          ? t('Your saved routes, bookmarks and travel guides on this device.')
          : 'In memory only · Export before closing'}
      </p>
      {draft && (
        <button className="guideStrip" onClick={() => go('plan')}>
          <Route size={23} />
          <span>
            <strong>
              {t('Continue planning')} · {r.name}
            </strong>
            <small>
              {get(r.from)?.name || '…'} → {get(r.to)?.name || '…'}
            </small>
          </span>
          <ChevronRight size={17} />
        </button>
      )}
      {draft && v.tab !== 'Edit' && <PdfButton />}
      <Chips
        values={['Bookmarks', 'Saved trips', 'Edit']}
        value={tab}
        set={(tab) => {
          a.setIncludePrivate(false)
          patch({ tab })
        }}
        labels={{
          Bookmarks: t('Bookmarks') + ' ' + book.length,
          'Saved trips': t('Saved trips') + ' ' + trips.length,
        }}
      />
      {tab === 'Bookmarks' ? (
        <>
          {!book.length && (
            <>
              <p>Bookmark a place to see it here, then arrange your own tour.</p>
              <Button label="Destinations" onClick={() => go('browse')} />
            </>
          )}
          {!!book.length && <PdfButton bookmarks />}
          {book.map((id, i) => (
            <Row
              key={id}
              p={get(id)}
              action={
                <div className="bookmoves">
                  <button disabled={!i} aria-label="Move earlier" onClick={() => reorder(i, i - 1)}>
                    <ChevronUp />
                  </button>
                  <button
                    disabled={i === book.length - 1}
                    aria-label="Move later"
                    onClick={() => reorder(i, i + 1)}
                  >
                    <ChevronDown />
                  </button>
                  <Save p={get(id)} />
                </div>
              }
            />
          ))}
          {!!book.length && (
            <>
              <div className="pair">
                <Button
                  icon={Play}
                  label="Tour my trip"
                  onClick={() => personal(book.map((id) => (areas[id] ? registry[id][1] : id)))}
                />
                <Button
                  icon={Download}
                  onClick={() =>
                    download(
                      book
                        .map((id, i) =>
                          [i + 1 + '. ' + get(id).name, address(get(id)), source(get(id))].join('\n'),
                        )
                        .join('\n\n'),
                      'Pocket-Ceylon-My-Trip.txt',
                    )
                  }
                >
                  Notes
                </Button>
              </div>
              {book.length >= 2 && (
                <Button
                  kind="gold wide"
                  label="Plan a route"
                  onClick={() => begin(compose(book, 'My bookmarked places'))}
                />
              )}
            </>
          )}
        </>
      ) : tab === 'Saved trips' ? (
        <>
          {trips.map((tr) => (
            <div key={tr.uid} className="pcRow">
              <button className="rowmain" onClick={() => begin(tr)}>
                <span>
                  <strong>{tr.name}</strong>
                  <small>
                    {tr.date} · {tr.stops.length} stops
                  </small>
                </span>
              </button>
              <PdfButton saved={tr} />
              <button
                aria-label={'Remove ' + tr.name}
                onClick={() => {
                  if (!confirm('Remove this saved copy?')) return
                  const list = trips.filter((s) => s.uid !== tr.uid)
                  a.setTrips(list)
                  write('trips-v2', list)
                }}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          {!trips.length && <p>No saved journeys yet.</p>}
          <Button icon={Upload} label="Import trip JSON" onClick={() => ref.current.click()} />
          <input hidden type="file" accept=".json" ref={ref} onChange={load} />
        </>
      ) : (
        <>
          <TripFields />
          <Button kind="wide" icon={Route} label="Plan a route" onClick={() => go('plan')} />
          <Button kind="gold wide" label="Save trip" onClick={() => saveTrip()} />
          <label className="check">
            <input
              type="checkbox"
              checked={a.includePrivate}
              onChange={(e) => a.setIncludePrivate(e.target.checked)}
            />
            {t('Include notes and private pins')}
          </label>
          {draft && <PdfButton />}
          <div className="pair">
            <Button
              icon={Download}
              onClick={() => download(textPlan(r, sc, a.includePrivate), 'Pocket-Ceylon-My-Trip.txt')}
            >
              Text
            </Button>
            <Button
              icon={Download}
              onClick={() =>
                download(
                  JSON.stringify(
                    {
                      version: 2,
                      trip: sanitise(r, a.includePrivate, a.includePrivate),
                      schedule: textPlan(r, sc, a.includePrivate),
                    },
                    null,
                    2,
                  ),
                  'Pocket-Ceylon-Trip.json',
                  'application/json',
                )
              }
            >
              JSON
            </Button>
          </div>
          <div className="pair">
            <Button label="Print" icon={Printer} onClick={() => window.print()} />
            <Button icon={Share2} label="Share summary" onClick={share} />
          </div>
          <p className="sub">
            Private notes and pins are excluded unless you opt in. Review your trip name before sharing.
          </p>
        </>
      )}
      {draft && tab === 'Edit' && sc && (
        <>
          <Summary compact />
          <Directions r={r} i={0} />
        </>
      )}
    </>
  )
}
function Directions({ r, i }) {
  const { route } = useAtlas(),
    leg = route?.legs[i],
    pts = ordered(r),
    coord = (p) => coordinate(p).reverse().join(',')
  return (
    <a
      className="pcBtn wide"
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        const aPt = leg?.a || pts[i],
          bPt = leg?.b || pts[i + 1]
        const hasPrivate = Boolean(aPt?.custom || aPt?.streetRef || bPt?.custom || bPt?.streetRef)
        const msg = hasPrivate
          ? 'Privacy notice: This leg includes a private or dropped pin. Send both coordinates to Google Maps?'
          : 'Send both road points for this leg to Google Maps?'
        if (!confirm(msg)) e.preventDefault()
      }}
      href={
        'https://www.google.com/maps/dir/?api=1&origin=' +
        coord(leg?.a || pts[i]) +
        '&destination=' +
        coord(leg?.b || pts[i + 1]) +
        '&travelmode=' +
        (r.walk ? 'walking' : 'driving')
      }
    >
      Open directions · leg {i + 1}
      <ExternalLink size={14} />
    </a>
  )
}
export function Preview() {
  const {
      t: r,
      sc,
      progress,
      seek,
      running,
      play,
      speed,
      setSpeed,
      back,
      open,
      follow,
      setFollow,
      options,
      add,
      go,
    } = useAtlas(),
    { t } = useText()
  const ev = moment(sc, progress),
    e = ev.e,
    pts = ordered(r)
  const next = options?.fit?.find((v) => v.along >= ev.meters)
  const town = useMemo(
    () =>
      labels
        .filter((p) => p.town === 'town' || p.town === 'city')
        .sort((a, b) => travel(a, ev) - travel(b, ev))[0],
    [Math.floor(progress * 160), sc],
  )
  const jump = (x) => {
    seek(Math.max(0, Math.min(1, x / sc.elapsed)))
    play(false)
  }
  return (
    <>
      <span className="kicker">
        {t('Journey preview')} · {t(r.walk ? 'Walking' : 'Driving')}
      </span>
      <h2 className="placeH">
        {pts[0].name} → {pts.at(-1).name}
      </h2>
      <div className="sectionline">
        <b>
          {ev.clock} · {dist(ev.left)} left
        </b>
        <button className="link" onClick={() => setFollow(!follow)}>
          {t(follow ? 'Overview' : 'Follow me')}
        </button>
      </div>
      <input
        aria-label="Journey timeline"
        className="timeline"
        type="range"
        min="0"
        max="10000"
        value={Math.round(progress * 10000)}
        onChange={(e) => jump((e.target.value / 10000) * sc.elapsed)}
      />
      <div className="transport">
        {[
          [
            SkipBack,
            'Previous',
            () => jump(e.start < ev.at - 3 ? e.start : sc.events[Math.max(0, sc.events.indexOf(e) - 1)].start),
          ],
          [
            running ? Pause : Play,
            running ? 'Pause' : 'Play',
            () => {
              if (progress >= 1) seek(0)
              play(!running)
            },
          ],
          [SkipForward, 'Next', () => jump(e.end)],
          [FastForward, 'Skip to arrival', () => jump(sc.elapsed)],
          [
            RotateCcw,
            'Replay',
            () => {
              seek(0)
              play(true)
            },
          ],
        ].map(([Ic, k, fn]) => (
          <button key={k} aria-label={k} title={k} onClick={fn}>
            <Ic size={18} />
          </button>
        ))}
        <button onClick={() => setSpeed(speed === 4 ? 0.5 : speed * 2)}>{speed}×</button>
      </div>
      <p className="sub">
        {t('Journey simulation')} · {t('Arrival')} {clock(sc.end)}
      </p>
      <button
        className="walkCard previewCard"
        onClick={() => {
          if (e.p.town || e.p.custom || e.p.streetRef) {
            play(false)
            setFollow(true)
            return
          }
          open(e.p)
        }}
      >
        <span className="thumb">
          <Art p={e.p} />
        </span>
        <span>
          <small>
            {progress >= 1
              ? 'Arrival'
              : e.type === 'visit'
                ? 'Visiting'
                : e.type === 'night'
                  ? 'Overnight'
                  : 'Next'}{' '}
            · {town && 'Near ' + town.name}
          </small>
          <strong>{e.p.name}</strong>
        </span>
      </button>
      {next && (
        <div className="sectionline">
          <button className="link" onClick={() => open(next.p)}>
            {next.p.name} · +{duration(next.total)}
          </button>
          <button
            className="circleAdd"
            aria-label={'Add stop ' + next.p.name}
            onClick={() => add(next.id, next)}
          >
            <Plus size={17} />
          </button>
        </div>
      )}
      <h3>{t('My route')}</h3>
      {pts.map((p, i) => (
        <button
          key={i}
          className={'timeStop ' + (i === e.i + 1 ? 'active' : '')}
          onClick={() => jump(i === 0 ? 0 : sc.events.find((k) => k.type === 'leg' && k.i === i - 1).end)}
        >
          <i>{i === 0 ? 'A' : i === pts.length - 1 ? 'B' : i}</i>
          {p.name}
          <small>{clock(i === 0 ? sc.start : i === pts.length - 1 ? sc.end : sc.visits[i - 1].at)}</small>
        </button>
      ))}
      <Directions r={r} i={e.i} />
      <Button kind="wide" label="Edit route" onClick={() => go('plan')} />
      <p className="sub">Compressed time · map preview only. Estimated arrival {clock(sc.end)}.</p>
    </>
  )
}
