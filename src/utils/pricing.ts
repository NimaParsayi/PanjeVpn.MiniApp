import type { Plan } from '@/api/types'

/** Same formulas as the bot: price × max(size,1) × dayMultiplier^daysIndex */
export const isUnlimited = (p: Plan) => p.minSize === 0

export function totalPrice(p: Plan, size: number, daysIndex: number): number {
  return Math.round(p.pricePerGb * (size >= 1 ? size : 1) * Math.pow(p.dayMultiplier, daysIndex))
}

export function pricePerGb(p: Plan, daysIndex: number): number {
  return Math.round(p.pricePerGb * Math.pow(p.dayMultiplier, daysIndex))
}

const stepMultiplier = (p: Plan) => (p.sizeMultiplication <= 1 ? 2 : p.sizeMultiplication)

export function nextSize(p: Plan, s: number): number {
  const raw = p.sizeMultiplication === -1 ? s + 1 : Math.max(s + 1, Math.ceil(s * stepMultiplier(p)))
  return p.maxSize === -1 ? raw : Math.min(p.maxSize, raw)
}

export function prevSize(p: Plan, s: number): number {
  const raw = p.sizeMultiplication === -1 ? s - 1 : Math.min(s - 1, Math.floor(s / stepMultiplier(p)))
  return Math.max(p.minSize, raw)
}

export const canIncrease = (p: Plan, s: number) => p.maxSize === -1 || s < p.maxSize
export const canDecrease = (p: Plan, s: number) => s > p.minSize
