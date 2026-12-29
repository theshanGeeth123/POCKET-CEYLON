import React from 'react'
import { FileText } from 'lucide-react'
import LegalPageLayout from './LegalPageLayout.jsx'
import { LEGAL_CONTACT } from '../data/legalPolicies.js'

export default function TermsOfUsePage({ onBack, onNavigate, onOpenCookiePrefs }) {
  return (
    <LegalPageLayout
      pageId="terms"
      kicker="Terms of Use & Travel Disclaimer"
      icon={FileText}
      title="Terms of Use"
      subtitle={`Rules, travel planning disclaimers, Pro Offline Pass terms, and governing law for ${LEGAL_CONTACT.brand}.`}
      onBack={onBack}
      onNavigate={onNavigate}
      onOpenCookiePrefs={onOpenCookiePrefs}
    >
      <p>
        By accessing or using {LEGAL_CONTACT.brand}, you agree to these Terms of Use. If you do not agree, please
        discontinue use of the application.
      </p>

      <h3>1. Travel Information &amp; Safety Disclaimer</h3>
      <ul>
        <li>
          <strong>Planning Estimates Only:</strong> Driving times, walking routes, entry fees (LKR/USD), opening hours,
          and monsoon advisories are provided for planning convenience and may change without notice.
        </li>
        <li>
          <strong>Verify Locally:</strong> Always confirm road closures, weather/monsoon warnings, wildlife park
          regulations, and official ticket tariffs with local authorities or licensed guides before travelling.
        </li>
        <li>
          <strong>Navigation Safety:</strong> Do not interact with the 3D map or route planner while driving or
          operating a tuk-tuk or vehicle.
        </li>
      </ul>

      <h3>2. Free Core, Pro Offline Passes &amp; B2B Partner Listings</h3>
      <ul>
        <li>Core browsing, route planning, and WhatsApp sharing are provided free of charge.</li>
        <li>
          Optional one-time Pro Offline Passes ($4.99 / $7.99) and B2B Verified Partner listings are subject to
          applicable pricing, refund, and verification terms presented at checkout or onboarding.
        </li>
        <li>
          Verified Partner badges indicate partner onboarding at the time of review; {LEGAL_CONTACT.brand} is not a
          travel agency, transport operator, or accommodation provider and is not liable for third-party services.
        </li>
      </ul>

      <h3>3. Acceptable Use &amp; Intellectual Property</h3>
      <p>
        You agree not to misuse the service, attempt unauthorized access to backend APIs, or scrape/redistribute
        proprietary app assets in violation of their licenses. OpenStreetMap data is licensed under ODbL and bundled
        Wikimedia photographs remain under their respective Creative Commons licenses.
      </p>

      <h3>4. Limitation of Liability &amp; Governing Law</h3>
      <p>
        {LEGAL_CONTACT.brand} is provided &ldquo;as is&rdquo; without warranties of any kind. To the fullest extent
        permitted by law, {LEGAL_CONTACT.entity} shall not be liable for indirect, incidental, or travel-related losses
        arising from use of the app. These terms are governed by the laws of {LEGAL_CONTACT.jurisdiction}.
      </p>

      <h3>5. Legal Inquiries</h3>
      <p>
        Questions regarding these terms may be sent to{' '}
        <a href={`mailto:${LEGAL_CONTACT.legalEmail}`}>{LEGAL_CONTACT.legalEmail}</a> or{' '}
        <a href={`mailto:${LEGAL_CONTACT.infoEmail}`}>{LEGAL_CONTACT.infoEmail}</a>.
      </p>
    </LegalPageLayout>
  )
}
