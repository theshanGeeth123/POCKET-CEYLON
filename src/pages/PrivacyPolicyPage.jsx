import React from 'react'
import { ShieldCheck, Mail, Phone, MapPin } from 'lucide-react'
import LegalPageLayout from './LegalPageLayout.jsx'
import { LEGAL_CONTACT } from '../data/legalPolicies.js'

export default function PrivacyPolicyPage({ onBack, onNavigate, onOpenCookiePrefs }) {
  return (
    <LegalPageLayout
      pageId="privacy"
      kicker="Privacy Policy"
      icon={ShieldCheck}
      title="Privacy Policy"
      subtitle={`How ${LEGAL_CONTACT.brand} handles local device data, optional account sync, and opt-in location across Sri Lanka.`}
      onBack={onBack}
      onNavigate={onNavigate}
      onOpenCookiePrefs={onOpenCookiePrefs}
    >
      <p>
        <strong>{LEGAL_CONTACT.brand}</strong> is built as an offline-first Sri Lanka travel atlas. We collect the
        minimum amount of data required to run the app, never sell personal data, and do not embed third-party
        advertising trackers or behavioral profiling scripts.
      </p>

      <h3>1. Information We Collect &amp; Process</h3>
      <ul>
        <li>
          <strong>Local Device Data (Stored on Your Device):</strong> Saved trips, custom route drafts, bookmarked
          places, language selection, lighting preference, 3D/2D Lite mode, and cookie consent choices are stored
          locally in your browser (<code>localStorage</code> / <code>sessionStorage</code>) and never leave your device
          unless you explicitly sign in to cloud sync.
        </li>
        <li>
          <strong>Optional Account &amp; Trip Sync:</strong> If you create an account or sign in with Google on a
          deployment running the optional Auth BFF server, we process your display name, email address, salted{' '}
          <code>scrypt</code> password hash (for email accounts), and synced trip itineraries.
        </li>
        <li>
          <strong>Opt-In Location (&ldquo;Locate Me&rdquo;):</strong> Browser geolocation is strictly user-initiated.
          Coordinates are processed ephemerally in memory to estimate sights within an approximate 25 km radius in Sri
          Lanka. Exact GPS coordinates are never stored on our servers or persisted to <code>localStorage</code>, and
          background location tracking is never used.
        </li>
        <li>
          <strong>Custom Guide Photos:</strong> Photos you attach to personal PDF travel guides are processed locally in
          your browser with EXIF metadata (such as camera GPS tags) stripped automatically before export.
        </li>
        <li>
          <strong>Security &amp; Rate-Limiting Logs:</strong> When the optional Auth BFF server is used, your IP address
          is held transiently in memory for 60-second rate-limiting to prevent abuse.
        </li>
      </ul>

      <h3>2. How We Use Your Data</h3>
      <ul>
        <li>To render interactive maps, calculate offline driving/walking routes, and generate A4 PDF guides.</li>
        <li>To remember your accessibility, language (English, Sinhala, Tamil), and Low-Data mode settings.</li>
        <li>To authenticate your optional account and sync saved trips across your devices.</li>
        <li>To respond to support inquiries, data correction reports, or B2B partner applications.</li>
      </ul>

      <h3>3. Security &amp; Data Protection</h3>
      <p>
        {LEGAL_CONTACT.brand} enforces a strict Content Security Policy (<code>default-src &apos;self&apos;</code>),{' '}
        <code>no-referrer</code> headers, HttpOnly/SameSite signed session cookies for optional authentication, and zero
        storage of passwords or JWTs in browser storage.
      </p>

      <h3>4. Your Privacy Rights (PDPA Sri Lanka &amp; GDPR)</h3>
      <p>
        Under the Sri Lanka Personal Data Protection Act No. 9 of 2022 (PDPA), GDPR, and similar laws, you have the
        right to access, correct, export (via JSON trip backup), or delete your data, and to withdraw cookie/location
        consent at any time. You can clear all local data directly from your browser settings or contact us for account
        deletion.
      </p>

      <h3>5. Children&rsquo;s Privacy</h3>
      <p>
        {LEGAL_CONTACT.brand} is a general-audience travel planning tool and does not knowingly collect personal data
        from children under 13 (or 16 where applicable by local law).
      </p>

      <h3>6. Contact &amp; Data Protection Officer</h3>
      <div className="pc-legal-contact-card">
        <div>
          <Mail size={14} /> Privacy:{' '}
          <a href={`mailto:${LEGAL_CONTACT.privacyEmail}`}>{LEGAL_CONTACT.privacyEmail}</a> · General:{' '}
          <a href={`mailto:${LEGAL_CONTACT.infoEmail}`}>{LEGAL_CONTACT.infoEmail}</a>
        </div>
        <div>
          <Phone size={14} /> {LEGAL_CONTACT.phone} / {LEGAL_CONTACT.hotline} (Sample Numbers)
        </div>
        <div>
          <MapPin size={14} /> {LEGAL_CONTACT.address}
        </div>
      </div>
    </LegalPageLayout>
  )
}
