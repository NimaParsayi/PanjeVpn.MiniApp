import { useMemo, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { E } from '@/emoji/ids'
import { getBrandEmoji, useApp } from '@/stores/app'
import { haptic } from '@/telegram/webapp'
import { fa, toman } from '@/utils/format'
import { isUnlimited, pricePerGb, totalPrice } from '@/utils/pricing'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { RtlSegmented } from '@/components/RtlSegmented'
import { Tag } from '@/components/Tag'
import { TelegramStorePanel } from '@/components/TelegramStorePanel'
import { TgEmoji } from '@/components/TgEmoji'
import { ToneIcon } from '@/components/ToneIcon'

type StoreTab = 'vpn' | 'premium' | 'stars'

export default function PlansView() {
  const plans = useApp((s) => s.plans)
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()

  const premEnabled = !!me?.telegramPremiumEnabled
  const starsEnabled = !!me?.telegramStarsEnabled

  const tabs = useMemo(() => {
    const list: { value: StoreTab; label: ReactNode }[] = [
      {
        value: 'vpn',
        label: (
          <span className="seg-lbl">
            <TgEmoji id={E.services} fallback="shieldCheck" size={16} />
            <span>سرویس VPN</span>
          </span>
        ),
      },
    ]
    if (premEnabled) {
      list.push({
        value: 'premium',
        label: (
          <span className="seg-lbl">
            <TgEmoji id={E.rocket} fallback="sparkle" size={16} />
            <span>پرمیوم</span>
          </span>
        ),
      })
    }
    if (starsEnabled) {
      list.push({
        value: 'stars',
        label: (
          <span className="seg-lbl">
            <TgEmoji id={E.stars} fallback="star" size={16} />
            <span>استارز</span>
          </span>
        ),
      })
    }
    return list
  }, [premEnabled, starsEnabled])

  const requested = params.get('tab') as StoreTab | null
  const activeTab: StoreTab =
    requested && tabs.some((t) => t.value === requested) ? requested : 'vpn'

  function onTabChange(v: string) {
    haptic.select()
    const next = v as StoreTab
    setParams(next === 'vpn' ? {} : { tab: next }, { replace: true })
  }

  return (
    <div className="screen with-tabs">
      <PageTitle
        title="فروشگاه"
        subtitle={
          activeTab === 'vpn'
            ? 'سرویس VPN مدنظرت رو انتخاب کن'
            : activeTab === 'premium'
              ? 'خرید تلگرام پرمیوم بدون نیاز به لاگین'
              : 'خرید تلگرام استارز با تحویل سریع'
        }
      />

      {tabs.length > 1 && (
        <RtlSegmented
          size="lg"
          value={activeTab}
          onValueChange={onTabChange}
          items={tabs}
        />
      )}

      {activeTab === 'vpn' ? (
        plans.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {plans.map((p) => {
              const unlimited = isUnlimited(p)
              const firstDay = p.days[0]
              const lastDay = p.days[p.days.length - 1]
              const daysLabel = firstDay === lastDay ? `${fa(firstDay)} روز` : `${fa(firstDay)} تا ${fa(lastDay)} روز`

              return (
                <button
                  key={p.id}
                  type="button"
                  className="card row-btn"
                  onClick={() => navigate(`/buy/${p.id}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 14,
                    padding: 16,
                    textAlign: 'start',
                    cursor: 'pointer',
                    color: 'var(--p-text)',
                    width: '100%',
                  }}
                >
                  <ToneIcon icon={p.icon} tone={p.tone} size={48} emoji={p.emojiId} />
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 16, fontWeight: 700 }}>{p.name}</span>
                      <FIcon name="chevronEnd" size={18} style={{ color: 'var(--p-hint)', flex: 'none' }} />
                    </div>
                    <div className="num" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--p-link)' }}>
                      {unlimited ? `از ${toman(totalPrice(p, 0, 0))}` : `هر گیگ از ${toman(pricePerGb(p, 0))}`}
                    </div>
                    {p.description && (
                      <p style={{ fontSize: 13, color: 'var(--p-hint)', lineHeight: 1.7, marginTop: 2 }}>
                        {p.description}
                      </p>
                    )}
                    <div className="chip-row" style={{ marginTop: 8 }}>
                      <Tag tone="neutral">{daysLabel}</Tag>
                      <Tag tone={unlimited ? 'success' : 'neutral'}>
                        {unlimited ? 'حجم نامحدود' : `از ${fa(p.minSize)} گیگ`}
                      </Tag>
                      {p.trial?.status === 'available' && (
                        <Tag tone="success" dot>
                          تست رایگان
                        </Tag>
                      )}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="card empty-state">
            <TgEmoji id={getBrandEmoji(me)} fallback="cart" size={96} loop />
            <div className="empty-title">پلنی در دسترس نیست</div>
            <div className="empty-desc">چند لحظه‌ی دیگه دوباره سر بزن.</div>
          </div>
        )
      ) : (
        <TelegramStorePanel kind={activeTab} />
      )}
    </div>
  )
}
