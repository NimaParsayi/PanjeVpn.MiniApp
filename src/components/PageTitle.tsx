import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { isTelegram } from '@/telegram/webapp'
import { FIcon } from './FIcon'

export function PageTitle({
  title,
  subtitle,
  back,
  lead,
  trailing,
}: {
  title: string
  subtitle?: string
  back?: boolean | string
  lead?: ReactNode
  trailing?: ReactNode
}) {
  const navigate = useNavigate()

  function goBack() {
    if (typeof back === 'string') navigate(back)
    else navigate(-1)
  }

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        paddingInline: 4,
      }}
    >
      {back && !isTelegram && (
        <Button
          variant="glass"
          size="md"
          icon={<FIcon name="chevronStart" size={18} />}
          aria-label="بازگشت"
          onClick={goBack}
        />
      )}
      {lead}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.4, color: 'var(--p-text)' }}>{title}</h1>
        {subtitle && (
          <p style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--p-hint)' }}>{subtitle}</p>
        )}
      </div>
      {trailing && <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>{trailing}</div>}
    </header>
  )
}
