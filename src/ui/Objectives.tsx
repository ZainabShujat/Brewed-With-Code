import type React from 'react'
import { useEffect, useState } from 'react'
import { useDay } from '../systems/day'
import { useGame } from '../systems/store'
import { todaysTargets } from '../systems/classic/store'
import { Coin } from './icons'
import { amount } from '../systems/money'
import { satisfaction } from '../systems/classic/service'
import { Cup, Happy } from './icons'

// Classic Mode: today's three objectives as one small chip under the day clock. Ticks fill as you go;
// it never covers the stations (hidden in the kitchen and at the cake bench's busy moments it stays tiny).
export function Objectives() {
  const d = useDay(), mode = useGame((g) => g.mode), [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(id) }, [])
  const t = todaysTargets()
  if (!t || (d.phase !== 'open' && d.phase !== 'closing') || mode === 'exterior') return null
  const served = d.today.served, revenue = d.today.coins + d.today.tips
  const item = (ok: boolean, icon: React.ReactNode, now: string, goal: string, label: string) =>
    <span className={'ob' + (ok ? ' ok' : '')} title={label}><i>{ok ? '✓' : icon}</i>{now}<small>/{goal}</small></span>
  return (
    <div className="objectives" aria-label="today's targets">
      {item(served >= t.customers, <Cup size={14} />, String(served), String(t.customers), 'customers served')}
      {item(revenue >= t.revenue, <Coin size={14} />, amount(revenue), amount(t.revenue), 'Kozens earned')}
      {(() => { const sat = satisfaction(d.today); return item(sat !== null && sat >= t.satisfaction, <Happy size={14} />, sat === null ? '—' : `${sat}%`, `${t.satisfaction}%`, 'happy customers') })()}
    </div>
  )
}
