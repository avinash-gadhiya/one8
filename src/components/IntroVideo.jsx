import { useEffect, useRef, useState } from 'react'
import { SkipForward } from 'lucide-react'
import { Reflection } from './Glass.jsx'

export const INTRO_VIDEO = '/intro/seam-intro.mp4'

/**
 * Full-screen brand intro film. Ends on the same side-profile pose as the
 * 3D hero, then cross-fades into the live scene.
 */
export default function IntroVideo({ src = INTRO_VIDEO, ready, onBuffered, onDone }) {
  const videoRef = useRef(null)
  const [leaving, setLeaving] = useState(false)
  const doneRef = useRef(false)

  const finish = () => {
    if (doneRef.current) return
    doneRef.current = true
    setLeaving(true)
    setTimeout(onDone, 900)
  }

  // start playback once the loader has finished
  useEffect(() => {
    const v = videoRef.current
    if (!ready || !v) return
    v.play().catch(finish)
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`fixed inset-0 z-[60] transition-opacity duration-[900ms] ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`} style={{ background: 'linear-gradient(180deg, #D9BD96 0%, #DEC4A0 50%, #E9DAC2 60%, #EEE2CF 100%)' }}>
      <video
        ref={videoRef}
        src={src}
        muted
        playsInline
        preload="auto"
        onEnded={finish}
        onCanPlayThrough={() => onBuffered?.()}
        onError={() => { onBuffered?.(); finish() }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <button
        onClick={finish}
        className="glass-pill-light group absolute bottom-6 right-6 inline-flex select-none items-center gap-2 overflow-hidden rounded-full px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-ink transition-shadow hover:shadow-[0_18px_36px_-12px_rgba(30,27,23,0.45)]"
      >
        <Reflection /><span className="relative">Skip intro</span> <SkipForward size={14} className="relative" />
      </button>
    </div>
  )
}
