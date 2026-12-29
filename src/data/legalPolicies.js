// Pocket Ceylon Legal Policies, Storage Inventory, Third-Party Disclosures & Cookie Consent Store
// Note: Contact details below use Pocket Ceylon sample placeholders for contributors/maintainers
// to update before a production release.

export const CONSENT_KEY = 'pc-cookie-consent-v1'
export const CONSENT_VERSION = '1.0'
export const POLICY_LAST_UPDATED = 'December 29, 2026'

export const LEGAL_CONTACT = {
  brand: 'Pocket Ceylon',
  entity: 'Pocket Ceylon Travel Atlas (Sample Entity)',
  infoEmail: 'info@pocketceylon.example',
  privacyEmail: 'privacy@pocketceylon.example',
  legalEmail: 'legal@pocketceylon.example',
  phone: '+94 11 000 0000',
  hotline: '+94 70 000 0000',
  address: 'No. 42, Galle Road, Colombo 03, Western Province, Sri Lanka (Sample Address)',
  jurisdiction: 'Democratic Socialist Republic of Sri Lanka',
}

export const POLICY_TABS = [
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'cookies', label: 'Cookie & Storage Policy' },
  { id: 'terms', label: 'Terms of Use' },
  { id: 'third-party', label: 'Third-Party & Affiliates' },
]

export const COOKIE_CATEGORIES = [
  {
    id: 'necessary',
    title: 'Strictly Necessary Cookies & Storage',
    required: true,
    description:
      'Required for core app operation, offline PWA caching, route/trip storage on your device, and authenticated session cookies (when account sync is enabled). These cannot be disabled.',
  },
  {
    id: 'preferences',
    title: 'Functional Preferences',
    required: false,
    description:
      'Remembers your chosen language (English / Sinhala / Tamil), lighting phase (Morning / Evening / Night), animation setting, audio narration mute state, and 3D vs. Low-Data 2D Lite mode.',
  },
  {
    id: 'analytics',
    title: 'Optional Analytics & Partner Measurement',
    required: false,
    description:
      'Pocket Ceylon currently loads zero third-party ad networks or tracking pixels. Enabling this allows privacy-friendly aggregate diagnostics if activated by the site operator in the future.',
  },
]

export const STORAGE_INVENTORY = [
  {
    name: '__Host-pc_sid / pc_sid',
    type: 'HttpOnly Cookie',
    category: 'Strictly Necessary',
    purpose: 'Signed HMAC-SHA256 authentication session cookie issued only when you sign in to the optional Auth BFF server.',
    retention: '7 days (cleared immediately on sign-out)',
  },
  {
    name: 'pc-cookie-consent-v1',
    type: 'localStorage',
    category: 'Strictly Necessary',
    purpose: 'Stores your cookie and storage consent choices and consent timestamp so the banner does not reappear every visit.',
    retention: 'Until cleared or consent is reset',
  },
  {
    name: 'pc-trips-v2 / pc-draft-v2 / pc-bookmarks-v3',
    type: 'localStorage',
    category: 'Strictly Necessary',
    purpose: 'Saves your custom Sri Lanka itineraries, active route draft, and bookmarked destinations offline on your device.',
    retention: 'Until you delete them or clear browser data',
  },
  {
    name: 'pc-pro-pass-sandbox',
    type: 'localStorage',
    category: 'Strictly Necessary',
    purpose: 'Tracks local Pro Offline Pass entitlement state when a trip pass is activated.',
    retention: '7 or 30 days (pass duration)',
  },
  {
    name: 'pc-arrival-seen',
    type: 'localStorage',
    category: 'Strictly Necessary',
    purpose: 'Timestamp used to skip repeating the animated splash screen within a 30-minute window.',
    retention: '30 minutes (TTL)',
  },
  {
    name: 'Session View State',
    type: 'sessionStorage',
    category: 'Strictly Necessary',
    purpose: 'Preserves your current map/panel navigation state during page reloads in the same browser tab.',
    retention: 'Cleared when browser tab closes',
  },
  {
    name: 'pc-shell-v1',
    type: 'Service Worker Cache',
    category: 'Strictly Necessary',
    purpose: 'Caches static app shell assets (HTML, icons, manifest, regional map tiles) for offline PWA use. Never caches /api/* or auth endpoints.',
    retention: 'Refreshed automatically on app update',
  },
  {
    name: 'pc-lang',
    type: 'localStorage',
    category: 'Functional Preferences',
    purpose: 'Remembers your selected interface language (EN, සිං, or த).',
    retention: 'Persistent until changed or cleared',
  },
  {
    name: 'pc-light / pc-lightAuto',
    type: 'localStorage',
    category: 'Functional Preferences',
    purpose: 'Stores your Sri Lanka lighting preference (Morning / Evening / Night) and auto-sync toggle.',
    retention: 'Persistent until changed or cleared',
  },
  {
    name: 'pc-motion / pc-voiceOff',
    type: 'localStorage',
    category: 'Functional Preferences',
    purpose: 'Remembers reduced-motion island animation toggle and audio tour mute state.',
    retention: 'Persistent until changed or cleared',
  },
  {
    name: 'Performance Mode (3D / 2D Lite)',
    type: 'localStorage',
    category: 'Functional Preferences',
    purpose: 'Remembers whether you selected Low-Data 2D Lite mode or 3D WebGL mode.',
    retention: 'Persistent until changed or cleared',
  },
]

export const THIRD_PARTY_SERVICES = [
  {
    name: 'OpenStreetMap Contributors',
    category: 'Map & Geospatial Data',
    dataShared: 'None in-app (map data is packaged offline). External links open openstreetmap.org when clicked.',
    policyUrl: 'https://wiki.osmfoundation.org/wiki/Privacy_Policy',
    license: 'ODbL (Open Database License)',
  },
  {
    name: 'Wikimedia Commons & Wikipedia',
    category: 'Editorial & Photography Attribution',
    dataShared: 'Images are bundled locally. External citation/article links open wikimedia.org or wikipedia.org only when you click them.',
    policyUrl: 'https://foundation.wikimedia.org/wiki/Policy:Privacy_policy',
    license: 'CC BY / CC BY-SA (per-photo credits in app)',
  },
  {
    name: 'Google OAuth (Optional Sign-In)',
    category: 'Authentication Provider',
    dataShared: 'Only when you click "Continue with Google" on a deployment with Auth BFF enabled: receives your basic OpenID profile (name and email) to sync saved trips.',
    policyUrl: 'https://policies.google.com/privacy',
    license: 'Optional opt-in',
  },
  {
    name: 'Google Maps, PickMe & WhatsApp',
    category: 'External Travel Handoffs',
    dataShared: 'No embedded scripts or trackers. Clicking a handoff opens an external link with the destination coordinates or itinerary text you chose to share.',
    policyUrl: 'https://policies.google.com/privacy',
    license: 'User-initiated outbound links',
  },
  {
    name: 'Booking.com, Agoda, GetYourGuide, Viator, 12Go Asia & Airalo',
    category: 'Affiliate & Travel Booking Partners',
    dataShared: 'Zero embedded tracking pixels or ad scripts. Outbound links may contain a partner/affiliate referral parameter (only when configured) so Pocket Ceylon can earn a small commission at no extra cost to you.',
    policyUrl: 'https://www.booking.com/content/privacy.html',
    license: 'Affiliate disclosure — outbound links only',
  },
  {
    name: 'Sri Lanka Tourism, UNESCO & National Parks References',
    category: 'Official Reference Links',
    dataShared: 'Outbound informational links only (srilanka.travel, whc.unesco.org, botanicgardens.gov.lk, nationalzoo.gov.lk).',
    policyUrl: 'https://www.srilanka.travel/',
    license: 'External informational references',
  },
]

export const DEFAULT_CONSENT = {
  version: CONSENT_VERSION,
  necessary: true,
  preferences: true,
  analytics: false,
  updatedAt: null,
}

function normalizeConsent(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    version: typeof raw.version === 'string' ? raw.version : CONSENT_VERSION,
    necessary: true,
    preferences: Boolean(raw.preferences),
    analytics: Boolean(raw.analytics),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
  }
}

export function readCookieConsent(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null
  try {
    const raw = storage.getItem(CONSENT_KEY)
    if (!raw) return null
    return normalizeConsent(JSON.parse(raw))
  } catch {
    return null
  }
}

export function saveCookieConsent(
  choices,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
) {
  const record = {
    version: CONSENT_VERSION,
    necessary: true,
    preferences: Boolean(choices?.preferences),
    analytics: Boolean(choices?.analytics),
    updatedAt: new Date().toISOString(),
  }
  if (storage) {
    try {
      storage.setItem(CONSENT_KEY, JSON.stringify(record))
    } catch {
      // ignore storage quota / private-browsing errors
    }
  }
  return record
}

export function clearCookieConsent(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return
  try {
    storage.removeItem(CONSENT_KEY)
  } catch {
    // ignore
  }
}
