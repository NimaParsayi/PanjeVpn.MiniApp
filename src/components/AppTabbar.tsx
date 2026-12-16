import { useState, type CSSProperties } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TabBar } from 'glisse'
import { E } from '@/emoji/ids'
import { getBrandEmoji, useApp } from '@/stores/app'
import { haptic } from '@/telegram/webapp'
import { TgEmoji } from './TgEmoji'

export function AppTabbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const me = useApp((s) => s.me)
  const [plays, setPlays] = useState<Record<string, number>>({})

  // Visual RTL order (right → left): خانه، فروشگاه، سفارش‌ها، پروفایل.
  const rtlTabs = [
    { to: '/', label: 'خانه', icon: 'home', emoji: getBrandEmoji(me) },
    { to: '/buy', label: 'فروشگاه', icon: 'cart', emoji: E.buy },
    { to: '/services', label: 'سفارش‌ها', icon: 'shieldCheck', emoji: E.services },
    { to: '/wallet', label: 'پروفایل', icon: 'user', emoji: E.wallet },
  ] as const

  const ltrTabs = [...rtlTabs].reverse()

  function onSelect(to: string) {
    haptic.select()
    setPlays((p) => ({ ...p, [to]: (p[to] ?? 0) + 1 }))
    if (location.pathname !== to) navigate(to)
  }

  return (
    <div className="tabbar-dock">
      <TabBar
        dir="ltr"
        value={location.pathname}
        onValueChange={onSelect}
        style={
          {
            '--lg-tab-width': 'min(92px, calc((100vw - 32px) / 4))',
            '--lg-tab-height': '62px',
          } as CSSProperties
        }
        items={ltrTabs.map((t) => ({
          value: t.to,
          label: <span dir="rtl">{t.label}</span>,
          icon: <TgEmoji id={t.emoji} fallback={t.icon} size={28} play={plays[t.to] ?? 0} />,
        }))}
      />
    </div>
  )
}
