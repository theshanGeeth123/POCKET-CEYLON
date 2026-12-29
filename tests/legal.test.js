import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CONSENT_KEY,
  CONSENT_VERSION,
  COOKIE_CATEGORIES,
  LEGAL_CONTACT,
  POLICY_TABS,
  STORAGE_INVENTORY,
  THIRD_PARTY_SERVICES,
  readCookieConsent,
  saveCookieConsent,
  clearCookieConsent,
} from '../src/data/legalPolicies.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

test('Cookie consent store handles first visit, save, normalize, corrupt JSON, and clear', () => {
  const storage = createMemoryStorage()
  assert.equal(readCookieConsent(storage), null)

  const saved = saveCookieConsent({ necessary: false, preferences: false, analytics: true }, storage)
  assert.equal(saved.version, CONSENT_VERSION)
  assert.equal(saved.necessary, true)
  assert.equal(saved.preferences, false)
  assert.equal(saved.analytics, true)
  assert.ok(typeof saved.updatedAt === 'string' && saved.updatedAt.length > 10)

  const reloaded = readCookieConsent(storage)
  assert.deepEqual(reloaded, saved)

  storage.setItem(CONSENT_KEY, '{not-valid-json')
  assert.equal(readCookieConsent(storage), null)

  clearCookieConsent(storage)
  assert.equal(storage.getItem(CONSENT_KEY), null)
})

test('Legal policies include all required tabs, storage inventory, third-party HTTPS links, and Pocket Ceylon sample contacts', () => {
  const tabIds = POLICY_TABS.map((t) => t.id)
  assert.deepEqual(tabIds, ['privacy', 'cookies', 'terms', 'third-party'])

  assert.ok(COOKIE_CATEGORIES.some((c) => c.id === 'necessary' && c.required === true))
  assert.ok(COOKIE_CATEGORIES.some((c) => c.id === 'preferences' && c.required === false))
  assert.ok(COOKIE_CATEGORIES.some((c) => c.id === 'analytics' && c.required === false))

  assert.ok(STORAGE_INVENTORY.length >= 8)
  for (const row of STORAGE_INVENTORY) {
    assert.ok(row.name && row.type && row.category && row.purpose && row.retention)
  }

  assert.ok(THIRD_PARTY_SERVICES.length >= 5)
  for (const svc of THIRD_PARTY_SERVICES) {
    assert.ok(svc.name && svc.category && svc.dataShared && svc.license)
    assert.ok(svc.policyUrl.startsWith('https://'), `Expected https policy URL for ${svc.name}`)
  }

  assert.equal(LEGAL_CONTACT.brand, 'Pocket Ceylon')
  assert.ok(LEGAL_CONTACT.infoEmail.includes('pocketceylon'))
  assert.ok(LEGAL_CONTACT.privacyEmail.includes('pocketceylon'))
  assert.ok(LEGAL_CONTACT.phone.startsWith('+94'))
})
