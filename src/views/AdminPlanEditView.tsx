import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Input, Switch } from 'glisse'
import { api, type AdminPlanInput, type PanelKind, type PlanColor } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { asciiDigits } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { RtlSegmented } from '@/components/RtlSegmented'

const parseNums = (s: string) =>
  asciiDigits(s)
    .split(/[,\s،]+/)
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isFinite(n) && n > 0)

export default function AdminPlanEditView() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const me = useApp((s) => s.me)
  const refreshPlans = useApp((s) => s.refreshPlans)
  const toast = useUi((s) => s.toast)

  const [loaded, setLoaded] = useState(isNew)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [emojiId, setEmojiId] = useState('')
  const [color, setColor] = useState<PlanColor>('Primary')
  const [panel, setPanel] = useState<PanelKind>('pasarguard')
  const [inboundIds, setInboundIds] = useState('1')
  const [pricePerGb, setPricePerGb] = useState('3000')
  const [days, setDays] = useState('30, 60, 90')
  const [dayMultiplier, setDayMultiplier] = useState('1')
  const [minSize, setMinSize] = useState('10')
  const [maxSize, setMaxSize] = useState('-1')
  const [sizeMult, setSizeMult] = useState('-1')
  const [resellersOnly, setResellersOnly] = useState(false)

  const load = useCallback(async () => {
    if (isNew || !id) return
    setLoaded(false)
    setLoadError(null)
    try {
      const list = await api.getAdminPlans()
      const found = list.find((p) => p.id === id)
      if (!found) {
        setLoadError('پلن پیدا نشد.')
        return
      }
      setName(found.name)
      setDescription(found.description)
      setEmojiId(found.emojiId ?? '')
      setColor(found.color)
      setPanel(found.panel)
      setInboundIds(found.inboundIds.join(', '))
      setPricePerGb(String(found.pricePerGb))
      setDays(found.days.join(', '))
      setDayMultiplier(String(found.dayMultiplier))
      setMinSize(String(found.minSize))
      setMaxSize(String(found.maxSize))
      setSizeMult(String(found.sizeMultiplication))
      setResellersOnly(found.resellersOnly)
      setWarning(found.warning)
      setLoaded(true)
    } catch (e) {
      setLoadError((e as Error).message)
    }
  }, [id, isNew])

  useEffect(() => {
    if (me && !me.isAdmin) {
      navigate('/', { replace: true })
      return
    }
    void load()
  }, [me, navigate, load])

  if (!me?.isAdmin) return null

  const parsedDays = parseNums(days)
  const parsedInbounds = parseNums(inboundIds)
  const formValid = loaded && name.trim().length > 0 && parsedDays.length > 0 && parsedInbounds.length > 0

  async function onSave() {
    if (!formValid || busy) return
    setBusy(true)
    try {
      const input: AdminPlanInput = {
        name: name.trim(),
        description: description.trim(),
        emojiId: emojiId.trim() || null,
        color,
        panel,
        inboundIds: parsedInbounds,
        pricePerGb: Number(asciiDigits(pricePerGb)) || 0,
        days: parsedDays,
        dayMultiplier: Number(asciiDigits(dayMultiplier)) || 1,
        minSize: Number(asciiDigits(minSize)) || 0,
        maxSize: Number(asciiDigits(maxSize)) || -1,
        sizeMultiplication: Number(asciiDigits(sizeMult)) || -1,
        resellersOnly,
      }
      await api.saveAdminPlan(isNew ? null : id!, input)
      await refreshPlans().catch(() => {})
      toast(isNew ? 'پلن جدید ساخته شد' : 'تغییرات ذخیره شد', 'success')
      navigate('/admin/plans', { replace: true })
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function onDelete() {
    if (isNew || !id || deleting) return
    setDeleting(true)
    try {
      await api.deleteAdminPlan(id)
      await refreshPlans().catch(() => {})
      toast('پلن حذف شد', 'success')
      navigate('/admin/plans', { replace: true })
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <div className={`screen ${loaded ? 'with-action-bar' : ''}`}>
      <PageTitle title={isNew ? 'پلن جدید' : 'ویرایش پلن'} back="/admin/plans" />

      {!loaded && !loadError && <div className="skeleton" style={{ height: 260 }} />}

      {loadError && (
        <div className="card empty-state">
          <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">بارگذاری پلن ناموفق بود</div>
          <div className="empty-desc">{loadError}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
          </div>
        </div>
      )}

      {loaded && (
        <>
          {warning && (
            <div className="banner banner--warning">
              <span className="banner-icon" style={{ color: 'var(--warning)' }}>
                <FIcon name="warning" size={20} />
              </span>
              <div className="banner-body">
                <div className="banner-title">پلن ناقص است</div>
                <div className="banner-desc">{warning}</div>
              </div>
            </div>
          )}

          <div className="card">
            <div className="field">
              <label className="field-label">نام پلن</label>
              <Input size="lg" value={name} onValueChange={setName} placeholder="مثلاً آلمان ویژه" />
            </div>

            <div className="field">
              <label className="field-label">توضیحات (HTML تلگرام مجاز است)</label>
              <textarea
                className="glass-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="توضیح کوتاه درباره سرور و کیفیت..."
              />
            </div>

            <div className="field">
              <label className="field-label">شناسه ایموجی اختصاصی (اختیاری)</label>
              <Input size="lg" className="ltr mono" value={emojiId} onValueChange={setEmojiId} placeholder="5368324170671202286" />
            </div>

            <div className="field">
              <label className="field-label">رنگ آیکون</label>
              <RtlSegmented
                size="md"
                value={color}
                onValueChange={(v) => setColor(v as PlanColor)}
                items={[
                  { value: 'Primary', label: 'آبی' },
                  { value: 'Success', label: 'سبز' },
                  { value: 'Danger', label: 'قرمز' },
                ]}
              />
            </div>

            <div className="field">
              <label className="field-label">نوع پنل</label>
              <RtlSegmented
                size="md"
                value={panel}
                onValueChange={(v) => setPanel(v as PanelKind)}
                items={[
                  { value: 'pasarguard', label: 'پاسارگارد' },
                  { value: 'sanaei', label: 'سنایی' },
                ]}
              />
            </div>

            <div className="field">
              <label className="field-label">
                {panel === 'sanaei' ? 'شناسه اینباندها (جداشده با ویرگول)' : 'شناسه گروه‌ها (جداشده با ویرگول)'}
              </label>
              <Input size="lg" className="ltr mono" value={inboundIds} onValueChange={setInboundIds} placeholder="1, 2" />
              {parsedInbounds.length === 0 && <span className="field-error">حداقل یک شناسه عددی وارد کن.</span>}
            </div>

            <div className="field">
              <label className="field-label">قیمت هر گیگ (یا قیمت پایه نامحدود) به تومان</label>
              <Input size="lg" inputMode="numeric" className="ltr num" value={pricePerGb} onValueChange={setPricePerGb} />
            </div>

            <div className="field">
              <label className="field-label">مدت‌ها به روز (جداشده با ویرگول)</label>
              <Input size="lg" className="ltr mono" value={days} onValueChange={setDays} placeholder="30, 60, 90" />
              {parsedDays.length === 0 && <span className="field-error">حداقل یک عدد روز وارد کن.</span>}
            </div>

            <div className="field">
              <label className="field-label">ضریب مدت (Day Multiplier)</label>
              <Input size="lg" inputMode="decimal" className="ltr num" value={dayMultiplier} onValueChange={setDayMultiplier} />
            </div>

            <div className="field">
              <label className="field-label">حداقل حجم به گیگ (۰ = نامحدود)</label>
              <Input size="lg" inputMode="numeric" className="ltr num" value={minSize} onValueChange={setMinSize} />
            </div>

            <div className="field">
              <label className="field-label">حداکثر حجم به گیگ (-۱ = بدون سقف)</label>
              <Input size="lg" inputMode="numeric" className="ltr num" value={maxSize} onValueChange={setMaxSize} />
            </div>

            <div className="field">
              <label className="field-label">ضریب تغییر حجم (-۱ = گام ۱ گیگ)</label>
              <Input size="lg" inputMode="numeric" className="ltr num" value={sizeMult} onValueChange={setSizeMult} />
            </div>

            <div className="row">
              <div className="row-body">
                <span className="row-title">فقط برای نمایندگان</span>
                <span className="row-subtitle">کاربران عادی این پلن را نمی‌بینند</span>
              </div>
              <Switch checked={resellersOnly} onCheckedChange={setResellersOnly} aria-label="فقط برای نمایندگان" />
            </div>
          </div>

          {!isNew && (
            <Button
              variant="glass"
              destructive
              size="lg"
              className="btn-full"
              icon={<FIcon name="trash" size={18} />}
              onClick={() => setConfirmDelete(true)}
            >
              حذف این پلن
            </Button>
          )}

          <div className="action-bar">
            <div className="action-bar-inner">
              <Button
                variant="filled"
                size="lg"
                className="btn-full"
                disabled={!formValid || busy}
                loading={busy}
                onClick={onSave}
              >
                ذخیره پلن
              </Button>
            </div>
          </div>
        </>
      )}

      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="حذف پلن"
        description={`آیا مطمئنی می‌خوای پلن «${name}» رو حذف کنی؟ این کار قابل بازگشت نیست.`}
        confirmLabel="حذف کن"
        destructive
        busy={deleting}
        onConfirm={onDelete}
      />
    </div>
  )
}
