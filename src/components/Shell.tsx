import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LIQUID_PATH } from '../features/liquid-clustering/curriculum'
import { useLiquidJourney } from '../features/liquid-clustering/journeyStore'
import { useDueItems } from '../state/derived'
import { useMastery } from '../state/masteryStore'
import type { Contrast, TextScale } from '../state/persist'
import { useProfile } from '../state/profileStore'
import { useTopics } from '../state/topicsStore'

export function Shell() {
  const { pathname } = useLocation()
  const { textScale, contrast, setTextScale, setContrast } = useProfile()
  const { resetMastery } = useMastery()
  const { resetProgress } = useTopics()
  const { reset: resetLiquidJourney } = useLiquidJourney()
  const due = useDueItems()
  const [confirmReset, setConfirmReset] = useState(false)

  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="shell">
        <Link className="brand" to="/">
          <Mark />
          <span className="wordmark">
            Reverse<span>Tree</span>
          </span>
        </Link>
        <nav className="nav" aria-label="Primary">
          <NavItem to="/explore" current={pathname === '/explore' || pathname === LIQUID_PATH}>
            Explore
          </NavItem>
          <NavItem to="/revise" current={pathname === '/revise'}>
            {due.length > 0 ? `Revise (${due.length})` : 'Revise'}
          </NavItem>
          <NavItem to="/profile" current={pathname === '/profile'}>
            Profile
          </NavItem>
        </nav>
        <div className="bar-actions">
          <details className="pop">
            <summary>Aa Contrast</summary>
            <div className="pop-panel">
              <fieldset className="seg-set">
                <legend>Text size</legend>
                <div className="seg">
                  <ScaleButton current={textScale} value="md" label="Default" onPick={setTextScale} />
                  <ScaleButton current={textScale} value="lg" label="Large" onPick={setTextScale} />
                  <ScaleButton current={textScale} value="xl" label="Larger" onPick={setTextScale} />
                </div>
              </fieldset>
              <fieldset className="seg-set">
                <legend>Contrast</legend>
                <div className="seg">
                  <ContrastButton current={contrast} value="standard" label="Standard" onPick={setContrast} />
                  <ContrastButton current={contrast} value="high" label="High" onPick={setContrast} />
                </div>
              </fieldset>
            </div>
          </details>
          <details className="pop" onToggle={() => setConfirmReset(false)}>
            <summary>You</summary>
            <div className="pop-panel">
              <p>Progress stays in this browser.</p>
              <Link className="btn btn-ghost" to="/profile">
                Open profile
              </Link>
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true)
                    return
                  }
                  resetMastery()
                  resetProgress()
                  resetLiquidJourney()
                  setConfirmReset(false)
                }}
              >
                {confirmReset ? 'Confirm reset' : 'Reset progress'}
              </button>
            </div>
          </details>
        </div>
      </header>
    </>
  )
}

function NavItem({ to, current, children }: { to: string; current: boolean; children: string }) {
  return (
    <Link className={current ? 'nav-link is-current' : 'nav-link'} to={to} aria-current={current ? 'page' : undefined}>
      {children}
    </Link>
  )
}

function ScaleButton({
  current,
  value,
  label,
  onPick,
}: {
  current: TextScale
  value: TextScale
  label: string
  onPick: (value: TextScale) => void
}) {
  const on = current === value
  return (
    <button className={on ? 'seg-btn is-on' : 'seg-btn'} type="button" aria-pressed={on} onClick={() => onPick(value)}>
      {label}
    </button>
  )
}

function ContrastButton({
  current,
  value,
  label,
  onPick,
}: {
  current: Contrast
  value: Contrast
  label: string
  onPick: (value: Contrast) => void
}) {
  const on = current === value
  return (
    <button className={on ? 'seg-btn is-on' : 'seg-btn'} type="button" aria-pressed={on} onClick={() => onPick(value)}>
      {label}
    </button>
  )
}

function Mark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 7 V13 M8 13 H24 M8 13 V21 M16 13 V21 M24 13 V21" />
      <circle cx="16" cy="6" r="2.2" className="mark-root" />
      <circle cx="8" cy="23" r="2" />
      <circle cx="16" cy="23" r="2" />
      <circle cx="24" cy="23" r="2" />
    </svg>
  )
}
