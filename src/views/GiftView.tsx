import { useState } from 'react'
import { Button, Input, Sheet } from 'glisse'
import { api, type Gift } from '@/api'
import { getGiftName, useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { haptic, shareLink } from '@/telegram/webapp'
import { celebrate } from '@/utils/confetti'
import { asciiDigits, compactToman, fa, faDigits, toman } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { CopyCell } from '@/components/CopyCell'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'

const QUICK = [100_000, 200_000, 500_000, 1_000_000]

export default function GiftView() {
  const me = useApp((s) => s.me)!
  const refreshMe = useApp((s) => s.refreshMe)
  const toast = useUi((s) => s.toast)
  const giftName = getGiftName(me)

  const [raw, setRaw] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [gift, setGift] = useState<Gift | null>(null)

  const value = raw ? Number(asciiDigits(raw).replace(/[^\d]/g, '')) : 0
  const valid = value > 0 && value <= me.wallet

  function pressKey(k: string) {
    haptic.tap()
    const clean = asciiDigits(raw).replace(/[^\d]/g, '')
    if (k === 'back') {
      setRaw(faDigits(clean.slice(0, -1)))
      return
    }
    const next = (clean === '0' ? '' : clean) + k
    if (next.length > 9) return
    setRaw(faDigits(next))
  }

  async function onCreateGift() {
    if (!valid || busy) return
    setBusy(true)
    try {
      const created = await api.createGift(value)
      setConfirming(false)
      setGift(created)
      setRaw('')
      await refreshMe()
      celebrate()
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen with-action-bar">
      <PageTitle title={giftName} subtitle="ساخت لینک شارژ هدیه برای دوستان" back="/" />

      <div className="banner banner--info">
        <span className="banner-icon" style={{ color: 'var(--p-button)' }}>
          <FIcon name="gift" size={20} />
        </span>
        <div className="banner-body">
          <div className="banner-title">لینک هدیه یک‌بارمصرف</div>
          <div className="banner-desc">
            مبلغ از کیف پول تو کسر می‌شه و هر کسی لینک رو باز کنه، همون لحظه حسابش شارژ می‌شه.
          </div>
        </div>
      </div>

      {/* Amount Display & Native Input */}
      <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 12.5, color: 'var(--p-hint)' }}>مبلغ هدیه</div>
          <div className="num" style={{ fontSize: 32, fontWeight: 700, marginTop: 4 }}>
            {value ? fa(value) : '۰'}{' '}
            <small style={{ fontSize: 14, fontWeight: 400, color: 'var(--p-hint)' }}>تومان</small>
          </div>
          <div className="num" style={{ fontSize: 12.5, color: value > me.wallet ? 'var(--danger)' : 'var(--p-hint)' }}>
            موجودی قابل استفاده: {toman(me.wallet)}
          </div>
        </div>

        <Input
          size="lg"
          inputMode="numeric"
          className="ltr num"
          placeholder="مبلغ به تومان..."
          value={raw}
          onValueChange={(v) => setRaw(faDigits(asciiDigits(v).replace(/[^\d]/g, '').slice(0, 9)))}
          clearable
        />

        <div className="chip-grid-4">
          {QUICK.map((q) => (
            <Button
              key={q}
              variant={value === q ? 'filled' : 'glass'}
              size="sm"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => {
                haptic.select()
                setRaw(faDigits(String(q)))
              }}
            >
              <span className="num">{compactToman(q)}</span>
            </Button>
          ))}
        </div>

        {/* Optional tactile keypad */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, direction: 'ltr' }}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'back'].map((k) => (
            <Button
              key={k}
              variant="glass"
              size="lg"
              style={{ width: '100%', justifyContent: 'center', fontSize: 17, fontWeight: 600 }}
              onClick={() => pressKey(k)}
              aria-label={k === 'back' ? 'حذف' : k}
            >
              {k === 'back' ? <FIcon name="backspace" size={20} /> : faDigits(k)}
            </Button>
          ))}
        </div>
      </div>

      <div className="action-bar">
        <div className="action-bar-inner">
          <Button
            variant="filled"
            size="lg"
            className="btn-full"
            disabled={!valid || busy}
            onClick={() => setConfirming(true)}
          >
            ساخت هدیه {value > 0 ? `· ${toman(value)}` : ''}
          </Button>
        </div>
      </div>

      {/* Confirm before deducting wallet */}
      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title="تایید ساخت هدیه"
        description={`مبلغ ${toman(value)} از کیف پولت کسر می‌شه و یک لینک هدیه یک‌بارمصرف ساخته می‌شه.`}
        confirmLabel="ساخت هدیه"
        busy={busy}
        onConfirm={onCreateGift}
      />

      {/* Result Sheet */}
      <Sheet
        open={!!gift}
        onOpenChange={(o) => {
          if (!o) setGift(null)
        }}
        handle
        closeButton
        title="هدیه آماده شد!"
      >
        {gift && (
          <div className="sheet-content">
            <div className="banner banner--success">
              <span className="banner-icon" style={{ color: 'var(--success)' }}>
                <FIcon name="checkCircle" size={20} />
              </span>
              <div className="banner-body">
                <div className="banner-title num">هدیه {toman(gift.amount)} ساخته شد</div>
                <div className="banner-desc">لینک زیر رو کپی کن یا مستقیم برای دوستت بفرست.</div>
              </div>
            </div>
            <div className="card">
              <CopyCell label="لینک هدیه" value={gift.link} ltr mono toastText="لینک هدیه کپی شد" />
            </div>
            <Button
              variant="filled"
              size="lg"
              className="btn-full"
              icon={<FIcon name="send" size={18} />}
              onClick={() => shareLink(gift.link, `این هدیه ${toman(gift.amount)} برای تو!`)}
            >
              ارسال در تلگرام
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  )
}
