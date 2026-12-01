import { useEffect, useRef, useState } from 'react'
import DotMatrix from './DotMatrix.jsx'

const MIN_MS = 2200 // keep the counter on screen long enough to read

function useDotSize() {
  const calc = () => Math.round(Math.min(Math.max(window.innerWidth / 110, 6), 17))
  const [size, setSize] = useState(calc)
  useEffect(() => {
    const on = () => setSize(calc())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return size
}

/**
 * Dot-matrix preloader.
 * pct: real combined download progress 0-100. ready: every asset is loaded.
 * Counts up (never ahead of the real value), morphs "100%" into "ONE8",
 * then slides away and calls onExit.
 */
export default function Loader({ pct, ready, items, onExit }) {
  const [shown, setShown] = useState(0)
  const [phase, setPhase] = useState('count') // count -> brand -> exit -> gone
  const start = useRef(performance.now())
  const target = useRef(0)
  target.current = ready ? 100 : Math.min(pct, 99)
  const dot = useDotSize()
  const exitRef = useRef(onExit)
  exitRef.current = onExit

  // eased counter that trails the real progress and respects a minimum duration
  useEffect(() => {
    let raf
    let value = 0
    const tick = (now) => {
      const timeCap = Math.min(1, (now - start.current) / MIN_MS) * 100
      const goal = Math.min(target.current, timeCap)
      value += (goal - value) * 0.08
      if (goal - value < 0.4) value = goal
      setShown(Math.floor(value))
      if (value < 100) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (shown < 100 || phase !== 'count') return undefined
    const t1 = setTimeout(() => setPhase('brand'), 350)
    return () => clearTimeout(t1)
  }, [shown, phase])

  useEffect(() => {
    if (phase === 'brand') {
      const t = setTimeout(() => setPhase('exit'), 1100)
      return () => clearTimeout(t)
    }
    if (phase === 'exit') {
      const t = setTimeout(() => { setPhase('gone'); exitRef.current?.() }, 950)
      return () => clearTimeout(t)
    }
    return undefined
  }, [phase])

  if (phase === 'gone') return null
  const text = phase === 'count' ? `${String(shown).padStart(3, '0')}%` : 'ONE8'

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#F3F1EC] text-ink"
      style={{
        transform: phase === 'exit' ? 'translateY(-100%)' : 'translateY(0)',
        transition: 'transform 900ms cubic-bezier(.76,0,.24,1)',
      }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={shown}
      aria-label="Loading"
    >
      <div className="mx-auto grid h-full max-w-[1600px] grid-cols-1 content-center gap-12 px-6 md:grid-cols-2 md:px-10">
        {/* left column */}
        <div className="flex flex-col justify-between gap-16 self-stretch py-[18vh] md:py-[24vh]">
          <p className="font-mono text-xs uppercase tracking-wider text-gum-dark">
            {phase === 'count' ? 'Lacing up' : 'Ready'}
            <span className="animate-pulse">...</span>
          </p>
          <div className="space-y-6">
            <DotMatrix text=">" dot={Math.max(6, dot * 0.7)} />
            <ul className="space-y-1.5 font-mono text-[11px] uppercase tracking-wider text-ink/60">
              {items.map((it) => (
                <li key={it.label} className="flex items-center gap-3">
                  <span className={`h-1.5 w-1.5 rounded-full ${it.done ? 'bg-stitch' : 'animate-pulse bg-gum'}`} />
                  <span className="w-28">{it.label}</span>
                  <span className="tabular-nums">{it.done ? 'OK' : `${Math.round(it.pct)}%`}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* right column: counter */}
        <div className="flex flex-col items-start justify-center md:items-end">
          <div>
            <DotMatrix text={text} dot={dot} accent={phase === 'count' ? [] : [3]} />
            <img src="/brand/one8-monogram.svg" alt="" className="mt-6 h-10 w-10" />
            <p className="mt-3 font-mono text-[11px] uppercase tracking-widest">
              one8<span className="mx-1 inline-block h-1.5 w-1.5 rounded-full bg-gum align-middle" />Seam XVIII OG
            </p>
          </div>
        </div>
      </div>

      {/* thin real-progress line */}
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-ink/5">
        <div className="h-full bg-gum transition-[width] duration-300" style={{ width: `${shown}%` }} />
      </div>
    </div>
  )
}
