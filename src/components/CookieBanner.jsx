import React, { useState, useEffect } from 'react'
import { Cookie, SlidersHorizontal, Check, ShieldCheck, X } from 'lucide-react'
import {
  COOKIE_CATEGORIES,
  DEFAULT_CONSENT,
  readCookieConsent,
  saveCookieConsent,
} from '../data/legalPolicies.js'

export default function CookieBanner({ forceOpen = false, onClosePrefs, onOpenPolicy }) {
  const [saved, setSaved] = useState(() => readCookieConsent())
  const [customizing, setCustomizing] = useState(false)
  const [choices, setChoices] = useState(() => ({
    preferences: saved ? saved.preferences : DEFAULT_CONSENT.preferences,
    analytics: saved ? saved.analytics : DEFAULT_CONSENT.analytics,
  }))

  useEffect(() => {
    if (forceOpen) {
      const current = readCookieConsent()
      setSaved(current)
      setChoices({
        preferences: current ? current.preferences : DEFAULT_CONSENT.preferences,
        analytics: current ? current.analytics : DEFAULT_CONSENT.analytics,
      })
      setCustomizing(true)
    }
  }, [forceOpen])

  const visible = forceOpen || !saved
  if (!visible) return null

  function commit(nextChoices) {
    const record = saveCookieConsent(nextChoices)
    setSaved(record)
    setChoices({ preferences: record.preferences, analytics: record.analytics })
    setCustomizing(false)
    onClosePrefs?.()
  }

  function handleAcceptAll() {
    commit({ preferences: true, analytics: true })
  }

  function handleEssentialOnly() {
    commit({ preferences: false, analytics: false })
  }

  function handleSaveCustom() {
    commit(choices)
  }

  function handleDismissPrefs() {
    setCustomizing(false)
    onClosePrefs?.()
  }

  if (customizing) {
    return (
      <div
        className="pc-modal-backdrop pc-legal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pc-cookie-prefs-title"
        onClick={forceOpen ? handleDismissPrefs : undefined}
      >
        <div className="pc-modal-card pc-cookie-prefs-modal" onClick={(e) => e.stopPropagation()}>
          <div className="pc-modal-head">
            <div>
              <h2 id="pc-cookie-prefs-title">Cookie &amp; Storage Preferences</h2>
              <p className="pc-modal-sub">
                Choose which browser storage categories Pocket Ceylon may use. We never load third-party ad trackers.
              </p>
            </div>
            {forceOpen && (
              <button
                type="button"
                className="pc-icon-btn"
                onClick={handleDismissPrefs}
                aria-label="Close cookie preferences"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <div className="pc-cookie-cat-list">
            {COOKIE_CATEGORIES.map((cat) => {
              const checked = cat.required ? true : Boolean(choices[cat.id])
              return (
                <div key={cat.id} className="pc-cookie-cat-row">
                  <div className="pc-cookie-cat-copy">
                    <div className="pc-cookie-cat-title">
                      <strong>{cat.title}</strong>
                      {cat.required && <span className="pc-legal-pill">Always Active</span>}
                    </div>
                    <p>{cat.description}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={cat.title}
                    disabled={cat.required}
                    className={`pc-switch${checked ? ' is-on' : ''}${cat.required ? ' is-locked' : ''}`}
                    onClick={() =>
                      !cat.required && setChoices((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))
                    }
                  >
                    <span className="pc-switch-thumb" />
                  </button>
                </div>
              )
            })}
          </div>

          <div className="pc-cookie-links">
            <button
              type="button"
              className="pc-link-inline"
              onClick={() => {
                handleDismissPrefs()
                onOpenPolicy?.('privacy')
              }}
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              className="pc-link-inline"
              onClick={() => {
                handleDismissPrefs()
                onOpenPolicy?.('cookies')
              }}
            >
              Full Cookie &amp; Storage Inventory
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              className="pc-link-inline"
              onClick={() => {
                handleDismissPrefs()
                onOpenPolicy?.('third-party')
              }}
            >
              Third-Party Services
            </button>
          </div>

          <div className="pc-modal-footer">
            <button type="button" className="pc-btn-secondary" onClick={handleEssentialOnly}>
              Essential Only
            </button>
            <button type="button" className="pc-btn-secondary" onClick={handleSaveCustom}>
              <Check size={14} />
              <span>Save Preferences</span>
            </button>
            <button type="button" className="pc-btn-gold" onClick={handleAcceptAll}>
              Accept All
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <aside
      className="pc-cookie-banner"
      role="region"
      aria-label="Cookie and privacy notice"
      aria-live="polite"
    >
      <div className="pc-cookie-banner-body">
        <div className="pc-cookie-banner-icon" aria-hidden="true">
          <Cookie size={18} />
        </div>
        <div className="pc-cookie-banner-text">
          <strong>Your privacy on Pocket Ceylon</strong>
          <p>
            We use essential browser storage for offline maps and saved trips, plus optional preference storage for
            language, lighting, and 3D/Low-Data mode. Zero third-party ad trackers.{' '}
            <button type="button" className="pc-link-inline" onClick={() => onOpenPolicy?.('privacy')}>
              Privacy Policy
            </button>{' '}
            ·{' '}
            <button type="button" className="pc-link-inline" onClick={() => onOpenPolicy?.('cookies')}>
              Cookie Policy
            </button>
          </p>
        </div>
      </div>
      <div className="pc-cookie-banner-actions">
        <button type="button" className="pc-btn-secondary" onClick={() => setCustomizing(true)}>
          <SlidersHorizontal size={13} />
          <span>Customize</span>
        </button>
        <button type="button" className="pc-btn-secondary" onClick={handleEssentialOnly}>
          Essential Only
        </button>
        <button type="button" className="pc-btn-gold" onClick={handleAcceptAll}>
          <ShieldCheck size={14} />
          <span>Accept All</span>
        </button>
      </div>
    </aside>
  )
}
