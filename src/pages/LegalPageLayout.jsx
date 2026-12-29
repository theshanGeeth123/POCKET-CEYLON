import React, { useEffect } from 'react'
import { ArrowLeft, ChevronRight, Cookie, Info } from 'lucide-react'
import { LEGAL_CONTACT, POLICY_LAST_UPDATED, POLICY_TABS } from '../data/legalPolicies.js'

export default function LegalPageLayout({
  pageId,
  kicker,
  icon: Icon,
  title,
  subtitle,
  onBack,
  onNavigate,
  onOpenCookiePrefs,
  children,
}) {
  useEffect(() => {
    window.scrollTo?.(0, 0)
  }, [pageId])

  const otherPages = POLICY_TABS.filter((item) => item.id !== pageId)

  return (
    <div className="pc-legal-page" role="region" aria-labelledby="pc-legal-page-title">
      <div className="pc-legal-page-inner">
        <div className="pc-legal-page-topbar">
          <button type="button" className="pc-btn-secondary" onClick={onBack}>
            <ArrowLeft size={15} />
            <span>Back to Pocket Ceylon</span>
          </button>
          <button type="button" className="pc-btn-secondary" onClick={onOpenCookiePrefs}>
            <Cookie size={15} />
            <span>Cookie Settings</span>
          </button>
        </div>

        <div className="pc-legal-page-hero">
          <div className="pc-legal-kicker">
            {Icon && <Icon size={15} />}
            <span>{kicker}</span>
          </div>
          <h1 id="pc-legal-page-title">{title}</h1>
          <p className="pc-legal-page-sub">{subtitle}</p>
          <div className="pc-legal-page-meta">
            <span>{LEGAL_CONTACT.brand}</span>
            <span aria-hidden="true">·</span>
            <span>Last updated {POLICY_LAST_UPDATED}</span>
          </div>
        </div>

        <div className="pc-legal-notice" role="note">
          <Info size={15} />
          <span>
            Standard policy template populated with sample {LEGAL_CONTACT.brand} contact details (
            <code>{LEGAL_CONTACT.infoEmail}</code>, <code>{LEGAL_CONTACT.phone}</code>). Replace placeholder details
            with your production entity information before commercial launch.
          </span>
        </div>

        <article className="pc-legal-page-card pc-legal-article">{children}</article>

        <footer className="pc-legal-page-footer" aria-label="Other legal policies">
          <div className="pc-legal-page-footer-head">
            <strong>Related Legal Documents</strong>
          </div>
          <div className="pc-legal-page-links">
            {otherPages.map((item) => (
              <button
                key={item.id}
                type="button"
                className="pc-legal-page-link-card"
                onClick={() => onNavigate(item.id)}
              >
                <span>{item.label}</span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
        </footer>
      </div>
    </div>
  )
}
