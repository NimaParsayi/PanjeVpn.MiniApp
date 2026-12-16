import { useEffect, useRef, useState } from 'react'
import { FIcon } from './FIcon'
import { loadEmoji, loadLottie } from '@/emoji/player'

export function TgEmoji({
  id,
  fallback = 'sparkle',
  size = 24,
  loop = false,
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
  const hostRef = useRef<HTMLSpanElement | null>(null)
  const animRef = useRef<{ goToAndPlay: (f: number, isFrame?: boolean) => void; destroy: () => void } | null>(null)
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

    ;(async () => {
      const data = await loadEmoji(id)
      if (cancelled || !data || !hostRef.current) return
      const lottie = await loadLottie()
      if (cancelled || !hostRef.current) return
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      hostRef.current.innerHTML = ''
      animRef.current = lottie.loadAnimation({
        container: hostRef.current,
        renderer: 'svg',
        loop: loop && !reduced,
        autoplay: !reduced,
        animationData: structuredClone(data),
      })
      setReady(true)
      onReadyRef.current?.()
    })()

    return () => {
      cancelled = true
      animRef.current?.destroy()
      animRef.current = null
    }
  }, [id, loop])

  useEffect(() => {
    if (play > 0 && animRef.current) {
      animRef.current.goToAndPlay(0, true)
    }
  }, [play])

  return (
    <span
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
