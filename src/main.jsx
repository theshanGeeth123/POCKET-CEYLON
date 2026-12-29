import React, { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Sun,
  Sunset,
  MoonStar,
  Bookmark,
  Play,
  Pause,
  Compass,
  Plus,
  Minus,
  LocateFixed,
  Expand,
  Shrink,
  MapPin,
  MapPinOff,
  Mouse,
  Search,
  MapPinned,
  Rotate3d,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Menu,
  Move,
  Route,
  CircleHelp,
} from 'lucide-react'
import { Volume2, VolumeX, RotateCcw, Headphones, Cpu, User, FileText, Sparkles, Clock, Navigation } from 'lucide-react'
import { narration, districts } from './narration.js'
import { places, indexed, art, guide, media } from './places.js'
import {
  detectHardwareTier,
  getSavedPerfMode,
  setSavedPerfMode,
  resolveEffectiveTier,
  applyTierAttributes,
} from './perf/tier.js'
import LiteIslandMap from './components/LiteIslandMap.jsx'
import AccountModal from './components/AccountModal.jsx'
import ProPassModal from './components/ProPassModal.jsx'
import CookieBanner from './components/CookieBanner.jsx'
import { IslandSkeleton, PanelSkeleton } from './components/AppSkeleton.jsx'
import { fetchServerSession } from './auth/serverAuthAdapter.js'
import './app.css'
import './styles/tokens.css'

if (
  import.meta.env.PROD &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  location.protocol === 'https:'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

const read = (k, def) => {
  try {
    return JSON.parse(localStorage.getItem('pc-' + k) ?? 'null') ?? def
  } catch {
    return def
  }
}
const times = ['Morning', 'Evening', 'Night']

function getSriLankaTime() {
  try {
    const now = new Date()
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: 'numeric', hour12: false }).format(now),
    )
    const clock = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Colombo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now)
    const mood = hour >= 5 && hour < 16 ? 0 : hour >= 16 && hour < 19 ? 1 : 2
    return { mood, clock, label: times[mood] }
  } catch {
    return { mood: 0, clock: '', label: 'Morning' }
  }
}

function Brand({ onClick }) {
  return (
    <button className="brand pc-brand-clean" onClick={onClick} aria-label="Pocket Ceylon home">
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="14" stroke="#ffcf6a" strokeWidth="1.75" strokeOpacity="0.85" />
        <polygon points="16,5 19,16 16,13.5 13,16" fill="#ffcf6a" />
        <polygon points="16,27 13,16 16,18.5 19,16" fill="#9de0d6" fillOpacity="0.85" />
        <circle cx="16" cy="16" r="2.2" fill="#042833" stroke="#ffcf6a" strokeWidth="1.2" />
      </svg>
      <span>Pocket Ceylon</span>
    </button>
  )
}
function IconButton({ name, children, extra = '', ...props }) {
  return (
    <button aria-label={name} title={name} className={'icon ' + extra} {...props}>
      {children}
    </button>
  )
}
function Times({ mood, setMood }) {
  return (
    <div role="group" aria-label="Sri Lanka time of day" className="times glass">
      {[Sun, Sunset, MoonStar].map((Icon, i) => (
        <IconButton
          extra="time"
          key={times[i]}
          name={times[i]}
          aria-pressed={mood === i}
          onClick={() => setMood(i)}
        >
          <Icon size={18} />
        </IconButton>
      ))}
    </div>
  )
}
function Rose({ click }) {
  return (
    <button
      type="button"
      className="rose"
      onClick={click}
      aria-label="Reset island orientation"
      title="Reset island orientation"
    >
      <svg width="82" height="82" viewBox="-50 -50 100 100" fill="none" aria-hidden="true">
        <circle r="32" stroke="currentColor" strokeOpacity=".44" />
        <circle r="28" stroke="currentColor" strokeOpacity=".53" strokeDasharray="1 3.4" />
        <g className="needle">
          <text x="0" y="-36" textAnchor="middle" fill="#fff7d9" fontSize="13" fontWeight="700">
            N
          </text>
          {[0, 90, 180, 270].map((deg) => (
            <g transform={'rotate(' + deg + ')'} key={deg}>
              <path d="M0 -30L6 0H0Z" fill={deg === 0 ? '#ffc342' : '#d8eae5'} />
              <path d="M0 -30L-6 0H0Z" fill={deg === 0 ? '#fff1b5' : '#83b9bb'} />
            </g>
          ))}
          <circle r="4" fill="#003d4c" stroke="#ffe5a6" strokeWidth="1.8" />
        </g>
      </svg>
    </button>
  )
}
function BookmarkBtn({ place, picked, onToggle, compact = false }) {
  const label = picked ? 'Saved to trip' : 'Add to trip'
  return (
    <button
      className={compact ? 'save-button icon' : 'add-trip action'}
      aria-label={(picked ? 'Remove ' : 'Save ') + place.name + (picked ? ' from trip' : ' to trip')}
      aria-pressed={picked}
      title={label}
      onClick={() => onToggle(place.id)}
    >
      <Bookmark size={18} fill={picked ? 'currentColor' : 'none'} />
      {!compact && label}
    </button>
  )
}
function Story({
  place,
  picked,
  toggle,
  dismiss,
  go,
  previous,
  playing,
  setPlay,
  tour,
  tourKey,
  muted,
  toggleVoice,
  replay,
  order,
  restart,
}) {
  const { t } = useText()
  const spoken = tour && !tour.personal && narration[place.id]
  const index = tour?.index ?? order.indexOf(place.id)
  return (
    <section className="drawer story glass" aria-labelledby="place-title">
      <div className="card-image" key={place.photo}>
        {place.photo ? <img src={art(place.photo)} alt={place.spot} /> : <MapPin size={88} />}
      </div>
      <div className="story-bar">
        <button onClick={() => dismiss()} className="go-back">
          <ChevronLeft size={18} />
          {previous === 'trip' ? 'My trip' : previous === 'places' ? 'Destinations' : 'Island'}
        </button>
        <IconButton name="Close destination" onClick={() => dismiss(true)}>
          <X />
        </IconButton>
      </div>
      <div className="story-text" key={place.id}>
        <div className="type">
          <MapPin size={14} />
          {spoken ? districts[place.id] + ' ' + t('District') : place.region}
        </div>
        <h2 id="place-title" aria-live="polite">
          {place.name}
        </h2>
        <h3>{place.spot}</h3>
        {spoken && (
          <div className="voiceBar" lang="en">
            <button
              type="button"
              aria-pressed={!muted}
              onClick={toggleVoice}
              aria-label={muted ? 'Unmute guide' : 'Mute guide'}
            >
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />} {muted ? 'Sound off' : 'English audio'}
            </button>
            <button type="button" onClick={replay} aria-label="Replay narration">
              <RotateCcw size={15} />
              Replay
            </button>
          </div>
        )}
        <p lang="en">{spoken || place.note}</p>
        <p className="insight">{place.focus}</p>
      </div>
      <div className="story-controls">
        <BookmarkBtn place={place} picked={picked} onToggle={toggle} />
        {tour && (
          <div className="tour-timer">
            <span key={tourKey} style={{ animationPlayState: playing ? 'running' : 'paused' }} />
          </div>
        )}
        <div className="steps">
          <div>
            <span>
              {tour ? (tour.personal ? 'Tour' : 'Island tour') : 'Place'} {index + 1} / {order.length}
            </span>
          </div>
          {order.length > 1 && (
            <IconButton name="Previous destination" onClick={() => go(-1)}>
              <ChevronLeft />
            </IconButton>
          )}
          <IconButton
            name={tour ? (playing ? 'Pause tour' : 'Resume tour') : 'Tour from here'}
            extra="playback"
            onClick={tour ? () => setPlay(!playing) : restart}
          >
            {tour && playing ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
          </IconButton>
          <IconButton
            name={index === order.length - 1 && tour ? 'Finish tour' : 'Next destination'}
            onClick={() => go(1)}
          >
            {index === order.length - 1 && tour ? <Check /> : <ChevronRight />}
          </IconButton>
        </div>
      </div>
    </section>
  )
}
function Help({
  onClose,
  motion,
  toggleMotion,
  mode,
  effectiveTier,
  onTogglePerfMode,
  onOpenPasses,
  onOpenAccount,
  onOpenLegal,
  onOpenCookiePrefs,
  slTime,
}) {
  const modal = useRef()
  const [tab, setTab] = useState('controls')
  useEffect(() => {
    const d = modal.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={modal}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === modal.current) onClose()
      }}
      aria-labelledby="help-title"
    >
      <div className="help-content glass pc-help-wide">
        <div className="drawer-top">
          <h2 id="help-title">Help &amp; Travel Guide</h2>
          <IconButton name="Close help" onClick={onClose}>
            <X />
          </IconButton>
        </div>

        <div className="pc-audience-tabs" role="tablist" style={{ marginBottom: 14 }}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'controls'}
            className={`pc-tab-chip${tab === 'controls' ? ' active' : ''}`}
            onClick={() => setTab('controls')}
          >
            Controls &amp; Low Data
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pdf'}
            className={`pc-tab-chip${tab === 'pdf' ? ' active' : ''}`}
            onClick={() => setTab('pdf')}
          >
            Plans &amp; PDF Guides
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'sync'}
            className={`pc-tab-chip${tab === 'sync' ? ' active' : ''}`}
            onClick={() => setTab('sync')}
          >
            Offline, Passes &amp; Sync
          </button>
        </div>

        {tab === 'controls' && (
          <>
            <ul>
              <li>
                <Rotate3d />
                <div>
                  <strong>Rotate, tilt &amp; Sri Lanka time ({slTime.clock} IST · {slTime.label})</strong>
                  <p>
                    Left-drag to rotate the 3D island or place model around the viewport center. Lighting syncs
                    automatically to Sri Lanka Morning, Evening, and Night — or pick a phase manually in the top bar.
                  </p>
                </div>
              </li>
              <li>
                <Mouse />
                <div>
                  <strong>Zoom, pan &amp; keyboard</strong>
                  <p>
                    Scroll or pinch to zoom toward your pointer. Shift-drag or right-drag to pan. Press <code>/</code> to
                    search, <code>+</code>/<code>−</code> to zoom, <code>R</code> to reset, and <code>Esc</code> to close.
                  </p>
                </div>
              </li>
              <li>
                <Cpu />
                <div>
                  <strong>Low-Data / Slow Mobile Mode (654 KB Road Skeleton)</strong>
                  <p>
                    On slower Android phones or weak 2G/3G signal, switch to <strong>Low Data (2D Lite)</strong>. You still
                    get full route planning, search, verified place guides, and PDF export without loading 3D WebGL.
                  </p>
                </div>
              </li>
            </ul>
            <div className="pc-help-toggles">
              <button className="motion" role="switch" aria-checked={motion} onClick={toggleMotion}>
                Island animations <span />
              </button>
              <button className="motion" role="switch" aria-checked={effectiveTier < 2} onClick={onTogglePerfMode}>
                Low-Data 2D Lite mode <span />
              </button>
            </div>
          </>
        )}

        {tab === 'pdf' && (
          <ul>
            <li>
              <Route />
              <div>
                <strong>1. Build a route (Driving or Walking)</strong>
                <p>
                  Open <strong>Plan</strong>, pick <strong>From</strong> and <strong>To</strong> (or tap <strong>Near me</strong> on the Road map for opt-in GPS), set departure time and days, and tap <strong>Add stop</strong> on any suggested sight.
                </p>
              </div>
            </li>
            <li>
              <FileText />
              <div>
                <strong>2. Export an Offline A4 PDF Guide</strong>
                <p>
                  In <strong>Plan</strong> or <strong>My Trips</strong>, click <strong>Download guide PDF</strong>. It builds a printable offline A4 booklet on your device with your road map, Sri Lanka arrival times, stop cards, photos, and clickable map links.
                </p>
              </div>
            </li>
            <li>
              <Bookmark />
              <div>
                <strong>3. Custom photos, WhatsApp share &amp; JSON backup</strong>
                <p>
                  Use <strong>Guide photos</strong> to attach your own JPG/PNG/WebP (EXIF stripped automatically), share any stop via <strong>WhatsApp</strong>, or export a <strong>Trip JSON</strong> backup from <strong>My Trips → Edit</strong>.
                </p>
              </div>
            </li>
          </ul>
        )}

        {tab === 'sync' && (
          <>
            <ul>
              <li>
                <Sparkles />
                <div>
                  <strong>Free for Locals &amp; Tourist Pro Offline Pass</strong>
                  <p>
                    Browsing, route planning, WhatsApp share, and basic corridor packs are always free. Tourists can
                    unlock full island offline tiles, hidden gems, and trilingual audio with a one-time Pass ($4.99–$7.99).
                  </p>
                </div>
              </li>
              <li>
                <User />
                <div>
                  <strong>Google &amp; Email Account Sync</strong>
                  <p>
                    Connect your Google account or create an email account to keep saved trips, bookmarks, and route
                    tracks synced across your phone, tablet, and desktop.
                  </p>
                </div>
              </li>
            </ul>
            <div className="pc-home-actions" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="pc-btn-gold"
                onClick={() => {
                  onClose()
                  onOpenAccount()
                }}
              >
                <User size={15} />
                <span>Sign In / Create Account</span>
              </button>
              <button
                type="button"
                className="pc-btn-ghost"
                onClick={() => {
                  onClose()
                  onOpenPasses()
                }}
              >
                <Sparkles size={15} />
                <span>View Passes &amp; Partners</span>
              </button>
            </div>
          </>
        )}

        <p className="fine" style={{ marginTop: 14 }}>
          © OpenStreetMap contributors, ODbL. Driving times and entry fees are planning estimates — verify road &amp;
          monsoon conditions before travelling.
        </p>
        <div className="pc-help-legal-links">
          <button
            type="button"
            className="pc-link-inline"
            onClick={() => {
              onClose()
              onOpenLegal('privacy')
            }}
          >
            Privacy Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className="pc-link-inline"
            onClick={() => {
              onClose()
              onOpenLegal('cookies')
            }}
          >
            Cookie Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className="pc-link-inline"
            onClick={() => {
              onClose()
              onOpenLegal('terms')
            }}
          >
            Terms of Use
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className="pc-link-inline"
            onClick={() => {
              onClose()
              onOpenLegal('third-party')
            }}
          >
            Third-Party &amp; Affiliates
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className="pc-link-inline"
            onClick={() => {
              onClose()
              onOpenCookiePrefs()
            }}
          >
            Cookie Settings
          </button>
        </div>
        <small>
          {effectiveTier < 2 ? 'Low-Data 2D Lite' : mode || '3D WebGL'} · Pocket Ceylon
        </small>
      </div>
    </dialog>
  )
}

import { lazy, Suspense } from 'react'
import { areas, classic, get, travel, sights } from './atlas/catalog.js'
import { useSession, State, areaPage } from './atlas/state.js'
import { Language, useText } from './atlas/i18n.js'
import { write } from './atlas/plans.js'
import './atlas.css'
import './upgrade.css'
import './atelier.css'
import './discover.css'
import './quick.css'
const Quick = lazy(() => import('./atlas/Quick.jsx'))
const Desk = lazy(() => import('./atlas/Desk.jsx'))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage.jsx'))
const CookiePolicyPage = lazy(() => import('./pages/CookiePolicyPage.jsx'))
const TermsOfUsePage = lazy(() => import('./pages/TermsOfUsePage.jsx'))
const ThirdPartyPolicyPage = lazy(() => import('./pages/ThirdPartyPolicyPage.jsx'))
const LEGAL_PAGES = new Set(['privacy', 'cookies', 'terms', 'third-party'])
import { anchors } from './atlas/zoom.js'
import './visitor.css'
import './atlas/upgrade.css'
import './styles/apple-mobile.css'
import MapPlaces from './atlas/MapPlaces.jsx'
function Wrapper() {
  const [alert, toast] = useState(''),
    timer = useRef()
  const say = (text) => {
    clearTimeout(timer.current)
    toast(text)
    timer.current = setTimeout(() => toast(''), 2900)
  }
  const state = useSession(say)
  return (
    <Language.Provider value={state.lang}>
      <App a={state} alert={alert} />
    </Language.Provider>
  )
}
function App({ a, alert }) {
  const { t, lang } = useText(),
    { v, book, go, back, setLang } = a
  const [quick, setQuick] = useState('')
  useEffect(() => setQuick(''), [a.index, v.page])
  const [slTime, setSlTime] = useState(() => getSriLankaTime())
  const [autoTime, setAutoTime] = useState(() => read('lightAuto', true))
  const [mood, setMood] = useState(() => {
    const isAuto = read('lightAuto', true)
    if (isAuto) return getSriLankaTime().mood
    const saved = read('light', null)
    return [0, 1, 2].includes(saved) ? saved : getSriLankaTime().mood
  })
  useEffect(() => {
    write('lightAuto', autoTime)
    if (!autoTime) return
    const sync = () => {
      const next = getSriLankaTime()
      setSlTime(next)
      setMood(next.mood)
    }
    sync()
    const id = setInterval(sync, 5 * 60 * 1000)
    return () => clearInterval(id)
  }, [autoTime])
  const [accountUser, setAccountUser] = useState(null)
  const [accountOpen, setAccountOpen] = useState(false)
  const [passOpen, setPassOpen] = useState(false)
  const [cookiePrefsOpen, setCookiePrefsOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [nearbyModal, setNearbyModal] = useState(null) // { outside: true } | { outside: false, region, radiusKm, items }
  useEffect(() => {
    fetchServerSession().then((u) => {
      if (u) setAccountUser(u)
    })
  }, [])
  function locateMe() {
    if (!navigator?.geolocation) {
      setNearbyModal({ outside: true, reason: 'Location access is not supported by this browser.' })
      ctrl('reset')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const lat = pos.coords.latitude,
          lon = pos.coords.longitude
        if (lat < 5.7 || lat > 10.1 || lon < 79.4 || lon > 82.1) {
          // Outside Sri Lanka: center the full island cleanly and inform the user
          ctrl('reset')
          setNearbyModal({
            outside: true,
            reason: 'You are currently outside the Sri Lanka region. The map has been centered on the full island so you can explore.',
          })
          return
        }
        // Inside Sri Lanka: approximate 25 km radius discovery (never exposes exact street address)
        const approxPoint = { x: Math.round(lon * 100000), y: Math.round(lat * 100000) }
        const areaListAll = Object.values(areas)
        const nearestArea = areaListAll
          .map((ar) => ({ ar, km: travel(approxPoint, ar) / 1000 }))
          .sort((a, b) => a.km - b.km)[0]
        const radiusKm = 25
        const items = sights
          .filter((s) => s.photo || !/^[nw]\d+$/.test(s.id))
          .map((s) => ({ s, km: travel(approxPoint, s) / 1000 }))
          .filter((item) => item.km <= radiusKm)
          .sort((a, b) => a.km - b.km)
          .slice(0, 8)
        setNearbyModal({
          outside: false,
          region: nearestArea?.ar?.name || 'Sri Lanka',
          district: nearestArea?.ar?.d || '',
          radiusKm,
          items,
        })
      },
      () => {
        setLocating(false)
        setNearbyModal({
          outside: true,
          reason: 'Browser location permission was denied or timed out. Allow location access in Chrome/Safari to see places within 25 km.',
        })
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 9000 },
    )
  }
  const [motion, setMotion] = useState(() =>
    read('motion', !matchMedia('(prefers-reduced-motion: reduce)').matches),
  )
  const [menu, showMenu] = useState(false),
    [quiet, focus] = useState(false),
    [pins, setPins] = useState(true),
    [help, setHelp] = useState(false)
  const [mode, setMode] = useState(''),
    [version, bump] = useState(0),
    [hidden, setHidden] = useState(document.hidden),
    [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false)),
    [slowLoad, setSlowLoad] = useState(false)
  const [tour, setTour] = useState(null),
    [playing, play] = useState(false),
    [serial, rewind] = useState(0)
  const root = useRef(),
    handler = useRef(),
    sightIndex = useRef(),
    api = useRef(),
    timer = useRef(12000),
    voice = useRef(null)
  const [hw] = useState(() => detectHardwareTier())
  const [perfMode, setPerfMode] = useState(() => getSavedPerfMode())
  const effectiveTier = resolveEffectiveTier(perfMode, hw)
  useEffect(() => {
    applyTierAttributes(effectiveTier)
  }, [effectiveTier])
  function togglePerfMode() {
    const next = effectiveTier >= 2 ? 'lite' : '3d'
    setPerfMode(next)
    setSavedPerfMode(next)
  }
  const [muted, setMuted] = useState(() => read('voiceOff', false))
  const isIsland = v.page === 'island',
    isLegalPage = LEGAL_PAGES.has(v.page),
    use3DIsland = isIsland && effectiveTier >= 2,
    desk = !isIsland && !isLegalPage,
    runTour = !!tour && playing && !menu && !help && !hidden && !quick && use3DIsland
  const id = tour?.order[tour.index],
    spot = tour?.personal ? get(id) : null
  const detail = spot
    ? places
        .slice()
        .sort(
          (p, q) => travel(spot, areas[p.id] || get('yala')) - travel(spot, areas[q.id] || get('yala')),
        )[0].id
    : id
  const story = spot
    ? {
        ...indexed[detail],
        name: spot.name,
        spot: areas[spot.area].name,
        region: areas[spot.area].pr,
        photo: spot.photo || areas[spot.area].cover,
        note: spot.kind + ' · Suggested visit ' + spot.visit + ' minutes.',
        focus: 'The island shows the nearest classic landmark. Open the place guide for its map.',
      }
    : indexed[id]
  const cfg = {
    points: anchors,
    showNames: pins,
    lang,
    detail: detail || '',
    mood,
    quiet,
    inspect: desk ? 'desk' : '',
    motion,
    touring: runTour,
    paused: desk,
    route: tour && !tour.personal ? guide : null,
  }
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  useEffect(() => {
    if (!use3DIsland || mode) {
      setSlowLoad(false)
      return
    }
    const t = setTimeout(() => setSlowLoad(true), 2200)
    return () => clearTimeout(t)
  }, [use3DIsland, mode, version])
  useEffect(() => {
    if (window.__pcBootTimer) {
      clearTimeout(window.__pcBootTimer)
      window.__pcBootTimer = null
    }
    const staticSkel = document.getElementById('app-skeleton')
    if (staticSkel) {
      staticSkel.classList.add('skel-gone')
      setTimeout(() => staticSkel.remove(), 360)
    }
  }, [])
  useEffect(() => {
    const splash = document.getElementById('arrival')
    if (!splash) return
    const started = typeof window.__pcArrivalStart === 'number' ? window.__pcArrivalStart : performance.now()
    const elapsed = performance.now() - started
    const minHold = window.__pcArrivalSkip ? 0 : 950
    const maxHold = 1800
    const ready = Boolean(mode) || !use3DIsland
    const wait = ready ? Math.max(0, minHold - elapsed) : Math.max(0, maxHold - elapsed)
    let removeTimer = null
    const dismissTimer = setTimeout(() => {
      try {
        localStorage.setItem('pc-arrival-seen', String(Date.now()))
      } catch {}
      splash.classList.add('arrived')
      removeTimer = setTimeout(() => splash.remove(), 560)
    }, wait)
    return () => {
      clearTimeout(dismissTimer)
      if (removeTimer) clearTimeout(removeTimer)
    }
  }, [mode, use3DIsland])
  const audioId = tour && !tour.personal ? id : null
  function replay() {
    if (muted) setMuted(false)
    play(true)
    rewind((n) => n + 1)
  }
  function toggleVoice() {
    if (muted) {
      replay()
      return
    }
    setMuted(true)
  }
  useLayoutEffect(() => {
    const el = voice.current
    el.pause()
    if (audioId && narration[audioId]) {
      el.src = media('/audio/' + audioId + '.mp3')
      el.load()
    } else if (el.hasAttribute('src')) {
      el.removeAttribute('src')
      el.load()
    }
  }, [serial, audioId])
  useEffect(() => {
    const el = voice.current
    write('voiceOff', muted)
    if (!runTour || !audioId || muted || el.ended) return
    let current = true
    el.play().catch((e) => {
      if (!current || e.name === 'AbortError') return
      setMuted(true)
      a.say('Audio paused. Tap Replay to listen or read along.')
    })
    return () => {
      current = false
      el.pause()
    }
  }, [audioId, serial, runTour, muted])
  function ctrl(k) {
    api.current?.control(k)
  }
  function stop() {
    setTour(null)
    play(false)
  }
  function begin(order = guide, personal = false) {
    if (desk) go('island')
    showMenu(false)
    setTour({ order, index: 0, personal })
    play(true)
    rewind((i) => i + 1)
  }
  function step(d) {
    const index = tour.index + d
    if (index >= tour.order.length) {
      stop()
      a.say('Tour complete · ' + tour.order.length + ' stops')
      return
    }
    setTour({ ...tour, index: (index + tour.order.length) % tour.order.length })
    rewind((i) => i + 1)
  }
  function navTo(n) {
    showMenu(false)
    if (n === 'wonders' && !desk) {
      a.view.current.island = api.current?.snapshot()
      a.view.current.wondersTour = tour
    }
    if (n === 'wonders' && v.page === 'wonders' && !v.id) return
    focus(false)
    stop()
    if (n === 'island' && isIsland) ctrl('reset')
    else go(n)
  }
  function open(id) {
    if (!desk && !tour) {
      a.view.current.island = api.current?.snapshot()
      if (get(id)?.kind) {
        a.open(get(id))
        return
      }
      navTo(areaPage(id === 'yala' ? 'kirinde' : id, 'All', id === 'yala' ? { selected: 'yala' } : {}))
    }
  }
  handler.current = {
    sightIndex,
    ready: setMode,
    retry: () => bump((i) => i + 1),
    error: () => setMode('error'),
    interrupt: () => play(false),
    open,
  }
  useLayoutEffect(() => {
    if (!use3DIsland) {
      api.current = null
      return
    }
    let alive = true
    let engine = null
    import('./world/engine.js').then(({ start }) => {
      if (!alive || !root.current) return
      engine = start(root.current, handler, cfg)
      api.current = engine
    })
    return () => {
      alive = false
      engine?.dispose()
      api.current = null
    }
  }, [version, use3DIsland])
  useLayoutEffect(() => {
    api.current?.set(cfg)
    if (!desk && a.memory.island && !tour) api.current?.restore(a.memory.island)
  }, [desk, mood, quiet, runTour, motion, detail, pins, a.index, lang])
  useLayoutEffect(() => {
    const current = api.current
    let active = true
    const draw = () => {
      if (active) current?.relayout()
    }
    document.fonts.ready.then(draw)
    const frame = requestAnimationFrame(draw)
    return () => {
      active = false
      cancelAnimationFrame(frame)
    }
  }, [lang, desk])
  // Return to the same island story in a paused state. Audio requires a fresh gesture.
  useEffect(() => {
    if (!desk && a.memory.wondersTour) {
      setTour(a.memory.wondersTour)
      play(false)
    }
  }, [a.index, desk])
  useEffect(() => {
    if (desk || tour || quiet || !pins) {
      const active = document.activeElement
      if (active && active.closest?.('.labels')) active.blur?.()
    }
  }, [desk, tour, quiet, pins])
  useEffect(() => {
    if (desk) {
      stop()
      focus(false)
    }
  }, [desk])
  useEffect(() => {
    write('light', mood)
    write('motion', motion)
  }, [mood, motion])
  useEffect(() => {
    timer.current = 12000
  }, [serial])
  useEffect(() => {
    if (!runTour) return
    const time = performance.now(),
      i = setTimeout(() => {
        const el = voice.current
        if (audioId && !el.paused && el.duration > el.currentTime && el.currentTime > 0) {
          // Leave the final words intact on a slow first download.
          el.onended = () => step(1)
          safety = setTimeout(() => step(1), Math.min(12000, 1500 + 1000 * (el.duration - el.currentTime)))
        } else step(1)
      }, timer.current)
    let safety
    const el = voice.current
    return () => {
      clearTimeout(i)
      clearTimeout(safety)
      el.onended = null
      timer.current = Math.max(0, timer.current - performance.now() + time)
    }
  }, [runTour, serial])
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') {
        if (cookiePrefsOpen) {
          e.preventDefault()
          setCookiePrefsOpen(false)
          return
        }
        if (nearbyModal) {
          e.preventDefault()
          setNearbyModal(null)
          return
        }
        if (passOpen) {
          e.preventDefault()
          setPassOpen(false)
          return
        }
        if (accountOpen) {
          e.preventDefault()
          setAccountOpen(false)
          return
        }
      }
      if (
        quick ||
        accountOpen ||
        passOpen ||
        nearbyModal ||
        cookiePrefsOpen ||
        document.querySelector('dialog[open]') ||
        help ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.defaultPrevented
      )
        return
      if (e.key === '/' && !quiet && !menu && !tour && !desk && !e.target.closest('input,textarea,select')) {
        e.preventDefault()
        setQuick('search')
        return
      }
      if (e.key === 'Escape') {
        if (menu) showMenu(false)
        else if (tour) stop()
        else if (desk || isLegalPage) back()
        else if (quiet) focus(false)
        else ctrl('reset')
        return
      }
      if (desk || e.target.closest('input,textarea,select,summary,button')) return
      const k = {
        ArrowRight: 'right',
        ArrowLeft: 'left',
        ArrowDown: 'down',
        ArrowUp: 'up',
        '+': 'in',
        '=': 'in',
        '-': 'out',
        r: 'reset',
        R: 'reset',
      }[e.key]
      if (k) {
        e.preventDefault()
        ctrl(k)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const nav = (
    <>
      {[
        ['island', 'Explore'],
        ['plan', 'Plan'],
        ['trip', 'My Trips'],
      ].map(([k, n]) => (
        <button
          key={k}
          aria-current={
            k === v.page ||
            (k === 'island' && ['browse', 'place', 'area', 'guide', 'wonders'].includes(v.page)) ||
            (k === 'plan' && v.page === 'preview')
              ? 'page'
              : undefined
          }
          onClick={() => navTo(k)}
        >
          {t(n)}
          {k === 'trip' && book.length > 0 && <b>{book.length}</b>}
        </button>
      ))}
    </>
  )
  const languages = (
    <select className="lang" value={lang} aria-label="Language" onChange={(e) => setLang(e.target.value)}>
      <option value="en">EN</option>
      <option value="si">සිං</option>
      <option value="ta">த</option>
    </select>
  )
  const scoped = { ...a, setQuick, mode: mood, motion, personal: (ids) => begin(ids, true) }
  return (
    <State.Provider value={scoped}>
      <audio ref={voice} preload="auto" aria-hidden="true" />
      <main
        ref={root}
        className={
          'app tone-' +
          mood +
          (quiet ? ' quiet' : '') +
          (desk || tour ? ' busy' : '') +
          (desk ? ' work' : '') +
          (isLegalPage ? ' legal-open' : '') +
          (tour ? ' closeup' : '') +
          (mode && mode !== 'error' ? ' ready' : '') +
          (motion ? '' : ' still')
        }
        aria-label={v.page === 'wonders' ? 'Ceylon Wonders' : 'Pocket Ceylon island map'}
      >
        <div className="sea" style={{ backgroundImage: 'url("' + art('ocean') + '")' }} />
        <div className="reef" style={{ backgroundImage: 'url("' + art('reef') + '")' }} />
        <div className="sheen" />
        <div
          className="mesh"
          aria-label="3D Sri Lanka. Drag to rotate."
          role="application"
          tabIndex={desk ? -1 : 0}
        />
        <canvas className="light-layer" aria-hidden="true" />
        <div className="vignette" />
        <div
          className={'labels ' + (desk || tour || quiet || !pins ? 'suppressed' : '')}
          inert={desk || tour || quiet || !pins}
        >
          <div className="sightLayer" />
          {anchors.map((p) => (
            <button
              key={p.id}
              data-pin={p.id}
              onClick={() => open(p.id)}
              tabIndex={desk || tour || quiet || !pins ? -1 : 0}
              className={'pin ' + (book.includes(classic[p.id]) ? 'chosen' : '')}
              aria-label={'Explore ' + p.name}
            >
              <i />
              <span>
                {areas[p.id]?.[lang] || p.name}
                <b>{p.count}</b>
              </span>
            </button>
          ))}
        </div>
        <header>
          <Brand onClick={() => navTo('island')} />
          <nav className="wide-nav">{nav}</nav>
          <div className="right">
            <button
              type="button"
              className="pc-header-pill pc-hide-mobile"
              onClick={() => setQuick('search')}
              aria-label="Search places"
            >
              <Search size={14} />
              <span>/</span>
            </button>
            <button
              type="button"
              className={`pc-header-pill pc-hide-mobile${effectiveTier < 2 ? ' demo-active' : ''}`}
              onClick={togglePerfMode}
              aria-label="Toggle Low-Data 2D Lite vs High 3D Mode"
              aria-pressed={effectiveTier < 2}
              title="Toggle Low-Data 2D Lite vs High 3D Mode"
            >
              <Cpu size={14} />
              <span>{effectiveTier >= 2 ? '3D' : 'Low Data'}</span>
            </button>
            <div className="pc-hide-mobile">{languages}</div>
            <button
              type="button"
              className="pc-header-pill"
              onClick={() => setAccountOpen(true)}
              aria-label="Account and Trip Sync"
            >
              <User size={14} />
              <span>{accountUser ? accountUser.name.split(' ')[0] : 'Sign In'}</span>
            </button>
            <IconButton name="Help and travel guide" extra="glass help-button pc-hide-mobile" onClick={() => setHelp(true)}>
              <CircleHelp size={20} />
            </IconButton>
            <IconButton
              name={menu ? 'Close menu' : 'Open menu'}
              extra="nav-toggle"
              aria-expanded={menu}
              onClick={() => showMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </IconButton>
          </div>
        </header>
        {menu && (
          <>
            <button type="button" className="scrim" aria-label="Dismiss menu" onClick={() => showMenu(false)} />
            <nav className="mobile-nav glass" aria-label="Mobile menu">
              {nav}
              <button
                onClick={() => {
                  showMenu(false)
                  setAccountOpen(true)
                }}
              >
                {accountUser ? `Account (${accountUser.name})` : 'Sign In / Create Account'}
              </button>
              <button
                onClick={() => {
                  showMenu(false)
                  togglePerfMode()
                }}
              >
                {effectiveTier >= 2 ? 'Switch to Low-Data 2D Lite' : 'Switch to 3D Island'}
              </button>
              <button
                onClick={() => {
                  showMenu(false)
                  setPassOpen(true)
                }}
              >
                Offline Passes &amp; Partners
              </button>
              <button
                onClick={() => {
                  showMenu(false)
                  locateMe()
                }}
              >
                Locate me (25 km radius)
              </button>
              <button
                onClick={() => {
                  setAutoTime(false)
                  setMood((m) => (m + 1) % 3)
                }}
              >
                Lighting: {times[mood]} (Tap to change)
              </button>
              <div className="pc-mobile-lang-row">
                <span>Language</span>
                {languages}
              </div>
              <button
                onClick={() => {
                  showMenu(false)
                  setHelp(true)
                }}
              >
                Help, PDF &amp; Controls
              </button>
              <button
                onClick={() => {
                  navTo('privacy')
                }}
              >
                Privacy Policy
              </button>
              <button
                onClick={() => {
                  navTo('cookies')
                }}
              >
                Cookie Policy
              </button>
              <button
                onClick={() => {
                  navTo('terms')
                }}
              >
                Terms of Use
              </button>
              <button
                onClick={() => {
                  navTo('third-party')
                }}
              >
                Third-Party &amp; Affiliates
              </button>
              <button
                onClick={() => {
                  showMenu(false)
                  setCookiePrefsOpen(true)
                }}
              >
                Cookie Settings
              </button>
              {!desk && (
                <>
                  <button
                    onClick={() => {
                      setPins(!pins)
                      showMenu(false)
                    }}
                  >
                    {t(pins ? 'Hide labels' : 'Show labels')}
                  </button>
                  <button
                    onClick={() => {
                      showMenu(false)
                      focus(true)
                    }}
                  >
                    {t('Immersive view')}
                  </button>
                </>
              )}
            </nav>
          </>
        )}
        {isIsland && effectiveTier < 2 && (
          <LiteIslandMap
            onSelectPlace={(id) => open(id)}
            onEnable3D={() => {
              setPerfMode('3d')
              setSavedPerfMode('3d')
            }}
            tierReasons={hw.reasons}
          />
        )}
        {isIsland && use3DIsland && !tour && !quiet && (
          <>
            <section className="intro">
              <div className="eyebrow">
                <i /> {t('Interactive 3D atlas')}
              </div>
              <h1>
                {t('Explore')} <em>{t('Sri Lanka')}</em>
              </h1>
              <p>{t('Discover the island in miniature, then plan your own journey.')}</p>
              <div className="quickLaunch">
                <button onClick={() => setQuick('search')} aria-haspopup="dialog">
                  <Search size={18} />
                  {t('Find places')}
                  <kbd aria-hidden="true">/</kbd>
                </button>
                <button onClick={() => setQuick('trips')} aria-haspopup="dialog">
                  <MapPinned size={17} />
                  {t('Day trips')}
                </button>
              </div>
              <div className="homeActions">
                <button className="action yellow" onClick={() => navTo('plan')}>
                  <Route size={17} />
                  {t('Plan a route')}
                </button>
                <button className="action" title="9 stops · English audio guide" onClick={() => begin()}>
                  <Headphones size={17} />
                  {t('Start island tour')}
                </button>
              </div>
            </section>
            {pins && <MapPlaces ref={sightIndex} home choose={(p) => open(p.id)} />}
            <div className="tips">
              <span>
                <Rotate3d size={20} /> {t('Drag to rotate')}
              </span>
              <i />
              <span>
                <Mouse size={17} /> {t('Zoom in for local sights')}
              </span>
            </div>
            <nav className="pc-legal-bar pc-hide-mobile" aria-label="Legal and privacy policies">
              <button type="button" onClick={() => navTo('privacy')}>
                Privacy Policy
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => navTo('cookies')}>
                Cookie Policy
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => navTo('terms')}>
                Terms of Use
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => navTo('third-party')}>
                Third-Party &amp; Affiliates
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => setCookiePrefsOpen(true)}>
                Cookie Settings
              </button>
            </nav>
          </>
        )}
        {tour && story && (
          <Story
            place={{ ...story, id }}
            picked={book.includes(spot ? id : classic[id])}
            toggle={() => a.toggle(spot ? id : classic[id])}
            previous="island"
            dismiss={stop}
            go={step}
            playing={runTour}
            setPlay={play}
            tour={tour}
            tourKey={serial}
            {...{ muted, toggleVoice, replay }}
            order={tour.order}
            restart={() => begin()}
          />
        )}
        {!desk && use3DIsland && (
          <div className="tools" role="group" aria-label="Map controls">
            <div className="glass zoom-set">
              <IconButton name="Zoom in" onClick={() => ctrl('in')}>
                <Plus />
              </IconButton>
              <IconButton name="Zoom out" onClick={() => ctrl('out')}>
                <Minus />
              </IconButton>
            </div>
            <IconButton name="Reset view" extra="glass" onClick={() => ctrl('reset')}>
              <LocateFixed />
            </IconButton>
            <IconButton
              name={locating ? 'Locating…' : 'Locate me (25 km radius)'}
              extra="glass"
              onClick={locateMe}
              disabled={locating}
            >
              <Navigation size={18} />
            </IconButton>
            <IconButton
              name={`Lighting: ${times[mood]} (click to switch Morning / Evening / Night)`}
              extra="glass"
              onClick={() => {
                setAutoTime(false)
                setMood((m) => (m + 1) % 3)
              }}
            >
              {mood === 0 ? <Sun size={18} /> : mood === 1 ? <Sunset size={18} /> : <MoonStar size={18} />}
            </IconButton>
            {!quiet && !tour && (
              <IconButton
                name={pins ? 'Hide place labels' : 'Show place labels'}
                extra="glass marker"
                aria-pressed={pins}
                onClick={() => setPins(!pins)}
              >
                {pins ? <MapPin /> : <MapPinOff />}
              </IconButton>
            )}
            {!tour && (
              <IconButton
                name={quiet ? 'Exit immersive view' : 'Immersive view'}
                extra="glass expand"
                aria-pressed={quiet}
                onClick={() => focus(!quiet)}
              >
                {quiet ? <Shrink /> : <Expand />}
              </IconButton>
            )}
          </div>
        )}
        {use3DIsland && <Rose click={() => ctrl('reset')} />}
        {quiet && (
          <div className="small-clock">
            <Times
              mood={mood}
              setMood={(m) => {
                setAutoTime(false)
                setMood(m)
              }}
            />
          </div>
        )}
        {desk && (
          <Suspense fallback={<PanelSkeleton label="Opening atlas…" />}>
            <Desk key={a.index + '-' + v.page + '-' + v.id} />
          </Suspense>
        )}
        {isLegalPage && (
          <Suspense fallback={<PanelSkeleton label="Opening policy…" />}>
            {v.page === 'privacy' && (
              <PrivacyPolicyPage
                onBack={() => navTo('island')}
                onNavigate={(p) => navTo(p)}
                onOpenCookiePrefs={() => setCookiePrefsOpen(true)}
              />
            )}
            {v.page === 'cookies' && (
              <CookiePolicyPage
                onBack={() => navTo('island')}
                onNavigate={(p) => navTo(p)}
                onOpenCookiePrefs={() => setCookiePrefsOpen(true)}
              />
            )}
            {v.page === 'terms' && (
              <TermsOfUsePage
                onBack={() => navTo('island')}
                onNavigate={(p) => navTo(p)}
                onOpenCookiePrefs={() => setCookiePrefsOpen(true)}
              />
            )}
            {v.page === 'third-party' && (
              <ThirdPartyPolicyPage
                onBack={() => navTo('island')}
                onNavigate={(p) => navTo(p)}
                onOpenCookiePrefs={() => setCookiePrefsOpen(true)}
              />
            )}
          </Suspense>
        )}
        {quick && (
          <Suspense fallback={<PanelSkeleton label={`${t('Search')}…`} />}>
            <Quick initial={quick} close={() => setQuick('')} />
          </Suspense>
        )}
        {help && (
          <Help
            onClose={() => setHelp(false)}
            motion={motion}
            toggleMotion={() => setMotion(!motion)}
            mode={mode}
            effectiveTier={effectiveTier}
            onTogglePerfMode={togglePerfMode}
            onOpenPasses={() => setPassOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenLegal={(page) => navTo(page)}
            onOpenCookiePrefs={() => setCookiePrefsOpen(true)}
            slTime={slTime}
          />
        )}
        <AccountModal
          open={accountOpen}
          onClose={() => setAccountOpen(false)}
          user={accountUser}
          onAuthSuccess={(u) => setAccountUser(u)}
          tripCount={a.trips.length}
          bookmarkCount={book.length}
          onOpenLegal={(page) => {
            setAccountOpen(false)
            navTo(page)
          }}
        />
        <ProPassModal open={passOpen} onClose={() => setPassOpen(false)} />
        <CookieBanner
          forceOpen={cookiePrefsOpen}
          onClosePrefs={() => setCookiePrefsOpen(false)}
          onOpenPolicy={(page) => {
            setCookiePrefsOpen(false)
            navTo(page)
          }}
        />
        {/* Native-Style Mobile Bottom Tab Bar (visible on <= 768px) */}
        {!quiet && !tour && (
          <nav className="pc-mobile-tabbar" aria-label="Mobile navigation">
            <button
              type="button"
              aria-current={v.page === 'island' || ['browse', 'area', 'place', 'guide'].includes(v.page) ? 'page' : undefined}
              onClick={() => navTo('island')}
            >
              <Compass size={20} />
              <span>Explore</span>
            </button>
            <button
              type="button"
              aria-current={v.page === 'plan' || v.page === 'preview' ? 'page' : undefined}
              onClick={() => navTo('plan')}
            >
              <Route size={20} />
              <span>Plan</span>
            </button>
            <button
              type="button"
              aria-current={v.page === 'trip' ? 'page' : undefined}
              onClick={() => navTo('trip')}
            >
              <Bookmark size={20} />
              <span>Trips</span>
              {book.length > 0 && <b className="pc-tab-badge">{book.length}</b>}
            </button>
            <button type="button" aria-haspopup="dialog" onClick={() => setQuick('search')}>
              <Search size={20} />
              <span>Search</span>
            </button>
          </nav>
        )}
        {nearbyModal && (
          <div
            className="pc-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Nearby Sri Lanka discovery"
            onClick={() => setNearbyModal(null)}
          >
            <div className="pc-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="pc-modal-head">
                <div>
                  <h2>
                    {nearbyModal.outside
                      ? 'Outside Sri Lanka Region'
                      : `Within ~${nearbyModal.radiusKm} km of ${nearbyModal.region}`}
                  </h2>
                  <p className="pc-modal-sub">
                    {nearbyModal.outside
                      ? nearbyModal.reason
                      : `Approximate area radius (${nearbyModal.district ? nearbyModal.district + ' District · ' : ''}exact location is never stored).`}
                  </p>
                </div>
                <button type="button" className="pc-icon-btn" onClick={() => setNearbyModal(null)} aria-label="Close">
                  <X size={18} />
                </button>
              </div>
              {!nearbyModal.outside && (
                <div className="pc-nearby-list">
                  {nearbyModal.items.length > 0 ? (
                    nearbyModal.items.map(({ s, km }) => (
                      <button
                        key={s.id}
                        type="button"
                        className="pc-nearby-row"
                        onClick={() => {
                          setNearbyModal(null)
                          a.open(s)
                        }}
                      >
                        <div>
                          <strong>{s.name}</strong>
                          <small>{s.kind}</small>
                        </div>
                        <span className="pc-biome-tag">~{Math.max(1, Math.round(km))} km</span>
                      </button>
                    ))
                  ) : (
                    <p className="pc-modal-sub">No curated places found within 25 km. Zoom out to explore the whole island.</p>
                  )}
                </div>
              )}
              <div className="pc-modal-footer">
                <button
                  type="button"
                  className="pc-btn-gold"
                  onClick={() => {
                    setNearbyModal(null)
                    ctrl('reset')
                  }}
                >
                  Center Full Sri Lanka Island
                </button>
              </div>
            </div>
          </div>
        )}
        {alert && (
          <p className="notice glass" role="status">
            {typeof alert === 'string' && alert.includes('Stop added') && a.undo ? (
              <>
                {t('Stop added')} <button onClick={a.revert}>{t('Undo')}</button>
              </>
            ) : (
              alert
            )}
          </p>
        )}
        {isIsland && use3DIsland && !desk && (!mode || mode === 'error') && (
          <IslandSkeleton
            slow={slowLoad}
            offline={!online}
            error={mode === 'error'}
            onRetry={() => {
              setMode('')
              setSlowLoad(false)
              bump((i) => i + 1)
            }}
            onSwitchLite={() => {
              setPerfMode('lite')
              setSavedPerfMode('lite')
            }}
          />
        )}
      </main>
    </State.Provider>
  )
}
createRoot(document.getElementById('root')).render(<Wrapper />)
