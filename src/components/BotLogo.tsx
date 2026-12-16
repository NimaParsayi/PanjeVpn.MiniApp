import { useEffect, useState } from 'react'
import { api } from '@/api'
import { useApp, getBrandEmoji } from '@/stores/app'
import { TgEmoji } from './TgEmoji'

let cachedPromise: Promise<string | null> | null = null
let cachedUrl: string | null | undefined = undefined

function fetchBotLogo(): Promise<string | null> {
  if (cachedUrl !== undefined) return Promise.resolve(cachedUrl)
  if (!cachedPromise) {
    cachedPromise = api
      .getLogo()
      .then((blob) => {
        cachedUrl = blob ? URL.createObjectURL(blob) : null
        return cachedUrl
      })
      .catch(() => {
        cachedPromise = null
        return null
      })
  }
  return cachedPromise
}

export function BotLogo({ size = 48 }: { size?: number }) {
  const me = useApp((s) => s.me)
  const [url, setUrl] = useState<string | null>(cachedUrl ?? null)

  useEffect(() => {
    let alive = true
    void fetchBotLogo().then((u) => {
      if (alive) setUrl(u)
    })
    return () => {
      alive = false
    }
  }, [])

  if (url) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          flex: 'none',
          boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        }}
      />
    )
  }

  return (
    <span
      style={{
        display: 'grid',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'color-mix(in srgb, var(--p-button) 14%, transparent)',
        color: 'var(--p-button)',
        flex: 'none',
      }}
    >
      <TgEmoji id={getBrandEmoji(me)} fallback="shieldCheck" size={Math.round(size * 0.72)} />
    </span>
  )
}
