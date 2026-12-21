import { useEffect, useState } from 'react'
import { Button } from 'glisse'
import { asciiDigits, fa, faDigits } from '@/utils/format'
import { haptic } from '@/telegram/webapp'
import { FIcon } from './FIcon'

export function Stepper({
  value,
  unit = '',
  canDec = true,
  canInc = true,
  editable = false,
  onDec,
  onInc,
  onLiveChange,
  onCommit,
}: {
  value: number
  unit?: string
  canDec?: boolean
  canInc?: boolean
  editable?: boolean
  onDec: () => void
  onInc: () => void
  onLiveChange?: (n: number) => void
  onCommit?: (n: number) => void
}) {
  const [draft, setDraft] = useState(fa(value))
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!editing) setDraft(fa(value))
  }, [value, editing])

  function commit() {
    setEditing(false)
    const raw = asciiDigits(draft).replace(/[^\d]/g, '')
    const parsed = Number(raw)
    if (raw && Number.isFinite(parsed) && parsed > 0 && onCommit) {
      onCommit(parsed)
    }
    // Always sync back to canonical formatted value even if clamped back to the same number
    setDraft(fa(value))
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <Button
        variant="glass"
        size="lg"
        disabled={!canDec}
        aria-label="کاهش"
        icon={<FIcon name="minus" size={18} />}
        onClick={() => {
          haptic.select()
          onDec()
        }}
      />

      <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 6, minWidth: 0 }}>
        {editable ? (
          <input
            type="text"
            inputMode="numeric"
            value={editing ? draft : fa(value)}
            onFocus={(e) => {
              setEditing(true)
              setDraft(faDigits(String(value)))
              e.currentTarget.select()
            }}
            onChange={(e) => {
              const cleaned = asciiDigits(e.target.value).replace(/[^\d]/g, '')
              setDraft(faDigits(cleaned))
              if (cleaned && onLiveChange) {
                const parsed = Number(cleaned)
                if (Number.isFinite(parsed) && parsed > 0) onLiveChange(parsed)
              }
            }}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            className="num"
            aria-label="مقدار"
            style={{
              width: 88,
              textAlign: 'center',
              fontSize: 26,
              fontWeight: 700,
              color: 'var(--p-text)',
              background: 'color-mix(in srgb, var(--p-text) 5%, transparent)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 14,
              padding: '4px 8px',
              outline: 'none',
            }}
          />
        ) : (
          <span className="num" style={{ fontSize: 28, fontWeight: 700, color: 'var(--p-text)' }}>
            {fa(value)}
          </span>
        )}
        {unit && <span style={{ fontSize: 13.5, color: 'var(--p-hint)', fontWeight: 500 }}>{unit}</span>}
      </div>

      <Button
        variant="glass"
        size="lg"
        disabled={!canInc}
        aria-label="افزایش"
        icon={<FIcon name="plus" size={18} />}
        onClick={() => {
          haptic.select()
          onInc()
        }}
      />
    </div>
  )
}
