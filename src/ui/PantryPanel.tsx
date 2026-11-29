import { useEffect, useState } from 'react'
import { usePantry, lowList } from '../systems/pantry'
import { INGREDIENTS, LOW, STORE_NAME, fmt, type IngredientId, type StoreId } from '../data/ingredients'
import { IngIcon } from './icons'
import { TOUCH } from '../systems/CameraRig'
import { useGame } from '../systems/store'

// The pantry (29 Nov): what's left of every ingredient, grouped by the shop that sells it. A small chip sits in the
// corner (with a dot when something's running low); tap it, or press P, to see the shelves.
const STORES: StoreId[] = ['coffee', 'dairy', 'baking', 'sweets']
const byStore = (s: StoreId) => (Object.keys(INGREDIENTS) as IngredientId[]).filter((id) => INGREDIENTS[id].store === s)

export const togglePantry = () => window.dispatchEvent(new Event('bwc:pantry'))

export function PantryPanel() {
  const mode = useGame((g) => g.mode)
  const stock = usePantry((p) => p.stock), [open, setOpen] = useState(false)
  const low = lowList(stock), out = (Object.keys(stock) as IngredientId[]).filter((id) => stock[id] <= 0)
  const atStation = mode === 'pov' || mode === 'kitchen' || mode === 'cake'
  useEffect(() => {
    const onToggle = () => setOpen((o) => !o)
    const k = (e: KeyboardEvent) => {
      if ((e.key === 'p' || e.key === 'P') && !(e.target instanceof HTMLInputElement)) setOpen((o) => !o)
      else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) }
    }
    window.addEventListener('bwc:pantry', onToggle)
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('bwc:pantry', onToggle); window.removeEventListener('keydown', k) }
  }, [open])
  if (!atStation && !open) return null
  return (
    <>
      {atStation && <button className={'pantry-chip' + (low.length ? ' low' : '')} onClick={() => setOpen((o) => !o)} aria-expanded={open}
        title={low.length ? `${low.length} running low` : 'your pantry'}>
        <IngIcon id="beans" size={20} /><span>Pantry</span>{low.length > 0 && <b>{low.length}</b>}{!TOUCH && <kbd>P</kbd>}
      </button>}
      {open && (
        <div className="pantry-panel" role="dialog" aria-label="Pantry">
          <div className="pp-h"><b>Pantry</b><small>{out.length ? `${out.length} out · ` : ''}{low.length ? `${low.length} running low` : 'all stocked'}</small>
            <button onClick={() => setOpen(false)} aria-label="close">×</button></div>
          {STORES.map((s) => (
            <section key={s}>
              <h4>{STORE_NAME[s]}</h4>
              {byStore(s).map((id) => {
                const v = stock[id], full = Math.max(INGREDIENTS[id].start, LOW[id] * 4), state = v <= 0 ? 'out' : v < LOW[id] ? 'low' : ''
                return (
                  <div key={id} className={'pp-row ' + state}>
                    <IngIcon id={id} size={20} /><span className="pp-n">{INGREDIENTS[id].label}</span>
                    <span className="pp-bar"><i style={{ width: `${Math.min(100, (v / full) * 100)}%` }} /></span>
                    <span className="pp-v">{state === 'out' ? 'out' : fmt(id, v)}</span>
                  </div>
                )
              })}
            </section>
          ))}
          <p className="pp-foot">Restock at the shops on the high street.</p>
        </div>
      )}
    </>
  )
}
