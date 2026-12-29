import React, { useState, useRef } from 'react'
import { Camera, X } from 'lucide-react'
import { useText } from './i18n.js'
import { imageFor, credits, picture } from './catalog.js'
import { Art } from './UI.jsx'

// Only a downscaled copy of decoded pixels lives in this page's memory.
// Neither a filename, EXIF tags, nor source coordinates enter the itinerary.
async function readPhoto(file) {
  if (!file) return
  if (file.size > 15 * 1024 * 1024) throw Error('size')
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error('format')
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.9)
  } finally {
    bitmap.close()
  }
}
export default function GuidePhotos({ places, custom, setCustom, loading, working, change }) {
  const { t, name } = useText()
  const [message, show] = useState('')
  const [expanded, expand] = useState(false)
  const file = useRef(),
    choice = useRef()
  const available = Array.from(
    new Map(places.filter((p) => p && !p.custom && !p.streetRef).map((p) => [p.id, p])).values(),
  )
  if (!available.length) return null
  const n = available.filter((p) => custom.has(p.id) || credits[imageFor(p)]).length
  return (
    <details className="guide-photos" onToggle={(e) => expand(e.currentTarget.open)}>
      <summary>
        <Camera size={16} />
        {t('Guide photos')}{' '}
        <strong>
          {n} / {available.length}
        </strong>
      </summary>
      {expanded && (
        <>
          <p>
            {t(
              'Use a local photo for this PDF. Your images stay on this device and clear when you leave this panel.',
            )}
          </p>
          <input
            type="file"
            ref={file}
            hidden
            aria-label={t('Choose a guide photo')}
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const input = e.currentTarget,
                photo = input.files[0],
                id = choice.current
              input.value = ''
              if (!photo) return
              change(true)
              show('')
              try {
                const result = await readPhoto(photo)
                setCustom((previous) => new Map(previous).set(id, result))
              } catch {
                show(t('Choose a readable JPG, PNG or WebP photo.'))
              } finally {
                change(false)
              }
            }}
          />
          {message && <p role="alert">{message}</p>}
          <div>
            {available.map((p) => {
              const mine = custom.get(p.id),
                credit = credits[imageFor(p)]
              return (
                <div key={p.id} className="guide-photo-row">
                  <span className="thumb">
                    {mine || credit ? <img loading="lazy" src={mine || picture(p)} alt="" /> : <Art p={p} />}
                  </span>
                  <span>
                    <b>{name(p)}</b>
                    <small>
                      {t(
                        mine
                          ? 'Your photo'
                          : credit
                            ? p.contextPhoto
                              ? 'Neighbourhood photo'
                              : 'Photograph'
                            : 'Illustration',
                      )}
                    </small>
                  </span>
                  <button
                    type="button"
                    disabled={working || loading}
                    onClick={() => {
                      choice.current = p.id
                      file.current.click()
                    }}
                    aria-label={t('Choose photo') + ' · ' + name(p)}
                  >
                    {t(mine || credit ? 'Change' : 'Add photo')}
                  </button>
                  {mine && (
                    <button
                      type="button"
                      disabled={working || loading}
                      aria-label={t('Remove photo') + ' · ' + name(p)}
                      onClick={() =>
                        setCustom((previous) => {
                          const next = new Map(previous)
                          next.delete(p.id)
                          return next
                        })
                      }
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </details>
  )
}
