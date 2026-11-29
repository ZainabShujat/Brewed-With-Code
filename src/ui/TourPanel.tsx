import { useEffect } from 'react'
import { useTour, TOUR_STEPS } from '../systems/tour'
import { useGame } from '../systems/store'
import { TOUCH } from '../systems/CameraRig'
import { KozieAvatar } from './TutorialBubble'

export function TourPanel() {
  const mode = useGame((s) => s.mode)
  const active = useTour((t) => t.active)
  const stepIdx = useTour((t) => t.step)
  const step = TOUR_STEPS[stepIdx]

  useEffect(() => {
    if (mode !== 'pov' || !active || !step) return
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.key === 'Enter' || e.key === ' ') && !step.waitAction) { e.preventDefault(); useTour.getState().next() }
      else if (e.key === 'k' || e.key === 'K') { e.preventDefault(); useTour.getState().skip() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [mode, active, step])

  if (mode !== 'pov' || !active || !step) return null

  return (
    <>
      {step.waitAction === 'left' && (
        <div className="tour-dir left" aria-hidden="true">
          <span>◀</span>
          <small>Turn LEFT</small>
        </div>
      )}
      {step.waitAction === 'right' && (
        <div className="tour-dir right" aria-hidden="true">
          <small>Turn RIGHT</small>
          <span>▶</span>
        </div>
      )}
      <div className="tut kozie-tour" role="region" aria-label="Kozie café tour">
        <div className="tut-kozie"><KozieAvatar /></div>
        <div className="tut-bubble">
          <div className="tut-name">
            <span className="kozie-pill">Kozie · Café Tour</span>
            <button className="tut-skip-link" onClick={() => useTour.getState().skip()}>Skip tour{!TOUCH && ' (K)'}</button>
          </div>
          <div className="tut-text"><b>{step.title}:</b> {step.text}</div>
          <div className="tour-foot">
            <div className="tour-dots" aria-label={`Step ${stepIdx + 1} of ${TOUR_STEPS.length}`}>
              {TOUR_STEPS.map((s, idx) => (
                <i key={s.id} className={idx === stepIdx ? 'on' : idx < stepIdx ? 'done' : ''} />
              ))}
            </div>
            {!step.waitAction && (
              <button className="tour-next" onClick={() => useTour.getState().next()}>
                Next ›
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
