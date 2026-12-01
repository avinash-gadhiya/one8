import { SkipForward } from 'lucide-react'

/**
 * Text layer for the intro: "Step in" during the walk, then a big brand
 * reveal while the camera is zoomed on the one8 print.
 */
export default function IntroOverlay({ phase, onSkip }) {
  if (phase === 'done') return null
  const walking = phase === 'walk'
  const brand = phase === 'zoom' || phase === 'brand'

  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      {/* walk caption */}
      <p
        className={`absolute bottom-16 left-1/2 -translate-x-1/2 font-display text-sm font-bold uppercase tracking-[0.5em] text-ink/50 transition-opacity duration-500 ${walking ? 'opacity-100' : 'opacity-0'}`}
      >
        Step into the seam
      </p>

      {/* brand reveal */}
      <div className={`absolute inset-x-0 bottom-[12%] flex flex-col items-center transition-all duration-700 ${brand ? 'opacity-100' : 'opacity-0'}`}>
        <h2
          className={`font-display text-[18vw] font-extrabold leading-none tracking-tight text-ink transition-transform duration-[1400ms] ease-out md:text-[11vw] ${brand ? 'scale-100' : 'scale-75'}`}
          style={{ textShadow: '0 10px 40px rgba(244,241,234,0.9)' }}
        >
          one<span className="text-gum">8</span>
        </h2>
        <p
          className={`mt-2 font-display text-lg font-bold uppercase tracking-[0.6em] text-stitch transition-all delay-300 duration-700 ${brand ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
        >
          Seam XVIII · OG
        </p>
      </div>

      <button
        onClick={onSkip}
        className="pointer-events-auto absolute bottom-6 right-6 inline-flex items-center gap-2 rounded-full bg-ink/80 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-leather backdrop-blur transition hover:bg-ink"
      >
        Skip intro <SkipForward size={14} />
      </button>
    </div>
  )
}
