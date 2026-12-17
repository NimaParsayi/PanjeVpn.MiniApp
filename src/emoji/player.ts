import { api } from '@/api'

/**
 * Telegram custom emoji are .tgs files: gzipped Lottie JSON. Fetch once per id (the server also caches),
 * inflate with the browser's DecompressionStream, and cache both the parsed JSON and the Lottie runtime
 * so already-preloaded emojis mount without network or decompression delay.
 */
type LottieModule = typeof import('lottie-web/build/player/lottie_light').default

const animations = new Map<string, Promise<object | null>>()
const resolvedAnimations = new Map<string, object>()
let lottiePromise: Promise<LottieModule> | null = null
let resolvedLottie: LottieModule | null = null

export const loadLottie = (): Promise<LottieModule> =>
  (lottiePromise ??= import('lottie-web/build/player/lottie_light').then((m) => {
    resolvedLottie = m.default
    return m.default
  }))

export const getCachedLottie = (): LottieModule | null => resolvedLottie
export const getCachedEmoji = (id: string): object | null => resolvedAnimations.get(id) ?? null

export const canPlayEmoji = typeof DecompressionStream !== 'undefined'

export function loadEmoji(id: string): Promise<object | null> {
  if (!canPlayEmoji) return Promise.resolve(null)
  const hit = resolvedAnimations.get(id)
  if (hit) return Promise.resolve(hit)
  let p = animations.get(id)
  if (!p) {
    p = (async () => {
      const bytes = await api.getEmoji(id)
      if (!bytes) return null
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      const parsed = (await new Response(stream).json()) as object
      resolvedAnimations.set(id, parsed)
      return parsed
    })().catch(() => null)
    animations.set(id, p)
    // Don't remember misses, so a flaky network can recover on the next render.
    p.then((v) => {
      if (!v) animations.delete(id)
    })
  }
  return p
}

/**
 * Warm the Lottie runtime and a set of emoji IDs during initial boot.
 * Bounded by `timeoutMs` so a slow network never blocks entering the app.
 */
export async function preloadEmojis(
  ids: Iterable<string | null | undefined>,
  onProgress?: (done: number, total: number) => void,
  timeoutMs = 4500,
): Promise<void> {
  if (!canPlayEmoji) return
  const unique = [...new Set([...ids].filter((x): x is string => Boolean(x)))]
  const total = unique.length + 1
  let done = 0
  const tick = () => {
    done += 1
    onProgress?.(done, total)
  }

  const work = Promise.allSettled([
    loadLottie().finally(tick),
    ...unique.map((id) => loadEmoji(id).finally(tick)),
  ])
  const timer = new Promise<void>((resolve) => setTimeout(resolve, timeoutMs))
  await Promise.race([work.then(() => {}), timer])
}
