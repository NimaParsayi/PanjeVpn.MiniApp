import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { E } from '@/emoji/ids'
import { getGiftName, useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { copyText, cyclePalette, haptic, isTelegram, openLink, tgUser } from '@/telegram/webapp'
import { fa, toman } from '@/utils/format'
import { useCountUp } from '@/utils/useCountUp'
import { FIcon } from '@/components/FIcon'
import { Tag } from '@/components/Tag'
import { ToneIcon } from '@/components/ToneIcon'

export default function WalletView() {
  const me = useApp((s) => s.me)!
  const refreshMe = useApp((s) => s.refreshMe)
  const toast = useUi((s) => s.toast)
  const navigate = useNavigate()
  const balance = useCountUp(me.wallet)
  const giftName = getGiftName(me)

  const mins = me.minDeposits ?? { ton: 200_000, stars: 200_000, card: 200_000, tetraPay: 200_000, manualCard: 200_000 }
  const manualMin = mins.manualCard ?? 200_000
  const lowestMin = Math.min(
    mins.ton,
    mins.stars,
    ...(me.cardPayments ? [mins.card] : []),
    ...(me.tetraPayPayments ? [mins.tetraPay] : []),
    ...(me.manualCardPayments ? [manualMin] : []),
  )

  useEffect(() => {
    void refreshMe().catch(() => {})
  }, [refreshMe])

  async function copyId() {
    const ok = await copyText(String(me.telegramId))
    if (ok) {
      haptic.tap()
      toast('شناسه تلگرام کپی شد', 'success', 1500)
    } else {
      toast('کپی انجام نشد', 'error')
    }
  }

  return (
    <div className="screen with-tabs">
      {!isTelegram && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="glass"
            size="md"
            icon={<FIcon name="sparkle" size={18} />}
            aria-label="تغییر پالت رنگی"
            onClick={() => {
              haptic.select()
              toast(`پالت نمونه: ${cyclePalette()}`, 'info', 1400)
            }}
          />
        </div>
      )}

      {/* Unified Centered Profile & BluBank-style Balance */}
      <div
        style={{
          padding: '4px 4px 6px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 8,
        }}
      >
        {tgUser?.photo_url ? (
          <img
            src={tgUser.photo_url}
            alt=""
            width={64}
            height={64}
            style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', boxShadow: '0 6px 20px rgba(0,0,0,0.18)' }}
          />
        ) : (
          <span
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              background: 'color-mix(in srgb, var(--p-button) 18%, transparent)',
              color: 'var(--p-button)',
              fontWeight: 700,
              fontSize: 26,
            }}
          >
            {me.displayName.slice(0, 1)}
          </span>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: 19, fontWeight: 700, color: 'var(--p-text)' }}>{me.displayName}</h1>
          {me.isAdmin && <Tag tone="info">ادمین</Tag>}
          {me.isReseller && <Tag tone="success">نماینده</Tag>}
        </div>

        <button
          type="button"
          onClick={() => void copyId()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 12px',
            borderRadius: 999,
            border: '1px solid var(--border-subtle)',
            background: 'var(--surface)',
            color: 'var(--p-hint)',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          {me.username && <span className="ltr">@{me.username}</span>}
          {me.username && <span>·</span>}
          <span className="num ltr" style={{ color: 'var(--p-text)', fontWeight: 600 }}>{me.telegramId}</span>
          <FIcon name="copy" size={12} />
        </button>

        <div
          className="num"
          style={{
            fontSize: 38,
            fontWeight: 800,
            lineHeight: 1.15,
            color: 'var(--p-text)',
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'center',
            gap: 8,
            marginTop: 8,
          }}
        >
          <span>{fa(balance)}</span>
          <small style={{ fontSize: 15, fontWeight: 600, color: 'var(--p-hint)' }}>تومان</small>
        </div>

        <span className="num" style={{ fontSize: 12, color: 'var(--p-hint)' }}>
          موجودی کیف پول · حداقل شارژ از {toman(lowestMin)}
        </span>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 6 }}>
          <Button
            variant="filled"
            size="md"
            icon={<FIcon name="clock" size={16} />}
            onClick={() => navigate('/wallet/history')}
          >
            تاریخچه تراکنش‌ها
          </Button>
          <Button
            variant="glass"
            size="md"
            icon={<FIcon name="gift" size={16} />}
            onClick={() => navigate('/gift')}
          >
            {giftName}
          </Button>
        </div>
      </div>

      {/* Deposit Gateways */}
      <section className="section">
        <div className="section-head"><span>افزایش موجودی</span></div>
        <div className="card">
          {me.tetraPayPayments && (
            <button type="button" className="row row-btn" onClick={() => navigate('/wallet/deposit/tetrapay')}>
              <ToneIcon icon="coin" tone="success" emoji={E.coin} />
              <div className="row-body">
                <span className="row-title">
                  {me.cardPayments ? 'درگاه پرداخت ریالی (تتراپی)' : 'درگاه پرداخت ریالی'}
                </span>
                <span className="row-subtitle num">شامل کارمزد ولی فوری · حداقل {toman(mins.tetraPay)}</span>
              </div>
              <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
            </button>
          )}

          {me.cardPayments && (
            <button type="button" className="row row-btn" onClick={() => navigate('/wallet/deposit/card')}>
              <ToneIcon icon="coin" tone="primary" emoji={E.coin} />
              <div className="row-body">
                <span className="row-title">
                  {me.tetraPayPayments ? 'درگاه پرداخت ریالی (تون‌پیز)' : 'درگاه پرداخت ریالی'}
                </span>
                <span className="row-subtitle num">شامل کارمزد ولی فوری · حداقل {toman(mins.card)}</span>
              </div>
              <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
            </button>
          )}

          {me.manualCardPayments && (
            <button type="button" className="row row-btn" onClick={() => navigate('/wallet/deposit/manual')}>
              <ToneIcon icon="wallet" tone="primary" emoji={E.walletTopUp} />
              <div className="row-body">
                <span className="row-title">کارت به کارت</span>
                <span className="row-subtitle num">بدون کارمزد ولی با کمی تاخیر احتمالی · حداقل {toman(manualMin)}</span>
              </div>
              <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
            </button>
          )}

          <button type="button" className="row row-btn" onClick={() => navigate('/wallet/deposit/ton')}>
            <ToneIcon icon="ton" tone="primary" emoji={E.ton} />
            <div className="row-body">
              <span className="row-title">رمزارز TON</span>
              <span className="row-subtitle num">پرداخت با تون‌کوین · حداقل {toman(mins.ton)}</span>
            </div>
            <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
          </button>

          <button type="button" className="row row-btn" onClick={() => navigate('/wallet/deposit/stars')}>
            <ToneIcon icon="star" tone="success" emoji={E.stars} />
            <div className="row-body">
              <span className="row-title">استارز تلگرام</span>
              <span className="row-subtitle num">پرداخت داخل تلگرام · حداقل {toman(mins.stars)}</span>
            </div>
            <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
          </button>
        </div>
      </section>

      {/* Account, History & Tools */}
      <section className="section">
        <div className="section-head"><span>حساب کاربری و امکانات</span></div>
        <div className="card">
          {me.isAdmin && (
            <button type="button" className="row row-btn" onClick={() => navigate('/admin')}>
              <ToneIcon icon="megaphone" tone="primary" emoji={E.broadcast} />
              <div className="row-body">
                <span className="row-title" style={{ fontWeight: 600 }}>پنل مدیریت (ادمین)</span>
                <span className="row-subtitle">آمار، پلن‌ها، سفارش‌ها و تنظیمات</span>
              </div>
              <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
            </button>
          )}

          <button type="button" className="row row-btn" onClick={() => navigate('/wallet/history')}>
            <ToneIcon icon="clock" tone="primary" emoji={E.receipt} />
            <div className="row-body">
              <span className="row-title">تاریخچه تراکنش‌ها</span>
              <span className="row-subtitle">شارژها، خریدها، هدیه‌ها و برگشت وجه</span>
            </div>
            <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
          </button>

          {(me.telegramPremiumEnabled || me.telegramStarsEnabled) && (
            <button type="button" className="row row-btn" onClick={() => navigate('/services?tab=telegram')}>
              <ToneIcon icon="star" tone="success" emoji={E.stars} />
              <div className="row-body">
                <span className="row-title">سفارش‌های پرمیوم و استارز</span>
                <span className="row-subtitle">مشاهده وضعیت و کد پیگیری سفارش‌ها</span>
              </div>
              <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
            </button>
          )}

          {me.supportUsername && (
            <button type="button" className="row row-btn" onClick={() => openLink(`https://t.me/${me.supportUsername}`)}>
              <ToneIcon icon="headset" tone="neutral" emoji={E.support} />
              <div className="row-body">
                <span className="row-title">پشتیبانی تلگرام</span>
                <span className="row-subtitle">پیگیری سفارش و مشکلات پرداخت</span>
              </div>
              <span className="row-after"><FIcon name="chevronEnd" size={18} /></span>
            </button>
          )}

          <button
            type="button"
            className="row row-btn"
            onClick={() => toast('این قابلیت موقتاً خاموش است.', 'info')}
          >
            <ToneIcon icon="people" tone="neutral" emoji={E.earn} />
            <div className="row-body">
              <span className="row-title">درآمدزایی</span>
              <span className="row-subtitle">دعوت دوستان و دریافت پورسانت</span>
            </div>
            <span className="row-after"><Tag tone="neutral">به‌زودی</Tag></span>
          </button>
        </div>
      </section>
    </div>
  )
}
