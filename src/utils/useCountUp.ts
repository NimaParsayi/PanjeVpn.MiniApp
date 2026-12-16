import { useEffect, useRef, useState } from 'react'

/** Animates a number towards `target` (ease-out quartic). */
export function useCountUp(target: number, ms = 750) {
  const [shown, setShown] = useState(target)
  const shownRef = useRef(target)

  useEffect(() => {
    const from = shownRef.current
    if (from === target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shownRef.current = target
      setShown(target)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      const val = Math.round(from + (target - from) * (1 - Math.pow(1 - k, 4)))
      shownRef.current = val
      setShown(val)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])

  return shown
}
