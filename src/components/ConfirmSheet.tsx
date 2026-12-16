import type { ReactNode } from 'react'
import { Button, Sheet } from 'glisse'

/**
 * Apple / Telegram-style Liquid Glass bottom sheet for confirmations,
 * powered by Glisse's <Sheet> with drag-to-dismiss handle.
 */
export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'تایید',
  cancelLabel = 'انصراف',
  destructive = false,
  busy = false,
  onConfirm,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  busy?: boolean
  onConfirm: () => void
  children?: ReactNode
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!busy) onOpenChange(o)
      }}
      handle
      closeButton={!busy}
      dismissible={!busy}
      title={title}
    >
      <div className="sheet-content">
        {description && <p className="sheet-desc">{description}</p>}
        {children}
        <div className="sheet-actions">
          <Button
            variant="filled"
            destructive={destructive}
            size="lg"
            className="btn-full"
            loading={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
          <Button
            variant="glass"
            size="lg"
            className="btn-full"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
