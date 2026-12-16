import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { api, type BulkResult } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { fa } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'

export default function BroadcastView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [text, setText] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<BulkResult | null>(null)

  useEffect(() => {
    if (me && !me.isAdmin) navigate('/', { replace: true })
  }, [me, navigate])

  if (!me?.isAdmin) return null

  const clean = text.trim()

  async function onSend() {
    if (!clean || busy) return
    setBusy(true)
    try {
      const res = await api.sendBulkMessage(clean)
      setConfirming(false)
      setResult(res)
      setText('')
      toast('ارسال پیام همگانی انجام شد', 'success')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen with-action-bar">
      <PageTitle title="پیام همگانی" subtitle="ارسال اعلان به تمامی کاربران ربات" back="/admin" />

      {result && (
        <div className="banner banner--success">
          <span className="banner-icon" style={{ color: 'var(--success)' }}>
            <FIcon name="checkCircle" size={20} />
          </span>
          <div className="banner-body">
            <div className="banner-title">نتیجه ارسال همگانی</div>
            <div className="banner-desc num">
              کل کاربران: {fa(result.total)} · موفق: {fa(result.success)} · ناموفق: {fa(result.failed)}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="field">
          <label className="field-label">متن پیام</label>
          <textarea
            className="glass-textarea"
            style={{ minHeight: 160 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="متن پیام همگانی را اینجا بنویس..."
          />
          <span className="field-hint">پیام دقیقاً با همین قالب و شکست خطوط برای همه کاربران ارسال می‌شه.</span>
        </div>
      </div>

      <div className="action-bar">
        <div className="action-bar-inner">
          <Button
            variant="filled"
            size="lg"
            className="btn-full"
            disabled={!clean || busy}
            icon={<FIcon name="megaphone" size={18} />}
            onClick={() => setConfirming(true)}
          >
            ارسال به همه
          </Button>
        </div>
      </div>

      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title="تایید ارسال همگانی"
        description="این پیام برای تمام کاربران ربات ارسال می‌شه و قابل لغو نیست."
        confirmLabel="بله، ارسال کن"
        destructive
        busy={busy}
        onConfirm={onSend}
      >
        <div
          className="modal-summary pre-wrap"
          style={{ maxHeight: 180, overflowY: 'auto', fontSize: 13.5, lineHeight: 1.7 }}
        >
          {clean}
        </div>
      </ConfirmSheet>
    </div>
  )
}
