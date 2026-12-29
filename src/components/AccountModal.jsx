import React, { useState } from 'react'
import { X, Mail, Lock, User, LogOut, Cloud, ShieldCheck, AlertCircle } from 'lucide-react'
import {
  SERVER_AUTH_ENABLED,
  serverSignIn,
  serverRegister,
  serverSignOut,
  getGoogleAuthUrl,
} from '../auth/serverAuthAdapter.js'

export default function AccountModal({ open, onClose, user, onAuthSuccess, tripCount, bookmarkCount, onOpenLegal }) {
  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  const googleUrl = getGoogleAuthUrl()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const nextUser =
        mode === 'signup'
          ? await serverRegister(name.trim(), email.trim(), password)
          : await serverSignIn(email.trim(), password)
      onAuthSuccess?.(nextUser)
      onClose()
    } catch (err) {
      setError(err.message || 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    setBusy(true)
    try {
      await serverSignOut()
      onAuthSuccess?.(null)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pc-modal-backdrop" role="dialog" aria-modal="true" aria-label="Account and Trip Sync" onClick={onClose}>
      <div className="pc-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pc-modal-head">
          <div>
            <h2>{user ? user.name : mode === 'signup' ? 'Create Account' : 'Sign In'}</h2>
            <p className="pc-modal-sub">
              Keep your saved trips, bookmarks, and route tracks synced across phone, tablet, and desktop.
            </p>
          </div>
          <button type="button" className="pc-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {user ? (
          <div className="pc-account-signed">
            <div className="pc-demo-banner">
              <ShieldCheck size={16} />
              <span>
                Signed in as <strong>{user.email}</strong> · {tripCount} trips · {bookmarkCount} saved places
              </span>
            </div>
            <button type="button" className="pc-btn-danger" disabled={busy} onClick={handleSignOut}>
              <LogOut size={15} />
              <span>{busy ? 'Signing out…' : 'Sign Out'}</span>
            </button>
          </div>
        ) : (
          <>
            <div className="pc-audience-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`pc-tab-chip${mode === 'signin' ? ' active' : ''}`}
                onClick={() => {
                  setMode('signin')
                  setError('')
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`pc-tab-chip${mode === 'signup' ? ' active' : ''}`}
                onClick={() => {
                  setMode('signup')
                  setError('')
                }}
              >
                Create Account
              </button>
            </div>

            {googleUrl ? (
              <a className="pc-google-btn" href={googleUrl} rel="noopener noreferrer">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
                  <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1Z" />
                  <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.7-4.9 6.8-4.9Z" />
                </svg>
                <span>Continue with Google</span>
              </a>
            ) : (
              <button
                type="button"
                className="pc-google-btn"
                onClick={() =>
                  setError(
                    'Google OAuth requires the Auth BFF (`npm run auth:bff` + `VITE_API_BASE_URL` + Google OAuth client keys). Your trips stay saved locally on this device in the meantime.',
                  )
                }
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
                  <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1Z" />
                  <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.7-4.9 6.8-4.9Z" />
                </svg>
                <span>Continue with Google</span>
              </button>
            )}

            <div className="pc-divider">
              <span>or use email</span>
            </div>

            <form className="pc-auth-form" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <label className="pc-field-group">
                  <span>Full Name</span>
                  <div className="pc-input-wrap">
                    <User size={15} />
                    <input
                      id="pc-auth-name"
                      name="name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </label>
              )}

              <label className="pc-field-group">
                <span>Email Address</span>
                <div className="pc-input-wrap">
                  <Mail size={15} />
                  <input
                    id="pc-auth-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </label>

              <label className="pc-field-group">
                <span>Password</span>
                <div className="pc-input-wrap">
                  <Lock size={15} />
                  <input
                    id="pc-auth-password"
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </label>

              {error && (
                <div className="pc-auth-error" role="alert">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="pc-btn-gold" style={{ width: '100%', justifyContent: 'center' }} disabled={busy}>
                <Cloud size={15} />
                <span>{busy ? 'Connecting…' : mode === 'signup' ? 'Create Account & Sync' : 'Sign In & Sync'}</span>
              </button>
            </form>

            <div className="pc-auth-note">
              <ShieldCheck size={14} />
              <span>
                {SERVER_AUTH_ENABLED
                  ? 'Protected by HttpOnly cookie sessions. Passwords are never stored in browser storage.'
                  : `Offline-first mode active (${tripCount} local trips, ${bookmarkCount} bookmarks stored on this device).`}{' '}
                {onOpenLegal && (
                  <>
                    <button type="button" className="pc-link-inline" onClick={() => onOpenLegal('privacy')}>
                      Privacy Policy
                    </button>
                    {' · '}
                    <button type="button" className="pc-link-inline" onClick={() => onOpenLegal('terms')}>
                      Terms
                    </button>
                  </>
                )}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
