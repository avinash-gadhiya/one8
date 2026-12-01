// Scroll-linked visuals for the sticky stage. Applied straight to DOM nodes
// (no React re-render) so scrolling stays at 60fps.
import { STEPS } from '../data/features.js'

const DEFAULT_BG = ['#FFFFFF', '#E9E7E3']
const bgOf = (i) => STEPS[i]?.bg || DEFAULT_BG

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => {
  const A = hex(a)
  const B = hex(b)
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`
}
const smooth = (t) => t * t * (3 - 2 * t)

/** p = fractional step index. els = { bg, word, bar, hero, tour } DOM nodes (any may be null). */
export function applyScrollFx(p, els) {
  const last = STEPS.length - 1
  const i = Math.max(0, Math.min(last, Math.floor(p)))
  const j = Math.min(i + 1, last)
  const f = smooth(Math.min(1, Math.max(0, (p - i - 0.2) / 0.6)))

  if (els.bg) {
    const c = mix(bgOf(i)[0], bgOf(j)[0], f)
    const e = mix(bgOf(i)[1], bgOf(j)[1], f)
    els.bg.style.background = `radial-gradient(120% 95% at 50% 42%, ${c} 0%, ${c} 22%, ${e} 100%)`
  }

  const near = Math.round(p)
  const local = p - near // -0.5..0.5

  if (els.word) {
    // word drifts sideways with scroll, fades out between steps
    if (els.word.dataset.idx !== String(near)) {
      els.word.dataset.idx = String(near)
      els.word.textContent = STEPS[near]?.word || ''
    }
    els.word.style.transform = `translate3d(${-local * 30}vw,0,0)`
    els.word.style.opacity = String(Math.max(0, 1 - Math.abs(local) * 2.6))
  }

  if (els.bar) els.bar.style.transform = `scaleX(${p / last})`

  if (els.hero) {
    // hero copy lifts and fades as you start scrolling
    const h = Math.min(1, p * 1.6)
    els.hero.style.transform = `translate3d(0,${-h * 60}px,0)`
    els.hero.style.opacity = String(1 - h)
  }

  if (els.heroLogo) {
    const h = Math.min(1, p * 1.4)
    els.heroLogo.style.opacity = String(1 - h)
    els.heroLogo.style.transform = `translate3d(0,${-h * 80}px,0) scale(${1 + h * 0.08})`
  }

  if (els.tour) {
    // 360° caption: visible only on tour steps, slides with the scroll
    const t = STEPS[near]?.tour
    if (els.tour.dataset.idx !== String(near)) {
      els.tour.dataset.idx = String(near)
      if (t) {
        els.tour.querySelector('[data-n]').textContent = t[0]
        els.tour.querySelector('[data-t]').textContent = t[1]
        els.tour.querySelector('[data-d]').textContent = t[2]
      }
    }
    const vis = t ? Math.max(0, 1 - Math.abs(local) * 3) : 0
    els.tour.style.opacity = String(vis)
    els.tour.style.transform = `translate3d(-50%,${local * 40}px,0)`
  }
}

