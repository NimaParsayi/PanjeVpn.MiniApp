import type { Plan } from '@/api/types'
import { canDecrease, canIncrease, isUnlimited, nextSize, prevSize } from '@/utils/pricing'
import { fa } from '@/utils/format'
import { haptic } from '@/telegram/webapp'
import { RtlSegmented } from './RtlSegmented'
import { Stepper } from './Stepper'

export function OrderPicker({
  plan,
  size,
  daysIndex,
  onSizeChange,
  onDaysChange,
}: {
  plan: Plan
  size: number
  daysIndex: number
  onSizeChange: (size: number) => void
  onDaysChange: (idx: number) => void
}) {
  const unlimited = isUnlimited(plan)

  function clampSize(n: number) {
    let clamped = Math.max(plan.minSize, n)
    if (plan.maxSize !== -1) clamped = Math.min(plan.maxSize, clamped)
    onSizeChange(clamped)
  }

  return (
    <div className="card">
      {!unlimited && (
        <div className="field">
          <div className="field-label">
            <span>حجم سرویس</span>
            <span className="num" style={{ fontWeight: 500 }}>
              {plan.maxSize === -1
                ? `حداقل ${fa(plan.minSize)} گیگ`
                : `${fa(plan.minSize)} تا ${fa(plan.maxSize)} گیگ`}
            </span>
          </div>
          <div style={{ paddingTop: 6 }}>
            <Stepper
              value={size}
              unit="گیگابایت"
              editable
              canDec={canDecrease(plan, size)}
              canInc={canIncrease(plan, size)}
              onDec={() => onSizeChange(prevSize(plan, size))}
              onInc={() => onSizeChange(nextSize(plan, size))}
              onLiveChange={(n) => {
                if (n >= plan.minSize && (plan.maxSize === -1 || n <= plan.maxSize)) {
                  onSizeChange(n)
                }
              }}
              onCommit={clampSize}
            />
          </div>
          <span className="field-hint" style={{ textAlign: 'center', marginTop: 6 }}>
            برای وارد کردن حجم دلخواه، روی عدد بالا بزن.
          </span>
        </div>
      )}

      <div className="field">
        <div className="field-label">
          <span>مدت زمان</span>
          <span className="num">{fa(plan.days[daysIndex] ?? plan.days[0])} روز</span>
        </div>
        <div style={{ paddingTop: 4 }}>
          <RtlSegmented
            size="lg"
            value={String(daysIndex)}
            onValueChange={(v) => {
              haptic.select()
              onDaysChange(Number(v))
            }}
            items={plan.days.map((d, i) => ({
              value: String(i),
              label: <span className="num" style={{ fontSize: 13 }}>{fa(d)} روز</span>,
            }))}
          />
        </div>
      </div>
    </div>
  )
}
