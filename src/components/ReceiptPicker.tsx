import { useEffect, useRef, useState } from 'react'
import { Button } from 'glisse'
import { useUi } from '@/stores/ui'
import { FIcon } from './FIcon'

const MAX_BYTES = 10 * 1024 * 1024

export function ReceiptPicker({
  file,
  onChange,
}: {
  file: File | null
  onChange: (file: File | null) => void
}) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const toast = useUi((s) => s.toast)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function onSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null
    e.target.value = ''
    if (!picked) return
    if (!picked.type.startsWith('image/')) {
      toast('لطفاً فقط فایل تصویری (عکس رسید) انتخاب کن.', 'error')
      return
    }
    if (picked.size > MAX_BYTES) {
      toast('حجم عکس رسید نباید بیشتر از ۱۰ مگابایت باشه.', 'error')
      return
    }
    onChange(picked)
  }

  return (
    <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={onSelect}
        style={{ display: 'none' }}
      />

      {preview ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
          <img
            src={preview}
            alt="پیش‌نمایش رسید"
            style={{
              width: '100%',
              maxHeight: 240,
              objectFit: 'contain',
              borderRadius: 14,
              background: 'color-mix(in srgb, var(--p-text) 5%, transparent)',
            }}
          />
          <div style={{ display: 'flex', gap: 8, width: '100%' }}>
            <Button
              variant="glass"
              size="md"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => inputRef.current?.click()}
            >
              تغییر عکس رسید
            </Button>
            <Button
              variant="glass"
              destructive
              size="md"
              icon={<FIcon name="trash" size={16} />}
              aria-label="حذف عکس"
              onClick={() => onChange(null)}
            />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '22px 16px',
            borderRadius: 16,
            border: '1.5px dashed var(--border-subtle)',
            background: 'color-mix(in srgb, var(--p-text) 3%, transparent)',
            color: 'var(--p-text)',
            cursor: 'pointer',
            width: '100%',
          }}
        >
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              background: 'color-mix(in srgb, var(--p-button) 14%, transparent)',
              color: 'var(--p-button)',
            }}
          >
            <FIcon name="plus" size={22} />
          </span>
          <span style={{ fontSize: 14.5, fontWeight: 600 }}>انتخاب عکس رسید واریز</span>
          <span style={{ fontSize: 12, color: 'var(--p-hint)' }}>اسکرین‌شات یا عکس رسید بانکی (الزامی)</span>
        </button>
      )}
    </div>
  )
}
