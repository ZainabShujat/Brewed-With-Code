import { TOUCH } from '../systems/CameraRig'
import { useEffect, useState } from 'react'
import { useGame } from '../systems/store'
import { usePantry } from '../systems/pantry'
import { useDay } from '../systems/day'
import { SHOPS, inShop, type Shop } from '../world/streetLayout'
import { KEEPERS } from '../data/shopkeepers'
import { keeperPos, KEEPER_SHOPS } from '../world/Keepers'
import { INGREDIENTS, PACKS, packAmount, packPrice, fmt, type IngredientId, type PackKind } from '../data/ingredients'
import { kozens } from '../systems/money'
import { sfx } from '../systems/sound'
import { Glyph, Txt } from './glyphs'
import { IngIcon } from './icons'

// Walk up to any open shop's counter: a prompt appears; press F (or tap buy) to shop, T to chat.
void SHOPS
// who's close enough to talk/buy: inside the shop and within reach of the counter
const near = (p: { x: number; z: number }) => KEEPER_SHOPS.find((s) => {
  const [x, z] = keeperPos(s)
  return (s.kind === 'lease' || inShop(s, p.x, p.z)) && Math.hypot(p.x - x, p.z - z) < 4.2
})

const canBuy = (s?: Shop) => !!s && s.kind !== 'lease'

type BoutiqueItem = { id: string; label: string; icon: string; note: string; price: number }
const BOUTIQUE: Partial<Record<Shop['kind'], BoutiqueItem[]>> = {
  books: [
    { id: 'book-espresso', label: 'Espresso & Microfoam Zine', icon: '☕', note: 'Tip: release the lever right on the green band for spot-on shots.', price: 3 },
    { id: 'book-cake', label: 'Cozy Cake Almanac', icon: '🎂', note: 'Tip: layer sponge, filling, frosting, and rosettes in any order you like.', price: 4 },
    { id: 'book-poems', label: 'Notebook Row Poems', icon: '📓', note: 'A slim pocket book of poems from the east side of town.', price: 2 },
    { id: 'book-roast', label: "Roaster's Field Notes", icon: '🫘', note: 'Stories of beans, oat milk, and rainy mornings at The Daily Grind.', price: 3 },
  ],
  flowers: [
    { id: 'flower-tulips', label: 'Fresh Tulip Posy', icon: '🌷', note: 'Bright pink tulips tied with twine for your café counter.', price: 3 },
    { id: 'flower-lavender', label: 'Lavender Bunch', icon: '🪻', note: 'A calming bundle — a favourite on the west side of town.', price: 3 },
    { id: 'flower-roses', label: 'Blush Rose Vase', icon: '🌹', note: 'Soft blush roses arranged in a little ceramic vase.', price: 5 },
    { id: 'flower-sunflowers', label: 'Sunny Table Jar', icon: '🌻', note: 'Cheerful yellow blooms for the window tables.', price: 4 },
  ],
}
const BOUTIQUE_KEY = 'bwc-boutique'
const loadOwned = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(BOUTIQUE_KEY) || '{}') } catch { return {} } }

export function StreetShop() {
  const [at, setAt] = useState<Shop | undefined>()
  const [open, setOpen] = useState<Shop | null>(null)
  const [talk, setTalk] = useState<{ shop: Shop; i: number } | null>(null)
  useEffect(() => {
    const id = setInterval(() => { const s = near(useGame.getState().player); setAt(s); if (!s) { setOpen(null); setTalk(null) } }, 200)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = near(useGame.getState().player)
      if ((e.key === 'f' || e.key === 'F') && canBuy(s)) { setTalk(null); setOpen((o) => (o ? null : s!)) }
      if ((e.key === 't' || e.key === 'T') && s) { setOpen(null); setTalk((t) => ({ shop: s, i: t && t.shop === s ? t.i + 1 : 0 })) }
      if (e.key === 'Escape') { setOpen(null); setTalk(null) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  if (open) return <ShopCounter shop={open} close={() => setOpen(null)} />
  if (!at) return null
  const k = KEEPERS[at.kind]!
  return (
    <>
      {talk && <div className="talkbox" onPointerDown={(e) => e.stopPropagation()}>
        <b><Glyph e={at.icon ?? ''} /> {k.name}</b><span><Txt s={k.lines[talk.i % k.lines.length]} /></span><small>{TOUCH ? 'tap talk again for more' : 'T: more · Esc: bye'}</small>
      </div>}
      <div className="shop-prompt" onPointerDown={(e) => e.stopPropagation()}>
        <button onClick={() => setTalk((t) => ({ shop: at, i: t ? t.i + 1 : 0 }))}><Glyph e="💬" /> talk to <b>{k.name}</b> {!TOUCH && <kbd>T</kbd>}</button>
        {canBuy(at) && <button onClick={() => setOpen(at)}><Glyph e="🛒" /> buy {!TOUCH && <kbd>F</kbd>}</button>}
      </div>
    </>
  )
}

function ShopCounter({ shop, close }: { shop: Shop; close: () => void }) {
  const stock = usePantry((s) => s.stock), bank = useDay((s) => s.bank), level = usePantry.getState().level()
  const [msg, setMsg] = useState('')
  const [owned, setOwned] = useState<Record<string, number>>(loadOwned)
  const items = shop.store
    ? (Object.keys(INGREDIENTS) as IngredientId[])
        .filter((id) => INGREDIENTS[id].store === shop.store)
        .sort((a, b) => Number(stock[a] < INGREDIENTS[a].pack * 0.5) > Number(stock[b] < INGREDIENTS[b].pack * 0.5) ? -1 : Number(stock[a] < INGREDIENTS[a].pack * 0.5) < Number(stock[b] < INGREDIENTS[b].pack * 0.5) ? 1 : 0)
    : []
  const boutique = BOUTIQUE[shop.kind] ?? []
  const buy = (id: IngredientId, k: PackKind) => {
    const why = usePantry.getState().buy(id, k)
    if (!why) sfx.coins()
    setMsg(why ? `can't buy: ${why}` : `bought ${fmt(id, packAmount(id, k))} of ${INGREDIENTS[id].label}`)
  }
  const buyBoutique = (item: BoutiqueItem) => {
    const D = useDay.getState()
    if (D.bank < item.price) { setMsg("can't buy: not enough Kozens in the bank"); return }
    useDay.setState({ bank: D.bank - item.price }); D.save()
    sfx.coins()
    const next = { ...owned, [item.id]: (owned[item.id] ?? 0) + 1 }
    setOwned(next)
    try { localStorage.setItem(BOUTIQUE_KEY, JSON.stringify(next)) } catch { /* private mode */ }
    setMsg(`bought ${item.label} — ${item.note}`)
  }
  return (
    <div className="shop-counter" onPointerDown={(e) => e.stopPropagation()}>
      <div className="sc-head">
        <div><span className="sc-icon"><Glyph e={shop.icon ?? ''} /></span><b>{shop.name}</b><small className="sc-keeper"> · {KEEPERS[shop.kind]?.name} at the counter</small></div>
        <div className="sc-bank"><Glyph e="🏦" /> {kozens(bank)} · café level {level}</div>
        <button className="sc-x" onClick={close} title="leave the shop (Esc)">✕</button>
      </div>
      <div className="sc-list">
        {items.map((id) => { const it = INGREDIENTS[id], low = stock[id] < it.pack * 0.5
          return (
            <div key={id} className="sc-row">
              <div className="sc-name"><span><IngIcon id={id} size={20} /></span>{it.label}<small>{low ? 'low stock · ' : ''}you have {fmt(id, stock[id])}</small></div>
              <div className="sc-packs">
                {(Object.keys(PACKS) as PackKind[]).map((k) => { const locked = level < PACKS[k].level, price = packPrice(id, k)
                  return (
                    <button key={k} className={'sc-pack' + (locked ? ' locked' : '')} disabled={locked || bank < price} onClick={() => buy(id, k)}
                      title={locked ? `unlocks at café level ${PACKS[k].level}` : `${PACKS[k].label}${PACKS[k].discount ? ` (${Math.round(PACKS[k].discount * 100)}% off)` : ''}`}>
                      <i>{PACKS[k].label}</i><b>{fmt(id, packAmount(id, k))}</b><em>{locked ? `lv ${PACKS[k].level}` : kozens(price)}</em>
                    </button>)
                })}
              </div>
            </div>)
        })}
        {boutique.map((it) => (
          <div key={it.id} className="sc-row">
            <div className="sc-name"><span><Glyph e={it.icon} /></span>{it.label}<small>{owned[it.id] ? `owned: ${owned[it.id]} · ` : ''}{it.note}</small></div>
            <div className="sc-packs">
              <button className="sc-pack" disabled={bank < it.price} onClick={() => buyBoutique(it)}>
                <i>1 item</i><b>{it.icon}</b><em>{kozens(it.price)}</em>
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="sc-foot">{msg || (shop.store ? 'bigger packs are cheaper, and unlock as your café levels up' : `browse ${shop.name} — every item supports your neighbourhood!`)}</div>
    </div>
  )
}

// a friendly note when something runs out (and where to buy it), or when you've just bought something
export function PantryNote() {
  const note = usePantry((s) => s.note)
  const [, tick] = useState(0)
  useEffect(() => { if (!note) return; const id = setTimeout(() => tick((n) => n + 1), 2700); return () => clearTimeout(id) }, [note])
  if (!note || performance.now() / 1000 - note.t > 2.6) return null
  return <div className="pantry-note" key={note.t}>{note.text}</div>
}
