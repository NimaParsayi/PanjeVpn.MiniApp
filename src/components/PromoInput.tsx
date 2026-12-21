import { useEffect, useState } from 'react'
import { Button, Input } from 'glisse'
import { api, type PromoPreview } from '@/api'
import { E } from '@/emoji/ids'
import { haptic } from '@/telegram/webapp'
import { toman } from '@/utils/format'
import { FIcon } from './FIcon'
import { TgEmoji } from './TgEmoji'

export function PromoInput({
  target,
  amountToman,
  applied,
  onChange,
}: {
  target: 'purchase' | 'deposit'
  amountToman: number
  applied: PromoPreview | null
  onChange: (promo: PromoPreview | null) => void
}) {
  const [code, setCode] = useState(applied?.slug ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Re-evaluate applied promo when the user changes volume/days/deposit amount.
  useEffect(() => {
    if (!applied) return
    if (applied.originalAmount === amountToman) return
    if (amountToman <= 0) {
      onChange(null)
      return
    }
    let alive = true
    api
      .previewPromo(applied.slug, target, amountToman)
      .then((res) => {
        if (alive) {
          setError(null)
          onChange(res)
        }
      })
      .catch((e) => {
        if (alive) {
          onChange(null)
          setError((e as Error).message)
        }
      })
    return () => {
      alive = false
    }
  }, [amountToman, applied, target, onChange])

  async function apply() {
    const trimmed = code.trim()
    if (!trimmed || amountToman <= 0) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.previewPromo(trimmed, target, amountToman)
      haptic.success()
      setCode(res.slug)
      onChange(res)
    } catch (e) {
      haptic.error()
      onChange(null)
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function clear() {
    haptic.tap()
    setCode('')
    setError(null)
    onChange(null)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {applied ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '10px 12px',
            borderRadius: 12,
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <TgEmoji id={E.gift} fallback="gift" size={22} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                کد <span className="mono">{applied.slug}</span> اعمال شد
              </div>
              <div style={{ fontSize: 12, color: 'var(--p-hint)' }}>
                تخفیف: <b>{toman(applied.discountToman)}</b>
              </div>
            </div>
          </div>
          <Button variant="glass" size="sm" onClick={clear} icon={<FIcon name="close" size={16} />}>
            حذف
          </Button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Input
              size="md"
              className="ltr mono"
              value={code}
              onValueChange={(v) => {
                setCode(v.toUpperCase())
                if (error) setError(null)
              }}
              placeholder="کد تخفیف (مثلاً PANJE20)"
            />
          </div>
          <Button
            variant="glass"
            size="md"
            loading={busy}
            disabled={!code.trim() || amountToman <= 0}
            onClick={() => void apply()}
          >
            اعمال
          </Button>
        </div>
      )}
      {error && (
        <div style={{ fontSize: 12, color: 'var(--p-danger, #ef4444)', paddingInline: 4 }}>{error}</div>
      )}
    </div>
  )
}
