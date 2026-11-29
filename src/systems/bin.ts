import { create } from 'zustand'
import { useShop } from './shop'
import { useKitchen, PARTS } from './kitchen'
import { useCake } from './cake'
import { filled } from '../data/recipes'
import { sfx } from './sound'

// ── Functional Café Bin ─────────────────────────────────────────────────────────────────────
// Safe, unified disposal for unfinished drinks, half-made batter bowls, and in-progress cakes.
// Valuable progress (liquid in glass, weighed/stirred bowl, layered/frosted cake) requires a
// second confirmation tap/click so players never lose work by accident.

export type DiscardKind = 'drink' | 'bowl' | 'cake'
export type DiscardCandidate = { kind: DiscardKind; label: string; valuable: boolean }

export const FLOOR_BIN_POS: [number, number] = [-2.9, -6.2]

export function discardable(prefer?: DiscardKind): DiscardCandidate | null {
  const sh = useShop.getState()
  const kt = useKitchen.getState()
  const ck = useCake.getState()

  const candidates: Record<DiscardKind, DiscardCandidate | null> = {
    drink: sh.cup
      ? { kind: 'drink', label: filled(sh.ml) > 0 ? 'unfinished drink' : 'empty glass', valuable: filled(sh.ml) > 0 }
      : null,
    bowl: kt.bowl.flavour || PARTS.some((p) => kt.bowl.added[p] > 0)
      ? {
          kind: 'bowl',
          label: `${kt.bowl.flavour ?? ''} batter bowl`.trim(),
          valuable: PARTS.some((p) => kt.bowl.added[p] > 0) || kt.bowl.stir > 0,
        }
      : null,
    cake: ck.cake.tin !== 'none' || ck.cake.layers.length > 0
      ? { kind: 'cake', label: ck.cake.layers.length > 0 ? 'in-progress cake' : 'empty cake tin', valuable: ck.cake.layers.length > 0 || ck.cake.frosting !== 'none' }
      : null,
  }

  if (prefer) return candidates[prefer]
  return candidates.drink ?? candidates.bowl ?? candidates.cake
}

function executeDiscard(kind: DiscardKind) {
  if (kind === 'drink') useShop.getState().trash()
  else if (kind === 'bowl') useKitchen.getState().tip()
  else if (kind === 'cake') useCake.getState().reset()
}

type BinState = {
  pending: { kind: DiscardKind; label: string; at: number } | null
  note: { text: string; t: number } | null
  requestDiscard: (prefer?: DiscardKind) => 'empty' | 'confirm' | 'disposed'
  confirmDiscard: () => boolean
  cancelDiscard: () => void
}

const CONFIRM_MS = 5000

export const useBin = create<BinState>((set, get) => ({
  pending: null,
  note: null,
  requestDiscard: (prefer) => {
    const item = discardable(prefer)
    if (!item) {
      set({ pending: null, note: { text: 'nothing to bin right now', t: performance.now() } })
      return 'empty'
    }
    const cur = get().pending
    const fresh = cur && cur.kind === item.kind && performance.now() - cur.at < CONFIRM_MS
    if (!item.valuable || fresh) {
      executeDiscard(item.kind)
      try { sfx.tap() } catch { /* tests */ }
      set({ pending: null, note: { text: `binned ${item.label}`, t: performance.now() } })
      return 'disposed'
    }
    try { sfx.tap() } catch { /* tests */ }
    set({ pending: { kind: item.kind, label: item.label, at: performance.now() }, note: null })
    return 'confirm'
  },
  confirmDiscard: () => {
    const cur = get().pending
    if (!cur || performance.now() - cur.at >= CONFIRM_MS) { set({ pending: null }); return false }
    executeDiscard(cur.kind)
    try { sfx.tap() } catch { /* tests */ }
    set({ pending: null, note: { text: `binned ${cur.label}`, t: performance.now() } })
    return true
  },
  cancelDiscard: () => set({ pending: null }),
}))
