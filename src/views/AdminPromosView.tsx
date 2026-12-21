import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input } from 'glisse'
import { api, type AdminPromo, type AdminPromoInput } from '@/api'
import { E } from '@/emoji/ids'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { copyText, haptic } from '@/telegram/webapp'
import { date, fa, toman } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { RtlSegmented } from '@/components/RtlSegmented'
import { Tag } from '@/components/Tag'
import { TgEmoji } from '@/components/TgEmoji'

type DiscountType = 'percent' | 'fixed'
type PromoScope = 'all' | 'purchase' | 'deposit'

const SCOPE_LABELS: Record<PromoScope, string> = {
  all: 'خرید و شارژ',
  purchase: 'فقط خرید/تمدید',
  deposit: 'فقط شارژ کیف پول',
}

function randomSlug() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = 'PANJE-'
  for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export default function AdminPromosView() {
  const me = useApp((s) => s.me)
  const toast = useUi((s) => s.toast)
  const navigate = useNavigate()

  const [items, setItems] = useState<AdminPromo[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<AdminPromo | null>(null)

  // Form fields
  const [slug, setSlug] = useState('')
  const [discountType, setDiscountType] = useState<DiscountType>('percent')
  const [value, setValue] = useState('20')
  const [maxDiscount, setMaxDiscount] = useState('')
  const [minOrder, setMinOrder] = useState('')
  const [scope, setScope] = useState<PromoScope>('all')
  const [maxUses, setMaxUses] = useState('')
  const [expireHours, setExpireHours] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await api.getAdminPromos())
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    if (me && !me.isAdmin) navigate('/', { replace: true })
  }, [me, navigate])

  useEffect(() => {
    if (me?.isAdmin) void load()
  }, [me?.isAdmin, load])

  if (!me?.isAdmin) return null

  function openNew() {
    setEditingId(null)
    setSlug('')
    setDiscountType('percent')
    setValue('20')
    setMaxDiscount('')
    setMinOrder('')
    setScope('all')
    setMaxUses('')
    setExpireHours('')
    setNote('')
    setShowForm(true)
  }

  function openEdit(p: AdminPromo) {
    setEditingId(p.id)
    setSlug(p.slug)
    setDiscountType(p.discountType)
    setValue(String(p.value))
    setMaxDiscount(p.maxDiscountToman ? String(p.maxDiscountToman) : '')
    setMinOrder(p.minOrderToman ? String(p.minOrderToman) : '')
    setScope(p.scope)
    setMaxUses(p.maxUses ? String(p.maxUses) : '')
    if (p.expiresAt) {
      const hrs = Math.max(1, Math.round((new Date(p.expiresAt).getTime() - Date.now()) / 3_600_000))
      setExpireHours(String(hrs))
    } else {
      setExpireHours('')
    }
    setNote(p.note ?? '')
    setShowForm(true)
  }

  async function save() {
    const numVal = Number(value)
    if (!slug.trim() || !Number.isFinite(numVal) || numVal <= 0) {
      toast('اسلاگ و مقدار تخفیف را درست وارد کن.', 'error')
      return
    }
    const hrs = expireHours.trim() ? Number(expireHours) : null
    if (hrs !== null && (!Number.isFinite(hrs) || hrs <= 0)) {
      toast('مدت اعتبار ساعتی معتبر نیست.', 'error')
      return
    }
    const maxU = maxUses.trim() ? Number(maxUses) : null
    if (maxU !== null && (!Number.isInteger(maxU) || maxU <= 0)) {
      toast('تعداد مجاز باید عدد صحیح مثبت باشد.', 'error')
      return
    }

    const input: AdminPromoInput = {
      slug: slug.trim().toUpperCase(),
      discountType,
      value: numVal,
      maxDiscountToman: discountType === 'percent' && maxDiscount.trim() ? Number(maxDiscount) : null,
      minOrderToman: minOrder.trim() ? Number(minOrder) : null,
      scope,
      maxUses: maxU,
      expiresAt: hrs ? new Date(Date.now() + hrs * 3_600_000).toISOString() : null,
      note: note.trim() || null,
    }

    setSaving(true)
    try {
      await api.saveAdminPromo(editingId, input)
      haptic.success()
      toast(editingId ? 'کد تخفیف ویرایش شد.' : 'کد تخفیف ساخته شد.', 'success')
      setShowForm(false)
      await load()
    } catch (e) {
      haptic.error()
      toast((e as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function toggle(p: AdminPromo) {
    try {
      await api.toggleAdminPromo(p.id)
      haptic.tap()
      await load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  async function remove(p: AdminPromo) {
    try {
      await api.deleteAdminPromo(p.id)
      haptic.success()
      toast('کد تخفیف حذف شد.', 'success')
      setConfirmDelete(null)
      await load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  function statusTag(p: AdminPromo) {
    if (!p.isActive) return <Tag tone="neutral">متوقف</Tag>
    if (p.expiresAt && new Date(p.expiresAt).getTime() <= Date.now()) return <Tag tone="danger">منقضی</Tag>
    if (p.maxUses && p.usedCount >= p.maxUses) return <Tag tone="warning">تکمیل ظرفیت</Tag>
    return <Tag tone="success">فعال</Tag>
  }

  return (
    <div className="screen">
      <PageTitle
        title="کدهای تخفیف و هدیه"
        subtitle="ساخت کد با اسلاگ دلخواه، محدودیت زمانی، تعدادی یا ترکیبی"
        back="/admin"
        trailing={
          !showForm && (
            <Button variant="filled" size="sm" icon={<FIcon name="plus" size={16} />} onClick={openNew}>
              کد جدید
            </Button>
          )
        }
      />

      {showForm && (
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 15.5 }}>{editingId ? 'ویرایش کد تخفیف' : 'ساخت کد تخفیف جدید'}</strong>
            <Button variant="glass" size="sm" onClick={() => setShowForm(false)}>
              بستن
            </Button>
          </div>

          <div className="field">
            <label className="field-label">اسلاگ کد (حروف انگلیسی و عدد)</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Input size="lg" className="ltr" value={slug} onValueChange={(v) => setSlug(v.toUpperCase())} placeholder="NOROOZ20" />
              </div>
              <Button variant="glass" size="md" onClick={() => setSlug(randomSlug())}>
                تصادفی
              </Button>
            </div>
          </div>

          <div className="field">
            <label className="field-label">نوع تخفیف</label>
            <RtlSegmented
              size="md"
              value={discountType}
              onValueChange={(v) => setDiscountType(v as DiscountType)}
              items={[
                { value: 'percent', label: 'درصدی (%)' },
                { value: 'fixed', label: 'مبلغ ثابت (تومان)' },
              ]}
            />
          </div>

          <div className="field">
            <label className="field-label">{discountType === 'percent' ? 'درصد تخفیف (۱ تا ۱۰۰)' : 'مبلغ تخفیف (تومان)'}</label>
            <Input size="lg" className="ltr num" inputMode="numeric" value={value} onValueChange={setValue} placeholder={discountType === 'percent' ? '20' : '50000'} />
          </div>

          {discountType === 'percent' && (
            <div className="field">
              <label className="field-label">سقف تخفیف به تومان (اختیاری)</label>
              <Input size="lg" className="ltr num" inputMode="numeric" value={maxDiscount} onValueChange={setMaxDiscount} placeholder="100000" />
              <span className="field-hint">خالی بگذارید تا بدون سقف باشد.</span>
            </div>
          )}

          <div className="field">
            <label className="field-label">حداقل مبلغ سفارش یا شارژ به تومان (اختیاری)</label>
            <Input size="lg" className="ltr num" inputMode="numeric" value={minOrder} onValueChange={setMinOrder} placeholder="100000" />
            <span className="field-hint">خالی بگذارید تا بدون حداقل مبلغ باشد.</span>
          </div>

          <div className="field">
            <label className="field-label">محدوده استفاده</label>
            <RtlSegmented
              size="md"
              value={scope}
              onValueChange={(v) => setScope(v as PromoScope)}
              items={[
                { value: 'all', label: 'همه' },
                { value: 'purchase', label: 'خرید/تمدید' },
                { value: 'deposit', label: 'شارژ کیف پول' },
              ]}
            />
          </div>

          <div className="field">
            <label className="field-label">حداکثر تعداد کل استفاده (اختیاری)</label>
            <Input size="lg" className="ltr num" inputMode="numeric" value={maxUses} onValueChange={setMaxUses} placeholder="50" />
            <span className="field-hint">خالی = نامحدود (هر کاربر در هر حال حداکثر ۱ بار).</span>
          </div>

          <div className="field">
            <label className="field-label">اعتبار زمانی به ساعت (اختیاری)</label>
            <Input size="lg" className="ltr num" inputMode="numeric" value={expireHours} onValueChange={setExpireHours} placeholder="24" />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {[
                { label: 'نامحدود', h: '' },
                { label: '۲۴ ساعت', h: '24' },
                { label: '۳ روز', h: '72' },
                { label: '۷ روز', h: '168' },
                { label: '۳۰ روز', h: '720' },
              ].map((p) => (
                <Button key={p.label} variant={expireHours === p.h ? 'filled' : 'glass'} size="sm" onClick={() => setExpireHours(p.h)}>
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label">یادداشت ادمین (اختیاری)</label>
            <Input size="lg" value={note} onValueChange={setNote} placeholder="مثلاً کمپین نوروز" />
          </div>

          <Button variant="filled" size="lg" className="btn-full" loading={saving} onClick={() => void save()}>
            {editingId ? 'ذخیره تغییرات' : 'ساخت کد تخفیف'}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="skeleton" style={{ height: 140 }} />
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <TgEmoji id={E.gift} fallback="gift" size={88} loop />
          <div className="empty-title">هنوز کد تخفیفی نساختی</div>
          <div className="empty-desc">با دکمه «کد جدید» می‌تونی کد تخفیف زمانی، تعدادی یا ترکیبی با اسلاگ دلخواه بسازی.</div>
          <div className="empty-actions">
            <Button variant="filled" size="lg" icon={<FIcon name="plus" size={18} />} onClick={openNew}>
              ساخت اولین کد تخفیف
            </Button>
          </div>
        </div>
      ) : (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {items.map((p) => (
            <div key={p.id} style={{ padding: '14px 16px', borderBottom: '1px solid var(--p-sep)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={async () => {
                    if (await copyText(p.slug)) {
                      haptic.tap()
                      toast(`کد ${p.slug} کپی شد`, 'success', 1400)
                    }
                  }}
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--p-text)' }}
                >
                  <strong className="mono" style={{ fontSize: 15 }}>{p.slug}</strong>
                  <FIcon name="copy" size={14} />
                </button>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <Tag tone="neutral">
                    {p.discountType === 'percent' ? `${fa(p.value)}٪` : toman(p.value)}
                  </Tag>
                  {statusTag(p)}
                </div>
              </div>

              <div style={{ fontSize: 12.5, color: 'var(--p-hint)', display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span>محدوده: <b>{SCOPE_LABELS[p.scope]}</b></span>
                <span>مصرف: <b>{fa(p.usedCount)}{p.maxUses ? ` / ${fa(p.maxUses)}` : ' (نامحدود)'}</b></span>
                <span>انقضا: <b>{p.expiresAt ? date(p.expiresAt) : 'نامحدود'}</b></span>
                {p.maxDiscountToman ? <span>سقف: <b>{toman(p.maxDiscountToman)}</b></span> : null}
                {p.minOrderToman ? <span>حداقل: <b>{toman(p.minOrderToman)}</b></span> : null}
              </div>
              {p.note && <div style={{ fontSize: 12, color: 'var(--p-hint)' }}>{p.note}</div>}

              <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                <Button variant="glass" size="sm" onClick={() => void toggle(p)}>
                  {p.isActive ? 'توقف' : 'فعال‌سازی'}
                </Button>
                <Button variant="glass" size="sm" onClick={() => openEdit(p)}>
                  ویرایش
                </Button>
                <Button variant="glass" size="sm" onClick={() => setConfirmDelete(p)}>
                  حذف
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmSheet
        open={!!confirmDelete}
        onOpenChange={(o) => { if (!o) setConfirmDelete(null) }}
        title="حذف کد تخفیف"
        description={confirmDelete ? `کد «${confirmDelete.slug}» حذف شود؟` : ''}
        confirmLabel="حذف"
        onConfirm={() => { if (confirmDelete) void remove(confirmDelete) }}
      />
    </div>
  )
}
