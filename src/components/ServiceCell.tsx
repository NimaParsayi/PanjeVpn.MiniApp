import { useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import type { UserService } from '@/api/types'
import { daysLeft, faDecimal, remainingShort } from '@/utils/format'
import { ToneIcon } from './ToneIcon'
import { Tag, type TagTone } from './Tag'
import { UsageBar } from './UsageBar'
import { FIcon } from './FIcon'

export function getServiceStatus(s: UserService): {
  label: string
  tone: TagTone
  expired: boolean
  nearEnd: boolean
  ratio: number
  unlimited: boolean
} {
  const unlimited = s.totalGb === 0
  const expired = !s.unavailable && new Date(s.expireAt).getTime() <= Date.now()
  const ratio = !unlimited && s.totalGb > 0 ? Math.min(1, s.usedGb / s.totalGb) : 0
  const nearEnd = !s.unavailable && !expired && (daysLeft(s.expireAt) <= 3 || (!unlimited && ratio >= 0.85))
  if (s.unavailable) return { label: 'نامشخص', tone: 'neutral', expired: false, nearEnd: false, ratio, unlimited }
  if (s.status === 'disabled') return { label: 'غیرفعال', tone: 'danger', expired: false, nearEnd: false, ratio, unlimited }
  if (expired || s.status === 'expired') return { label: 'منقضی', tone: 'danger', expired: true, nearEnd: false, ratio, unlimited }
  if (s.status === 'limited' || (!unlimited && s.usedGb >= s.totalGb)) return { label: 'اتمام حجم', tone: 'danger', expired: true, nearEnd: false, ratio, unlimited }
  if (nearEnd) return { label: 'رو به اتمام', tone: 'warning', expired: false, nearEnd: true, ratio, unlimited }
  return { label: 'فعال', tone: 'success', expired: false, nearEnd: false, ratio, unlimited }
}

export function ServiceCell({ service: s }: { service: UserService }) {
  const navigate = useNavigate()
  const st = getServiceStatus(s)
  const urgent = st.expired || st.nearEnd

  return (
    <div
      role="button"
      tabIndex={0}
      className="row row-btn"
      style={{ alignItems: 'flex-start', paddingBlock: 14 }}
      onClick={() => navigate(`/services/${s.id}`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          navigate(`/services/${s.id}`)
        }
      }}
    >
      <ToneIcon icon={s.icon} tone={s.tone} size={44} emoji={s.emojiId} />

      <div className="row-body" style={{ gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span className="row-title ltr" style={{ fontWeight: 600 }}>
            {s.name}
          </span>
          <Tag tone={st.tone} dot>
            {st.label}
          </Tag>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="row-subtitle">{s.planName}</span>
          {s.priceAtTime === 0 && <Tag tone="info">تست</Tag>}
        </div>

        {s.unavailable ? (
          <span className="row-desc">اطلاعات مصرف فعلاً در دسترس نیست</span>
        ) : (
          <>
            {!st.unlimited && <UsageBar ratio={st.ratio} />}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                fontSize: 12,
                color: 'var(--p-hint)',
              }}
            >
              <span className="num">
                {st.unlimited
                  ? `${faDecimal(s.usedGb)} گیگ مصرف شده · نامحدود`
                  : `${faDecimal(s.usedGb)} از ${faDecimal(s.totalGb)} گیگ`}
              </span>
              <span className="num">{remainingShort(s.expireAt)}</span>
            </div>
          </>
        )}

        {!st.unlimited && !s.unavailable && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 2 }}>
            <Button
              variant={urgent ? 'filled' : 'glass'}
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/services/${s.id}/extend`)
              }}
            >
              تمدید سریع
            </Button>
          </div>
        )}
      </div>

      <span className="row-after" style={{ alignSelf: 'center' }}>
        <FIcon name="chevronEnd" size={16} />
      </span>
    </div>
  )
}
