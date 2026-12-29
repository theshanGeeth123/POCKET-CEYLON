// Pocket Ceylon 4-Pillar Monetization & Sri Lanka Partner Ecosystem
// 1. Free for Locals & Core Web (never paywall Sri Lankan locals)
// 2. Zero-Friction Affiliate Commissions (strictly HTTPS domain-allowlisted, zero tracking pixels)
// 3. Tourist "Pro Offline Pass" ($4.99 / $7.99 one-time trip pass)
// 4. B2B Verified Partner Listings (Boutique Stays, Tuk-Tuk Rentals, Licensed Safari Operators)

const ENV = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {}

export const FREE_CORE_FEATURES = [
  '100% free browsing across all 25 Sri Lankan districts',
  'Offline-capable route planning & 654 KB mobile road skeleton',
  'One-tap WhatsApp itinerary & place sharing',
  'Basic regional corridor offline packs (PWA)',
]

export const PRO_PASS_PLANS = [
  {
    id: 'pro-7d',
    name: '7-Day Trip Pass',
    priceUSD: '$4.99',
    billing: 'One-time payment · No subscription',
    badge: 'Popular for short trips',
    features: [
      'Full offline island pack (all 4 regional road tiles + full road graph)',
      'Unlimited custom multi-day PDF & WhatsApp itinerary guides',
      'All 200 curated Sri Lanka guides with monsoon & fee matrix',
      'Offline trilingual audio guides (EN / සිං / த)',
    ],
  },
  {
    id: 'pro-30d',
    name: '30-Day Full Island Pass',
    priceUSD: '$7.99',
    billing: 'One-time payment · No subscription',
    badge: 'Best Value',
    features: [
      'Everything in the 7-Day Trip Pass for 30 days',
      'Verified hidden gems & 4x4 / estate access notes',
      'Priority offline map updates & tuk-tuk road alerts',
      'Shareable family/group trip pass export',
    ],
  },
]

export const B2B_LISTING_TIERS = [
  {
    id: 'b2b-boutique',
    name: 'Boutique Stay / Registered Guide',
    priceLKR: 'LKR 15,000 / mo',
    priceUSD: '~$49 / mo',
    perks: 'Verified Partner badge on matching route legs, direct booking link, QR table tent kit.',
  },
  {
    id: 'b2b-operator',
    name: 'Tuk-Tuk Fleet / Safari Operator',
    priceLKR: 'LKR 35,000 / mo',
    priceUSD: '~$115 / mo',
    perks: 'Co-branded offline route packs for renters, featured safari/transfer card, SLTDA license badge.',
  },
]

export const VERIFIED_PARTNERS = [
  {
    id: 'partner-tuktuk',
    category: 'Tuk-Tuk Rental',
    name: 'Negombo & Ella Self-Drive Tuk-Tuk Partners',
    region: 'Negombo · Ella · Weligama',
    note: 'Pre-loaded with Pocket Ceylon offline corridor packs & hill-country driving guides.',
    badge: 'Verified Partner',
  },
  {
    id: 'partner-safari',
    category: 'Licensed Safari Operator',
    name: 'SLTDA-Licensed Yala & Udawalawe Jeep Guides',
    region: 'Tissamaharama · Udawalawe · Minneriya',
    note: 'Ethical wildlife viewing, verified park gate entry & transparent jeep tariffs.',
    badge: 'SLTDA Verified',
  },
  {
    id: 'partner-stays',
    category: 'Boutique Stays & Surf Camps',
    name: 'Curated South & Hill Country Stays',
    region: 'Galle Fort · Hiriketiya · Ella · Arugam Bay',
    note: 'Hand-picked local hosts offering free offline area guide QR codes for guests.',
    badge: 'Verified Host',
  },
]

// Strictly HTTPS domain-allowlisted affiliate link builders (zero third-party scripts/pixels)
export function buildAffiliateLinks(queryName = 'Sri Lanka') {
  const q = encodeURIComponent(queryName)
  const bookingAid = ENV.VITE_BOOKING_AID ? `&aid=${encodeURIComponent(ENV.VITE_BOOKING_AID)}` : ''
  const agodaCid = ENV.VITE_AGODA_CID ? `&cid=${encodeURIComponent(ENV.VITE_AGODA_CID)}` : ''
  const gygPid = ENV.VITE_GYG_PID ? `&partner_id=${encodeURIComponent(ENV.VITE_GYG_PID)}` : ''
  const viatorPid = ENV.VITE_VIATOR_PID ? `&pid=${encodeURIComponent(ENV.VITE_VIATOR_PID)}` : ''
  const twelveGoRef = ENV.VITE_12GO_AID ? `?z=${encodeURIComponent(ENV.VITE_12GO_AID)}` : ''
  const airaloRef = ENV.VITE_AIRALO_REF ? `?ref=${encodeURIComponent(ENV.VITE_AIRALO_REF)}` : ''

  return {
    booking: `https://www.booking.com/searchresults.html?ss=${q}${bookingAid}`,
    agoda: `https://www.agoda.com/search?text=${q}${agodaCid}`,
    getYourGuide: `https://www.getyourguide.com/s/?q=${q}${gygPid}`,
    viator: `https://www.viator.com/searchResults/all?text=${q}${viatorPid}`,
    twelveGo: `https://12go.asia/en/travel/sri-lanka${twelveGoRef}`,
    airalo: `https://www.airalo.com/sri-lanka-esim${airaloRef}`,
  }
}

const PRO_PASS_KEY = 'pc-pro-pass-sandbox'

export function getProPassState() {
  try {
    const raw = JSON.parse(localStorage.getItem(PRO_PASS_KEY) || 'null')
    if (raw && raw.active && (!raw.expiresAt || Date.now() < raw.expiresAt)) return raw
    return null
  } catch {
    return null
  }
}

export function activateSandboxProPass(planId = 'pro-7d') {
  const days = planId === 'pro-30d' ? 30 : 7
  const state = {
    active: true,
    planId,
    sandbox: true,
    activatedAt: Date.now(),
    expiresAt: Date.now() + days * 86400_000,
  }
  try {
    localStorage.setItem(PRO_PASS_KEY, JSON.stringify(state))
  } catch {
    // ignore storage quota errors
  }
  return state
}

export function clearSandboxProPass() {
  try {
    localStorage.removeItem(PRO_PASS_KEY)
  } catch {
    // ignore
  }
}
