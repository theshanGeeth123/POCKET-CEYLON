import React, { useState } from 'react'
import { X, Check, ShieldCheck, Sparkles, Building2, Mail, Globe } from 'lucide-react'
import {
  FREE_CORE_FEATURES,
  PRO_PASS_PLANS,
  B2B_LISTING_TIERS,
} from '../data/monetization.js'

export default function ProPassModal({ open, onClose }) {
  const [tab, setTab] = useState('tourist')

  if (!open) return null

  const checkoutUrl = import.meta.env.VITE_CHECKOUT_URL || ''

  function handleActivate(plan) {
    if (checkoutUrl && checkoutUrl.startsWith('https://')) {
      window.open(`${checkoutUrl}?plan=${encodeURIComponent(plan.id)}`, '_blank', 'noopener,noreferrer')
      return
    }
    window.location.href = `mailto:hello@itsallan.me?subject=${encodeURIComponent(`Pocket Ceylon ${plan.name} Inquiry`)}`
  }

  return (
    <div className="pc-modal-backdrop" role="dialog" aria-modal="true" aria-label="Passes and Partner Plans" onClick={onClose}>
      <div className="pc-modal-card pc-pass-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pc-modal-head">
          <div>
            <h2>Pocket Ceylon Passes &amp; Partners</h2>
            <p className="pc-modal-sub">
              Always free for Sri Lankan locals &amp; core web. One-time offline passes for tourists &amp; B2B listings.
            </p>
          </div>
          <button type="button" className="pc-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="pc-audience-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tourist'}
            className={`pc-tab-chip${tab === 'tourist' ? ' active' : ''}`}
            onClick={() => setTab('tourist')}
          >
            <Globe size={13} style={{ display: 'inline', marginRight: 5, verticalAlign: '-2px' }} />
            Free Core &amp; Pro Offline Pass
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'b2b'}
            className={`pc-tab-chip${tab === 'b2b' ? ' active' : ''}`}
            onClick={() => setTab('b2b')}
          >
            <Building2 size={13} style={{ display: 'inline', marginRight: 5, verticalAlign: '-2px' }} />
            B2B Verified Partners
          </button>
        </div>

        {tab === 'tourist' ? (
          <div className="pc-pass-grid">
            <div className="pc-pass-card free-card">
              <span className="pc-biome-tag">Free Forever</span>
              <h3>Free for Locals &amp; Core Web</h3>
              <div className="pc-price">LKR 0 / $0</div>
              <ul className="pc-check-list">
                {FREE_CORE_FEATURES.map((f) => (
                  <li key={f}>
                    <Check size={14} /> <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {PRO_PASS_PLANS.map((plan) => (
              <div key={plan.id} className="pc-pass-card pro-card">
                <span className="pc-biome-tag">{plan.badge}</span>
                <h3>{plan.name}</h3>
                <div className="pc-price">
                  {plan.priceUSD} <small>{plan.billing}</small>
                </div>
                <ul className="pc-check-list">
                  {plan.features.map((f) => (
                    <li key={f}>
                      <Check size={14} /> <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="pc-btn-gold"
                  style={{ width: '100%', justifyContent: 'center', marginTop: 'auto' }}
                  onClick={() => handleActivate(plan)}
                >
                  <Sparkles size={14} />
                  <span>{checkoutUrl ? `Get ${plan.name}` : `Request ${plan.name}`}</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="pc-pass-grid">
            {B2B_LISTING_TIERS.map((tier) => (
              <div key={tier.id} className="pc-pass-card">
                <span className="pc-biome-tag">B2B Verified Partner</span>
                <h3>{tier.name}</h3>
                <div className="pc-price">
                  {tier.priceLKR} <small>{tier.priceUSD}</small>
                </div>
                <p className="pc-modal-sub" style={{ marginBottom: 12 }}>
                  {tier.perks}
                </p>
                <a
                  className="pc-btn-gold"
                  style={{ width: '100%', justifyContent: 'center', textDecoration: 'none', marginTop: 'auto' }}
                  href={`mailto:hello@itsallan.me?subject=${encodeURIComponent(`Pocket Ceylon B2B Partner Inquiry: ${tier.name}`)}`}
                >
                  <Mail size={14} />
                  <span>Apply as Verified Partner</span>
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
