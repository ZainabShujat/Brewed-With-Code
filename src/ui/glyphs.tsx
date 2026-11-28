// Small hand-drawn icons that replace emoji everywhere in the game (28 Nov). Same look as ui/icons.tsx: a 32×32 box,
// soft fills, one plum outline. They're SVG strings so they work both in React (<Glyph>, <Txt>) and in the speech
// bubbles and tags that are written straight into the DOM (glyphHtml). Any emoji without a glyph is simply dropped.
import type { CSSProperties } from 'react'

const PL = '#5e2a75', O = `stroke="${PL}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`
const svg = (body: string) => `<svg viewBox="0 0 32 32" width="1.15em" height="1.15em" aria-hidden="true" style="vertical-align:-0.22em;display:inline-block">${body}</svg>`
const face = (fill: string, mouth: string, eyes = '<circle cx="12" cy="14" r="1.5" fill="#5e2a75"/><circle cx="20" cy="14" r="1.5" fill="#5e2a75"/>', extra = '') =>
  svg(`<circle cx="16" cy="16" r="11" fill="${fill}" ${O}/>${eyes}<path d="${mouth}" fill="none" ${O}/>${extra}`)

const G = {
  cup: svg(`<path d="M7 12 h16 v7 a8 8 0 0 1 -16 0z" fill="#fff6ee" ${O}/><path d="M23 14 h2 a3 3 0 0 1 0 6 h-2" fill="none" ${O}/><path d="M12 4 q2 2 0 4 M17 4 q2 2 0 4" fill="none" ${O}/>`),
  bell: svg(`<path d="M8 22 c2 -2 2 -5 2 -8 a6 6 0 0 1 12 0 c0 3 0 6 2 8z" fill="#f7c948" ${O}/><path d="M6 22 h20" ${O}/><circle cx="16" cy="25.5" r="2" fill="#f7c948" ${O}/>`),
  moon: svg(`<path d="M20 5 a11 11 0 1 0 7 17 a9 9 0 0 1 -7 -17z" fill="#fff1b8" ${O}/>`),
  sun: svg(`<circle cx="16" cy="16" r="6" fill="#f7c948" ${O}/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M16 5 v3" transform="rotate(${a} 16 16)" ${O}/>`).join('')}`),
  spark: svg(`<path d="M16 4 l2.6 8.4 L27 15 l-8.4 2.6 L16 26 l-2.6 -8.4 L5 15 l8.4 -2.6z" fill="#f7c948" ${O}/>`),
  heart: svg(`<path d="M16 26 C6 19 5 13 8 10 C11 7 15 9 16 12 C17 9 21 7 24 10 C27 13 26 19 16 26z" fill="#f39bbb" ${O}/>`),
  tap: svg(`<path d="M13 16 V7.5 a2 2 0 0 1 4 0 V15 l5 1.2 a3 3 0 0 1 2.3 3.3 l-0.8 5 a4 4 0 0 1 -4 3.5 h-4.2 a4 4 0 0 1 -3.3 -1.8 L8 21 a1.8 1.8 0 0 1 2.8 -2.2z" fill="#fff6ee" ${O}/>`),
  hand: svg(`<path d="M9 17 V9 a1.8 1.8 0 0 1 3.6 0 V15 V6.5 a1.8 1.8 0 0 1 3.6 0 V15 V7.5 a1.8 1.8 0 0 1 3.6 0 V16 V11 a1.8 1.8 0 0 1 3.6 0 V20 a8 8 0 0 1 -8 8 h-1 a7 7 0 0 1 -5.6 -2.8 L5 20 a1.9 1.9 0 0 1 3 -2.3z" fill="#fff6ee" ${O}/>`),
  wait: svg(`<path d="M9 5 h14 M9 27 h14 M11 5 c0 6 10 6 10 11 c0 5 -10 5 -10 11 M21 5 c0 6 -10 6 -10 11 c0 5 10 5 10 11" fill="none" ${O}/><path d="M13 24 h6 l-3 -3z" fill="#f7c948"/>`),
  glass: svg(`<path d="M9 6 h14 l-2 21 h-10z" fill="#e8f3ff" ${O}/><path d="M10.6 16 h10.8 l-1 11 h-8.8z" fill="#fff"/>`),
  choc: svg(`<rect x="8" y="6" width="16" height="21" rx="2" fill="#8b5a3c" ${O}/><path d="M8 13 h16 M8 20 h16 M16 6 v21" ${O}/>`),
  down: svg(`<circle cx="16" cy="16" r="11" fill="#f3dfe9" ${O}/><path d="M16 9 v13 M11 17 l5 5 l5 -5" fill="none" ${O}/>`),
  right: svg(`<circle cx="16" cy="16" r="11" fill="#f3dfe9" ${O}/><path d="M9 16 h13 M17 11 l5 5 l-5 5" fill="none" ${O}/>`),
  drop: svg(`<path d="M16 4 C12 11 8 15 8 20 a8 8 0 0 0 16 0 C24 15 20 11 16 4z" fill="#9fd3f0" ${O}/>`),
  milk: svg(`<path d="M11 4 h10 v4 l3 5 v14 h-16 v-14 l3 -5z" fill="#fff" ${O}/><path d="M8 17 h16" ${O}/><circle cx="14" cy="21" r="1.6" fill="#5e2a75"/><circle cx="19" cy="23" r="1.2" fill="#5e2a75"/>`),
  steam: svg(`<path d="M10 25 q-3 -4 0 -8 q3 -4 0 -8 M16 25 q-3 -4 0 -8 q3 -4 0 -8 M22 25 q-3 -4 0 -8 q3 -4 0 -8" fill="none" ${O}/>`),
  house: svg(`<path d="M5 15 L16 6 L27 15" fill="none" ${O}/><path d="M8 13 v14 h16 v-14" fill="#f3dfe9" ${O}/><rect x="13.5" y="19" width="5" height="8" rx="1" fill="#f39bbb" ${O}/>`),
  walk: svg(`<circle cx="17" cy="6.5" r="2.8" fill="#f3dfe9" ${O}/><path d="M16 11 l-2 8 l-4 7 M14.5 17 l5 3 l1 7 M15.5 12 l-5 3 M16 12 l5 4" fill="none" ${O}/>`),
  eye: svg(`<path d="M3 16 C8 8 24 8 29 16 C24 24 8 24 3 16z" fill="#fff6ee" ${O}/><circle cx="16" cy="16" r="4.5" fill="#a47fe0" ${O}/><circle cx="16" cy="16" r="1.6" fill="#5e2a75"/>`),
  door: svg(`<rect x="8" y="4" width="16" height="24" rx="2" fill="#a47fe0" ${O}/><circle cx="20" cy="17" r="1.4" fill="#f7c948"/>`),
  sign: svg(`<rect x="5" y="6" width="22" height="12" rx="2" fill="#f1d6a2" ${O}/><path d="M11 18 v10 M21 18 v10" ${O}/>`),
  book: svg(`<path d="M4 8 c4 -2 9 -2 12 1 c3 -3 8 -3 12 -1 v17 c-4 -2 -9 -2 -12 1 c-3 -3 -8 -3 -12 -1z" fill="#fff6ee" ${O}/><path d="M16 9 v17" ${O}/>`),
  notebook: svg(`<rect x="8" y="4" width="17" height="24" rx="2" fill="#fff6ee" ${O}/><path d="M12 4 v24 M15 11 h7 M15 15 h7 M15 19 h5" ${O}/>`),
  mallow: svg(`<rect x="7" y="8" width="18" height="16" rx="6" fill="#ffe3ee" ${O}/><circle cx="13" cy="15" r="1.3" fill="#5e2a75"/><circle cx="19" cy="15" r="1.3" fill="#5e2a75"/><path d="M14 19 q2 1.5 4 0" fill="none" ${O}/>`),
  flower: svg(`${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="16" cy="9.5" rx="3.6" ry="5" transform="rotate(${a} 16 14)" fill="#f39bbb" ${O}/>`).join('')}<circle cx="16" cy="14" r="3" fill="#f7c948" ${O}/><path d="M16 20 v9" ${O}/>`),
  bowl: svg(`<path d="M4 14 h24 a12 11 0 0 1 -24 0z" fill="#cdb8e6" ${O}/><path d="M22 4 l-5 10" ${O}/>`),
  cake: svg(`<path d="M6 15 h20 v11 h-20z" fill="#f1d6a2" ${O}/><path d="M6 15 c2 -5 18 -5 20 0 c-2 3 -3 0 -5 2 c-2 -2 -4 1 -5 -1 c-2 2 -4 -1 -5 1 c-2 -2 -3 1 -5 -2z" fill="#f39bbb" ${O}/><path d="M16 5 v5" ${O}/><path d="M16 3 q2 1 0 2.5 q-2 -1 0 -2.5z" fill="#f7a35c"/>`),
  bread: svg(`<path d="M5 20 C5 11 27 11 27 20 v4 h-22z" fill="#e8b05c" ${O}/><path d="M11 14 l2 4 M16 13 l2 4 M21 14 l2 4" ${O}/>`),
  candy: svg(`<circle cx="16" cy="16" r="6" fill="#f39bbb" ${O}/><path d="M10 16 l-6 -4 v8z M22 16 l6 -4 v8z" fill="#cdb8e6" ${O}/>`),
  coffee: svg(`<ellipse cx="12" cy="16" rx="5.5" ry="7.5" transform="rotate(-25 12 16)" fill="#8b5a3c" ${O}/><ellipse cx="21" cy="17" rx="5.5" ry="7.5" transform="rotate(20 21 17)" fill="#a06a45" ${O}/>`),
  lock: svg(`<path d="M10 14 v-3 a6 6 0 0 1 12 0 v3" fill="none" ${O}/><rect x="7" y="14" width="18" height="13" rx="3" fill="#f7c948" ${O}/>`),
  cart: svg(`<path d="M4 6 h4 l3 14 h14 l3 -10 h-18" fill="none" ${O}/><circle cx="13" cy="25" r="2" fill="#fff6ee" ${O}/><circle cx="23" cy="25" r="2" fill="#fff6ee" ${O}/>`),
  chat: svg(`<path d="M5 8 h22 v13 h-12 l-6 5 v-5 h-4z" fill="#fff6ee" ${O}/>`),
  bank: svg(`<path d="M4 12 L16 5 L28 12z" fill="#f1d6a2" ${O}/><path d="M7 13 v10 M12 13 v10 M20 13 v10 M25 13 v10 M4 26 h24" ${O}/>`),
  wave: svg(`<path d="M9 17 V9 a1.8 1.8 0 0 1 3.6 0 V15 V6.5 a1.8 1.8 0 0 1 3.6 0 V15 V7.5 a1.8 1.8 0 0 1 3.6 0 V16 V11 a1.8 1.8 0 0 1 3.6 0 V20 a8 8 0 0 1 -8 8 h-1 a7 7 0 0 1 -5.6 -2.8 L5 20 a1.9 1.9 0 0 1 3 -2.3z" fill="#fde39a" ${O}/><path d="M4 8 q-1 -3 1 -5 M27 6 q2 2 1 5" fill="none" ${O}/>`),
  pen: svg(`<path d="M7 25 l2 -6 l13 -13 l4 4 l-13 13z" fill="#f7c948" ${O}/><path d="M18 9 l4 4" ${O}/>`),
  game: svg(`<rect x="4" y="10" width="24" height="13" rx="6" fill="#cdb8e6" ${O}/><path d="M10 14 v5 M7.5 16.5 h5" ${O}/><circle cx="21" cy="15" r="1.3" fill="#5e2a75"/><circle cx="23.5" cy="18" r="1.3" fill="#5e2a75"/>`),
  phone: svg(`<rect x="10" y="3" width="12" height="26" rx="3" fill="#fff6ee" ${O}/><path d="M14.5 25 h3" ${O}/>`),
  rotate: svg(`<rect x="5" y="10" width="22" height="12" rx="3" fill="#fff6ee" ${O}/><path d="M9 7 a9 9 0 0 1 14 0 M23 4 v3 h-3" fill="none" ${O}/>`),
  up: svg(`<circle cx="16" cy="16" r="11" fill="#f3dfe9" ${O}/><path d="M16 23 v-13 M11 15 l5 -5 l5 5" fill="none" ${O}/>`),
  party: svg(`<path d="M5 27 l6 -16 l10 10z" fill="#f7c948" ${O}/><path d="M17 6 l1 3 M24 8 l-2 2 M26 15 l-3 0" ${O}/><circle cx="21" cy="5" r="1.2" fill="#f39bbb"/><circle cx="27" cy="11" r="1.2" fill="#a47fe0"/>`),
  shuffle: svg(`<path d="M4 10 h6 l10 12 h6 M4 22 h6 l10 -12 h6 M23 7 l3 3 l-3 3 M23 19 l3 3 l-3 3" fill="none" ${O}/>`),
  volume: svg(`<path d="M5 13 h5 l6 -5 v16 l-6 -5 h-5z" fill="#cdb8e6" ${O}/><path d="M20 12 q3 4 0 8" fill="none" ${O}/>`),
  bin: svg(`<path d="M8 10 h16 l-1.5 17 h-13z" fill="#f3dfe9" ${O}/><path d="M6 10 h20 M13 10 v-3 h6 v3" fill="none" ${O}/>`),
  cap: svg(`<path d="M3 12 L16 6 L29 12 L16 18z" fill="#a47fe0" ${O}/><path d="M9 15 v6 c4 3 10 3 14 0 v-6" fill="none" ${O}/>`),
  dice: svg(`<rect x="6" y="6" width="20" height="20" rx="4" fill="#fff6ee" ${O}/><circle cx="11.5" cy="11.5" r="1.6" fill="#5e2a75"/><circle cx="16" cy="16" r="1.6" fill="#5e2a75"/><circle cx="20.5" cy="20.5" r="1.6" fill="#5e2a75"/>`),
  letter: svg(`<rect x="4" y="8" width="24" height="17" rx="2" fill="#fff6ee" ${O}/><path d="M4 9 l12 9 l12 -9" fill="none" ${O}/>`),
  warn: svg(`<path d="M16 4 L29 27 H3z" fill="#f7c948" ${O}/><path d="M16 12 v7" ${O}/><circle cx="16" cy="23" r="1.2" fill="#5e2a75"/>`),
  bolt: svg(`<path d="M18 3 L7 18 h8 l-2 11 l12 -16 h-8z" fill="#f7c948" ${O}/>`),
  build: svg(`<path d="M5 27 h22 M8 27 v-11 h16 v11 M12 16 v-6 h8 v6" fill="#f1d6a2" ${O}/>`),
  happy: face('#fde39a', 'M11 19 q5 5 10 0'),
  love: face('#fde39a', 'M11 19 q5 5 10 0', '<path d="M10 13 c1 -2 3 -2 3 0 c0 2 -3 3 -3 3 c0 0 -3 -1 -3 -3 c0 -2 2 -2 3 0z" fill="#f06a96" transform="translate(1.5 0) scale(0.95)"/><path d="M21 13 c1 -2 3 -2 3 0 c0 2 -3 3 -3 3 c0 0 -3 -1 -3 -3 c0 -2 2 -2 3 0z" fill="#f06a96" transform="translate(-0.5 0) scale(0.95)"/>'),
  calm: face('#fde39a', 'M12 20 q4 3 8 0', '<path d="M10.5 14 q1.5 1.5 3 0 M18.5 14 q1.5 1.5 3 0" fill="none" stroke="#5e2a75" stroke-width="1.5" stroke-linecap="round"/>'),
  neutral: face('#f6e3c6', 'M11.5 20 h9'),
  upset: face('#f6b8b8', 'M11 22 q5 -4.5 10 0'),
  cross: face('#f6b8b8', 'M11 22 q5 -4.5 10 0', undefined, '<path d="M9.5 10.5 l4 2 M22.5 10.5 l-4 2" stroke="#5e2a75" stroke-width="1.6" stroke-linecap="round"/>'),
  oops: face('#fde39a', 'M12 20 q4 3 8 0', undefined, '<path d="M24 8 q2 3 0 5 q-2 -2 0 -5z" fill="#9fd3f0"/>'),
  tired: face('#f6e3c6', 'M12 21 q4 -2 8 0', '<path d="M10.5 14 h3 M18.5 14 h3" stroke="#5e2a75" stroke-width="1.6" stroke-linecap="round"/>'),
  sleepy: face('#e7ddf6', 'M14 21 h4', '<path d="M10.5 14 q1.5 1.5 3 0 M18.5 14 q1.5 1.5 3 0" fill="none" stroke="#5e2a75" stroke-width="1.5" stroke-linecap="round"/>'),
  touched: face('#fde39a', 'M12 20 q4 3 8 0', undefined, '<circle cx="11" cy="17.5" r="1.3" fill="#9fd3f0"/><circle cx="21" cy="17.5" r="1.3" fill="#9fd3f0"/>'),
} as const
export type GlyphId = keyof typeof G

/** which glyph stands in for each emoji the game used to show (anything not listed is dropped) */
const FROM: Record<string, GlyphId> = {
  '☕': 'cup', '🍵': 'cup', '🫖': 'cup', '🔔': 'bell', '🌙': 'moon', '☀': 'sun', '✨': 'spark', '⭐': 'spark', '💖': 'heart', '💛': 'heart', '🤍': 'heart', '💌': 'letter',
  '👆': 'tap', '✋': 'hand', '👋': 'wave', '⏳': 'wait', '🥛': 'glass', '🍫': 'choc', '⬇': 'down', '➡': 'right', '⬆': 'up', '💧': 'drop', '🐄': 'milk', '♨': 'steam',
  '🏠': 'house', '🚶': 'walk', '👁': 'eye', '🚪': 'door', '🪧': 'sign', '📖': 'book', '📚': 'book', '📓': 'notebook', '📔': 'notebook', '🗒': 'notebook', '🍡': 'mallow',
  '🌷': 'flower', '🌈': 'flower', '🥣': 'bowl', '🎂': 'cake', '🍰': 'cake', '🥖': 'bread', '🍬': 'candy', '🍓': 'candy', '🔒': 'lock', '🛒': 'cart', '💬': 'chat', '🏦': 'bank',
  '✍': 'pen', '🎮': 'game', '📱': 'phone', '📲': 'rotate', '🎉': 'party', '🔀': 'shuffle', '🔉': 'volume', '🗑': 'bin', '🎓': 'cap', '🎲': 'dice', '⚠': 'warn', '⚡': 'bolt',
  '🏗': 'build', '😍': 'love', '🙂': 'happy', '😌': 'calm', '😐': 'neutral', '😤': 'cross', '😠': 'cross', '😩': 'tired', '😵': 'tired', '😴': 'sleepy', '😅': 'oops', '🥹': 'touched',
}
// emoji (with their variation selectors); the typographic marks the game keeps (✓ ✕ ★ ☆ ✦ ☰ ◀ ▶) are left alone
const EMOJI = /(?:[\u{1F300}-\u{1FAFF}]|[☀-⛿✀-➿](?<![✓✕★☆✦☰])|[⬆⬇⭐⏳➡])️?(?:‍[\u{1F300}-\u{1FAFF}☀-➿]️?)*/gu
const keyOf = (e: string) => e.replace(/️/g, '').replace(/‍.*/u, '')

/** a glyph by name, or by the emoji it replaces */
export const glyphSvg = (k: string) => G[k as GlyphId] ?? (FROM[keyOf(k)] ? G[FROM[keyOf(k)]] : '')
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
/** text → safe HTML with every emoji turned into its glyph (for bubbles and tags written with innerHTML) */
export const glyphHtml = (s: string) => esc(s).replace(EMOJI, (e) => glyphSvg(e)).replace(/\s{2,}/g, ' ').trim()
/** text with every emoji removed (for canvas labels and plain-text places) */
export const noEmoji = (s: string) => s.replace(EMOJI, '').replace(/\s{2,}/g, ' ').trim()

export function Glyph({ e, size, style, className }: { e: string; size?: number | string; style?: CSSProperties; className?: string }) {
  const html = glyphSvg(e); if (!html) return null
  return <span className={'glyph ' + (className ?? '')} style={{ display: 'inline-flex', fontSize: size, lineHeight: 0, ...style }} dangerouslySetInnerHTML={{ __html: html }} />
}
/** a string that may hold emoji, drawn with glyphs */
export function Txt({ s }: { s: string }) { return <span dangerouslySetInnerHTML={{ __html: glyphHtml(s) }} /> }
