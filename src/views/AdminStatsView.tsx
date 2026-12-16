import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { api, type AdminStats } from '@/api'
import { useApp } from '@/stores/app'
import { fa, toman } from '@/utils/format'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'

export default function AdminStatsView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setStats(await api.getAdminStats())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (me && !me.isAdmin) {
      navigate('/', { replace: true })
      return
    }
    void load()
  }, [me, navigate, load])

  if (!me?.isAdmin) return null

  return (
    <div className="screen">
      <PageTitle
        title="آمار و گزارش‌ها"
        subtitle="نمای کلی وضعیت ربات"
        back="/admin"
        trailing={
          <Button
            variant="glass"
            size="md"
            loading={loading}
            icon={<FIcon name="refresh" size={18} />}
            aria-label="بروزرسانی"
            onClick={load}
          />
        }
      />

      {loading && !stats ? (
        <>
          <div className="skeleton" style={{ height: 112 }} />
          <div className="skeleton" style={{ height: 180 }} />
        </>
      ) : error && !stats ? (
        <div className="card empty-state">
          <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">خطا در دریافت آمار</div>
          <div className="empty-desc">{error}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
          </div>
        </div>
      ) : stats ? (
        <>
          <div className="chip-grid">
            <div className="card card-pad">
              <div style={{ fontSize: 12.5, color: 'var(--p-hint)' }}>کل کاربران</div>
              <div className="num" style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{fa(stats.users)}</div>
              <div className="num" style={{ fontSize: 12, color: 'var(--success)', marginTop: 2 }}>
                +{fa(stats.usersLast7Days)} در ۷ روز اخیر
              </div>
            </div>
            <div className="card card-pad">
              <div style={{ fontSize: 12.5, color: 'var(--p-hint)' }}>کل سرویس‌ها</div>
              <div className="num" style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{fa(stats.services)}</div>
              <div className="num" style={{ fontSize: 12, color: 'var(--p-link)', marginTop: 2 }}>
                +{fa(stats.servicesLast7Days)} در ۷ روز اخیر
              </div>
            </div>
          </div>

          <section className="section">
            <div className="section-head"><span>مالی</span></div>
            <div className="card">
              <div className="row">
                <div className="row-body"><span className="row-title">مجموع موجودی کیف پول‌ها</span></div>
                <span className="row-value num">{toman(stats.walletTotal)}</span>
              </div>
              <div className="row">
                <div className="row-body"><span className="row-title">کل واریزی‌ها</span></div>
                <span className="row-value num">{toman(stats.depositsTotal)}</span>
              </div>
              <div className="row">
                <div className="row-body"><span className="row-title">واریزی‌های ۳۰ روز اخیر</span></div>
                <span className="row-value num" style={{ color: 'var(--success)' }}>{toman(stats.depositsLast30Days)}</span>
              </div>
              <div className="row">
                <div className="row-body">
                  <span className="row-title">هدیه‌های مصرف‌نشده</span>
                  <span className="row-subtitle num">{fa(stats.giftsUnused)} لینک فعال</span>
                </div>
                <span className="row-value num">{toman(stats.giftsUnusedAmount)}</span>
              </div>
            </div>
          </section>
        </>
      ) : null}
    </div>
  )
}
