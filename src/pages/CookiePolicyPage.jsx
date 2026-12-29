import React from 'react'
import { Cookie, SlidersHorizontal } from 'lucide-react'
import LegalPageLayout from './LegalPageLayout.jsx'
import { LEGAL_CONTACT, STORAGE_INVENTORY } from '../data/legalPolicies.js'

export default function CookiePolicyPage({ onBack, onNavigate, onOpenCookiePrefs }) {
  return (
    <LegalPageLayout
      pageId="cookies"
      kicker="Cookie & Local Storage Policy"
      icon={Cookie}
      title="Cookie & Storage Policy"
      subtitle={`Complete inventory of cookies, localStorage keys, sessionStorage, and offline PWA caches used by ${LEGAL_CONTACT.brand}.`}
      onBack={onBack}
      onNavigate={onNavigate}
      onOpenCookiePrefs={onOpenCookiePrefs}
    >
      <p>
        To work reliably offline and remember your travel plans, {LEGAL_CONTACT.brand} uses browser storage technologies
        (<code>localStorage</code>, <code>sessionStorage</code>, Service Worker Cache) and one strictly necessary
        HttpOnly session cookie when you sign in. We do <strong>not</strong> use third-party advertising cookies or
        cross-site tracking cookies.
      </p>

      <div className="pc-legal-action-row">
        <button type="button" className="pc-btn-gold" onClick={onOpenCookiePrefs}>
          <SlidersHorizontal size={14} />
          <span>Manage Cookie Preferences</span>
        </button>
      </div>

      <h3>Complete Cookie &amp; Browser Storage Inventory</h3>
      <div className="pc-legal-table-wrap">
        <table className="pc-legal-table">
          <thead>
            <tr>
              <th>Key / Name</th>
              <th>Mechanism</th>
              <th>Category</th>
              <th>Purpose</th>
              <th>Retention</th>
            </tr>
          </thead>
          <tbody>
            {STORAGE_INVENTORY.map((row) => (
              <tr key={row.name}>
                <td>
                  <code>{row.name}</code>
                </td>
                <td>{row.type}</td>
                <td>
                  <span className="pc-legal-pill">{row.category}</span>
                </td>
                <td>{row.purpose}</td>
                <td>{row.retention}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Controlling or Clearing Storage</h3>
      <p>
        You can update your consent anytime via <strong>Cookie Settings</strong>, or clear all site data, cookies, and
        offline caches through your browser&rsquo;s privacy settings. Disabling strictly necessary storage may prevent
        saving trips, bookmarks, or offline packs.
      </p>
    </LegalPageLayout>
  )
}
