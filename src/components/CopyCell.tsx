import { copyText, haptic } from '@/telegram/webapp'
import { useUi } from '@/stores/ui'
import { FIcon } from './FIcon'

export function CopyCell({
  label,
  value,
  display,
  ltr = false,
  mono = false,
  toastText = 'کپی شد',
}: {
  label: string
  value: string
  display?: string
  ltr?: boolean
  mono?: boolean
  toastText?: string
}) {
  const toast = useUi((s) => s.toast)

  async function onCopy() {
    const ok = await copyText(value)
    if (ok) {
      haptic.tap()
      toast(toastText, 'success', 1600)
    } else {
      toast('کپی انجام نشد', 'error', 2000)
    }
  }

  const cls = [ltr ? 'ltr' : '', mono ? 'mono' : ''].filter(Boolean).join(' ')

  return (
    <button type="button" className="row row-btn" onClick={onCopy}>
      <div className="row-body">
        <span className="row-subhead">{label}</span>
        <span className={`row-title ${cls}`} style={{ fontSize: mono ? 13 : 14.5 }}>
          {display ?? value}
        </span>
      </div>
      <span className="row-after" style={{ color: 'var(--p-link)' }}>
        <FIcon name="copy" size={18} />
      </span>
    </button>
  )
}
