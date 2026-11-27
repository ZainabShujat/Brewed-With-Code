"""Capture the How to play pictures for money, modes and the Café Journal (added 27 Nov) → public/howto/*.jpg
   Also re-captures 'menu', so its prices show in Kozens.

    python tests/capture_howto_modes.py [base url]   (default: the dev server)
"""
import sys, os, io, json, time
from playwright.sync_api import sync_playwright
from PIL import Image

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5180/'
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'howto')
HIDE = '.modes,.clockchip,.musicbtn,.lookhint,.lookchip,.fps,.viewbar,.fullscreenbtn,.menubtn,.dayclock,.dayopen,.creditsbtn,.tut,.navtut,.navstop,.objectives{display:none!important}'

def snap(pg, name, wait=1800, w=960):
    pg.wait_for_timeout(wait); im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); im = im.resize((w, int(w * im.height / im.width)))
    im.save(os.path.join(OUT, f'{name}.jpg'), quality=82); print(name)

def click(pg, text=None, sel=None):
    for b in pg.query_selector_all(sel or 'button'):
        if b.is_visible() and (text is None or text in b.inner_text()): b.evaluate('e => e.click()'); return True
    return False

def day(n, revenue, served, happy, neutral, unhappy, left, score, targets):
    return { 'id': f'1-{n}', 'slot': 1, 'mode': 'classic', 'day': n, 'completedAt': int(time.time() * 1000) - (9 - n) * 86400000,
      'revenue': revenue, 'tips': round(revenue * .12, 2), 'served': served, 'cakes': 1, 'perfect': max(0, happy - 1), 'happy': happy, 'neutral': neutral, 'unhappy': unhappy,
      'leftEarly': left, 'abandoned': 0, 'badReviews': 0, 'satisfaction': round((happy + neutral / 2) / max(1, served + left) * 100),
      'targets': targets, 'met': None if not targets else { 'revenue': revenue >= targets['revenue'], 'customers': served >= targets['customers'], 'satisfaction': True },
      'score': score, 'strongest': 'happy customers' if score else None, 'weakest': 'Kozens earned' if score else None }

with sync_playwright() as p:
    br = p.chromium.launch(channel='msedge')
    # ── the mode picker (New Game) ──
    pg = br.new_context(viewport={'width': 1280, 'height': 720}).new_page(); pg.set_default_timeout(120000)
    pg.goto(BASE); pg.wait_for_timeout(7000); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
    click(pg, 'New Game'); pg.wait_for_timeout(1200); click(pg, 'Start here'); pg.wait_for_timeout(1200)
    snap(pg, 'modes', 1200)
    # ── a Classic café a week in: Today's Menu, a paid drink, and the journal ──
    pg.evaluate("""(J) => { localStorage.clear(); __saves.newGame(1, 'classic', undefined, undefined, {
        'brewed-with-code-save-v1': JSON.stringify({ day: 8, bank: 214.35, best: 41.2, unlocks: [], stars: 14 }),
        'bwc.classic': JSON.stringify({ targets: null, day3Seen: true }), 'bwc.journal': JSON.stringify(J) }) }""",
        [day(1, 14.5, 4, 4, 0, 0, 0, None, None), day(2, 19.25, 5, 4, 1, 0, 0, None, None),
         day(3, 22.75, 6, 4, 2, 0, 1, 81, {'day': 3, 'customers': 5, 'avgPrice': 4.67, 'revenue': 18, 'satisfaction': 60}),
         day(4, 25.4, 6, 3, 2, 1, 1, 72, {'day': 4, 'customers': 6, 'avgPrice': 4.67, 'revenue': 22, 'satisfaction': 62}),
         day(5, 31.1, 7, 6, 1, 0, 0, 94, {'day': 5, 'customers': 7, 'avgPrice': 4.67, 'revenue': 26, 'satisfaction': 64}),
         day(6, 28.6, 7, 4, 2, 1, 1, 78, {'day': 6, 'customers': 8, 'avgPrice': 4.67, 'revenue': 30, 'satisfaction': 66}),
         day(7, 41.2, 9, 7, 2, 0, 0, 96, {'day': 7, 'customers': 9, 'avgPrice': 4.67, 'revenue': 34, 'satisfaction': 68})])
    pg.goto(BASE); pg.wait_for_timeout(7000); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500); click(pg, sel='[data-act=continue]'); pg.wait_for_timeout(3500)
    for _ in range(6):
        if not click(pg, 'skip'): break
        pg.wait_for_timeout(800)
    pg.add_style_tag(content=HIDE)
    # the journal (from the pause menu), then back to the game
    pg.keyboard.press('Escape'); pg.wait_for_timeout(800); click(pg, sel='[data-act=journal]'); snap(pg, 'journal', 1200)
    click(pg, 'Back'); pg.wait_for_timeout(500); click(pg, 'Resume'); pg.wait_for_timeout(800)
    # Today's Menu (prices in Kozens), over the café front
    pg.evaluate("() => { window.__game.getState().setMode('exterior'); window.__menu.getState().ask(() => {}) }")
    snap(pg, 'menu', 1500)
    pg.evaluate("() => window.__menu.getState().close()"); pg.wait_for_timeout(500)
    # a paid drink at the bar: the pay pop-up in Kozens
    pg.evaluate("() => { window.__clock.set(11.5); window.__day.getState().start(); window.game.shop.getState().openShop(true); window.game.line.seed && window.game.line.seed(6); window.game.line.fill(2); window.__game.getState().setMode('pov') }")
    for _ in range(80):
        if pg.evaluate("() => { const f = window.game.line.line.peek(); return !!(f && f.phase === 'line' && window.game.shop.getState().orders[f.id]) }"): break
        pg.wait_for_timeout(250)
    # the pay pop-up after a drink made exactly right (a staged result: what the bar shows the moment you serve)
    pg.evaluate("() => window.game.shop.setState({ coins: 47.25, served: 9, last: { pct: 100, misses: [], coins: 5.25, mood: '😍', t: performance.now(), tip: 1.25 } })")
    snap(pg, 'kozens', 700)
    br.close()
