import React, { useLayoutEffect, useMemo, useRef, useState, lazy, Suspense } from 'react'
import {
  ChevronLeft,
  X,
  Map as MapIcon,
  Orbit,
  Route,
  ArrowRight,
  Car,
  Footprints,
  Compass,
  Mountain,
  Box,
} from 'lucide-react'
import { get, all, areas, inArea, near, validPoint, point, sights } from './catalog.js'
import { useAtlas } from './state.js'
import { useText } from './i18n.js'
import { highlights } from './highlights.js'
import { scenes } from './studios.js'
import { Discovery, RouteCard, highlightsFor, useProposal } from './Journey.jsx'
import { results, Browse, Area, Place, Guide, areaList, Art, Button, Row } from './UI.jsx'
import { Planner, Trips, Preview } from './Planner.jsx'
import { moment, ordered, dist, textPlan } from './plans.js'
import MapPlaces from './MapPlaces.jsx'
import Scene, { modeled } from './Scene.jsx'
import { naturalModels } from './nature.js'
const NatureStage = lazy(() => import('./NatureStage.jsx'))
const Relief = lazy(() => import('./Relief.jsx'))
const MapView = lazy(() => import('./MapView.jsx'))
export default function Desk() {
  const a = useAtlas(),
    {
      t: trip,
      sc,
      route,
      v,
      patch,
      go,
      back,
      open,
      sheet,
      setSheet,
      progress,
      options,
      mode,
      motion,
      view,
      memory,
      say,
      dropping,
      drop,
      endpoint,
      add,
    } = a,
    { t, name } = useText()
  const [bubble, setBubble] = useState(null),
    sightIndex = useRef(),
    scroll = useRef(),
    handle = useRef()
  useLayoutEffect(() => setBubble(null), [trip.uid, trip.from, trip.to, v.page, v.discovery])
  const p = get(v.id),
    ar = v.page === 'place' ? areas[p.area] : areas[v.id],
    isArea = v.page === 'area',
    isPlace = v.page === 'place',
    planning = ['plan', 'trip', 'preview'].includes(v.page),
    preview = v.page === 'preview' && sc
  const ev = preview ? moment(sc, progress) : null
  const island = v.page === 'browse',
    featured = highlightsFor(options)
  const q = v.discovery && sc && options.all.find((x) => x.id === v.discovery)
  const list = q && !featured.includes(q) ? options.all : featured
  const proposal = useProposal(q)
  const arrival = preview && (ev.e.type === 'visit' || progress >= 1) && ev.e.p
  const context = v.context ? get(v.context) : null
  const overview = !!q && (v.overview || (v.fly && motion))
  const onRoadScreen = !context && !dropping && (v.page === 'plan' || (preview && !arrival))
  const atlas = onRoadScreen && (!q || overview)
  const modelId = island
    ? 'island'
    : context
      ? context.id
      : q
        ? overview
          ? 'road'
          : q.id
        : arrival
          ? arrival.id
          : preview
            ? 'road'
            : isPlace && !scenes[ar.id]?.[p.id]
              ? p.id
              : ar?.id
  const can3 = atlas || island || isArea || isPlace || q || context || !!preview
  const scene = can3 && (preview && !arrival && !context ? !!v.terrain : v.scene !== false)
  const filtered =
    island &&
    !!(
      v.q ||
      v.d ||
      v.pr ||
      v.duration ||
      v.access ||
      v.collection ||
      v.featureType ||
      (v.kind && v.kind !== 'All')
    )
  const naturePlace = isPlace ? p : q && !overview && v.page === 'plan' ? q.p : null
  const study =
    filtered ||
    (island && v.noGl && v.scene !== false) ||
    (naturePlace && scene && naturalModels(naturePlace).length > 0)
  const proposed = proposal?.res
  const shown = proposed || route
  const path = useMemo(() => shown?.legs.flatMap((l) => l.points), [shown])
  let selected = isPlace ? p.id : v.selected,
    markers = [],
    focus = [],
    focusKey = v.page + v.id,
    detail = false
  if (planning) {
    const pts = ordered(proposed ? proposal.next : trip).filter(Boolean)
    if (route) {
      markers = pts.map((p, i) => ({
        ...p,
        ...(i ? shown.legs[i - 1].b : shown.legs[0].a),
        num: i === 0 ? 'A' : i === pts.length - 1 ? 'B' : String(i),
      }))
      if (options && !preview && !q)
        markers.push(
          ...[...new Set([...featured, ...options.fit, ...options.more.slice(0, 3)])].map((r) => ({
            ...r.p,
            light: true,
          })),
        )
      if (q && !proposed) markers.push({ ...q.p, light: true })
      focus = path
      focusKey +=
        pts.map((p) => p.id).join(',') +
        ':' +
        shown.legs.map((l) => l.meters).join(',') +
        '-' +
        !!featured.length +
        '-' +
        (v.tab || 'Overview')
    } else {
      markers = pts.length ? pts : a.book.length && v.page === 'trip' ? a.book.map(get) : all
      focus = markers
      focusKey += pts.map((p) => p.id).join(',')
      if (v.page === 'plan') {
        if (pts.length) {
          markers = [
            ...pts.map((p, i) => ({
              ...p,
              num: p.id === trip.from ? 'A' : p.id === trip.to ? 'B' : String(i + (trip.from ? 0 : 1)),
            })),
            ...all.filter((m) => !pts.some((p) => p.id === m.id)),
          ]
        } else markers = all
      }
    }
    selected =
      q?.id ||
      bubble?.id ||
      v.pick ||
      (v.page === 'plan' && (featured.find((q) => q.p.photo && highlights[q.id]) || featured[0])?.id)
  } else if (isPlace) {
    markers = [p, ...near(p, 7)]
    focus = [p, ...(p.shape?.flat() || [])]
    detail = true
  } else if (isArea || v.page === 'guide') {
    markers = isArea ? areaList(v) : inArea(v.id)
    if (!markers.length && !v.q) markers = [ar]
    focus = markers.filter((p) => p.km < 4 || v.zone === 'Excursions')
    if (!focus.length) focus = markers.length ? markers : [ar]
    focusKey += v.zone + v.q
    detail = v.zone === 'Pettah'
  } else {
    markers = results(v)
    if (
      !study &&
      v.d &&
      !v.featureType &&
      !v.collection &&
      !v.q &&
      !v.duration &&
      !v.access &&
      (!v.kind || v.kind === 'All')
    )
      markers = [...markers, ...sights.filter((p) => areas[p.area].d === v.d)]
    focus = markers
    focusKey += [v.pr, v.d, v.q, v.kind, v.featureType, v.collection, v.duration, v.access].join('/')
  }
  const onMap = (p) => {
    if (preview) a.play(false)
    if (isArea && (p.area === ar.id || p.also === ar.id)) {
      if (v.selected === p.id) open(p)
      else {
        patch({ selected: p.id, fromScene: false, swiped: false })
        setBubble(p)
      }
    } else if (planning) {
      const original = get(p.id) || p
      setBubble(original)
    } else open(p)
  }
  const onDrop = (x, y) => {
    const pt = point(x, y)
    if (!validPoint(pt)) return say('Choose a point within Sri Lanka.')
    if (dropping === 'stop') add(pt.id)
    else endpoint(dropping, pt)
    drop('')
  }
  function changeScene() {
    if (preview && !arrival && !context) patch({ terrain: !scene })
    else patch({ scene: !scene, fly: false, ...(q && scene ? { overview: true } : {}) })
    setBubble(null)
  }
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = memory.scroll || 0
  }, [])
  // Suggestions arrive separately from the road calculation. Their timing and
  // the current panel affect the space available, not which journey this is.
  const cameraKey =
    v.page === 'plan'
      ? JSON.stringify([trip.uid, trip.from, trip.to, trip.stops.map((s) => s.id), v.discovery, v.routeFit])
      : focusKey
  const previousMap = view.current.map || memory.map
  const savedBoard = view.current.relief || memory.relief
  const previousBoard = savedBoard?.identity === cameraKey ? savedBoard : null
  const [gpsFix, setGpsFix] = useState(null)
  const [gpsBusy, setGpsBusy] = useState(false)
  function requestNearMe() {
    if (!navigator?.geolocation) {
      say('Geolocation is unavailable on this browser.')
      return
    }
    setGpsBusy(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsBusy(false)
        const lat = pos.coords.latitude,
          lon = pos.coords.longitude
        if (lat < 5.7 || lat > 10.1 || lon < 79.4 || lon > 82.1) {
          say('Your location appears outside Sri Lanka.')
          return
        }
        // Ephemeral in-memory fix only (never persisted to localStorage)
        setGpsFix({
          x: Math.round(lon * 100000),
          y: Math.round(lat * 100000),
          accuracy: Math.round(pos.coords.accuracy || 50),
        })
        say('Showing your current location on map (not saved).')
      },
      () => {
        setGpsBusy(false)
        say('Location permission denied or timed out.')
      },
      { enableHighAccuracy: false, maximumAge: 30000, timeout: 8000 },
    )
  }
  const mapProps = {
    planKey:
      v.page === 'plan' && trip.from && trip.to
        ? JSON.stringify([trip.uid, trip.from, trip.to, v.routeFit])
        : null,
    sightIndex,
    exploreZoom:
      !dropping &&
      !preview &&
      (v.page === 'plan' ||
        isArea ||
        isPlace ||
        (island &&
          !v.q &&
          !v.d &&
          !v.pr &&
          !v.duration &&
          !v.collection &&
          !v.featureType &&
          !v.access &&
          (!v.kind || v.kind === 'All'))),
    planner: v.page === 'plan',
    markers,
    focus,
    focusKey,
    route: planning ? shown : null,
    comparison: proposed ? route : null,
    card: v.page === 'plan' && !v.discovery && featured.length > 0 && (v.tab || 'Overview') === 'Overview',
    walk: trip.walk,
    selected,
    boundaries: !route && !isArea && !isPlace && v.page !== 'guide' && markers.length > 40,
    district: v.page === 'browse' ? v.d : null,
    onDistrict: v.page === 'browse' ? (d) => patch({ d, pr: '' }) : undefined,
    fix: gpsFix,
    dark: mode === 2,
    detail,
    onPick: onMap,
    onDrop,
    dropping,
    preview: !!preview,
    position: ev,
    follow: a.follow,
    initialView: previousMap?.key === cameraKey ? previousMap.v : null,
    onView: (camera, edited) => {
      view.current.map = { key: cameraKey, v: edited || v.page !== 'plan' ? { ...camera } : null }
    },
  }
  function displayMode(preset) {
    setBubble(null)
    if (preview) {
      patch({ terrain: preset === 'relief' })
      return
    }
    patch({ scene: preset !== 'map', overview: !!q && preset !== 'place', fly: false })
  }
  const showBoard = scene && atlas
  const localCentre =
    scene && !showBoard && !island && !preview ? context || q?.p || (isPlace ? p : ar) : null
  const boardSites = preview ? [] : q ? [q.p] : featured.map((x) => x.p)
  function onRaisedPin(item) {
    if (preview) a.play(false)
    const place = item.p
    if (item.extra) {
      setBubble(place)
      return
    }
    if (q && q.id === item.id) {
      displayMode('place')
      return
    }
    if (item.idea && !preview) {
      patch({ pick: item.id })
      go({ page: 'plan', discovery: item.id, overview: true, scene: true })
      return
    }
    if (!route) {
      setBubble(place)
      return
    }
    if (place.town || place.custom || place.streetRef) patch({ context: place.id, scene: true })
    else open(place)
  }
  return (
    <div
      className={
        'desk ' +
        (v.page === 'plan' ? 'plan41 ' : '') +
        (showBoard ? 'raised ' : '') +
        (q ? 'discovering ' : '') +
        (scene ? 'scenery ' : '') +
        'sheet' +
        sheet +
        (preview ? ' playingRoute' : '')
      }
    >
      <div className="worldpane">
        <Suspense fallback={<div className="waitmap">Getting the map ready…</div>}>
          {study ? (
            <NatureStage key={island ? 'browse' : naturePlace.id} list={markers} single={naturePlace} />
          ) : showBoard ? (
            <Relief
              key={v.page + trip.uid + (v.routeFit || 0)}
              planner={v.page === 'plan'}
              route={shown}
              comparison={proposed ? route : undefined}
              waypoints={ordered(proposed ? proposal.next : trip)}
              proposals={boardSites}
              selected={
                preview
                  ? null
                  : q?.id ||
                    v.pick ||
                    (featured.find((x) => x.p.photo && highlights[x.id]) || featured[0])?.id
              }
              bubble={bubble?.id}
              sightIndex={sightIndex}
              card={mapProps.card}
              mode={mode}
              motion={motion}
              choose={onRaisedPin}
              position={preview ? ev : null}
              follow={preview && a.follow}
              initialView={previousBoard?.camera}
              initialFrame={previousBoard?.frame}
              onView={(camera, frame) => {
                view.current.relief = { identity: cameraKey, camera, frame }
              }}
              failed={() => {
                displayMode('map')
                say(t('3D unavailable. Try again from the map.'))
              }}
            />
          ) : scene ? (
            <>
              <Scene
                key={v.page + '/' + modelId}
                planner={v.page === 'plan'}
                city={modelId}
                sightIndex={sightIndex}
                route={overview || (preview && !arrival && !context) ? route : undefined}
                choices={
                  preview ? trip.stops.map((s) => get(s.id)).filter((p) => p.kind) : featured.map((x) => x.p)
                }
                position={preview && !arrival ? ev : null}
                follow={preview && a.follow}
                context={context || (arrival && !modeled(arrival.id) ? arrival : null)}
                selected={
                  overview && !v.fly
                    ? undefined
                    : isPlace && modelId === p.id
                      ? undefined
                      : q && !overview
                        ? undefined
                        : selected
                }
                mode={mode}
                motion={motion}
                choose={(q) => {
                  if (!q) return
                  if (overview && options.all.some((x) => x.id === q.id)) {
                    patch({ overview: false, fly: false, discovery: q.id, dwell: undefined })
                    return
                  }
                  if (island) {
                    open(q)
                    return
                  }
                  if (context) return
                  if (preview) {
                    a.play(false)
                    if (!modeled(q.id)) return
                  }
                  if (q.id === 'pettah' && isArea) {
                    patch({ zone: 'Pettah', selected: 'pettah', q: '', fromScene: true })
                    return
                  }
                  open(q)
                }}
                failed={() => {
                  if (island) {
                    patch({ noGl: true, scene: true })
                    return
                  }
                  patch({ scene: false, terrain: false })
                  say(t('3D unavailable. Try again from the map.'))
                }}
                initialView={memory.modelId === modelId ? memory.scene : null}
                onView={(c) => {
                  view.current.modelId = modelId
                  view.current.scene = c
                }}
              />
              {!island && !preview && (
                <div className="insetMap">
                  <button onClick={changeScene} aria-label={proposed ? 'Proposed route' : 'Open local map'}>
                    {!document.documentElement.classList.contains('tier-lite') && (
                      <MapView {...mapProps} mini initialView={null} onView={undefined} />
                    )}
                    <span className={proposed ? 'insetCaption' : ''}>
                      <MapIcon size={14} />
                      {t(proposed ? 'Proposed route' : 'Map')}
                    </span>
                  </button>
                  <small>© OpenStreetMap</small>
                </div>
              )}
            </>
          ) : (
            <MapView key={v.page + trip.uid + (v.routeFit || 0)} {...mapProps} />
          )}
        </Suspense>
        {!study &&
          !preview &&
          !dropping &&
          (showBoard || (scene && island) || localCentre || (!scene && mapProps.exploreZoom)) && (
            <MapPlaces
              key={localCentre?.id || (showBoard ? 'relief' : scene ? 'island' : 'map')}
              ref={sightIndex}
              centre={localCentre}
              choose={planning ? onMap : open}
            />
          )}
        {!study && !scene && !planning && markers.length > 40 && (
          <small className="clusterLabel">{t('Numbers show grouped places')}</small>
        )}
        {onRoadScreen && (
          <div className="atlasSwitch" role="group" aria-label={t('Choose view')}>
            <button
              aria-pressed={!!showBoard}
              onClick={() => displayMode('relief')}
              aria-label={t('3D route')}
            >
              <Mountain size={17} />
              <span>{t('3D route')}</span>
            </button>
            <button aria-pressed={!scene} onClick={() => displayMode('map')} aria-label={t('Road map')}>
              <MapIcon size={16} />
              <span>{t('Road map')}</span>
            </button>
            {!scene && (
              <button
                type="button"
                aria-pressed={!!gpsFix}
                disabled={gpsBusy}
                onClick={requestNearMe}
                aria-label="Near me (opt-in GPS)"
                title="Show your current location on the map (ephemeral, never saved)"
              >
                <Compass size={16} />
                <span>{gpsBusy ? 'Locating…' : gpsFix ? 'Near me ●' : 'Near me'}</span>
              </button>
            )}
            {q && (
              <button
                aria-pressed={!!(scene && !overview)}
                onClick={() => displayMode('place')}
                aria-label={t('Place model')}
              >
                <Box size={16} />
                <span>{t('Place model')}</span>
              </button>
            )}
          </div>
        )}
        {q && !scene && (
          <button className="miniatureAction" onClick={() => displayMode('place')}>
            <span className="thumb">
              <Art p={q.p} />
            </span>
            <span>
              <small>
                <Orbit size={15} />
                {t('View in 3D')}
              </small>
              <b>{name(q.p)}</b>
            </span>
          </button>
        )}
        {showBoard && !preview && route && (
          <div className="routeLegend">
            <span>
              <i />
              {t(proposed ? 'Proposed route' : 'My route')}
            </span>
            {proposed && (
              <span>
                <i className="oldLine" />
                {t('Original')}
              </span>
            )}
          </div>
        )}
        {!study && can3 && !onRoadScreen && (
          <button className="switchLayer" onClick={changeScene}>
            {scene ? <MapIcon size={17} /> : <Orbit size={17} />}
            {t(scene ? 'Road map' : 'Explore in 3D')}
          </button>
        )}
        {context && (
          <button className="contextClose" onClick={() => patch({ context: null, scene: true })}>
            {t('Back to route')}
          </button>
        )}
        {v.page === 'plan' &&
          sc &&
          !q &&
          !v.discovery &&
          !context &&
          !bubble &&
          !dropping &&
          (v.tab || 'Overview') === 'Overview' && <RouteCard list={featured} />}
        {planning && (sc || a.busy) && !preview && !q && !context && (
          <div className="floatRoute">
            <span>{trip.walk ? <Footprints size={18} /> : <Car size={18} />}</span>
            <b>{name(get(trip.from))}</b> <ArrowRight size={15} />
            <b>{name(get(trip.to))}</b>
          </div>
        )}
        {preview && (
          <>
            <div className="floatRoute">
              <span>
                <Compass size={18} />
              </span>
              <b>{ev.clock}</b> · {dist(ev.left)} left
            </div>
            {!scene &&
              (ev.e.type === 'visit' || progress >= 1) &&
              !bubble &&
              !ev.e.p.streetRef &&
              !ev.e.p.custom &&
              !ev.e.p.town && (
                <button className="arrivalArt" onClick={() => open(ev.e.p)}>
                  <Art p={ev.e.p} large />
                  <b>
                    {progress >= 1 ? 'Arrived' : 'Visiting'} · {ev.e.p.name}
                  </b>
                </button>
              )}
            {(a.follow || scene || progress > 0) && (
              <div className="insetMap overviewMini">
                <MapView {...mapProps} mini follow={false} onView={undefined} />
              </div>
            )}
          </>
        )}
        {dropping && (
          <button className="dropBanner" onClick={() => drop('')}>
            Tap the map to set {dropping} · Cancel
          </button>
        )}
        {bubble && !dropping && (
          <div className="bubble">
            <button className="closeX" aria-label="Dismiss place" onClick={() => setBubble(null)}>
              <X size={17} />
            </button>
            <Row
              p={bubble}
              onClick={() => {
                if (bubble.custom || bubble.town || bubble.streetRef) {
                  patch({ context: bubble.id, scene: true })
                  setBubble(null)
                  return
                }
                open(bubble)
              }}
              action={<ChevronLeft size={15} />}
            />
            {planning && !bubble.custom && !bubble.streetRef && !bubble.town && (
              <Button kind="wide" icon={Orbit} label="View in 3D" onClick={() => open(bubble)} />
            )}
            {planning && (
              <div className="pair">
                {!trip.from || !trip.to ? (
                  <>
                    <Button
                      label="Start here"
                      onClick={() => {
                        endpoint('from', bubble)
                        setBubble(null)
                      }}
                    />
                    <Button
                      label="Go here"
                      onClick={() => {
                        endpoint('to', bubble)
                        setBubble(null)
                      }}
                    />
                  </>
                ) : (
                  <Button
                    kind="gold"
                    disabled={
                      a.staging || [trip.from, trip.to, ...trip.stops.map((s) => s.id)].includes(bubble.id)
                    }
                    label={
                      [trip.from, trip.to, ...trip.stops.map((s) => s.id)].includes(bubble.id)
                        ? 'On your route'
                        : 'Add stop'
                    }
                    onClick={() => {
                      add(
                        bubble.id,
                        a.routeState.list?.find((r) => r.id === bubble.id),
                      )
                      setBubble(null)
                    }}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <section className="sidebar">
        <div className="deskTop">
          <button onClick={back}>
            <ChevronLeft size={17} />
            {t(v.discovery ? 'Back to route' : 'Back')}
          </button>
          <button
            className="handle"
            aria-label="Change panel size"
            onClick={(e) => {
              if (!e.detail || handle.current !== null) setSheet((sheet + 1) % 3)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault()
                setSheet(Math.max(0, Math.min(2, sheet + (e.key === 'ArrowUp' ? 1 : -1))))
              }
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              handle.current = e.clientY
            }}
            onPointerUp={(e) => {
              if (Math.abs(handle.current - e.clientY) > 25) {
                setSheet(Math.max(0, Math.min(2, sheet + (handle.current > e.clientY ? 1 : -1))))
                handle.current = null
              }
            }}
          >
            <i />
          </button>
          {planning ? (
            <button className="topLink" onClick={() => (v.page === 'trip' ? go('plan') : go('trip'))}>
              {v.page === 'trip' ? t('Plan a route') : t('My trip')}
            </button>
          ) : trip.from && trip.to ? (
            <button className="topLink" onClick={() => go('plan')}>
              <Route size={16} />
              {t('My route')}
            </button>
          ) : null}
          <button aria-label="Close panel" className="closeX" onClick={() => go('island')}>
            <X size={19} />
          </button>
        </div>
        <div className="body-scroll" ref={scroll}>
          {v.page === 'browse' ? (
            <Browse />
          ) : isArea ? (
            <Area />
          ) : isPlace ? (
            <Place />
          ) : v.page === 'guide' ? (
            <Guide />
          ) : v.page === 'trip' ? (
            <Trips />
          ) : v.discovery ? (
            <Discovery q={q} list={list} proposal={proposal} />
          ) : preview ? (
            <Preview />
          ) : (
            <Planner key={trip.uid} />
          )}
        </div>
      </section>
      {v.page === 'trip' && <pre className="print">{textPlan(trip, sc, a.includePrivate)}</pre>}
    </div>
  )
}
