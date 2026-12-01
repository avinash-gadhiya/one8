import { useEffect, useRef } from 'react'

const CELL = 5 // px per pixel cell (incl. 1px gap)
const REACH = 48 // how far (px) the pixels reach in from the edge
const SPEED = 0.38 // rad/s: clearly moving, still smooth the dense band travels around the card
const FPS = 60

// cheap stable hash -> 0..1
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0
  h = (h ^ (h >>> 13)) * 1274126177
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

/**
 * Dithered square-pixel border (like the reference cards): pixels are dense at the
 * edge and thin out inward; a dense band travels round and round the card, and the
 * pattern re-dithers a few times a second. Canvas, animated only while visible.
 */
export default function PixelBorder({ c1 = '#EE6A2C', c2 = '#F6B04B', radius = 24, active = true }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    const A = hex(c1)
    const B = hex(c2)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf
    let visible = true
    let last = 0
    let w = 0
    let h = 0

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = r.width
      h = r.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    // distance from a point to the rounded-rect border (0 on the edge, grows inward)
    const edgeDist = (x, y) => {
      const rx = Math.min(radius, w / 2)
      const dx = Math.max(rx - x, x - (w - rx), 0)
      const dy = Math.max(rx - y, y - (h - rx), 0)
      if (dx > 0 && dy > 0) return rx - Math.hypot(dx, dy) // corner arc
      return Math.min(x, y, w - x, h - y)
    }

    const draw = (t) => {
      ctx.clearRect(0, 0, w, h)
      const cx = w / 2
      const cy = h / 2
      const band = t * SPEED
      const cols = Math.ceil(w / CELL)
      const rows = Math.ceil(h / CELL)
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * CELL + CELL / 2
          const y = j * CELL + CELL / 2
          const d = edgeDist(x, y)
          if (d < -1 || d > REACH) continue
          const ang = Math.atan2(y - cy, x - cx)
          // travelling density wave (two lobes) + always-on rim
          const wave = 0.5 + 0.5 * Math.cos(ang * 1 - band)
          const wave2 = 0.5 + 0.5 * Math.cos(ang * 2 + band * 1.3)
          const fall = Math.exp(-d / (9 + 9 * wave)) // reach grows where the wave is
          const p = fall * 0.92 * (0.6 + 0.4 * Math.max(wave, wave2 * 0.7))
          // fixed per-pixel threshold + soft edge => pixels fade in/out smoothly as the band slides
          const vis = Math.min(1, Math.max(0, (p - hash(i, j, 7)) / 0.18))
          if (vis <= 0.01) continue
          // colour blends around the perimeter
          const k = 0.5 + 0.5 * Math.sin(ang + band * 0.6)
          // paler further from the rim (tints toward white like a printed halftone)
          const pale = Math.min(0.65, (d / REACH) * 0.9)
          const r = Math.round((A[0] + (B[0] - A[0]) * k) * (1 - pale) + 255 * pale)
          const g = Math.round((A[1] + (B[1] - A[1]) * k) * (1 - pale) + 255 * pale)
          const b = Math.round((A[2] + (B[2] - A[2]) * k) * (1 - pale) + 255 * pale)
          const alpha = Math.min(0.95, 0.25 + fall * 0.75) * vis
          ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`
          const s = d < 6 ? CELL - 1 : CELL - 2 // bigger pixels right at the rim
          ctx.fillRect(i * CELL, j * CELL, s, s)
        }
      }
    }

    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (!visible || !active) return
      if (now - last < 1000 / FPS) return
      last = now
      draw(now / 1000)
    }

    resize()
    draw(0)
    const ro = new ResizeObserver(() => { resize(); draw(last / 1000) })
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(canvas)
    if (!reduce) raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [c1, c2, radius, active])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" style={{ borderRadius: radius, zIndex: 0 }} />
}
