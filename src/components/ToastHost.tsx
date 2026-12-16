import { Glass } from 'glisse'
import { useUi, type Intent } from '@/stores/ui'
import { FIcon } from './FIcon'

const ICON: Record<Intent, string> = {
  success: 'checkCircle',
  error: 'error',
  warning: 'warning',
  info: 'info',
}

const COLOR: Record<Intent, string> = {
  success: 'var(--success)',
  error: 'var(--danger)',
  warning: 'var(--warning)',
  info: 'var(--p-button)',
}

export function ToastHost() {
  const toasts = useUi((s) => s.toasts)
  const dismiss = useUi((s) => s.dismiss)

  if (!toasts.length) return null

  return (
    <div className="toast-host" aria-live="polite">
      {toasts.map((t) => (
        <Glass
          key={t.id}
          variant="regular"
          className="toast-pill"
          onClick={() => dismiss(t.id)}
        >
          <span style={{ color: COLOR[t.intent], flex: 'none' }}>
            <FIcon name={ICON[t.intent]} size={18} />
          </span>
          <span>{t.text}</span>
        </Glass>
      ))}
    </div>
  )
}
