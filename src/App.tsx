import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { getBrandEmoji, useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { openLink, setBackButton } from '@/telegram/webapp'
import { AppTabbar } from '@/components/AppTabbar'
import { FIcon } from '@/components/FIcon'
import { PendingBanner } from '@/components/PendingBanner'
import { SplashScreen } from '@/components/SplashScreen'
import { TgEmoji } from '@/components/TgEmoji'
import { ToastHost } from '@/components/ToastHost'

// Eagerly import the 4 main tab views so switching tabs is instant with zero Suspense/chunk delay.
import HomeView from '@/views/HomeView'
import PlansView from '@/views/PlansView'
import ServicesView from '@/views/ServicesView'
import WalletView from '@/views/WalletView'

const ConfigureView = lazy(() => import('@/views/ConfigureView'))
const ServiceView = lazy(() => import('@/views/ServiceView'))
const ExtendView = lazy(() => import('@/views/ExtendView'))
const HistoryView = lazy(() => import('@/views/HistoryView'))
const DepositView = lazy(() => import('@/views/DepositView'))
const GiftView = lazy(() => import('@/views/GiftView'))
const AdminHubView = lazy(() => import('@/views/AdminHubView'))
const AdminStatsView = lazy(() => import('@/views/AdminStatsView'))
const AdminChargeView = lazy(() => import('@/views/AdminChargeView'))
const AdminServicesView = lazy(() => import('@/views/AdminServicesView'))
const AdminServiceDetailView = lazy(() => import('@/views/AdminServiceDetailView'))
const AdminPlansView = lazy(() => import('@/views/AdminPlansView'))
const AdminPlanEditView = lazy(() => import('@/views/AdminPlanEditView'))
const AdminAdminsView = lazy(() => import('@/views/AdminAdminsView'))
const AdminResellersView = lazy(() => import('@/views/AdminResellersView'))
const AdminBackupView = lazy(() => import('@/views/AdminBackupView'))
const AdminSettingsView = lazy(() => import('@/views/AdminSettingsView'))
const AdminForceJoinView = lazy(() => import('@/views/AdminForceJoinView'))
const AdminTelegramStoreView = lazy(() => import('@/views/AdminTelegramStoreView'))
const AdminManualCardsView = lazy(() => import('@/views/AdminManualCardsView'))
const AdminPromosView = lazy(() => import('@/views/AdminPromosView'))
const BroadcastView = lazy(() => import('@/views/BroadcastView'))

const TAB_ROUTES = new Set(['/', '/buy', '/services', '/wallet'])

function parentOf(path: string): string {
  if (path.startsWith('/buy/')) return '/buy'
  if (path.startsWith('/services/')) return '/services'
  if (path.startsWith('/wallet/')) return '/wallet'
  if (path.startsWith('/admin/plans/')) return '/admin/plans'
  if (path.startsWith('/admin/services/')) return '/admin/services'
  if (path.startsWith('/admin/')) return '/admin'
  return '/'
}

function PageSkeleton() {
  return (
    <div className="screen">
      <div className="skeleton" style={{ height: 48 }} />
      <div className="skeleton" style={{ height: 150 }} />
      <div className="skeleton" style={{ height: 200 }} />
    </div>
  )
}

function RouterShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const showTabs = TAB_ROUTES.has(location.pathname)
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(() =>
    new Set([TAB_ROUTES.has(location.pathname) ? location.pathname : '/']),
  )

  useEffect(() => {
    if (showTabs && !visitedTabs.has(location.pathname)) {
      setVisitedTabs((prev) => new Set(prev).add(location.pathname))
    }
  }, [location.pathname, showTabs, visitedTabs])

  useEffect(() => {
    window.scrollTo(0, 0)
    setBackButton(!showTabs, () => {
      if (window.history.state && typeof window.history.state.idx === 'number' && window.history.state.idx > 0) {
        navigate(-1)
      } else {
        navigate(parentOf(location.pathname), { replace: true })
      }
    })
  }, [location.pathname, showTabs, navigate])

  return (
    <>
      <PendingBanner />
      {/* Mount each main tab on first visit (while visible, so Lottie SVGs size cleanly) and keep alive thereafter. */}
      {visitedTabs.has('/') && (
        <div className={`tab-pane${location.pathname === '/' ? ' is-active' : ''}`}>
          <HomeView />
        </div>
      )}
      {visitedTabs.has('/buy') && (
        <div className={`tab-pane${location.pathname === '/buy' ? ' is-active' : ''}`}>
          <PlansView />
        </div>
      )}
      {visitedTabs.has('/services') && (
        <div className={`tab-pane${location.pathname === '/services' ? ' is-active' : ''}`}>
          <ServicesView />
        </div>
      )}
      {visitedTabs.has('/wallet') && (
        <div className={`tab-pane${location.pathname === '/wallet' ? ' is-active' : ''}`}>
          <WalletView />
        </div>
      )}

      {!showTabs && (
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/buy/:planId" element={<ConfigureView />} />
            <Route path="/services/:id" element={<ServiceView />} />
            <Route path="/services/:id/extend" element={<ExtendView />} />
            <Route path="/wallet/history" element={<HistoryView />} />
            <Route path="/wallet/deposit/:method" element={<DepositView />} />
            <Route path="/gift" element={<GiftView />} />
            <Route path="/telegram-store" element={<Navigate to="/buy?tab=premium" replace />} />
            <Route path="/admin" element={<AdminHubView />} />
            <Route path="/admin/stats" element={<AdminStatsView />} />
            <Route path="/admin/charge" element={<AdminChargeView />} />
            <Route path="/admin/services" element={<AdminServicesView />} />
            <Route path="/admin/services/:id" element={<AdminServiceDetailView />} />
            <Route path="/admin/plans" element={<AdminPlansView />} />
            <Route path="/admin/plans/:id" element={<AdminPlanEditView />} />
            <Route path="/admin/admins" element={<AdminAdminsView />} />
            <Route path="/admin/resellers" element={<AdminResellersView />} />
            <Route path="/admin/backups" element={<AdminBackupView />} />
            <Route path="/admin/settings" element={<AdminSettingsView />} />
            <Route path="/admin/force-join" element={<AdminForceJoinView />} />
            <Route path="/admin/telegram-store" element={<AdminTelegramStoreView />} />
            <Route path="/admin/manual-cards" element={<AdminManualCardsView />} />
            <Route path="/admin/promos" element={<AdminPromosView />} />
            <Route path="/admin/broadcast" element={<BroadcastView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      )}
      {showTabs && <AppTabbar />}
    </>
  )
}

export default function App() {
  const loaded = useApp((s) => s.loaded)
  const loadError = useApp((s) => s.loadError)
  const me = useApp((s) => s.me)
  const boot = useApp((s) => s.boot)
  const refreshMe = useApp((s) => s.refreshMe)
  const toast = useUi((s) => s.toast)
  const [checkingJoin, setCheckingJoin] = useState(false)

  useEffect(() => {
    void boot()
  }, [boot])

  async function onCheckJoin() {
    if (checkingJoin) return
    setCheckingJoin(true)
    try {
      await refreshMe()
      const next = useApp.getState().me
      if (next?.forceJoin && next.forceJoin.length > 0) {
        toast(`هنوز در ${next.forceJoin.length} کانال عضو نشدی! اول عضو شو و دوباره امتحان کن.`, 'error')
      }
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setCheckingJoin(false)
    }
  }

  return (
    <div className="app-shell">
      {loaded && me?.forceJoin && me.forceJoin.length > 0 ? (
        <div className="screen">
          <div className="card empty-state" style={{ marginTop: 40 }}>
            <TgEmoji id={getBrandEmoji(me)} fallback="megaphone" size={88} />
            <div className="empty-title">
              عضویت در {me.forceJoin.length === 1 ? 'کانال' : 'کانال‌های'} {me.brandName}
            </div>
            <div className="empty-desc">
              برای استفاده از مینی‌اپ، لطفاً ابتدا در {me.forceJoin.length === 1 ? 'کانال زیر' : 'کانال‌های زیر'} عضو شو و سپس روی دکمه‌ی بررسی مجدد بزن.
            </div>
            <div className="empty-actions" style={{ flexDirection: 'column', width: '100%' }}>
              {me.forceJoin.map((ch) =>
                ch.url ? (
                  <Button
                    key={ch.channel}
                    variant="filled"
                    size="lg"
                    className="btn-full"
                    icon={<FIcon name="megaphone" size={18} />}
                    onClick={() => openLink(ch.url!)}
                  >
                    عضویت در {ch.displayTitle}
                  </Button>
                ) : null,
              )}
              <Button
                variant="glass"
                size="lg"
                className="btn-full"
                loading={checkingJoin}
                icon={<FIcon name="checkCircle" size={18} />}
                onClick={() => void onCheckJoin()}
              >
                عضو شدم (بررسی مجدد)
              </Button>
            </div>
          </div>
        </div>
      ) : loaded ? (
        <HashRouter>
          <RouterShell />
        </HashRouter>
      ) : loadError ? (
        <div className="screen">
          <div className="card empty-state" style={{ marginTop: 40 }}>
            <TgEmoji id={getBrandEmoji(me)} fallback="error" size={96} />
            <div className="empty-title">اتصال برقرار نشد</div>
            <div className="empty-desc">{loadError}</div>
            <div className="empty-actions">
              <Button variant="filled" size="lg" icon={<FIcon name="refresh" size={18} />} onClick={() => void boot()}>
                تلاش دوباره
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <SplashScreen />
      )}
      <ToastHost />
    </div>
  )
}
