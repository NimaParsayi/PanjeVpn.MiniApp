import { useState } from 'react'
import { FIcon } from './FIcon'
import { TgEmoji } from './TgEmoji'

export type IconTone = 'primary' | 'success' | 'danger' | 'neutral'

const TONE_BG: Record<IconTone, string> = {
  primary: 'color-mix(in srgb, var(--p-button) 15%, transparent)',
  success: 'color-mix(in srgb, var(--success) 16%, transparent)',
  danger: 'color-mix(in srgb, var(--danger) 15%, transparent)',
  neutral: 'color-mix(in srgb, var(--p-text) 8%, transparent)',
}

const TONE_FG: Record<IconTone, string> = {
  primary: 'var(--p-button)',
  success: 'var(--success)',
  danger: 'var(--danger)',
  neutral: 'var(--p-hint)',
}

export function ToneIcon({
  icon,
  tone = 'primary',
  size = 42,
  emoji,
}: {
  icon: string
  tone?: IconTone
  size?: number
  emoji?: string | null
}) {
  const [emojiReady, setEmojiReady] = useState(false)
  const radius = Math.round(size * 0.3)

  return (
    <span
      style={{
        display: 'grid',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: radius,
        flex: 'none',
        background: emojiReady ? 'color-mix(in srgb, var(--p-text) 5.5%, transparent)' : TONE_BG[tone],
        color: TONE_FG[tone],
        transition: 'background-color 200ms ease',
      }}
    >
      {emoji ? (
        <TgEmoji id={emoji} fallback={icon} size={Math.round(size * 0.72)} onReady={() => setEmojiReady(true)} />
      ) : (
        <FIcon name={icon} size={Math.round(size * 0.5)} />
      )}
    </span>
  )
}
