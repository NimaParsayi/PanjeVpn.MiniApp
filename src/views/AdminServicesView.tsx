import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, SearchField } from 'glisse'
import { api, type AdminService } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { copyText, haptic } from '@/telegram/webapp'
import { date, fa, toman } from '@/utils/format'
import { PageTitle } from '@/components/PageTitle'
import { ToneIcon } from '@/components/ToneIcon'

export default function AdminServicesView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [query, setQuery] = useState('')
  const [items, setItems] = useState<AdminService[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const seqRef = useRef(0)

  const load = useCallback(async (p: number, q: string, append: boolean) => {
    const req = ++seqRef.current
    setLoading(true)
    try {
      const res = await api.getAdminServices(p, q)
      if (req !== seqRef.current) return
      setItems((prev) => (append ? [...prev, ...res.items] : res.items))
      setTotal(res.total)
      setPage(res.page)
    } catch (e) {
      if (req === seqRef.current) toast((e as Error).message, 'error')
    } finally {
      if (req === seqRef.current) setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    if (me && !me.isAdmin) {
      navigate('/', { replace: true })
      return
    }
    const id = window.setTimeout(() => {
      void load(1, query.trim(), false)
    }, query ? 350 : 0)
    return () => window.clearTimeout(id)
  }, [me, navigate, query, load])

  if (!me?.isAdmin) return null

  async function onCopyName(name: string) {
    const ok = await copyText(name)
    if (ok) {
      haptic.tap()
      toast('نام سرویس کپی شد', 'success', 1500)
    } else {
      toast('کپی انجام نشد', 'error')
    }
  }

  return (
    <div className="screen">
      <PageTitle
        title="همه سرویس‌ها"
        subtitle={total ? `${fa(total)} سرویس` : 'جستجو در کانفیگ‌های کاربران'}
        back="/admin"
      />

      <SearchField
        size="lg"
        placeholder="جستجو با نام کانفیگ، یوزرنیم یا شناسه..."
        value={query}
        onValueChange={setQuery}
      />

      {loading && items.length === 0 ? (
        <div className="skeleton" style={{ height: 180 }} />
      ) : items.length > 0 ? (
        <>
          <div className="card">
            {items.map((s) => (
              <button
                key={s.id}
                type="button"
                className="row row-btn"
                onClick={() => onCopyName(s.name)}
              >
                <ToneIcon icon={s.icon} tone={s.tone} size={40} emoji={s.emojiId} />
                <div className="row-body">
                  <span className="row-title ltr" style={{ fontWeight: 600 }}>{s.name}</span>
                  <span className="row-subtitle">
                    {s.planName} ·{' '}
                    <span className="ltr">{s.ownerUsername ? `@${s.ownerUsername}` : s.ownerTelegramId}</span>
                  </span>
                </div>
                <div style={{ textAlign: 'end', flex: 'none' }}>
                  <div className="row-value num" style={{ fontSize: 13 }}>
                    {s.priceAtTime === 0 ? 'تست' : toman(s.priceAtTime)}
                  </div>
                  <div className="num" style={{ fontSize: 11.5, color: 'var(--p-hint)' }}>
                    {date(s.createdAt)}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {items.length < total && (
            <Button
              variant="glass"
              size="lg"
              className="btn-full"
              loading={loading}
              onClick={() => void load(page + 1, query.trim(), true)}
            >
              نمایش بیشتر ({fa(total - items.length)} مورد دیگر)
            </Button>
          )}
        </>
      ) : (
        <div className="card empty-state">
          <div className="empty-title">سرویسی پیدا نشد</div>
        </div>
      )}
    </div>
  )
}
