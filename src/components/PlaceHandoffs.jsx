import React from 'react'
import {
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Share2,
  Car,
  BedDouble,
  Flag,
  Clock,
  CloudSun,
  Ticket,
  Train,
  Wifi,
} from 'lucide-react'
import { getVerifiedMeta } from '../data/verifiedPlaces.js'
import { buildAffiliateLinks } from '../data/monetization.js'
import { coordinate } from '../atlas/catalog.js'

// Security rule: All external handoff URLs built strictly from fixed HTTPS origin templates
// with validated numeric coordinates or encoded place names, plus rel="noopener noreferrer".
function buildSafeHandoffs(place) {
  const [lon, lat] = coordinate(place)
  const validCoords = Number.isFinite(lat) && Number.isFinite(lon)
  const qName = encodeURIComponent(`${place.name}, Sri Lanka`)
  const mapsUrl = validCoords
    ? `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(5)},${lon.toFixed(5)}`
    : `https://www.google.com/maps/search/?api=1&query=${qName}`
  const pickMeUrl = `https://pickme.lk/`
  const aff = buildAffiliateLinks(`${place.name}, Sri Lanka`)
  const meta = getVerifiedMeta(place)
  const waText = encodeURIComponent(
    `${place.name} (${place.d || 'Sri Lanka'})\nLocal fee: ${meta.feeLocalLKR} | Foreign: ${meta.feeForeignUSD}\nBest season: ${meta.bestMonths}\nMap: ${mapsUrl}`,
  )
  const whatsappUrl = `https://wa.me/?text=${waText}`
  const reportSubject = encodeURIComponent(`Pocket Ceylon Data Report: ${place.name} (${place.id})`)
  const reportBody = encodeURIComponent(
    `Place: ${place.name}\nID: ${place.id}\nIssue (closed / fee changed / wrong pin / access):\n`,
  )
  const reportUrl = `mailto:hello@itsallan.me?subject=${reportSubject}&body=${reportBody}`

  return { mapsUrl, pickMeUrl, aff, whatsappUrl, reportUrl, meta }
}

export default function PlaceHandoffs({ place }) {
  if (!place || place.custom || place.streetRef) return null
  const { mapsUrl, pickMeUrl, aff, whatsappUrl, reportUrl, meta } = buildSafeHandoffs(place)

  return (
    <section className="pc-verified-box" aria-label="Verified Sri Lanka travel details and handoffs">
      <div className={`pc-verified-head ${meta.verified ? 'is-verified' : 'is-unverified'}`}>
        {meta.verified ? <ShieldCheck size={15} /> : <AlertTriangle size={15} />}
        <span>
          {meta.verified
            ? 'Verified Sri Lanka Guide Data'
            : 'Unverified OSM Pin — Confirm Access Locally'}
        </span>
      </div>

      <dl className="pc-verified-grid">
        <div>
          <dt>
            <Ticket size={13} /> Entry Fees
          </dt>
          <dd>
            <strong>Local:</strong> {meta.feeLocalLKR}
            <br />
            <strong>Foreign:</strong> {meta.feeForeignUSD}
          </dd>
        </div>
        <div>
          <dt>
            <Clock size={13} /> Hours &amp; Access
          </dt>
          <dd>
            {meta.hours}
            <br />
            <small>{meta.vehicle}</small>
          </dd>
        </div>
        <div>
          <dt>
            <CloudSun size={13} /> Monsoon &amp; Dress
          </dt>
          <dd>
            <strong>Best:</strong> {meta.bestMonths}
            <br />
            <small>{meta.dressCode}</small>
          </dd>
        </div>
      </dl>

      {meta.monsoonNote && <p className="pc-monsoon-note">{meta.monsoonNote}</p>}

      <div className="pc-handoff-row">
        <a className="pc-handoff-btn primary" href={mapsUrl} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={13} /> Google Maps
        </a>
        <a className="pc-handoff-btn" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
          <Share2 size={13} /> WhatsApp
        </a>
        <a className="pc-handoff-btn" href={pickMeUrl} target="_blank" rel="noopener noreferrer">
          <Car size={13} /> PickMe
        </a>
        <a className="pc-handoff-btn" href={aff.booking} target="_blank" rel="noopener noreferrer">
          <BedDouble size={13} /> Booking.com
        </a>
        <a className="pc-handoff-btn" href={aff.agoda} target="_blank" rel="noopener noreferrer">
          <BedDouble size={13} /> Agoda
        </a>
        <a className="pc-handoff-btn" href={aff.getYourGuide} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={13} /> GetYourGuide
        </a>
        <a className="pc-handoff-btn" href={aff.viator} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={13} /> Viator
        </a>
        <a className="pc-handoff-btn" href={aff.twelveGo} target="_blank" rel="noopener noreferrer">
          <Train size={13} /> 12Go Trains
        </a>
        <a className="pc-handoff-btn" href={aff.airalo} target="_blank" rel="noopener noreferrer">
          <Wifi size={13} /> Airalo eSIM
        </a>
      </div>

      <a className="pc-report-link" href={reportUrl}>
        <Flag size={12} /> Report closed / fee changed
      </a>
    </section>
  )
}
