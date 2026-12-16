/**
 * Maps Telegram's `themeParams` onto our CSS custom properties (--p-*) and Glisse's
 * accent variables (--lg-fill, --lg-destructive), so any Telegram theme (built-in or custom)
 * re-colours both the canvas and Glisse's Liquid Glass controls automatically.
 */
export type ThemeParams = Partial<Record<
  'bg_color' | 'secondary_bg_color' | 'section_bg_color' | 'text_color' | 'hint_color' | 'link_color' |
  'button_color' | 'button_text_color' | 'destructive_text_color' | 'accent_text_color' | 'header_bg_color',
  string
>>

const LIGHT: Required<ThemeParams> = {
  bg_color: '#ffffff', secondary_bg_color: '#f2f3f7', section_bg_color: '#ffffff', text_color: '#0e1116',
  hint_color: '#6e7681', link_color: '#007aff', button_color: '#007aff', button_text_color: '#ffffff',
  destructive_text_color: '#ff3b30', accent_text_color: '#007aff', header_bg_color: '#f2f3f7',
}
const DARK: Required<ThemeParams> = {
  bg_color: '#141b24', secondary_bg_color: '#0b1017', section_bg_color: '#18222e', text_color: '#f5f7fa',
  hint_color: '#8b99a8', link_color: '#5eb0ff', button_color: '#3390ec', button_text_color: '#ffffff',
  destructive_text_color: '#ff453a', accent_text_color: '#5eb0ff', header_bg_color: '#0b1017',
}

/** Sample palettes for previewing outside Telegram. */
export const presets: { name: string; params: ThemeParams }[] = [
  { name: 'تلگرام روشن', params: LIGHT },
  { name: 'تلگرام تیره', params: DARK },
  { name: 'رز', params: { bg_color: '#fffafc', secondary_bg_color: '#fdeef4', section_bg_color: '#ffffff', text_color: '#2a1220', hint_color: '#9b7487', link_color: '#d6336c', accent_text_color: '#d6336c', button_color: '#e8508a', button_text_color: '#ffffff' } },
  { name: 'نعنا', params: { bg_color: '#0f201d', secondary_bg_color: '#081412', section_bg_color: '#15302b', text_color: '#e8fff9', hint_color: '#7fa89f', link_color: '#5eead4', accent_text_color: '#5eead4', button_color: '#2dd4a7', button_text_color: '#04211b', destructive_text_color: '#ff6b6b' } },
  { name: 'بنفش', params: { bg_color: '#1b1530', secondary_bg_color: '#110c21', section_bg_color: '#251c42', text_color: '#f3efff', hint_color: '#9486b8', link_color: '#b6a2ff', accent_text_color: '#b6a2ff', button_color: '#8b6cff', button_text_color: '#ffffff' } },
  { name: 'غروب', params: { bg_color: '#fffaf5', secondary_bg_color: '#ffefe0', section_bg_color: '#ffffff', text_color: '#2b1a0e', hint_color: '#9c7e67', link_color: '#e0620f', accent_text_color: '#e0620f', button_color: '#ff7a2f', button_text_color: '#ffffff' } },
]

const lum = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return 1
  const n = parseInt(m[1], 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

let currentDark = false
const listeners = new Set<() => void>()

export const getIsDark = () => currentDark
export function subscribeTheme(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

export function applyPalette(params: ThemeParams, scheme?: 'light' | 'dark') {
  const dark = scheme ? scheme === 'dark' : lum(params.bg_color ?? LIGHT.bg_color) < 0.45
  const p = { ...(dark ? DARK : LIGHT), ...Object.fromEntries(Object.entries(params).filter(([, v]) => !!v)) } as Required<ThemeParams>
  const s = document.documentElement.style
  const set = (k: string, v: string) => s.setProperty(k, v)
  set('--p-bg', p.bg_color)
  set('--p-secondary', p.secondary_bg_color)
  set('--p-section', p.section_bg_color)
  set('--p-text', p.text_color)
  set('--p-hint', p.hint_color)
  set('--p-link', p.accent_text_color || p.link_color)
  set('--p-button', p.button_color)
  set('--p-on-button', p.button_text_color)
  set('--p-destructive', p.destructive_text_color)
  // Sync Glisse's accent and destructive colours with Telegram's palette
  set('--lg-fill', p.button_color)
  set('--lg-destructive', p.destructive_text_color)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  currentDark = dark
  listeners.forEach((fn) => fn())
  return { dark, canvas: p.secondary_bg_color, header: p.bg_color }
}
