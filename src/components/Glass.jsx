import { useEffect } from 'react'

/**
 * Liquid-glass surface (after freefrontend.com "Liquid Glass Menu") with the
 * edge reflection from rit3zh/glass-reflection-android.
 * Drop <GlassLayers /> as the first child of a `relative` element.
 *  bend    – blurred + displaced backdrop (the "liquid" refraction)
 *  face    – soft drop shadow and a faint white tint for readability
 *  edge    – inset highlights that read as the glass rim
 *  reflect – sheen, rim, moving shine band + halo, shimmer sweep
 */
export function GlassLayers({ radius = '1.5rem', liquid = true, shimmer = true }) {
  return (
    <>
      {liquid && <span aria-hidden="true" className="glass-bend" style={{ borderRadius: radius }} />}
      {liquid && <span aria-hidden="true" className="glass-face" style={{ borderRadius: radius }} />}
      {liquid && <span aria-hidden="true" className="glass-edge" style={{ borderRadius: radius }} />}
      <Reflection radius={radius} shimmer={shimmer} />
    </>
  )
}

/** Reflection layers only — for buttons and pills. */
export function Reflection({ radius = '9999px', shimmer = true }) {
  return (
    <span aria-hidden="true" className="glass-reflect pointer-events-none absolute inset-0" style={{ borderRadius: radius }}>
      <span className="gr-layer gr-sheen" />
      <span className="gr-layer gr-rim" />
      <span className="gr-layer gr-halo" />
      <span className="gr-layer gr-shine" />
      {shimmer && <span className="gr-layer gr-shimmer" />}
    </span>
  )
}

/** SVG displacement filter used by .glass-bend — render once per page. */
export function GlassFilter() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
      <filter id="glass-blur" x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox">
        <feTurbulence type="fractalNoise" baseFrequency="0.003 0.007" numOctaves="1" result="turbulence" />
        <feDisplacementMap in="SourceGraphic" in2="turbulence" scale="120" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/**
 * Drives --shine on every .glass-reflect element, like the Android module:
 *  - device tilt: target = clamp(-gx / g * 1.6, -1, 1); shine = 0.32 + tilt * 0.55 (0.06..0.94)
 *  - desktop: the pointer's x position over the element
 * Low-pass filtered at 0.18 per frame; only writes when it moves > 0.003.
 */
export function useGlassReflection() {
  useEffect(() => {
    let tiltTarget = null // from device sensor
    let pointer = null // {x, y} client coords
    let raf
    const state = new WeakMap()

    const onPointer = (e) => { pointer = { x: e.clientX, y: e.clientY } }
    const onTilt = (e) => {
      if (e.gamma == null) return
      // gamma (-90..90) ≈ left/right tilt; map like gravity-x / g * 1.6
      tiltTarget = clamp((-e.gamma / 90) * -1.6, -1, 1)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('deviceorientation', onTilt, { passive: true })

    const tick = () => {
      raf = requestAnimationFrame(tick)
      document.querySelectorAll('.glass-reflect').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.bottom < 0 || r.top > window.innerHeight) return
        let target = 0.32
        if (tiltTarget != null) target = 0.32 + tiltTarget * 0.55
        else if (pointer) target = 0.32 + clamp((pointer.x - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1) * 0.55
        target = clamp(target, 0.06, 0.94)
        const cur = state.get(el) ?? 0.32
        const next = cur + (target - cur) * 0.18
        if (Math.abs(next - cur) > 0.003 || !state.has(el)) {
          el.style.setProperty('--shine', next.toFixed(3))
          state.set(el, next)
        }
      })
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('deviceorientation', onTilt)
    }
  }, [])
}
