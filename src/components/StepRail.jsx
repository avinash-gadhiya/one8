import { useEffect, useRef } from 'react'
import { Reflection } from './Glass.jsx'

// ---- gait / physics tuning ----
const STRIDE = 34 // px the body travels per step
const FOOT_GAP = 9 // px each foot sits left/right of centre
const SPRING = 90 // body spring stiffness (to the scroll target)
const DAMPING = 17 // body damping (≈ critically damped: no overshoot wobble)
const PRINT_LIFE = 3000 // ms a footprint stays visible
const MAX_PRINTS = 18

const easeSwing = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// sole silhouette (forefoot + heel), drawn toe-up in a 20x44 box
const SOLE_SVG =
  '<svg viewBox="0 0 20 44" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M10 1C4.5 1 1.5 6 1.6 13c.1 5.6 2.2 9.4 3.1 12.2.4 1.2 1.3 1.8 2.5 1.8h5.6c1.2 0 2.1-.6 2.5-1.8.9-2.8 3-6.6 3.1-12.2C18.5 6 15.5 1 10 1Z"/><path fill="currentColor" d="M5 31.5c0-2 1.6-3 5-3s5 1 5 3v4.2c0 4.1-2.2 7.3-5 7.3s-5-3.2-5-7.3Z"/><path fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8" stroke-dasharray="1.5 1.5" d="M4 8.5h12M3.8 12.5h12.4M4.6 16.5h10.8M6.5 33h7M6.5 36.5h7"/></svg>'

/**
 * Side navigation: two shoes walk down a glass rail as you scroll, leaving footprints.
 * Body = spring-damper toward the scroll position; feet follow a real gait
 * (planted foot fixed, swing foot arcs past it), each landing stamps a fading print.
 * All per-frame work is imperative (rAF) — React only renders the shell.
 */
export default function StepRail({ steps, onGo, progressRef }) {
  const trackRef = useRef(null)
  const printsRef = useRef(null)
  const leftRef = useRef(null)
  const rightRef = useRef(null)
  const last = steps.length - 1

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf
    let prev = performance.now()
    let y = 0 // body position (px)
    let v = 0 // body velocity (px/s)
    let dir = 1 // 1 = walking down the page, -1 = up
    // heading = body facing in degrees (0 = toes up the page, 180 = toes down); turns with a rotational spring
    let heading = 180
    let headingV = 0
    let lastStep = null // index of the step interval last seen (for landings)
    const prints = []

    // a foot's screen offset & angle come from the body heading (rigid stance):
    // wearer's left foot sits on the left of the body's own facing, toes splay 6° outward
    const stance = (side) => {
      // c = -1 facing down, +1 facing up. Facing down the left image sits on screen-left;
      // facing up the feet swap screen sides so each shoe's shape matches its side.
      // During the turn c passes 0, so the feet glide across each other like a body turning.
      const c = Math.cos((heading * Math.PI) / 180)
      const screenSide = side * -c
      // toe-out: 6° away from the centre line on whichever side the foot is
      return { x: screenSide * FOOT_GAP, y: 0, rot: heading + screenSide * 6 * c }
    }

    const stamp = (pos, side) => {
      const host = printsRef.current
      if (!host) return
      const st = stance(side)
      const el = document.createElement('span')
      el.className = 'rail-print'
      el.innerHTML = SOLE_SVG
      el.style.top = `${pos}px`
      el.style.transform = `translate(-50%,-50%) translate(${st.x}px,${st.y}px) rotate(${st.rot}deg)${side > 0 ? ' scaleX(-1)' : ''}`
      host.appendChild(el)
      prints.push({ el, born: performance.now() })
      while (prints.length > MAX_PRINTS) prints.shift().el.remove()
    }

    const place = (el, pos, side, lift, landing) => {
      if (!el) return
      const st = stance(side)
      const scale = 1 + lift * 0.2 // raised foot reads closer to the viewer
      const squash = 1 - landing * 0.08 // contact compression just after landing
      el.style.top = `${pos}px`
      el.style.transform = `translate(-50%,-50%) translate(${st.x}px,${st.y}px) rotate(${st.rot}deg) scale(${scale * (2 - squash)}, ${scale * squash})`
      el.style.filter = `drop-shadow(0 0 1px rgba(30,27,23,.55)) drop-shadow(0 ${2 + lift * 8}px ${3 + lift * 7}px rgba(30,27,23,${(0.45 - lift * 0.22).toFixed(2)}))`
      el.style.zIndex = lift > 0 ? '3' : '2'
    }

    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      const track = trackRef.current
      if (!track) return
      const L = track.clientHeight
      const target = Math.min(1, Math.max(0, (progressRef.current ?? 0) / last)) * L

      // spring-damper body
      if (reduce) { y = target; v = 0 } else {
        const a = SPRING * (target - y) - DAMPING * v
        v += a * dt
        y += v * dt
        if (Math.abs(target - y) < 0.05 && Math.abs(v) < 0.5) { y = target; v = 0 }
      }
      if (Math.abs(v) > 4) dir = v > 0 ? 1 : -1
      // turn around with a rotational spring (~0.35 s, near-critically damped) instead of flipping
      const headingTarget = dir > 0 ? 180 : 0
      if (reduce) { heading = headingTarget; headingV = 0 } else {
        const ha = 140 * (headingTarget - heading) - 22 * headingV
        headingV += ha * dt
        heading += headingV * dt
      }

      // gait: during interval n the swing foot travels (n-1)s → (n+1)s, the other is planted at n·s
      const phase = Math.max(0, y) / STRIDE
      const n = Math.floor(phase)
      const f = phase - n
      const clampL = (p) => Math.min(L, Math.max(0, p))
      const swingPos = clampL((n - 1) * STRIDE + 2 * STRIDE * easeSwing(f))
      const planted = clampL(n * STRIDE)
      const lift = Math.sin(Math.PI * f) // swing height
      const landing = f < 0.18 ? 1 - f / 0.18 : 0 // planted foot just took the weight
      const leftSwings = n % 2 === 0
      const sway = (leftSwings ? 1 : -1) * 2 * Math.sin(Math.PI * f) // body leans over the planted foot

      place(leftRef.current, leftSwings ? swingPos : planted, -1, leftSwings ? lift : 0, leftSwings ? 0 : landing)
      place(rightRef.current, leftSwings ? planted : swingPos, 1, leftSwings ? 0 : lift, leftSwings ? landing : 0)
      // lean over the planted foot, measured across the body's own facing
      const swayX = sway
      if (leftRef.current) leftRef.current.style.marginLeft = `${swayX}px`
      if (rightRef.current) rightRef.current.style.marginLeft = `${swayX}px`

      // a new interval means the previous swing foot just landed at n·s → footprint
      if (lastStep !== null && n !== lastStep && Math.abs(v) > 2) {
        // stamp every step crossed this frame (fast scrolls can cross several)
        const from = Math.min(lastStep, n) + (dir > 0 ? 1 : 0)
        const to = Math.max(lastStep, n) + (dir > 0 ? 0 : -1)
        for (let k = from; k <= to && k - from < 6; k++) {
          // the foot planted at k·s is the one NOT swinging during interval k
          const side = k % 2 === 0 ? 1 : -1
          stamp(clampL(k * STRIDE), side)
        }
      }
      lastStep = n

      // fade prints
      for (let i = prints.length - 1; i >= 0; i--) {
        const age = now - prints[i].born
        if (age > PRINT_LIFE) { prints[i].el.remove(); prints.splice(i, 1); continue }
        prints[i].el.style.opacity = String(0.55 * (1 - age / PRINT_LIFE))
      }
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      prints.forEach((p) => p.el.remove())
    }
  }, [progressRef, last])

  // click anywhere on the rail to walk there
  const onRailClick = (e) => {
    const r = trackRef.current?.getBoundingClientRect()
    if (!r) return
    const t = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    onGo(Math.round(t * last))
  }

  return (
    <nav
      aria-label="Page progress"
      className="glass-pill-light absolute right-4 top-1/2 z-20 hidden h-[min(64vh,540px)] w-16 -translate-y-1/2 cursor-pointer rounded-full md:block"
      onClick={onRailClick}
    >
      <Reflection radius="9999px" shimmer={false} />
      <div ref={trackRef} className="absolute bottom-8 left-0 right-0 top-8">
        <div ref={printsRef} className="pointer-events-none absolute inset-0 text-ink" />
        <span ref={leftRef} className="pointer-events-none absolute left-1/2 top-0 h-11 w-11 will-change-transform">
          <img src="/brand/shoe-top.webp" alt="" draggable="false" className="h-full w-full object-contain" />
        </span>
        <span ref={rightRef} className="pointer-events-none absolute left-1/2 top-0 h-11 w-11 will-change-transform">
          <img src="/brand/shoe-top.webp" alt="" draggable="false" className="h-full w-full -scale-x-100 object-contain" />
        </span>
      </div>
      {/* accessible section links (visually hidden) */}
      <ul className="sr-only">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button onClick={(e) => { e.stopPropagation(); onGo(i) }}>{s.title || s.tour?.[1] || s.id}</button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
