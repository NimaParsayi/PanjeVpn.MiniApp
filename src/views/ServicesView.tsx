import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from 'glisse'
import { api, type TelegramOrder } from '@/api'
import { E } from '@/emoji/ids'
import { getBrandEmoji, useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { copyText, haptic } from '@/telegram/webapp'
import { date, fa, timeOfDay, toman } from '@/utils/format'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { RtlSegmented } from '@/components/RtlSegmented'
import { getServiceStatus, ServiceCell } from '@/components/ServiceCell'
import { Tag, type TagTone } from '@/components/Tag'
import { TgEmoji } from '@/components/TgEmoji'
import { ToneIcon } from '@/components/ToneIcon'

type MainTab = 'vpn' | 'telegram'
type VpnFilter = 'all' | 'active' | 'attention'

const ORDER_STATUS: Record<string, { label: string; tone: TagTone }> = {
  pending: { label: 'در انتظار انجام · زیر ۳ ساعت', tone: 'warning' },
  completed: { label: 'فعال‌سازی شد', tone: 'success' },
  rejected: { label: 'لغو و برگشت وجه', tone: 'danger' },
}

export default function ServicesView() {
  const services = useApp((s) => s.services)
  const servicesLoading = useApp((s) => s.servicesLoading)
  const refreshServices = useApp((s) => s.refreshServices)
  const me = useApp((s) => s.me)
  const toast = useUi((s) => s.toast)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()

  const [vpnFilter, setVpnFilter] = useState<VpnFilter>('all')
  const [tgOrders, setTgOrders] = useState<TelegramOrder[]>([])
  const [tgLoading, setTgLoading] = useState(false)

  const loadTgOrders = useCallback(async () => {
    setTgLoading(true)
    try {
      setTgOrders(await api.getTelegramOrders())
    } catch {
      /* ignore if store unavailable */
    } finally {
      setTgLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshServices().catch(() => {})
    void loadTgOrders()
  }, [refreshServices, loadTgOrders])

  const showTelegramTab =
    !!me?.telegramPremiumEnabled || !!me?.telegramStarsEnabled || tgOrders.length > 0

  const requested = params.get('tab') as MainTab | null
  const activeTab: MainTab =
    requested === 'telegram' && showTelegramTab ? 'telegram' : 'vpn'

  const pendingCount = useMemo(
    () => tgOrders.filter((o) => o.status === 'pending').length,
    [tgOrders],
  )

  const filteredVpn = useMemo(() => {
    if (vpnFilter === 'all') return services
    return services.filter((s) => {
      const st = getServiceStatus(s)
      if (vpnFilter === 'active') return !st.expired && !s.unavailable
      return st.expired || st.nearEnd
    })
  }, [services, vpnFilter])

  async function onCopyCode(code: string) {
    const ok = await copyText(code)
    if (ok) {
      haptic.tap()
      toast(`کد پیگیری #${code} کپی شد`, 'success', 1600)
    } else {
      toast('کپی انجام نشد', 'error')
    }
  }

  return (
    <div className="screen with-tabs">
      <PageTitle
        title="سفارش‌ها و سرویس‌ها"
        subtitle={
          activeTab === 'vpn'
            ? services.length
              ? `${fa(services.length)} سرویس VPN`
              : 'مدیریت کانفیگ‌ها و تمدید'
            : tgOrders.length
              ? `${fa(tgOrders.length)} سفارش تلگرام`
              : 'پیگیری سفارش‌های پرمیوم و استارز'
        }
        trailing={
          <Button
            variant="glass"
            size="md"
            loading={activeTab === 'vpn' ? servicesLoading : tgLoading}
            icon={<FIcon name="refresh" size={18} />}
            aria-label="بروزرسانی"
            onClick={() => {
              if (activeTab === 'vpn') void refreshServices().catch(() => {})
              else void loadTgOrders()
            }}
          />
        }
      />

      {showTelegramTab && (
        <RtlSegmented
          size="lg"
          value={activeTab}
          onValueChange={(v) => {
            haptic.select()
            const next = v as MainTab
            setParams(next === 'vpn' ? {} : { tab: next }, { replace: true })
          }}
          items={[
            {
              value: 'vpn',
              label: (
                <span className="seg-lbl">
                  <TgEmoji id={E.services} fallback="shieldCheck" size={20} />
                  <span>سرویس‌های VPN</span>
                </span>
              ),
            },
            {
              value: 'telegram',
              label: (
                <span className="seg-lbl">
                  <TgEmoji id={E.stars} fallback="star" size={20} />
                  <span>سفارش‌های تلگرام{pendingCount ? ` (${fa(pendingCount)})` : ''}</span>
                </span>
              ),
            },
          ]}
        />
      )}

      {/* TAB 1: VPN Services */}
      {activeTab === 'vpn' && (
        <>
          {services.length > 3 && (
            <RtlSegmented
              size="md"
              value={vpnFilter}
              onValueChange={(v) => setVpnFilter(v as VpnFilter)}
              items={[
                { value: 'all', label: 'همه' },
                { value: 'active', label: 'فعال' },
                { value: 'attention', label: 'نیاز به تمدید' },
              ]}
            />
          )}

          {services.length > 0 ? (
            filteredVpn.length > 0 ? (
              <section className="section">
                <div className="card">
                  {filteredVpn.map((s) => (
                    <ServiceCell key={s.id} service={s} />
                  ))}
                </div>
                <div className="section-foot">
                  با انتخاب هر سرویس مشخصات، لینک اتصال، حجم و زمان باقی‌مانده رو می‌بینی.
                </div>
              </section>
            ) : (
              <div className="card empty-state">
                <div className="empty-title">سرویسی در این دسته نیست</div>
                <div className="empty-actions">
                  <Button variant="glass" size="md" onClick={() => setVpnFilter('all')}>
                    نمایش همه سرویس‌ها
                  </Button>
                </div>
              </div>
            )
          ) : servicesLoading ? (
            <div className="skeleton" style={{ height: 112 }} />
          ) : (
            <div className="card empty-state">
              <TgEmoji id={getBrandEmoji(me)} fallback="shieldCheck" size={96} loop />
              <div className="empty-title">هنوز سرویس VPN نداری</div>
              <div className="empty-desc">با خرید اولین سرویس، اینجا لیستشون و میزان مصرفت رو می‌بینی.</div>
              <div className="empty-actions">
                <Button variant="filled" size="lg" icon={<FIcon name="cart" size={18} />} onClick={() => navigate('/buy')}>
                  خرید سرویس
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: Telegram Premium & Stars Orders */}
      {activeTab === 'telegram' && (
        <>
          {tgLoading && tgOrders.length === 0 ? (
            <div className="skeleton" style={{ height: 140 }} />
          ) : tgOrders.length > 0 ? (
            <section className="section">
              <div className="card">
                {tgOrders.map((o) => {
                  const st = ORDER_STATUS[o.status] ?? ORDER_STATUS.pending
                  const isPrem = o.productType === 'premium'
                  return (
                    <button
                      key={o.id}
                      type="button"
                      className="row row-btn"
                      onClick={() => void onCopyCode(o.code)}
                      style={{ alignItems: 'flex-start', paddingBlock: 14 }}
                    >
                      <ToneIcon
                        icon={isPrem ? 'sparkle' : 'star'}
                        tone={isPrem ? 'primary' : 'success'}
                        size={42}
                        emoji={isPrem ? E.rocket : E.stars}
                      />
                      <div className="row-body" style={{ gap: 5 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <span className="row-title" style={{ fontWeight: 600 }}>{o.title}</span>
                          <Tag tone={st.tone} dot>{st.label}</Tag>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <span className="row-subtitle ltr">@{o.targetUsername}</span>
                          <span className="row-value num" style={{ fontSize: 13.5 }}>{toman(o.priceToman)}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 11.5, color: 'var(--p-hint)' }}>
                          <span className="ltr mono">#{o.code}</span>
                          <span className="num">{date(o.createdAt)} · {timeOfDay(o.createdAt)}</span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
              <div className="section-foot">
                برای کپی کردن کد پیگیری روی هر سفارش بزن. وضعیت سفارش به محض انجام توسط ادمین از طریق ربات هم بهت اطلاع داده می‌شه.
              </div>
            </section>
          ) : (
            <div className="card empty-state">
              <TgEmoji id={E.stars} fallback="star" size={92} loop />
              <div className="empty-title">هنوز سفارش پرمیوم یا استارز نداری</div>
              <div className="empty-desc">با ثبت سفارش از فروشگاه، وضعیت و کد پیگیریش اینجا نمایش داده می‌شه.</div>
              <div className="empty-actions">
                <Button
                  variant="filled"
                  size="lg"
                  icon={<FIcon name="star" size={18} />}
                  onClick={() => navigate('/buy?tab=premium')}
                >
                  خرید پرمیوم یا استارز
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
