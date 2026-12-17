import { getBrand, useApp } from '@/stores/app'

export function SplashScreen() {
  const me = useApp((s) => s.me)
  const progress = useApp((s) => s.bootProgress)
  const stage = useApp((s) => s.bootStage)
  const brand = getBrand(me)

  return (
    <div className="splash-screen" role="status" aria-live="polite">
      <div className="splash-center">
        <div className="splash-badge" aria-hidden="true">
          <svg viewBox="0 0 128 128" width="84" height="84" fill="none">
            <defs>
              <linearGradient id="panje-splash-bg" x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#0F6CBD" />
                <stop offset="100%" stopColor="#0A4682" />
              </linearGradient>
            </defs>
            <rect width="128" height="128" rx="34" fill="url(#panje-splash-bg)" />
            <ellipse cx="42" cy="52" rx="9" ry="12" transform="rotate(-22 42 52)" fill="#fff" />
            <ellipse cx="57" cy="40" rx="9.5" ry="12.5" transform="rotate(-7 57 40)" fill="#fff" />
            <ellipse cx="71" cy="40" rx="9.5" ry="12.5" transform="rotate(7 71 40)" fill="#fff" />
            <ellipse cx="86" cy="52" rx="9" ry="12" transform="rotate(22 86 52)" fill="#fff" />
            <path
              d="M64 56c10 0 21 10 21 19 0 8-6 13-13 13-4 0-6-2-8-2s-4 2-8 2c-7 0-13-5-13-13 0-9 11-19 21-19z"
              fill="#fff"
            />
          </svg>
        </div>
        <div className="splash-title">{brand}</div>
        <div className="splash-bar" aria-hidden="true">
          <div className="splash-bar-fill" style={{ width: `${Math.max(8, Math.min(100, progress))}%` }} />
        </div>
        <div className="splash-stage">{stage}</div>
      </div>
    </div>
  )
}
