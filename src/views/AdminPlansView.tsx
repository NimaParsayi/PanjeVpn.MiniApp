import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { api, type AdminPlan } from '@/api'
import { useApp } from '@/stores/app'
import { toman } from '@/utils/format'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { Tag } from '@/components/Tag'

export default function AdminPlansView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const [plans, setPlans] = useState<AdminPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setPlans(await api.getAdminPlans())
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
    <div className="screen with-action-bar">
      <PageTitle title="مدیریت پلن‌ها" subtitle="برای ویرایش روی هر پلن بزن" back="/admin" />

      {loading && plans.length === 0 ? (
        <div className="skeleton" style={{ height: 160 }} />
      ) : error && plans.length === 0 ? (
        <div className="card empty-state">
          <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">خطا در دریافت پلن‌ها</div>
          <div className="empty-desc">{error}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
          </div>
        </div>
      ) : plans.length > 0 ? (
        <div className="card">
          {plans.map((p) => (
            <button
              key={p.id}
              type="button"
              className="row row-btn"
              onClick={() => navigate(`/admin/plans/${p.id}`)}
            >
              <div className="row-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span className="row-title" style={{ fontWeight: 600 }}>{p.name}</span>
                  <Tag tone="neutral">{p.panel === 'sanaei' ? 'سنایی' : 'پاسارگارد'}</Tag>
                  {p.resellersOnly && <Tag tone="info">نمایندگان</Tag>}
                  {p.warning && <Tag tone="danger" dot>ناقص</Tag>}
                </div>
                <span className="row-subtitle num">
                  {p.minSize === 0 ? `نامحدود · پایه ${toman(p.pricePerGb)}` : `هر گیگ ${toman(p.pricePerGb)}`}
                </span>
              </div>
              <span className="row-after">
                <FIcon name="chevronEnd" size={18} />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="card empty-state">
          <div className="empty-title">هنوز پلنی تعریف نشده</div>
        </div>
      )}

      <div className="action-bar">
        <div className="action-bar-inner">
          <Button
            variant="filled"
            size="lg"
            className="btn-full"
            icon={<FIcon name="plus" size={18} />}
            onClick={() => navigate('/admin/plans/new')}
          >
            افزودن پلن جدید
          </Button>
        </div>
      </div>
    </div>
  )
}
