import { Component, type ReactNode } from 'react'
import { Glyph } from './glyphs'

// Crash safety: any error is recorded in window.__errors (the automated play-through fails on it), and a
// crash while drawing shows a friendly card with Reload instead of a blank screen. Saves live in
// localStorage and are written as you play, so reloading keeps your progress.
type Win = Window & { __errors?: string[] }
// the same problem (one missing model used ten times, its retry, the browser's own report) counts ONCE
const seen = new Set<string>()
const log = (msg: string) => { const w = window as Win, key = msg.replace(/^(model \S+ skipped: |crash: |unhandled promise: )/, '').slice(0, 90); if (seen.has(key)) return; seen.add(key); (w.__errors ||= []).push(msg); console.error('[game error]', msg) }
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => log(`${e.message} @ ${e.filename}:${e.lineno}`))
  window.addEventListener('unhandledrejection', (e) => log(`unhandled promise: ${String(e.reason)}`))
}

// SceneGuard (27 Nov, the phone white screens): wraps ONE part of the world. If it throws (a model that failed to download
// on a weak connection, a bad texture), that part is skipped and logged instead of taking the whole café down.
// `retry` (ms): try once more after a pause (a dropped download usually works the second time).
export class SceneGuard extends Component<{ children: ReactNode; name: string; retry?: number; onRetry?: () => void }, { err: boolean; tries: number }> {
  state = { err: false, tries: 0 }
  static getDerivedStateFromError() { return { err: true } }
  componentDidCatch(e: unknown) { log(`${this.props.name} skipped: ${e instanceof Error ? e.message : String(e)}`)
    if (this.props.retry && this.state.tries === 0) setTimeout(() => { this.props.onRetry?.(); this.setState({ err: false, tries: 1 }) }, this.props.retry) }
  render() { return this.state.err ? null : this.props.children }
}

export class CrashGuard extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null }
  static getDerivedStateFromError(e: unknown) { return { err: e instanceof Error ? e.message : String(e) } }
  componentDidCatch(e: unknown) { log(`crash: ${e instanceof Error ? e.stack ?? e.message : String(e)}`) }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div className="crash">
        <div className="card">
          <div className="h">Oops, the café tripped over <Glyph e="☕" /></div>
          <p>Something went wrong. Your Kozens and days are saved.</p>
          <button className="brew-go" onClick={() => location.reload()}>Reload the café</button>
          <small>{this.state.err}</small>
        </div>
      </div>
    )
  }
}
