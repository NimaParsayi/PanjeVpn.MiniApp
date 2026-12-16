import { create } from 'zustand'
import { haptic } from '@/telegram/webapp'

export type Intent = 'success' | 'error' | 'info' | 'warning'
export interface ToastItem {
  id: number
  text: string
  intent: Intent
  ms: number
}

interface UiState {
  toasts: ToastItem[]
  toast: (text: string, intent?: Intent, ms?: number) => void
  dismiss: (id: number) => void
}

let seq = 0

export const useUi = create<UiState>((set, get) => ({
  toasts: [],

  toast(text, intent = 'info', ms = 2800) {
    const id = ++seq
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, intent, ms }] }))
    if (intent === 'success') haptic.success()
    else if (intent === 'error') haptic.error()
    else if (intent === 'warning') haptic.warning()
    window.setTimeout(() => get().dismiss(id), ms)
  },

  dismiss(id) {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
  },
}))
