import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { getBrandEmoji, useApp } from '@/stores/app'
import { setBackButton } from '@/telegram/webapp'
import { AppTabbar } from '@/components/AppTabbar'
import { FIcon } from '@/components/FIcon'
import { PendingBanner } from '@/components/PendingBanner'
import { TgEmoji } from '@/components/TgEmoji'
import { ToastHost } from '@/components/ToastHost'

const HomeView = lazy(() => import('@/views/HomeView'))
const PlansView = lazy(() => import('@/views/PlansView'))
const ConfigureView = lazy(() => import('@/views/ConfigureView'))
const ServicesView = lazy(() => import('@/views/ServicesView'))
const ServiceView = lazy(() => import('@/views/ServiceView'))
const ExtendView = lazy(() => import('@/views/ExtendView'))
const WalletView = lazy(() => import('@/views/WalletView'))
const HistoryView = lazy(() => import('@/views/HistoryView'))
const DepositView = lazy(() => import('@/views/DepositView'))
const GiftView = lazy(() => import('@/views/GiftView'))
const AdminHubView = lazy(() => import('@/views/AdminHubView'))
const AdminStatsView = lazy(() => import('@/views/AdminStatsView'))
const AdminChargeView = lazy(() => import('@/views/AdminChargeView'))
const AdminServicesView = lazy(() => import('@/views/AdminServicesView'))
const AdminPlansView = lazy(() => import('@/views/AdminPlansView'))
const AdminPlanEditView = lazy(() => import('@/views/AdminPlanEditView'))
const AdminAdminsView = lazy(() => import('@/views/AdminAdminsView'))
const AdminResellersView = lazy(() => import('@/views/AdminResellersView'))
const AdminBackupView = lazy(() => import('@/views/AdminBackupView'))
const AdminSettingsView = lazy(() => import('@/views/AdminSettingsView'))
const AdminTelegramStoreView = lazy(() => import('@/views/AdminTelegramStoreView'))
const AdminManualCardsView = lazy(() => import('@/views/AdminManualCardsView'))
const BroadcastView = lazy(() => import('@/views/BroadcastView'))

const TAB_ROUTES = new Set(['/', '/buy', '/services', '/wallet'])

function parentOf(path: string): string {
  if (path.startsWith('/buy/')) return '/buy'
  if (path.startsWith('/services/')) return '/services'
  if (path.startsWith('/wallet/')) return '/wallet'
  if (path.startsWith('/admin/plans/')) return '/admin/plans'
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
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route path="/" element={<HomeView />} />
          <Route path="/buy" element={<PlansView />} />
          <Route path="/buy/:planId" element={<ConfigureView />} />
          <Route path="/services" element={<ServicesView />} />
          <Route path="/services/:id" element={<ServiceView />} />
          <Route path="/services/:id/extend" element={<ExtendView />} />
          <Route path="/wallet" element={<WalletView />} />
          <Route path="/wallet/history" element={<HistoryView />} />
          <Route path="/wallet/deposit/:method" element={<DepositView />} />
          <Route path="/gift" element={<GiftView />} />
          <Route path="/telegram-store" element={<Navigate to="/buy?tab=premium" replace />} />
          <Route path="/admin" element={<AdminHubView />} />
          <Route path="/admin/stats" element={<AdminStatsView />} />
          <Route path="/admin/charge" element={<AdminChargeView />} />
          <Route path="/admin/services" element={<AdminServicesView />} />
          <Route path="/admin/plans" element={<AdminPlansView />} />
          <Route path="/admin/plans/:id" element={<AdminPlanEditView />} />
          <Route path="/admin/admins" element={<AdminAdminsView />} />
          <Route path="/admin/resellers" element={<AdminResellersView />} />
          <Route path="/admin/backups" element={<AdminBackupView />} />
          <Route path="/admin/settings" element={<AdminSettingsView />} />
          <Route path="/admin/telegram-store" element={<AdminTelegramStoreView />} />
          <Route path="/admin/manual-cards" element={<AdminManualCardsView />} />
          <Route path="/admin/broadcast" element={<BroadcastView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {showTabs && <AppTabbar />}
    </>
  )
}

export default function App() {
  const loaded = useApp((s) => s.loaded)
  const loadError = useApp((s) => s.loadError)
  const me = useApp((s) => s.me)
  const boot = useApp((s) => s.boot)

  useEffect(() => {
    void boot()
  }, [boot])

  return (
    <div className="app-shell">
      {loaded ? (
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
        <PageSkeleton />
      )}
      <ToastHost />
    </div>
  )
}
