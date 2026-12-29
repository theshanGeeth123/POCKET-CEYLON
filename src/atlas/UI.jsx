import { AudioGuide } from '../AudioGuide.jsx'
import PlaceHandoffs from '../components/PlaceHandoffs.jsx'
import { studyThumb } from './nature.js'
import { districtIntro } from './districts.js'
import { inCollection, discoveryOrder, spotlights } from './discovery.js'
import { ChevronLeft, Sparkles, Box } from 'lucide-react'
import React, { useEffect, useState, useRef } from 'react'
import {
  Bookmark,
  SlidersHorizontal,
  MapPin,
  ChevronRight,
  Plus,
  ArrowRight,
  Map as MapIcon,
  Route,
  Landmark,
  Leaf,
  Building2,
  Flower2,
  Waves,
  Compass,
  Footprints,
  Search,
  ExternalLink,
  Flag,
} from 'lucide-react'
import {
  get,
  areas,
  all,
  find,
  near,
  inArea,
  locate,
  sights,
  credits,
  group,
  categories,
  source,
  picture,
  address,
  isPettah,
  hasRoad,
  routes,
  travel,
} from './catalog.js'
import { DirectoryButton } from './Directory.jsx'
import { useAtlas, areaPage } from './state.js'
import { sunset } from './windows.js'
import { story } from './guide.js'
import { useText } from './i18n.js'
import { compose, dist, clock } from './plans.js'
import { highlights } from './highlights.js'
import { modeled } from './Scene.jsx'
import registry from './registry.json' with { type: 'json' }
import { art } from '../places.js'
export function Button({ label, icon: Icon, kind = '', children, ...props }) {
  const { t } = useText()
  return (
    <button type="button" className={'pcBtn ' + kind} {...props}>
      {Icon && <Icon size={17} />} {label ? t(label) : null}
      {children}
    </button>
  )
}
export function Save({ p, full = false }) {
  const a = useAtlas(),
    has = a.book.includes(p.id),
    { t } = useText()
  return (
    <button
      type="button"
      aria-label={(has ? 'Remove bookmark for ' : 'Bookmark ') + p.name}
      title={t(has ? 'Saved' : 'Save')}
      onClick={() => a.toggle(p.id)}
      className={'savePc ' + (has ? 'active ' : '') + (full ? 'full' : '')}
      aria-pressed={has}
    >
      <Bookmark size={18} fill={has ? 'currentColor' : 'none'} />
      {full && t(has ? 'Saved' : 'Save')}
    </button>
  )
}
const icons = { Heritage: Landmark, Nature: Leaf, City: Building2, Coast: Waves, Culture: Flower2 }
function Cartography({ p, large }) {
  const ref = useRef()
  useEffect(() => {
    const node = ref.current
    let alive = true
    async function fill() {
      try {
        const m = await import('./MapView.jsx')
        if (alive) {
          await m.drawCard(node, p)
          if (alive) node.style.opacity = 1
        }
      } catch {}
    }
    node.style.opacity = 0
    if (!window.IntersectionObserver) {
      fill()
      return () => {
        alive = false
      }
    }
    const watch = new IntersectionObserver(
      (items) => {
        if (items.some((e) => e.isIntersecting)) {
          watch.disconnect()
          fill()
        }
      },
      { rootMargin: '40px' },
    )
    watch.observe(node)
    return () => {
      alive = false
      watch.disconnect()
    }
  }, [p.id, large])
  return (
    <canvas
      className="cardMap"
      ref={ref}
      width={large ? 600 : 180}
      height={large ? 300 : 135}
      aria-hidden="true"
    />
  )
}
export function Art({ p, large = false }) {
  const [error, set] = useState(''),
    img = picture(p) || studyThumb(p),
    Ic = icons[p.group] || Compass
  if ((!img || img === error) && modeled(p.id)) {
    const i = registry[p.id][0],
      j = i - Object.keys(areas).length
    if (j < 0) return <img src={art('v' + i)} alt={p.name + ' · 3D'} loading="lazy" />
    return (
      <span
        role="img"
        aria-label={p.name + ' · 3D'}
        className="vignetteCard"
        style={{
          backgroundImage: 'url("' + art('m' + Math.floor(j / 36)) + '")',
          backgroundPosition: (j % 6) * 20 + '% ' + Math.floor((j % 36) / 6) * 20 + '%',
        }}
      />
    )
  }
  if (!img || img === error) {
    const x = (p.x / 100) % 12,
      y = (p.y / 100) % 13
    return (
      <span
        className={'poster poster-' + group(p)}
        aria-label={'Location illustration of ' + p.name + ' · OpenStreetMap'}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 60"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              fill="none"
              stroke="currentColor"
              opacity=".31"
              strokeWidth=".7"
              d={
                'M-3 ' +
                (4 * i + y) +
                ' Q' +
                (16 + x) +
                ' ' +
                i * 7 +
                ' 36 ' +
                (i * 6 - 7) +
                ' T70 ' +
                (i * 7 + y) +
                ' T112 ' +
                (i * 8 - 24)
              }
            />
          ))}
        </svg>
        <Ic size={large ? 48 : 23} />
        <Cartography p={p} large={large} />
        {large && (
          <small>
            {p.kind || p.pr} · {(p.y / 1e5).toFixed(3)}°N / {(p.x / 1e5).toFixed(3)}°E
          </small>
        )}
      </span>
    )
  }
  return (
    <img
      src={img}
      loading={large ? 'eager' : 'lazy'}
      decoding="async"
      alt={large ? p.name : ''}
      onError={() => set(img)}
    />
  )
}
export function Row({ p, sub, onClick, action, active, compact = false }) {
  const { open } = useAtlas(),
    { name } = useText()
  return (
    <div className={'pcRow ' + (active ? 'active ' : '') + (compact ? 'small' : '')} data-item={p.id}>
      <button className="rowmain" onClick={onClick || (() => open(p))}>
        <span className="thumb">
          <Art p={p} />
        </span>
        <span>
          <strong>{name(p)}</strong>
          <small>
            {sub ||
              (p.kind
                ? [p.kind, p.zone || areas[p.area].name, p.visit + ' min'].join(' · ')
                : p.d
                  ? p.d + ' · ' + p.count + ' places'
                  : address(p))}
          </small>
        </span>
      </button>
      {action ?? (p.kind ? <Save p={p} /> : <ChevronRight size={16} />)}
    </div>
  )
}
export function Chips({ values, value, set, labels = {} }) {
  const { t } = useText()
  return (
    <div className="chipbar">
      {values.map((k) => (
        <button key={k} aria-pressed={k === value} onClick={() => set(k)}>
          {labels[k] || t(k)}
        </button>
      ))}
    </div>
  )
}
export function Finder({ value, onChange, onSubmit }) {
  const { t } = useText()
  return (
    <label className="pcField">
      <Search size={18} />
      <input
        type="search"
        aria-label={t('Search')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSubmit()
        }}
        placeholder={t('Find a town, beach or landmark')}
      />
    </label>
  )
}
export function results(v) {
  const { pr, d, kind = 'All', q = '', duration, access, sort } = v
  const arr = all.filter((a) => (!pr || a.pr === pr) && (!d || a.d === d))
  const selected = new Set(arr)
  const test = (p) =>
    (!v.featureType || p.kind === v.featureType) &&
    inCollection(p, v.collection) &&
    selected.has(areas[p.area] || p) &&
    (kind === 'All' || p.group === kind) &&
    (!duration || p.visit <= +duration) &&
    (!access || p.access === 'yes')
  const items = isPettah(q)
    ? inArea('colombo').filter((p) => p.zone === 'Pettah' && test(p))
    : v.collection || v.featureType || q || kind !== 'All' || duration || access
      ? find(q, false, Infinity, test)
      : arr
  if (!sort && !q) discoveryOrder(items, v.collection)
  if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'count') items.sort((a, b) => (b.count || 0) - (a.count || 0))
  return items
}
// The carousel is deliberately manual. Returning from a place restores this exact pair.
const covers = spotlights.filter((p) => p.photo).slice(0, 18)
function Favourites({ v, patch, open }) {
  const { t, name } = useText()
  const at = v.slide ?? 0
  const start = useRef(null)
  const cancel = useRef(false)
  const step = (n) => patch({ slide: (at + n + covers.length) % covers.length })
  return (
    <section aria-label={t('Highlights')} className="editor42">
      <div className="head42">
        <button onClick={() => patch({ collection: 'Highlights', limit: 32, scene: true, study: null })}>
          <Sparkles size={16} />
          {t('Island highlights')}
          <ChevronRight size={15} />
        </button>
        <button aria-label={t('Previous place')} onClick={() => step(-1)}>
          <ChevronLeft size={18} />
        </button>
        <button aria-label={t('Next place')} onClick={() => step(1)}>
          <ChevronRight size={18} />
        </button>
      </div>
      <div
        className="tiles42"
        onPointerDown={(e) => {
          start.current = [e.clientX, e.clientY]
          cancel.current = false
        }}
        onPointerCancel={() => {
          start.current = null
        }}
        onPointerUp={(e) => {
          if (!start.current) return
          const [x, y] = start.current,
            d = e.clientX - x
          start.current = null
          if (Math.abs(d) > 32 && Math.abs(d) > Math.abs(e.clientY - y) * 1.35) {
            cancel.current = true
            step(d > 0 ? -1 : 1)
          }
        }}
        onClickCapture={(e) => {
          if (cancel.current && e.detail) {
            e.preventDefault()
            e.stopPropagation()
            cancel.current = false
          }
        }}
      >
        {[0, 1].map((i) => {
          const p = covers[(at + i) % covers.length]
          return (
            <button
              key={i}
              type="button"
              className="tile42"
              data-featured={p.id}
              onClick={() => open(p)}
              aria-label={name(p) + ' · ' + t('View in 3D')}
            >
              <Art key={p.id} p={p} />
              <span>
                <small>{areas[p.area].d}</small>
                <b>{name(p)}</b>
              </span>
              <Box aria-hidden="true" size={16} />
            </button>
          )
        })}
      </div>
    </section>
  )
}
export function Browse() {
  const { v, patch, open, go, setQuick } = useAtlas(),
    { t } = useText()
  const { pr = '', d = '', kind = 'All', q = '', duration = '', access = false, sort = '', limit = 32 } = v
  const list = results(v),
    pettah = isPettah(q)
  const change = (o) => patch({ ...o, limit: 32, scene: true, study: null })
  const applied = Object.entries({
    pr,
    d,
    featureType: v.featureType,
    kind: kind === 'All' ? '' : kind,
    duration,
    access,
    sort,
  }).filter(([, x]) => x)
  const clear = () =>
    patch({
      pr: '',
      d: '',
      kind: 'All',
      duration: '',
      access: false,
      sort: '',
      limit: 32,
      q: '',
      scene: true,
      study: null,
      collection: '',
      featureType: '',
      filters: false,
    })
  const clearHome = !v.filters && !applied.length && !q && !v.collection
  const interests = [
    ['Beach', Waves, 'Beaches'],
    ['Waterfall', Leaf, 'Waterfalls'],
    ['Viewpoint', Compass, 'Viewpoints'],
    ['Wildlife', Sparkles, 'Wildlife'],
    ['Heritage', Landmark, 'Heritage'],
    ['Culture', Flower2, 'Culture'],
  ]
  const districts = [...new Set(all.filter((p) => !pr || p.pr === pr).map((a) => a.d))].sort()
  return (
    <div className="browse4">
      <div className="sectionline">
        <h2>{t('Destinations')}</h2>
        <button type="button" className="link" onClick={() => setQuick('trips')}>
          <Route size={16} />
          {t('Day trips')}
        </button>
      </div>
      {clearHome && (
        <p className="taskHint">{t('Open a place to see it in 3D, save it or add it to a route.')}</p>
      )}
      <Finder
        value={q}
        onChange={(q) =>
          change({ q, ...(isPettah(q) ? { collection: '', kind: 'All', featureType: '' } : {}) })
        }
        onSubmit={() => (pettah ? go(areaPage('colombo', 'Pettah')) : open(list[0]))}
      />
      <div className="pair">
        <DirectoryButton compact explore query={q} district={d}>
          {t('All districts')}
        </DirectoryButton>
        <Button
          icon={SlidersHorizontal}
          aria-expanded={!!v.filters}
          onClick={() => patch({ filters: !v.filters })}
        >
          {t('Filters')} {applied.length || ''}
        </Button>
      </div>
      {(clearHome || v.collection === 'District picks') && (
        <label className="pickDistrict">
          <Compass size={18} />
          <select
            value={v.collection === 'District picks' ? d || '*' : ''}
            aria-label={t('District picks')}
            onChange={(e) =>
              change({
                d: e.target.value === '*' ? '' : e.target.value,
                collection: e.target.value ? 'District picks' : '',
                kind: 'All',
                q: '',
                pr: '',
                access: false,
                duration: '',
                featureType: '',
                sort: '',
                filters: false,
                scene: !e.target.value,
              })
            }
          >
            <option value="">{t('Discover four places per district')}</option>
            <option value="*">{t('District picks')} · 100</option>
            {Object.keys(districtIntro).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      )}
      {v.collection === 'District picks' && d && (
        <p className="districtStory" lang="en">
          {districtIntro[d]}
        </p>
      )}
      {clearHome && <Favourites {...{ v, patch, open }} />}
      {!q && !v.filters && v.collection !== 'District picks' && (
        <div className="interestGrid" role="group" aria-label={t('Explore by interest')}>
          {interests.map(([key, Icon, label]) => {
            const isGroup = categories.includes(key)
            const active = isGroup ? kind === key : v.featureType === key
            return (
              <button
                key={key}
                aria-pressed={active}
                onClick={() =>
                  change({
                    collection: '',
                    kind: !active && isGroup ? key : 'All',
                    featureType: !active && !isGroup ? key : '',
                    scene: active && !d && !pr && !duration && !access,
                  })
                }
              >
                <Icon size={17} />
                {t(label)}
              </button>
            )
          })}
        </div>
      )}
      {v.collection !== 'District picks' && (
        <div className="collections42" role="group" aria-label={t('Destinations')}>
          {['', 'Highlights', 'New guides', 'Island finds'].map((k) => (
            <button
              key={k}
              type="button"
              data-collection={k || 'all'}
              aria-pressed={(v.collection || '') === k}
              onClick={() => change({ collection: k, scene: !k && !q && !applied.length })}
            >
              {t(k === 'Island finds' ? 'Island finds' : k || 'All')}
            </button>
          ))}
        </div>
      )}
      {v.filters && (
        <section className="filterSheet">
          <div className="pair">
            {[
              ['Province', pr, [...new Set(all.map((p) => p.pr))].sort()],
              ['District', d, districts],
            ].map(([title, value, options], i) => (
              <select
                key={title}
                value={value}
                aria-label={title}
                onChange={(e) => change(i ? { d: e.target.value } : { pr: e.target.value, d: '' })}
              >
                <option value="">{t(title)}</option>
                {options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ))}
          </div>
          <Chips values={categories} value={kind} set={(kind) => change({ kind, featureType: '' })} />
          <div className="pair">
            <select
              aria-label="Visit length"
              value={duration}
              onChange={(e) => change({ duration: e.target.value })}
            >
              <option value="">{t('Visit length')}</option>
              {[15, 30, 45, 60, 120].map((k) => (
                <option value={k} key={k}>
                  ≤ {k} min
                </option>
              ))}
            </select>
            <select aria-label="Sort" value={sort} onChange={(e) => change({ sort: e.target.value })}>
              <option value="">{t('Recommended')}</option>
              <option value="name">A – Z</option>
              <option value="count">{t('Most places')}</option>
            </select>
          </div>
          <label className="confirmRoad">
            <input type="checkbox" checked={access} onChange={() => change({ access: !access })} />
            {t('Wheelchair access marked on map')}
          </label>
          <Button kind="gold wide" onClick={() => patch({ filters: false })}>
            {t('Show results')} · {list.length}
          </Button>
        </section>
      )}
      {!!applied.length && (
        <div className="chipbar">
          {applied.map(([k, o]) => (
            <button
              key={k}
              onClick={() => change(k === 'pr' ? { pr: '', d: '' } : { [k]: k === 'kind' ? 'All' : '' })}
            >
              {k === 'duration' ? o + ' min' : k === 'access' ? t('Access') : t(o)} ×
            </button>
          ))}
        </div>
      )}
      <div className="sectionline browseCount">
        <b aria-live="polite">
          {list.length.toLocaleString()}{' '}
          {t(v.collection || v.featureType || q || kind !== 'All' || access || duration ? 'results' : 'areas')}
        </b>
        {applied.length || q || v.collection ? (
          <button className="link" onClick={clear}>
            {t('Clear filters')}
          </button>
        ) : (
          <small>25 {t('districts')}</small>
        )}
      </div>
      {pettah && (
        <Button
          kind="gold wide"
          label="Explore Pettah"
          icon={MapIcon}
          onClick={() => go(areaPage('colombo', 'Pettah'))}
        />
      )}
      {!list.length && (
        <p>
          {t('No matches')}{' '}
          {(v.collection || applied.length > 0) && (
            <button
              className="link"
              onClick={() =>
                change({
                  collection: '',
                  featureType: '',
                  pr: '',
                  d: '',
                  access: false,
                  duration: '',
                  kind: 'All',
                })
              }
            >
              {t('Search all places')}
            </button>
          )}
        </p>
      )}
      {list.slice(0, limit).map((p) => (
        <Row
          p={p}
          key={p.id}
          action={<Save p={p} />}
          sub={
            p.kind ? null : (
              <>
                {p.d} · {p.count} {t('places')}
                <span className="reason">{get(registry[p.id]?.[1])?.name}</span>
              </>
            )
          }
        />
      ))}
      {list.length > limit && <Button label="See all places" onClick={() => patch({ limit: limit + 60 })} />}
    </div>
  )
}
export function areaList(v) {
  let ps = inArea(v.id),
    matches = v.q ? new Set(find(v.q, false, Infinity)) : null
  return ps
    .filter((p) => !v.zone || v.zone === 'All' || p.zone === v.zone || p.group === v.zone)
    .filter((p) => !matches || matches.has(p))
}
export function Area() {
  const { v, patch, go, open, endpoint } = useAtlas(),
    { t, name } = useText(),
    a = areas[v.id],
    ps = inArea(v.id),
    selected = get(v.selected)
  const tabs =
    v.id === 'colombo'
      ? ['All', 'Pettah', 'Fort', 'Beira Lake', 'Cinnamon Gardens', 'More Colombo']
      : ['All', ...new Set(ps.map((p) => p.zone || group(p)))]
  const list = areaList(v),
    top = useRef()
  useEffect(() => {
    if (!v.selected || v.fromScene || v.swiped) return
    document
      .querySelector('[data-item="' + v.selected + '"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [v.selected])
  const priority = {
    colombo: ['green', 'pettah', 'lotus', 'red', 'museum'],
    matara: ['star', 'polhena', 'mfort', 'bodhi'],
    nuwaraeliya: ['lake', 'victoria', 'post', 'hakgala'],
  }[v.id]
  let hero =
    priority && v.zone === 'All'
      ? priority.map(get)
      : list
          .filter((p) => p.photo)
          .concat(list.filter((p) => !p.photo))
          .slice(0, 6)
  if (v.zone === 'Pettah') hero = ['pettah', 'red', 'khan', 'main', 'second'].map(get)
  return (
    <>
      <span className="kicker">
        {a.pr} · {a.d} District
      </span>
      <h2 ref={top}>{v.zone === 'Pettah' ? 'Pettah' : name(a)}</h2>
      {v.zone !== 'Pettah' && <AudioGuide place={a} />}
      <div className="sectionline">
        <span className="sub">
          {list.length} {t('Places')} {v.zone === 'Pettah' ? '· Colombo' : ''}
        </span>
        <button className="link" onClick={() => go({ page: 'guide', id: a.id })}>
          <Compass size={15} />
          {t('Local guide')} <ChevronRight size={13} />
        </button>
      </div>
      <Chips values={tabs} value={v.zone || 'All'} set={(zone) => patch({ zone, selected: '', q: '' })} />
      <div
        className="shelf"
        onTouchEnd={(e) => {
          const box = e.currentTarget
          setTimeout(() => {
            const el = [...box.children].sort(
              (a, b) => Math.abs(a.offsetLeft - box.scrollLeft) - Math.abs(b.offsetLeft - box.scrollLeft),
            )[0]
            if (el && document.body.contains(box) && box.scrollLeft > 8)
              patch({ selected: el.dataset.id, swiped: true })
          }, 300)
        }}
      >
        {hero.map((p) => (
          <button
            data-id={p.id}
            key={p.id}
            className={v.selected === p.id ? 'picked' : ''}
            onClick={() => open(p)}
          >
            <Art p={p} />
            <b>{name(p)}</b>
          </button>
        ))}
      </div>
      <div className="pair">
        <Button icon={Flag} label="Start here" onClick={() => endpoint('from', a)} />
        <Button icon={Route} label="Go here" onClick={() => endpoint('to', a)} />
      </div>
      {a.id === 'colombo' && (
        <button className="guideStrip" onClick={() => go({ page: 'guide', id: a.id })}>
          <Footprints size={23} />
          <span>
            <strong>Pettah in an hour</strong>
            <small>3 {t('Self-guided walks').toLowerCase()}</small>
          </span>
          <ChevronRight size={20} />
        </button>
      )}
      <div className="sectionline">
        <h3>{v.zone && v.zone !== 'All' ? v.zone : t('Places')}</h3>
        <button
          className="link"
          onClick={() => {
            patch({ showSearch: true, q: '', zone: 'All' })
            setTimeout(() => document.querySelector('.pcField input')?.focus(), 20)
          }}
        >
          {t('See all places')} · {ps.length}
        </button>
      </div>
      {v.showSearch && (
        <Finder value={v.q || ''} onChange={(q) => patch({ q })} onSubmit={() => open(list[0])} />
      )}
      {selected && (
        <button className="jump" onClick={() => open(selected)}>
          {name(selected)} <ArrowRight size={16} />
        </button>
      )}
      {(() => {
        const curated = list.filter((p) => p.photo || (priority && priority.includes(p.id)))
        const hideOsm = !v.showAllOsm && !v.q && list.length > 20 && curated.length >= 4
        const visible = hideOsm ? curated : list
        return (
          <>
            {hideOsm && (
              <p className="sub" style={{ marginTop: 4 }}>
                Showing {visible.length} curated local places (hiding {list.length - visible.length} unverified OSM pins).
              </p>
            )}
            {visible.map((p) => (
              <Row
                key={p.id}
                p={p}
                active={p.id === v.selected}
                sub={
                  p.kind +
                  ' · ' +
                  (p.km > 4 ? 'Excursion · ' + p.km.toFixed(1) + ' km from centre' : p.visit + ' min')
                }
              />
            ))}
            {hideOsm && (
              <Button
                label={`Show all ${list.length} places (includes unverified OSM pins)`}
                onClick={() => patch({ showAllOsm: true })}
              />
            )}
            {v.showAllOsm && list.length > 20 && curated.length >= 4 && (
              <Button label="Show curated local places only" onClick={() => patch({ showAllOsm: false })} />
            )}
          </>
        )
      })()}
      {!list.length && <p>Try a different filter.</p>}
      {['colombo', 'matara', 'nuwaraeliya'].includes(a.id) && (
        <>
          <h3>{t('Explore nearby')}</h3>
          {{
            colombo: ['dehiwala', 'srijayewardenepurakotte'],
            matara: ['dondra', 'mirissa', 'weligama'],
            nuwaraeliya: ['nanuoya', 'kothmale', 'talawakele'],
          }[a.id].map((id) => (
            <Row
              key={id}
              p={get(id)}
              sub={dist(travel(get(id), a)) + ' straight line · ' + get(id).count + ' places'}
            />
          ))}
        </>
      )}
      <p className="sub">
        Excursion distances are straight-line estimates. Access varies. Check the place guide before travelling.
      </p>
    </>
  )
}
export function Place() {
  const a = useAtlas(),
    { v, t: trip, patch, go, add, endpoint } = a,
    { lang, t, name } = useText()
  const p = get(v.id),
    ar = areas[p.area],
    reachable = hasRoad(p, trip.walk),
    close = near(p),
    credit = credits[p.photo],
    rec = a.routeState.list?.find((r) => r.id === p.id),
    [day, chooseDay] = useState(false)
  async function include(next = false, after = false) {
    if (next && trip.days >= 31) return
    if (
      !(await add(
        p.id,
        next || after ? null : a.options?.all?.find((q) => q.id === p.id) || rec,
        next ? trip.days + 1 : after ? trip.days : null,
      ))
    )
      return
    if (v.returnPreview) {
      a.back()
      return
    }
    if (a.sc || trip.from || trip.to) go('plan')
  }
  return (
    <>
      <div className="heroArt">
        <Art p={p} large />
        <span className="photoLabel">
          {!p.photo
            ? 'Illustrated 3D · © OpenStreetMap'
            : credit
              ? p.contextPhoto
                ? 'Neighbourhood photo'
                : 'Photograph'
              : 'Illustration'}
        </span>
        <Save p={p} />
      </div>
      <button className="link" onClick={() => go(areaPage(ar.id, p.zone || 'All'))}>
        <MapPin size={15} />
        {name(ar)}
        {p.zone ? ' · ' + p.zone : ''}
      </button>
      <h2 className="placeH">{name(p)}</h2>
      <p className="sub">
        {p.kind} · Allow {p.visit} min ·{' '}
        {p.km != null
          ? `${p.km.toFixed(1)} km from ${name(ar)} (~${Math.max(1, Math.round(p.km * 12))} min walk)`
          : 'Local stop'}
        {trip.from && get(trip.from) && trip.from !== p.id
          ? (() => {
              const dKm = travel(get(trip.from), p) / 1000
              const walkMin = Math.max(1, Math.round(dKm * 12))
              const walkStr = walkMin < 60 ? `${walkMin} min` : `${Math.floor(walkMin / 60)}h ${walkMin % 60}m`
              return ` · ${dKm.toFixed(1)} km from ${get(trip.from).name} (${walkStr} walk)`
            })()
          : ''}
      </p>
      <PlaceHandoffs place={p} />
      {!reachable && (
        <p className="mapWarning">
          {t(
            trip.walk
              ? 'No walking connection here. Choose a nearby entrance.'
              : 'No driving connection here. Choose a nearby entrance.',
          )}
        </p>
      )}
      {p.margin && <p className="sub">{t('The pin marks an edge of the site. Confirm a public entrance.')}</p>}
      <div className="pair">
        <Button
          disabled={!reachable || a.staging}
          kind="gold"
          icon={Plus}
          label="Add stop"
          onClick={() => include()}
        />
        <Button
          icon={Compass}
          label="Local guide"
          onClick={() => go({ page: 'guide', id: ar.id, spot: p.id })}
        />
      </div>
      <div className="pair">
        <Button disabled={!reachable} icon={Flag} label="Start here" onClick={() => endpoint('from', p)} />
        <Button disabled={!reachable} icon={Route} label="Go here" onClick={() => endpoint('to', p)} />
      </div>
      {trip.stops.some((o) => o.id === p.id) && (
        <button className="guideStrip" onClick={() => go('trip')}>
          <Bookmark size={18} />
          <span>
            <strong>{t('On your route')}</strong>
            <small>
              {t('My trip')} · {t('Download guide PDF')}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      )}
      {reachable && trip.to && trip.to !== p.id && trip.from && (
        <details className="pcDetails">
          <summary>{t('Explore after arrival')}</summary>
          <p>
            From {get(trip.to).name}, visit {p.name} and return to your destination.
          </p>
          <div className="pair">
            <Button onClick={() => include(false, true)}>{t('After arrival')}</Button>
            <Button disabled={trip.days >= 31} onClick={() => include(true)}>
              {t('Next morning')}
            </Button>
          </div>
        </details>
      )}
      {lang !== 'en' && <small>English guide · Translation unavailable</small>}
      <AudioGuide place={p} copy={story(p, ar, close)} />
      <p className="storyCopy">{story(p, ar, close)}</p>
      <DirectoryButton explore nearby={p} />
      {modeled(p.id) && (
        <p className="sub">Switch between the local map and the illustrated town with the scene control.</p>
      )}
      <details className="pcDetails" open>
        <summary>{t('Visit notes')}</summary>
        <p>
          {p.entry ? 'Mapped approach' : 'Map reference'} · {p.street || ar.name} ·{' '}
          {((p.entry?.[1] || p.y) / 1e5).toFixed(5)}, {((p.entry?.[0] || p.x) / 1e5).toFixed(5)}
        </p>
        {!p.accessTag && <p>Map record only. Permission to enter has not been verified.</p>}
        <p>
          {p.island ? 'An island transfer is required. ' : ''}
          {p.access === 'yes'
            ? 'Wheelchair access reported on OSM. Confirm the entrance.'
            : p.access === 'no'
              ? 'Listed as wheelchair inaccessible.'
              : p.access === 'limited'
                ? 'Limited wheelchair access reported.'
                : 'Step-free access unknown.'}{' '}
          {p.kind === 'Street' && p.shape
            ? 'Use the street segment marked in gold.'
            : p.outside
              ? 'Exterior view only.'
              : 'Check the public entrance, local rules and hours before arrival.'}
        </p>
        {p.hours && <p>Mapped hours · {p.hours}. Check for changes and holiday closures.</p>}
        <p>
          {p.fee === 'yes' ? 'A fee is marked on the map. ' : ''}
          {p.accessTag ? 'Mapped access · ' + p.accessTag + '. ' : ''}
          {p.accessTime != null
            ? 'Suggested transfer allowance ' + p.accessTime + ' min. '
            : 'Walking access time unconfirmed. '}
          Facilities, opening hours and fees need local confirmation.
        </p>
        <a href={source(p)} target="_blank" rel="noreferrer">
          {p.evidence
            ? 'Location reference ↗'
            : p.edition === 50
              ? 'Map record · 25 Dec 2026 extract ↗'
              : 'Map record · 23 Dec 2026 extract ↗'}
        </a>
        {p.entrySource && (
          <a href={p.entrySource} target="_blank" rel="noreferrer">
            Mapped approach ↗
          </a>
        )}
        {p.further && (
          <a href={p.further} target="_blank" rel="noreferrer">
            Visitor information ↗
          </a>
        )}
        {highlights[p.id] && (
          <a target="_blank" rel="noreferrer" href={highlights[p.id][0]}>
            Visitor reference ↗
          </a>
        )}
        {p.wiki && (
          <a
            target="_blank"
            rel="noreferrer"
            href={'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.wiki)}
          >
            Background reading ↗
          </a>
        )}
        {credit && (
          <p>
            Photo ·{' '}
            <a href={credit[5]} target="_blank" rel="noreferrer">
              {credit[2]}
            </a>{' '}
            ·{' '}
            <a target="_blank" rel="noreferrer" href={credit[4]}>
              {credit[3]}
            </a>{' '}
            · resized for display
          </p>
        )}
      </details>
      <h3>{t('Nearby')}</h3>
      {close.map((q) => (
        <Row key={q.id} p={q} sub={dist(travel(p, q)) + ' straight line · ' + q.kind} />
      ))}
    </>
  )
}
export function Guide() {
  const a = useAtlas(),
    { v, begin, options } = a,
    { t } = useText(),
    ar = areas[v.id] || areas.colombo,
    stops = inArea(ar.id)
  const [q, set] = useState(''),
    [mins, change] = useState(60)
  const selected = v.spot ? get(v.spot) : ar
  let ideas = options ? options.fit.map((r) => r.p) : stops.filter((p) => p.visit <= mins)
  if (/water|fall|nature/.test(q.toLowerCase())) ideas = ideas.filter((p) => p.group === 'Nature')
  if (/view|photo/i.test(q))
    ideas = ideas.filter((p) =>
      ['Viewpoint', 'Lighthouse', 'Bridge', 'Landmark', 'Beach', 'Park', 'Waterfall'].includes(p.kind),
    )
  if (/arriv|destination/i.test(q) && a.t.to) ideas = inArea(locate(get(a.t.to))).filter((p) => p.visit <= mins)
  if (/sunset|pettah/i.test(q) && ar.id === 'colombo') ideas = ['khan', 'pettah', 'green'].map(get)
  const picks = v.spot
    ? [selected, ...near(selected, 4)]
    : stops.filter((p) => !p.island && p.km < 4).slice(0, 6)
  return (
    <>
      <span className="kicker">{ar.name} · Field notes</span>
      <h2>{t('Local guide')}</h2>
      <h3>{t('Guide me here')}</h3>
      {ar.id === 'colombo' ? (
        routes.map((r) => (
          <button className="walkCard" key={r.name} onClick={() => begin(compose(r.ids, r.name, true))}>
            <strong>{r.name}</strong>
            <p>{r.desc}</p>
            <small>{r.ids.map((i) => get(i).name).join(' → ')}</small>
            <span>
              {t('Start a walk')} · {r.ids.length} places <ArrowRight size={16} />
            </span>
          </button>
        ))
      ) : (
        <>
          <p>{picks.map((p) => p.name).join('  →  ')}</p>
          {picks.length > 1 && (
            <Button
              icon={Footprints}
              label="Start a walk"
              onClick={() =>
                begin(
                  compose(
                    picks.map((p) => p.id),
                    ar.name + ' walk',
                    true,
                  ),
                )
              }
            />
          )}
        </>
      )}
      <h3>{t('Help me choose')}</h3>
      <input
        className="plainInput"
        placeholder="Waterfalls, views, after arrival…"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <Chips
        values={['Views', 'Nature', 'After arrival', ...(ar.id === 'colombo' ? ['Pettah before sunset'] : [])]}
        value={q}
        set={set}
      />
      {!options && (
        <Chips
          values={[15, 30, 60, 90]}
          value={mins}
          set={change}
          labels={{ 15: '15 min', 30: '30 min', 60: '1 h', 90: '90 min' }}
        />
      )}
      <p className="sub">
        {/sunset|pettah/i.test(q)
          ? 'Visit the market first. Aim for Galle Face Green before the estimated sunset at ' +
            clock(sunset(a.t.date, get('green'))) +
            ' on ' +
            a.t.date +
            '. Check market hours locally.'
          : options && !/arriv/i.test(q)
            ? 'Matching your current route and remaining time. Check access before you go.'
            : 'Based on visit length only. Add travel between stops.'}
      </p>
      {ideas.slice(0, 4).map((p) => (
        <Row key={p.id} p={p} />
      ))}
      {!ideas.length && <p>No matches. Increase your spare time or try a different interest.</p>}
      <h3>{t('Find a registered guide')}</h3>
      <p>
        Choose the language and guide type. Check the registration number in the official directory before
        arranging a visit.
      </p>
      <a
        className="pcBtn wide"
        href="https://www.srilanka.travel/tourist-guides"
        rel="noreferrer"
        target="_blank"
      >
        Sri Lanka Tourism <ExternalLink size={15} />
      </a>
    </>
  )
}
