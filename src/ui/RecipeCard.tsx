import { useEffect, useState } from 'react'
import { useShop, canSwitchBarSide } from '../systems/shop'
import { TOUCH } from '../systems/CameraRig'
import { cafe } from '../world/Customers'
import { CAP, SHOT_ML, filled } from '../data/recipes'
import { drinkSvg } from './drinkSvg'
import { nextStep, orderSteps, isFinishingStep, STEP_LABEL } from '../systems/targets'
import { useTutorial } from '../systems/tutorial'
import { knows, useLearned } from '../systems/learned'
import { drag, hoverTip, onHoverTip } from '../systems/drag'
import { useGuide } from '../systems/guide'
import { kozens } from '../systems/money'
import { canMix } from '../systems/shop'
import { sfx } from '../systems/sound'
import { Happy, Neutral, Upset, Cup, IngIcon } from './icons'
import { Money } from './Money'
import { Glyph } from './glyphs'
import { useBin } from '../systems/bin'
import { useTour } from '../systems/tour'
import { togglePantry } from './PantryPanel'

// The coffee bar's HUD for making drinks by hand: the order ticket, a live recipe card that ticks itself off as you
// work, a hint for what to do next, and the result when you serve. No meters: the objects are the meters
// (the shot glass line, the foam in the pitcher, the level in your glass).
function CursorTip() {
    const [, bump] = useState(0)
    useEffect(() => onHoverTip(() => bump((n) => n + 1)), [])
    if (TOUCH || drag.active || !hoverTip.text) return null
    const [title, sub] = hoverTip.text.split(/:\s*/, 2)
    const left = Math.min(window.innerWidth - 220, Math.max(10, hoverTip.x + 14))
    const top = Math.max(58, hoverTip.y - 42)
    return (
        <div className="cursor-tip" style={{ left, top }} role="tooltip">
            <b>{title}</b>
            {sub && <small>{sub}</small>}
        </div>
    )
}

const picCache = new Map<string, string>()
const picFor = (w: Parameters<typeof drinkSvg>[0]) => { const k = JSON.stringify(w); let v = picCache.get(k); if (!v) { v = drinkSvg(w, 150); picCache.set(k, v) } return v }
export function RecipeCard() {
    // read on our own 4×/s tick, NOT as a subscription: steaming / pouring update the shop every frame, and re-rendering
    // this card (and its drink picture) 60×/s froze the game at the milk steps
    const s = useShop.getState()
    const [, tick] = useState(0)
    const [ackId, setAckId] = useState<number | null>(null)
    const [flying, setFlying] = useState(false)
    useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(id) }, [])
    const front = cafe.line.peek(), order = front ? s.orders[front.id] : undefined, w = order?.want
    const showOrderPop = !!front && !!order && ackId !== front.id
    const proceedOrder = () => {
        if (!front || flying) return
        sfx.tap()
        setFlying(true)
        setTimeout(() => { setAckId(front.id); setFlying(false) }, 320)
    }
    const d = s.drink, ml = s.ml
    const shotsNow = ml.espresso / SHOT_ML, fill = s.cup ? filled(ml) / CAP[d.size] : 0
    const p = s.pitcher, inPitcher = p.milk + p.foam

    type Row = { label: string; ok: boolean; now?: string }
    const rows: Row[] = w ? [
        { label: `${w.size} glass`, ok: s.cup && d.size === w.size, now: s.cup ? d.size : '—' },
        ...(w.chocolate ? [{ label: 'chocolate', ok: d.chocolate }] : []),
        ...(w.base && w.base !== 'none' ? [{ label: w.base, ok: (d.base ?? 'none') === w.base }] : []),
        ...(w.shots > 0 ? [{ label: `${w.shots} shot${w.shots > 1 ? 's' : ''}`, ok: s.cup && d.shots === w.shots, now: `${shotsNow.toFixed(1)}` }] : []),
        ...(w.water ? [{ label: 'hot water', ok: d.water }] : []),
        ...(w.milk !== 'none' ? [{ label: `${w.milkType} milk, ${w.milk === 'micro' ? 'silky microfoam' : w.milk === 'foamy' ? 'lots of foam' : 'steamed'}`, ok: d.milk === w.milk && d.milkType === w.milkType, now: d.milk !== 'none' ? `${d.milkType} ${d.milk}` : undefined }] : []),
        ...(w.syrup && w.syrup !== 'none' ? [{ label: `${w.syrup === 'brownSugar' ? 'brown sugar' : w.syrup} syrup`, ok: (d.syrup ?? 'none') === w.syrup }] : []),
        ...(w.drizzle && w.drizzle !== 'none' ? [{ label: `${w.drizzle} drizzle`, ok: (d.drizzle ?? 'none') === w.drizzle }] : []),
        ...(w.topping !== 'none' ? [{ label: w.topping === 'cookieCrumbs' ? 'cookie crumbs' : w.topping === 'nutCrumble' ? 'nut crumble' : w.topping, ok: d.topping === w.topping }] : []),
    ] : []
    const ready = rows.length > 0 && rows.every((r) => r.ok)

    // the next thing to do, in plain words (or why the last action did nothing)
    const step = nextStep(), next = s.hint || step.text
    const steps = orderSteps(), at = steps.indexOf(step.id)
    // HOLD / DRAG / LET GO stand out, so you know at a glance which kind of move it is
    const words = next.split(/(HOLD|DRAG|LET GO)/).map((t, i) => (t === 'HOLD' || t === 'DRAG' || t === 'LET GO') ? <b key={i} className={'verb v-' + t.replace(' ', '').toLowerCase()}>{t === 'HOLD' ? 'hold' : t === 'DRAG' ? 'drag' : 'let go'}</b> : t)
    const tutOn = useTutorial((t) => t.lesson < 2), guide = useGuide()
    const tourOn = useTour((t) => t.active)
    const needFinish = isFinishingStep(step.id) && s.barSide === 'prep'
    const introFinish = needFinish && !knows('barFinish')
    const switchSide = (side: 'prep' | 'finish') => {
        s.setBarSide(side)
        if (side === 'finish') useLearned.getState().mark('barFinish')
        sfx.tap()
    }

    const fresh = s.last && performance.now() / 1000 - s.last.t < 2.5
    const cheering = s.cheer && performance.now() / 1000 - s.cheer.t < 1.3
    return (
        <>
            {!tourOn && showOrderPop && order && (
                <div className="order-pop-wrap" role="dialog" aria-label="New customer order">
                    <div className={'order-pop' + (flying ? ' flying' : '')}>
                        <div className="op-h">New Order</div>
                        <div className="op-pic" dangerouslySetInnerHTML={{ __html: picFor(order.want) }} />
                        <div className="op-name">{order.label}</div>
                        <ul className="op-list">
                            {rows.map((r) => <li key={r.label}>{r.label}</li>)}
                        </ul>
                        <button className="op-go" onClick={proceedOrder}>Proceed</button>
                    </div>
                </div>
            )}
            {!tourOn && !showOrderPop && !!order && <div className="ticket">
                <div className="tk-h">Current Order</div>
                <div className="cc-pic" dangerouslySetInnerHTML={{ __html: picFor(order.want) }} /><div className="cc-name">{order.label}</div>
                {rows.length > 0 && (
                    <div className="recipe">
                        {rows.map((r) => <div key={r.label} className={'rc-row' + (r.ok ? ' ok' : '')}><i>{r.ok ? '✓' : '○'}</i>{r.label}{!r.ok && r.now ? <em> · now {r.now}</em> : null}</div>)}
                        {s.cup && <div className="rc-fill"><b style={{ width: `${Math.min(100, fill * 100)}%` }} className={fill > 1 ? 'over' : fill >= 0.75 ? 'good' : ''} /><span>glass {Math.round(fill * 100)}%</span></div>}
                    </div>
                )}
                <button className="tk-pantry" onClick={togglePantry} title="Open Pantry (P)">
                    <IngIcon id="beans" size={16} /> Pantry {!TOUCH && <kbd>P</kbd>}
                </button>
            </div>}
            {!tourOn && <div className="coins"><Money v={s.coins} /> <span className="coin-sep">|</span> <Cup size={16} /> Served {s.served}</div>}
            {!tourOn && (canMix(s) || (!order && s.cup && filled(ml) >= 10)) && <div className="bar-extras">
                {canMix(s) && <button className="chip" onClick={() => { s.mix(); sfx.tap() }} title="shake the glass to mix the layers (before any topping)">Shake</button>}
                {!order && s.cup && filled(ml) >= 10 && <button className="chip go" onClick={() => { s.enjoy(); sfx.perfect() }} title="nobody's waiting for it: enjoy it yourself"><Cup size={16} /> Drink it yourself</button>}
            </div>}
            {!tourOn && !tutOn && <button className="guidetoggle" onClick={guide.toggle} title="step-by-step help at the bar"><Glyph e="🎓" /> guide {guide.on ? 'on' : 'off'}</button>}{/* from the 3rd order (after Kozie's two), guidance is optional */}
            <div className={'brew-next' + (ready ? ' ready' : '')} style={tourOn || (!tutOn && !guide.on) ? { display: 'none' } : undefined}>
                {at >= 0 && <div className="stepbar"><b style={{ width: `${(at / Math.max(1, steps.length - 1)) * 100}%` }} /></div>}
                {!tutOn && <div className="brew-say">{at >= 0 && <em>step {at + 1} of {steps.length} · </em>}{words}</div>}
                {!tutOn && hoverTip.text && <div className="brew-tip"><Glyph e="👆" /> {hoverTip.text}</div>}
            </div>
            {fresh && s.last && (
                <div className="brewpop" key={s.last.t}>
                    {s.last.pct >= 75 ? <Happy size={40} /> : s.last.pct >= 50 ? <Neutral size={40} /> : <Upset size={40} />} {s.last.pct}% right · <Money v={s.last.coins} sign size={40} />
                    {s.last.stations && <div className="stars">{(['brew', 'milk', 'finish', 'service'] as const).map((k) => {
                        const v = s.last!.stations![k]; return v === null ? null :
                            <span key={k}><small>{k}</small>{'★'.repeat(v)}{'☆'.repeat(3 - v)}</span>
                    })}</div>}
                </div>
            )}
            {cheering && s.cheer && <div className={'cheer' + (s.cheer.good ? '' : ' off')} key={s.cheer.t}>{s.cheer.text}</div>}
            <CursorTip />
            {useBin((b) => b.pending?.kind === 'drink') ? (
                <div className="bin-confirm" role="alertdialog" aria-label="confirm discard">
                    <span>Discard unfinished drink?</span>
                    <button className="ok" onClick={() => useBin.getState().confirmDiscard()}>Discard</button>
                    <button onClick={() => useBin.getState().cancelDiscard()}>Keep</button>
                </div>
            ) : s.cup && (
                <button className="brew-bin" onClick={() => useBin.getState().requestDiscard('drink')} title="discard this drink in the café bin"><Glyph e="🗑" /> bin drink</button>
            )}
            {s.barSide === 'prep' ? (
                <button
                    className={'barside-btn to-finish' + (needFinish ? ' pulse' : '')}
                    disabled={!canSwitchBarSide(s)}
                    onClick={() => switchSide('finish')}
                    title={introFinish ? 'Turn left to finishing counter (syrups & toppings)' : 'Turn left to finishing counter'}
                    aria-label="Turn left to finishing counter"
                >
                    ◀
                </button>
            ) : (
                <button
                    className="barside-btn to-prep"
                    disabled={!canSwitchBarSide(s)}
                    onClick={() => switchSide('prep')}
                    title="Turn right back to prep counter"
                    aria-label="Turn right back to prep counter"
                >
                    ▶
                </button>
            )}
        </>
    )
}
