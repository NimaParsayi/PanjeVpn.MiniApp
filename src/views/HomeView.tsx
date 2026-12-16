import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Glass } from 'glisse'
import { api, type TelegramOrder } from '@/api'
import { E } from '@/emoji/ids'
import { getBrand, getGiftName, useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { copyText, cyclePalette, haptic, isTelegram, openLink, tgUser } from '@/telegram/webapp'
import { fa } from '@/utils/format'
import { useCountUp } from '@/utils/useCountUp'
import { BotLogo } from '@/components/BotLogo'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { ServiceCell } from '@/components/ServiceCell'
import { Tag } from '@/components/Tag'
import { TgEmoji } from '@/components/TgEmoji'
import { ToneIcon } from '@/components/ToneIcon'

export default function HomeView() {
  const me = useApp((s) => s.me)!
  const plans = useApp((s) => s.plans)
  const services = useApp((s) => s.services)
  const servicesLoading = useApp((s) => s.servicesLoading)
  const toast = useUi((s) => s.toast)
  const navigate = useNavigate()

  const [pendingOrders, setPendingOrders] = useState<TelegramOrder[]>([])

  useEffect(() => {
    api
      .getTelegramOrders()
      .then((list) => setPendingOrders(list.filter((o) => o.status === 'pending')))
      .catch(() => {})
  }, [])

  const brand = getBrand(me)
  const giftName = getGiftName(me)
  const balance = useCountUp(me.wallet)
  const recent = useMemo(() => services.slice(0, 3), [services])
  const trialPlans = useMemo(() => plans.filter((p) => p.trial?.status === 'available'), [plans])
  const sampleTrial = trialPlans[0]?.trial
  const tgStoreEnabled = !!me.telegramPremiumEnabled || !!me.telegramStarsEnabled

  const greeting = useMemo(() => {
    const h = new Date().getHours()
    return h < 5 ? 'شب بخیر' : h < 12 ? 'صبح بخیر' : h < 17 ? 'ظهر بخیر' : h < 20 ? 'عصر بخیر' : 'شب بخیر'
  }, [])

  async function copyId() {
    const ok = await copyText(String(me.telegramId))
    if (ok) {
      haptic.tap()
      toast('شناسه کپی شد', 'success', 1500)
    } else {
      toast('کپی انجام نشد', 'error')
    }
  }

  return (
    <div className="screen with-tabs">
      <PageTitle
        title={`${greeting}، ${me.displayName}`}
        subtitle={`به ${brand} خوش اومدی`}
        lead={<BotLogo size={48} />}
        trailing={
          !isTelegram ? (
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
          ) : tgUser?.photo_url ? (
            <img
              src={tgUser.photo_url}
              alt=""
              width={40}
              height={40}
              style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', cursor: 'pointer' }}
              onClick={() => navigate('/wallet')}
            />
          ) : (
            <button
              type="button"
              onClick={() => navigate('/wallet')}
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                border: 0,
                display: 'grid',
                placeItems: 'center',
                background: 'color-mix(in srgb, var(--p-button) 16%, transparent)',
                color: 'var(--p-button)',
                fontWeight: 700,
                fontSize: 16,
                cursor: 'pointer',
              }}
            >
              {me.displayName.slice(0, 1)}
            </button>
          )
        }
      />

      {/* BluBank-style Centered Balance & Circular Glass Actions */}
      <div
        style={{
          padding: '12px 4px 6px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 8,
        }}
      >
        <span style={{ fontSize: 13.5, color: 'var(--p-hint)', fontWeight: 500 }}>
          موجودی کیف پول
        </span>

        <div
          className="num"
          style={{
            fontSize: 40,
            fontWeight: 800,
            lineHeight: 1.15,
            color: 'var(--p-text)',
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <span>{fa(balance)}</span>
          <small style={{ fontSize: 15, fontWeight: 600, color: 'var(--p-hint)' }}>تومان</small>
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
          <span>شناسه</span>
          <span className="num ltr" style={{ color: 'var(--p-text)', fontWeight: 600 }}>{me.telegramId}</span>
          <FIcon name="copy" size={12} />
        </button>

        {/* Circular BluBank-style Action Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 10,
            width: '100%',
            maxWidth: 360,
            marginTop: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <Button
              variant="filled"
              size="lg"
              aria-label="افزایش موجودی"
              icon={<FIcon name="plus" size={22} />}
              onClick={() => navigate('/wallet')}
              style={{ width: 54, height: 54, borderRadius: '50%' }}
            />
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--p-text)' }}>شارژ</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <Button
              variant="glass"
              size="lg"
              aria-label="خرید سرویس"
              icon={<FIcon name="cart" size={20} />}
              onClick={() => navigate('/buy')}
              style={{ width: 54, height: 54, borderRadius: '50%' }}
            />
            <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--p-hint)' }}>فروشگاه</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <Button
              variant="glass"
              size="lg"
              aria-label={giftName}
              icon={<FIcon name="gift" size={20} />}
              onClick={() => navigate('/gift')}
              style={{ width: 54, height: 54, borderRadius: '50%' }}
            />
            <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--p-hint)' }}>هدیه</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <Button
              variant="glass"
              size="lg"
              aria-label="تاریخچه"
              icon={<FIcon name="clock" size={20} />}
              onClick={() => navigate('/wallet/history')}
              style={{ width: 54, height: 54, borderRadius: '50%' }}
            />
            <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--p-hint)' }}>تاریخچه</span>
          </div>
        </div>
      </div>

      {/* Live Pending Telegram Order Status */}
      {pendingOrders.length > 0 && (
        <button
          type="button"
          className="banner banner--warning row-btn"
          onClick={() => navigate('/services?tab=telegram')}
          style={{
            width: '100%',
            alignItems: 'center',
            textAlign: 'start',
            cursor: 'pointer',
          }}
        >
          <ToneIcon icon="clock" tone="primary" size={40} emoji={pendingOrders[0].productType === 'premium' ? E.rocket : E.stars} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--p-text)' }}>
                {pendingOrders.length === 1
                  ? pendingOrders[0].title
                  : `${fa(pendingOrders.length)} سفارش تلگرام در حال انجام`}
              </span>
              <Tag tone="warning" dot>در انتظار انجام</Tag>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--p-hint)', marginTop: 2 }}>
              <span className="ltr">@{pendingOrders[0].targetUsername}</span> · کد{' '}
              <span className="ltr mono">#{pendingOrders[0].code}</span> · تحویل زیر ۳ ساعت
            </div>
          </div>
          <FIcon name="chevronEnd" size={18} style={{ color: 'var(--p-hint)', flex: 'none' }} />
        </button>
      )}

      {/* Free Trial Promo */}
      {trialPlans.length > 0 && sampleTrial && (
        <Glass
          variant="regular"
          interactive
          role="button"
          tabIndex={0}
          onClick={() => navigate('/buy')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigate('/buy')
          }}
          style={{
            borderRadius: 22,
            padding: '13px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            cursor: 'pointer',
          }}
        >
          <TgEmoji id={E.rocket} fallback="sparkle" size={38} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>سرویس تست رایگان</div>
            <div style={{ fontSize: 12.5, color: 'var(--p-hint)', lineHeight: 1.6 }}>
              برای {fa(trialPlans.length)} پلن می‌تونی {fa(sampleTrial.gb)} گیگ و {fa(sampleTrial.days)} روز تست بگیری
            </div>
          </div>
          <FIcon name="chevronEnd" size={18} style={{ color: 'var(--p-hint)' }} />
        </Glass>
      )}

      {/* Focused 2x2 Quick Shortcuts */}
      <div className="chip-grid">
        <button
          type="button"
          className="card row-btn"
          onClick={() => navigate('/buy')}
          style={{
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 10,
            textAlign: 'start',
            cursor: 'pointer',
            color: 'var(--p-text)',
          }}
        >
          <ToneIcon icon="cart" tone="success" size={40} emoji={E.buy} />
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 600 }}>خرید سرویس VPN</div>
            <div style={{ fontSize: 12, color: 'var(--p-hint)' }}>ساخت کانفیگ جدید</div>
          </div>
        </button>

        {tgStoreEnabled ? (
          <button
            type="button"
            className="card row-btn"
            onClick={() => navigate(me.telegramPremiumEnabled ? '/buy?tab=premium' : '/buy?tab=stars')}
            style={{
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 10,
              textAlign: 'start',
              cursor: 'pointer',
              color: 'var(--p-text)',
            }}
          >
            <ToneIcon icon="star" tone="primary" size={40} emoji={E.stars} />
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>پرمیوم و استارز</div>
              <div style={{ fontSize: 12, color: 'var(--p-hint)' }}>تحویل مستقیم روی یوزرنیم</div>
            </div>
          </button>
        ) : me.supportUsername ? (
          <button
            type="button"
            className="card row-btn"
            onClick={() => openLink(`https://t.me/${me.supportUsername}`)}
            style={{
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 10,
              textAlign: 'start',
              cursor: 'pointer',
              color: 'var(--p-text)',
            }}
          >
            <ToneIcon icon="headset" tone="neutral" size={40} emoji={E.support} />
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>پشتیبانی</div>
              <div style={{ fontSize: 12, color: 'var(--p-hint)' }}>گفتگو در تلگرام</div>
            </div>
          </button>
        ) : null}

        <button
          type="button"
          className="card row-btn"
          onClick={() => navigate('/services')}
          style={{
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 10,
            textAlign: 'start',
            cursor: 'pointer',
            color: 'var(--p-text)',
          }}
        >
          <ToneIcon icon="shieldCheck" tone="primary" size={40} emoji={E.services} />
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 600 }}>سفارش‌های من</div>
            <div style={{ fontSize: 12, color: 'var(--p-hint)' }}>
              {services.length ? `${fa(services.length)} سرویس فعال` : 'مصرف، تمدید و پیگیری'}
            </div>
          </div>
        </button>

        <button
          type="button"
          className="card row-btn"
          onClick={() => navigate('/gift')}
          style={{
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 10,
            textAlign: 'start',
            cursor: 'pointer',
            color: 'var(--p-text)',
          }}
        >
          <ToneIcon icon="gift" tone="danger" size={40} emoji={E.gift} />
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 600 }}>{giftName}</div>
            <div style={{ fontSize: 12, color: 'var(--p-hint)' }}>شارژ هدیه برای دوستان</div>
          </div>
        </button>
      </div>

      {/* Recent Services */}
      {recent.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <span>سرویس‌های اخیر</span>
            <button
              type="button"
              onClick={() => navigate('/services')}
              style={{
                border: 0,
                background: 'none',
                color: 'var(--p-link)',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              مشاهده همه
            </button>
          </div>
          <div className="card">
            {recent.map((s) => (
              <ServiceCell key={s.id} service={s} />
            ))}
          </div>
        </section>
      ) : servicesLoading ? (
        <div className="skeleton" style={{ height: 96 }} />
      ) : null}
    </div>
  )
}
