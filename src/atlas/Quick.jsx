import React, { useRef, useEffect, useState, useMemo, useLayoutEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Search,
  Clock,
  Compass,
  MapPinned,
  ChevronRight,
  X,
  Check,
  Car,
  Sparkles,
} from 'lucide-react'
import { useAtlas } from './state.js'
import { useText } from './i18n.js'
import { alternatives } from './quick.js'
import { find, get, picture, districtOf } from './catalog.js'
import { compose, ordered, schedule, duration, dist } from './plans.js'
import { calculate } from './service.js'
import { spotlights, islandFinds } from './discovery.js'
import { dayTrips } from './dayTrips.js'
import { Art, Save } from './UI.jsx'

function TripDetail({ item, close, back }) {
  const { t, name } = useText(),
    a = useAtlas()
  const [removed, omit] = useState([]),
    [confirm, ask] = useState(false)
  const [road, setRoad] = useState(null)
  const trip = useMemo(
    () =>
      compose(
        item.ids.filter((id) => !removed.includes(id)),
        item.title,
      ),
    [item, removed],
  )
  useEffect(() => {
    let live = true
    setRoad(null)
    calculate('route', { stops: ordered(trip), walk: false, avoid: false })
      .then((route) => {
        if (live) setRoad({ trip, sc: schedule(trip, route), route })
      })
      .catch((error) => live && setRoad({ trip, error: error.message }))
    return () => {
      live = false
    }
  }, [trip])
  const sc = road?.trip === trip && road.sc
  function start() {
    if (!sc) return
    if (!confirm && (a.t.from || a.t.to || a.t.stops.length)) return ask(true)
    close()
    a.begin(trip)
  }
  return (
    <div className="pcDetail">
      <div
        className="pcCover"
        style={{
          backgroundImage:
            'linear-gradient(0deg,#031f28ed,transparent 95%),url("' + picture(get(item.cover)) + '")',
        }}
      >
        <button className="roundQ" aria-label={t('Back')} onClick={back}>
          <ArrowLeft size={19} />
        </button>
        <h2>{t(item.title)}</h2>
        <strong>
          {name(get(trip.from))} → {name(get(trip.to))}
        </strong>
      </div>
      <div className="pcBreakdown" aria-live="polite">
        {sc ? (
          <>
            <span>
              <Car size={16} />
              {dist(sc.meters)}
            </span>
            <span>
              <Clock size={16} />
              {duration(sc.elapsed)} · {t('Total')}
            </span>
          </>
        ) : (
          road?.error || t('Calculating route…')
        )}
      </div>
      <div className="pcTripVisits">
        {item.ids.slice(1, -1).map((id) => {
          const p = get(id),
            included = !removed.includes(id)
          const i = trip.stops.findIndex((s) => s.id === id)
          const gap = sc && included && road.route.legs[i].b.gap
          return (
            <button
              key={id}
              aria-pressed={included}
              onClick={() => {
                ask(false)
                omit(included ? [...removed, id] : removed.filter((k) => k !== id))
              }}
            >
              <span className="thumb">
                <Art p={p} />
              </span>
              <span>
                {name(p)}
                <small>
                  {t(p.kind)} · {p.visit} min {gap >= 100 ? ' · ' + t('Road gap') + ' ' + dist(gap) : ''}
                </small>
              </span>
              <i>{included && <Check size={16} />}</i>
            </button>
          )
        })}
      </div>
      <p>
        {t(
          'Tap stops to include or skip. Times include driving, visits and estimated transfers. Check entrances and opening hours.',
        )}
      </p>
      <div className="pcApply">
        {confirm && <p role="status">{t('Replace the current draft? Saved trips stay on this device.')}</p>}
        <div>
          {confirm && (
            <button type="button" className="pc-btn-ghost" onClick={() => ask(false)}>
              {t('Cancel')}
            </button>
          )}
          <button type="button" className="pcGold" disabled={!sc} onClick={start}>
            {t(confirm ? 'Replace draft' : 'Open in planner')}
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Quick({ initial, close }) {
  const { t, name } = useText(),
    a = useAtlas()
  const el = useRef(),
    input = useRef(),
    body = useRef()
  const lastPosition = useRef(0)
  const [term, query] = useState(''),
    [tab, select] = useState(initial),
    [item, inspect] = useState(null)
  const [cursor, move] = useState(-1)
  const q = term.trim()
  const results = useMemo(() => {
    if (tab === 'saved') return a.book.map(get).filter(Boolean)
    if (tab === 'trips') return []
    return q ? find(q, false, 9) : spotlights.slice(0, 6)
  }, [q, tab, a.book])
  const rows = results.length || tab !== 'search' ? results : alternatives(q)
  useLayoutEffect(() => {
    const node = el.current
    node.showModal()
    return () => node.close()
  }, [])
  useEffect(() => {
    if (tab === 'search') input.current?.focus()
    if (body.current) body.current.scrollTop = tab === 'trips' && !item ? lastPosition.current : 0
    move(-1)
  }, [tab, item])
  useEffect(() => {
    if (cursor >= 0) el.current?.querySelector('[data-cursor="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [cursor])
  function browse(obj) {
    close()
    a.go({ page: 'browse', scene: false, ...obj })
  }
  function open(p) {
    if (p) {
      close()
      a.open(p)
    }
  }
  function keys(e) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && (results.length || cursor >= 0)) {
      e.preventDefault()
      open(rows[Math.max(0, cursor)])
    }
    if (rows.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      move(
        cursor < 0
          ? e.key === 'ArrowDown'
            ? 0
            : rows.length - 1
          : (cursor + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length,
      )
    }
  }
  return (
    <dialog
      ref={el}
      className="pcQuick"
      aria-label={t('Explore Sri Lanka')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === el.current) close()
      }}
    >
      <div className="pcInside">
        <button className="roundQ qClose" aria-label={t('Close')} onClick={close}>
          <X size={19} />
        </button>
        {!item && (
          <div className="pcTabs">
            {[
              ['search', 'Search', Search],
              ['trips', 'Day trips', MapPinned],
              ['saved', 'Saved', Bookmark],
            ].map(([k, label, Icon]) => (
              <button key={k} aria-pressed={tab === k} onClick={() => select(k)}>
                <Icon size={16} />
                {t(label)}
              </button>
            ))}
          </div>
        )}
        {!item && tab === 'search' && (
          <div className="qField">
            <Search size={20} />
            <input
              ref={input}
              value={term}
              type="search"
              onKeyDown={keys}
              aria-label={t('Search')}
              placeholder={t('Find a town, beach or landmark')}
              onChange={(e) => {
                query(e.target.value)
                move(-1)
                body.current.scrollTop = 0
              }}
            />
          </div>
        )}
        <div className="qBody" ref={body}>
          {item ? (
            <TripDetail item={item} close={close} back={() => inspect(null)} />
          ) : tab === 'trips' ? (
            <>
              <div className="qHeading">
                <h2>{t('Day trips')}</h2>
                <span>
                  {dayTrips.length} {t('routes')}
                </span>
              </div>
              <div className="qGrid">
                {dayTrips.map((it) => (
                  <button
                    key={it.title}
                    onClick={() => {
                      lastPosition.current = body.current.scrollTop
                      inspect(it)
                    }}
                    style={{
                      backgroundImage:
                        'linear-gradient(0deg,#021e26fa, #00213588 47%,#00141c0d 92%),url("' +
                        picture(get(it.cover)) +
                        '")',
                    }}
                  >
                    <span>
                      {it.ids.length - 2} {t('stops')}
                    </span>
                    <b>{t(it.title)}</b>
                    <small>
                      {name(get(it.ids[0]))} → {name(get(it.ids.at(-1)))}
                    </small>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              {tab === 'search' && !q && (
                <>
                  <div className="qRibbon">
                    <button onClick={() => browse({ collection: 'Island finds' })}>
                      <Sparkles size={17} /> {t('Island finds')} · {islandFinds.length}
                      <ChevronRight size={16} />
                    </button>
                    <button onClick={() => browse({})}>
                      <Compass size={17} />
                      {t('Destinations')}
                    </button>
                  </div>
                  <div className="qPills">
                    {['Beach', 'Waterfall', 'Viewpoint', 'Museum', 'Fort'].map((k) => (
                      <button key={k} onClick={() => browse({ featureType: k })}>
                        {t(k)}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="qHeading">
                <b aria-live="polite">
                  {t(
                    tab === 'saved'
                      ? 'Saved'
                      : !q
                        ? 'Island highlights'
                        : results.length
                          ? 'Search results'
                          : rows.length
                            ? 'Did you mean?'
                            : 'No matches',
                  )}
                </b>
                {tab === 'search' && results.length > 0 && (
                  <button onClick={() => browse(q ? { q } : { collection: 'Highlights' })}>
                    {t('Show on map')} <ArrowRight size={15} />
                  </button>
                )}
              </div>
              {!rows.length && (
                <div className="qEmpty">
                  {t(
                    tab === 'saved'
                      ? 'Use the bookmark on any place to find it here.'
                      : 'Try a shorter name or search by district.',
                  )}
                  <button onClick={() => browse({})}>{t('Destinations')} →</button>
                </div>
              )}
              {rows.map((p, i) => (
                <div className="qRow" key={p.id} data-cursor={cursor === i}>
                  <button onClick={() => open(p)}>
                    <span className="thumb">
                      <Art p={p} />
                    </span>
                    <span>
                      {name(p)}
                      <small>
                        {p.kind
                          ? [districtOf(p), t(p.kind), p.visit + ' min'].join(' · ')
                          : p.pr + ' · ' + p.count + ' ' + t('places')}
                      </small>
                    </span>
                  </button>
                  <Save p={p} />
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
