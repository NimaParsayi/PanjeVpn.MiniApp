import type { ReactNode } from 'react'

export type TagTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral'

const TONE_COLOR: Record<TagTone, string> = {
  info: 'var(--p-button)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  danger: 'var(--danger)',
  neutral: 'var(--p-hint)',
}

export function Tag({
  tone = 'neutral',
  dot = false,
  children,
}: {
  tone?: TagTone
  dot?: boolean
  children: ReactNode
}) {
  const c = TONE_COLOR[tone]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '2px 9px',
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 600,
        lineHeight: 1.6,
        whiteSpace: 'nowrap',
        color: tone === 'neutral' ? 'var(--p-hint)' : c,
        background: `color-mix(in srgb, ${c} ${tone === 'neutral' ? '12%' : '15%'}, transparent)`,
      }}
    >
      {dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: c,
            flex: 'none',
          }}
        />
      )}
      {children}
    </span>
  )
}
