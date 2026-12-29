import React from 'react'
import { ExternalLink } from 'lucide-react'
import LegalPageLayout from './LegalPageLayout.jsx'
import { LEGAL_CONTACT, THIRD_PARTY_SERVICES } from '../data/legalPolicies.js'

export default function ThirdPartyPolicyPage({ onBack, onNavigate, onOpenCookiePrefs }) {
  return (
    <LegalPageLayout
      pageId="third-party"
      kicker="Third-Party Services, Affiliates & Attributions"
      icon={ExternalLink}
      title="Third-Party Services & Affiliates"
      subtitle={`External services, affiliate disclosures, and open-data attributions linked from ${LEGAL_CONTACT.brand}.`}
      onBack={onBack}
      onNavigate={onNavigate}
      onOpenCookiePrefs={onOpenCookiePrefs}
    >
      <p>
        {LEGAL_CONTACT.brand} is engineered with a strict Content Security Policy that blocks third-party scripts, ad
        networks, and tracking beacons inside the app. External third-party services are only contacted when you
        explicitly click an outbound link or opt into Google Sign-In.
      </p>

      <h3>Affiliate Disclosure</h3>
      <p>
        Some outbound travel handoff links (such as Booking.com, Agoda, GetYourGuide, Viator, 12Go Asia, and Airalo) may
        include an affiliate partner parameter when configured by the site operator. If you complete a booking on those
        sites, {LEGAL_CONTACT.brand} may earn a small referral commission at <strong>no additional cost to you</strong>.
        Those sites operate under their own privacy policies and cookie banners once you leave {LEGAL_CONTACT.brand}.
      </p>

      <h3>Third-Party Services &amp; Data Sources</h3>
      <div className="pc-legal-card-grid">
        {THIRD_PARTY_SERVICES.map((svc) => (
          <div key={svc.name} className="pc-legal-svc-card">
            <div className="pc-legal-svc-head">
              <span className="pc-legal-pill">{svc.category}</span>
              <strong>{svc.name}</strong>
            </div>
            <p>{svc.dataShared}</p>
            <div className="pc-legal-svc-foot">
              <small>{svc.license}</small>
              <a href={svc.policyUrl} target="_blank" rel="noopener noreferrer">
                <span>Provider Policy</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </LegalPageLayout>
  )
}
