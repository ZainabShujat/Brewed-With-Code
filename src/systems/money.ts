// ── Money: Kozens and roses ─────────────────────────────────────────────────────────────────
// The town's money. 1.00 Kozen = 100 roses. Every amount in the game is a number of Kozens (a save from before
// 28 Nov holds "coins": 1 coin = 1.00 Kozen, so nothing converts). This file is the ONE place that knows the
// names and the rounding; the UI always shows money through `kozens()` / `amount()`.
export const CURRENCY = { one: 'Kozen', many: 'Kozens', sub: 'rose', subMany: 'roses', subPerUnit: 100 } as const

/** round to the nearest rose (no fractions of a rose ever exist) */
export const toRose = (k: number) => Math.round((Number.isFinite(k) ? k : 0) * CURRENCY.subPerUnit) / CURRENCY.subPerUnit

/** the number alone, for next to the Kozen icon: 4.5 → "4.50" */
export const amount = (k: number) => toRose(k).toFixed(2)

/** in words: 4.5 → "4.50 Kozens", 1 → "1.00 Kozen", 0.5 → "50 roses", 0.01 → "1 rose" */
export function kozens(k: number) {
  const v = toRose(k), a = Math.abs(v)
  if (a > 0 && a < 1) { const r = Math.round(a * CURRENCY.subPerUnit); return `${v < 0 ? '-' : ''}${r} ${r === 1 ? CURRENCY.sub : CURRENCY.subMany}` }
  return `${v.toFixed(2)} ${a === 1 ? CURRENCY.one : CURRENCY.many}`
}
