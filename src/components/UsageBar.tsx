import type { CSSProperties } from 'react'
import { Progress } from 'glisse'

export function UsageBar({ ratio }: { ratio: number }) {
  const clamped = Math.max(0, Math.min(1, ratio))
  const color = clamped >= 0.9 ? 'var(--danger)' : clamped >= 0.75 ? 'var(--warning)' : 'var(--p-button)'
  return (
    <div style={{ width: '100%', '--lg-fill': color } as CSSProperties}>
      <Progress value={Math.round(clamped * 100)} max={100} style={{ width: '100%' }} />
    </div>
  )
}
