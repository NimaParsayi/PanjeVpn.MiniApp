import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { E } from '@/emoji/ids'
import { useApp } from '@/stores/app'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { ToneIcon, type IconTone } from '@/components/ToneIcon'

interface MenuItem {
  to: string
  title: string
  sub: string
  icon: string
  tone: IconTone
  emoji?: string
}

const ITEMS: MenuItem[] = [
  { to: '/admin/stats', title: 'آمار و گزارش‌ها', sub: 'کاربران، سرویس‌ها و وضعیت مالی', icon: 'chart', tone: 'primary', emoji: E.stats },
  { to: '/admin/charge', title: 'شارژ کیف پول کاربر', sub: 'جستجو و افزایش موجودی', icon: 'wallet', tone: 'success', emoji: E.walletTopUp },
  { to: '/admin/services', title: 'همه سرویس‌ها', sub: 'جستجو و مشاهده کانفیگ‌های کاربران', icon: 'shieldCheck', tone: 'primary', emoji: E.services },
  { to: '/admin/plans', title: 'مدیریت پلن‌ها', sub: 'افزودن، ویرایش و حذف پلن‌ها', icon: 'tag', tone: 'primary', emoji: E.buy },
  { to: '/admin/promos', title: 'کدهای تخفیف و هدیه', sub: 'ساخت کد با اسلاگ دلخواه، زمان و تعداد', icon: 'gift', tone: 'success', emoji: E.gift },
  { to: '/admin/telegram-store', title: 'پرمیوم و استارز تلگرام', sub: 'روشن/خاموش، قیمت‌ها و سفارش‌ها', icon: 'star', tone: 'success', emoji: E.stars },
  { to: '/admin/settings', title: 'تنظیمات ربات و درگاه‌ها', sub: 'برند، پرداخت‌ها و کلیدها', icon: 'settings', tone: 'neutral', emoji: E.settings },
  { to: '/admin/force-join', title: 'عضویت اجباری کانال‌ها', sub: 'افزودن و مدیریت چند کانال عضویت اجباری', icon: 'megaphone', tone: 'primary', emoji: E.broadcast },
  { to: '/admin/admins', title: 'مدیریت ادمین‌ها', sub: 'افزودن و حذف دسترسی ادمین', icon: 'lock', tone: 'danger', emoji: E.users },
  { to: '/admin/resellers', title: 'مدیریت نمایندگان', sub: 'تنظیم پیشوند کانفیگ نمایندگان', icon: 'people', tone: 'success', emoji: E.resellers },
  { to: '/admin/backups', title: 'بک‌اپ دیتابیس', sub: 'ساخت و ارسال بک‌اپ به تلگرام', icon: 'download', tone: 'primary', emoji: E.backup },
  { to: '/admin/broadcast', title: 'پیام همگانی', sub: 'ارسال پیام به تمام کاربران ربات', icon: 'megaphone', tone: 'danger', emoji: E.broadcast },
]

export default function AdminHubView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()

  useEffect(() => {
    if (me && !me.isAdmin) navigate('/', { replace: true })
  }, [me, navigate])

  if (!me?.isAdmin) return null

  return (
    <div className="screen">
      <PageTitle title="پنل مدیریت" subtitle="ابزارهای مدیریت ربات و کاربران" back="/" />

      <div className="card">
        {me.isOwner && (
          <button type="button" className="row row-btn" onClick={() => navigate('/admin/manual-cards')}>
            <ToneIcon icon="wallet" tone="success" size={40} emoji={E.walletTopUp} />
            <div className="row-body">
              <span className="row-title" style={{ fontWeight: 600 }}>تایید کارت‌به‌کارت (فقط مالک)</span>
              <span className="row-subtitle">بررسی و تایید واریزهای مستقیم بدون کارمزد</span>
            </div>
            <span className="row-after">
              <FIcon name="chevronEnd" size={18} />
            </span>
          </button>
        )}
        {ITEMS.map((item) => (
          <button key={item.to} type="button" className="row row-btn" onClick={() => navigate(item.to)}>
            <ToneIcon icon={item.icon} tone={item.tone} size={40} emoji={item.emoji} />
            <div className="row-body">
              <span className="row-title">{item.title}</span>
              <span className="row-subtitle">{item.sub}</span>
            </div>
            <span className="row-after">
              <FIcon name="chevronEnd" size={18} />
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
