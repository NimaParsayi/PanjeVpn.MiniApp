import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, SearchField } from 'glisse'
import { api, type AdminUser } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { celebrate } from '@/utils/confetti'
import { asciiDigits, compactToman, fa, faDigits, toman } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'

const INVISIBLE_RE = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g
const QUICK = [100_000, 200_000, 500_000, 1_000_000]

export default function AdminChargeView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<AdminUser[]>([])
  const [searching, setSearching] = useState(false)
  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [amountText, setAmountText] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ label: string; amount: number; wallet: number } | null>(null)
  const seqRef = useRef(0)

  useEffect(() => {
    if (me && !me.isAdmin) navigate('/', { replace: true })
  }, [me, navigate])

  useEffect(() => {
    const clean = asciiDigits(query).replace(INVISIBLE_RE, '').trim()
    if (!clean) {
      setResults([])
      setSearching(false)
      return
    }
    const req = ++seqRef.current
    setSearching(true)
    const id = window.setTimeout(async () => {
      try {
        const list = await api.searchUsers(clean)
        if (req === seqRef.current) setResults(list)
      } catch {
        if (req === seqRef.current) setResults([])
      } finally {
        if (req === seqRef.current) setSearching(false)
      }
    }, 250)
    return () => window.clearTimeout(id)
  }, [query])

  if (!me?.isAdmin) return null

  const amount = amountText ? Number(asciiDigits(amountText).replace(/[^\d]/g, '')) : 0
  const valid = !!selected && amount > 0

  async function onCharge() {
    if (!selected || !valid || busy) return
    setBusy(true)
    try {
      const updated = await api.adminCharge({ telegramId: selected.telegramId, amount })
      setConfirming(false)
      setSelected(updated)
      setDone({
        label: updated.username ? `@${updated.username}` : String(updated.telegramId),
        amount,
        wallet: updated.wallet,
      })
      setAmountText('')
      celebrate()
      toast('کیف پول کاربر شارژ شد', 'success')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen with-action-bar">
      <PageTitle title="شارژ کیف پول کاربر" subtitle="جستجو با یوزرنیم یا شناسه تلگرام" back="/admin" />

      {done && (
        <div className="banner banner--success">
          <span className="banner-icon" style={{ color: 'var(--success)' }}>
            <FIcon name="checkCircle" size={20} />
          </span>
          <div className="banner-body">
            <div className="banner-title">شارژ انجام شد</div>
            <div className="banner-desc num">
              مبلغ {toman(done.amount)} به حساب <span className="ltr">{done.label}</span> اضافه شد. موجودی جدید: {toman(done.wallet)}
            </div>
          </div>
        </div>
      )}

      <SearchField
        size="lg"
        placeholder="یوزرنیم یا آیدی عددی کاربر..."
        value={query}
        onValueChange={setQuery}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results.length > 0) {
            setSelected(results[0])
            setResults([])
            setQuery('')
          }
        }}
      />

      {searching && <div className="skeleton" style={{ height: 64 }} />}

      {results.length > 0 && (
        <div className="card">
          {results.map((u) => (
            <button
              key={u.telegramId}
              type="button"
              className="row row-btn"
              onClick={() => {
                setSelected(u)
                setResults([])
                setQuery('')
                setDone(null)
              }}
            >
              <div className="row-body">
                <span className="row-title ltr">{u.username ? `@${u.username}` : u.telegramId}</span>
                <span className="row-subtitle num">
                  شناسه: <span className="ltr">{u.telegramId}</span> · {fa(u.services)} سرویس
                </span>
              </div>
              <span className="row-value num">{toman(u.wallet)}</span>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <>
          <section className="section">
            <div className="section-head"><span>کاربر انتخاب‌شده</span></div>
            <div className="card">
              <div className="row">
                <div className="row-body">
                  <span className="row-title ltr">{selected.username ? `@${selected.username}` : selected.telegramId}</span>
                  <span className="row-subtitle num">
                    شناسه: <span className="ltr">{selected.telegramId}</span> · {fa(selected.services)} سرویس
                  </span>
                </div>
                <span className="row-value num">{toman(selected.wallet)}</span>
              </div>
            </div>
          </section>

          <section className="section">
            <div className="section-head"><span>مبلغ شارژ (تومان)</span></div>
            <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Input
                size="lg"
                inputMode="numeric"
                className="ltr num"
                placeholder="مثلاً ۵۰۰٬۰۰۰"
                value={amountText}
                onValueChange={(v) => setAmountText(faDigits(asciiDigits(v).replace(/[^\d]/g, '')))}
                clearable
              />
              <div className="chip-grid-4">
                {QUICK.map((q) => (
                  <Button
                    key={q}
                    variant={amount === q ? 'filled' : 'glass'}
                    size="sm"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => setAmountText(faDigits(String(q)))}
                  >
                    <span className="num">{compactToman(q)}</span>
                  </Button>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      <div className="action-bar">
        <div className="action-bar-inner">
          <Button
            variant="filled"
            size="lg"
            className="btn-full"
            disabled={!valid || busy}
            onClick={() => setConfirming(true)}
          >
            شارژ کیف پول {valid ? `· ${toman(amount)}` : ''}
          </Button>
        </div>
      </div>

      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title="تایید شارژ کیف پول"
        description={
          selected
            ? `مبلغ ${toman(amount)} به کیف پول ${selected.username ? `@${selected.username}` : selected.telegramId} اضافه می‌شه.`
            : undefined
        }
        confirmLabel="تایید و شارژ"
        busy={busy}
        onConfirm={onCharge}
      />
    </div>
  )
}
