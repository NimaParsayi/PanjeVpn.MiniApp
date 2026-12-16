import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export function FQr({ value, size = 216 }: { value: string; size?: number }) {
  const [src, setSrc] = useState('')

  useEffect(() => {
    let alive = true
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'Q',
      color: { dark: '#111418', light: '#ffffff' },
    })
      .then((url) => {
        if (alive) setSrc(url)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [value, size])

  return (
    <div
      style={{
        display: 'grid',
        placeItems: 'center',
        padding: 14,
        borderRadius: 20,
        background: '#ffffff',
        width: size + 28,
        height: size + 28,
        marginInline: 'auto',
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.08)',
      }}
    >
      {src ? (
        <img src={src} alt="QR Code" width={size} height={size} style={{ display: 'block', borderRadius: 8 }} />
      ) : (
        <div className="skeleton" style={{ width: size, height: size, borderRadius: 12 }} />
      )}
    </div>
  )
}
