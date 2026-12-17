import { useEffect, useRef, useState } from 'react'
import { FIcon } from './FIcon'
import { getCachedEmoji, getCachedLottie, loadEmoji, loadLottie } from '@/emoji/player'

interface LottieAnim {
  goToAndPlay: (f: number, isFrame?: boolean) => void
  play: () => void
  pause: () => void
  destroy: () => void
}

export function TgEmoji({
  id,
  fallback = 'sparkle',
  size = 24,
  loop = true,
  play = 0,
  bare = false,
  onReady,
}: {
  id?: string | null
  fallback?: string
  size?: number
  loop?: boolean
  play?: number
  bare?: boolean
  onReady?: () => void
}) {
  const wrapRef = useRef<HTMLSpanElement | null>(null)
  const hostRef = useRef<HTMLSpanElement | null>(null)
  const animRef = useRef<LottieAnim | null>(null)
  const visibleRef = useRef(true)
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    setReady(false)
    animRef.current?.destroy()
    animRef.current = null
    if (hostRef.current) hostRef.current.innerHTML = ''
    if (!id) return

    const mountAnim = (lottie: NonNullable<ReturnType<typeof getCachedLottie>>, data: object) => {
      if (cancelled || !hostRef.current) return
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      hostRef.current.innerHTML = ''
      const anim = lottie.loadAnimation({
        container: hostRef.current,
        renderer: 'svg',
        loop: loop && !reduced,
        autoplay: !reduced && visibleRef.current,
        animationData: structuredClone(data),
      }) as LottieAnim
      animRef.current = anim
      setReady(true)
      onReadyRef.current?.()
    }

    const cachedLottie = getCachedLottie()
    const cachedData = getCachedEmoji(id)
    if (cachedLottie && cachedData) {
      mountAnim(cachedLottie, cachedData)
    } else {
      ;(async () => {
        const [data, lottie] = await Promise.all([loadEmoji(id), loadLottie()])
        if (cancelled || !data || !lottie) return
        mountAnim(lottie, data)
      })()
    }

    return () => {
      cancelled = true
      animRef.current?.destroy()
      animRef.current = null
    }
  }, [id, loop])

  // Pause Lottie rendering when scrolled out of view or inside a hidden keep-alive tab.
  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting)
        visibleRef.current = visible
        if (!animRef.current || reduced) return
        if (visible) animRef.current.play()
        else animRef.current.pause()
      },
      { threshold: 0 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (play > 0 && animRef.current) {
      animRef.current.goToAndPlay(0, true)
    }
  }, [play])

  return (
    <span
      ref={wrapRef}
      aria-hidden="true"
      style={{
        display: 'inline-grid',
        placeItems: 'center',
        flex: 'none',
        width: size,
        height: size,
        position: 'relative',
      }}
    >
      <span
        ref={hostRef}
        style={{
          display: ready ? 'block' : 'none',
          width: '100%',
          height: '100%',
        }}
      />
      {!ready && !bare && <FIcon name={fallback} size={Math.round(size * 0.78)} />}
    </span>
  )
}
