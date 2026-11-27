import { Kozen, Rose } from './icons'
import { toRose, CURRENCY } from '../systems/money'

// Money as the town draws it: a gold Kozen token with the amount (4.50), or, under one Kozen, a pink rose coin with
// the roses (50). Use this wherever money is SHOWN; systems/money.ts stays the one place for names and rounding.
export function Money({ v, size = 16, sign = false, className }: { v: number; size?: number; sign?: boolean; className?: string }) {
  const k = toRose(v), a = Math.abs(k), pre = sign && k >= 0 ? '+' : k < 0 ? '−' : ''
  const small = a > 0 && a < 1
  return (
    <span className={'money' + (className ? ' ' + className : '')} title={small ? `${Math.round(a * CURRENCY.subPerUnit)} ${CURRENCY.subMany}` : `${a.toFixed(2)} ${CURRENCY.many}`}>
      {small ? <Rose size={size} /> : <Kozen size={size} />}
      <b>{pre}{small ? Math.round(a * CURRENCY.subPerUnit) : a.toFixed(2)}</b>
    </span>
  )
}
