import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SegmentedControl, type SegmentedControlItem } from 'glisse'

/**
 * RTL-aware wrapper around Glisse's SegmentedControl.
 * Glisse positions its sliding lens & thumb using LTR `left` + `translateX`
 * and `--lg-tab-width`. Rendering the control in `dir="ltr"` with reversed
 * item order keeps Persian visual order right-to-left while making Glisse's
 * physics, lens refraction, and drag gesture align to the exact pixel.
 */
export function RtlSegmented({
  items,
  value,
  onValueChange,
  size = 'lg',
}: {
  items: SegmentedControlItem[]
  value: string
  onValueChange: (value: string) => void
  size?: 'sm' | 'md' | 'lg'
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const [tabWidth, setTabWidth] = useState<number | null>(null)

  useEffect(() => {
    const el = wrapRef.current
    if (!el || items.length === 0) return
    const update = () => {
      const w = el.clientWidth
      if (w > 0) setTabWidth(Math.floor(w / items.length))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [items.length])

  const reversed = [...items].reverse().map((item) => ({
    ...item,
    label: <span dir="rtl" className="seg-rtl-wrap">{item.label}</span>,
  }))

  return (
    <div ref={wrapRef} style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
      <SegmentedControl
        dir="ltr"
        size={size}
        value={value}
        onValueChange={onValueChange}
        items={reversed}
        style={
          {
            ...(tabWidth ? { '--lg-tab-width': `${tabWidth}px` } : {}),
            ...(size === 'lg' ? { '--lg-tab-height': '44px' } : {}),
          } as CSSProperties
        }
      />
    </div>
  )
}
