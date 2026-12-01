import { forwardRef, useImperativeHandle, useRef } from 'react'

/**
 * SVG leader line from the active feature card to the 3D anchor point.
 * Updated imperatively every frame (no React re-render).
 */
const Callout = forwardRef(function Callout(_, ref) {
  const svgRef = useRef(null)
  const pathRef = useRef(null)
  const dotRef = useRef(null)
  const ringRef = useRef(null)
  const boxRef = useRef(null)

  useImperativeHandle(ref, () => ({
    update(x, y, vis, card, side) {
      const svg = svgRef.current
      if (!svg) return
      if (!card || vis <= 0.01 || window.innerWidth < 768) {
        svg.style.opacity = '0'
        return
      }
      const host = svg.getBoundingClientRect()
      const r = card.getBoundingClientRect()
      const cardOpacity = parseFloat(getComputedStyle(card).opacity) || 0
      const sx = (side === 'right' ? r.left : r.right) - host.left
      const sy = r.top + 44 - host.top
      const elbowX = sx + (side === 'right' ? -40 : 40)
      pathRef.current.setAttribute('d', `M ${sx} ${sy} L ${elbowX} ${sy} L ${x} ${y}`)
      dotRef.current.setAttribute('cx', x)
      dotRef.current.setAttribute('cy', y)
      ringRef.current.setAttribute('cx', x)
      ringRef.current.setAttribute('cy', y)
      // dashed "red box" style frame around the feature zone
      const b = boxRef.current
      b.setAttribute('x', x - 70)
      b.setAttribute('y', y - 45)
      svg.style.opacity = String(Math.min(vis, cardOpacity))
    },
  }))

  return (
    <svg ref={svgRef} className="pointer-events-none absolute inset-0 z-10 h-full w-full" style={{ opacity: 0 }}>
      <rect ref={boxRef} width="140" height="90" rx="14" fill="none" stroke="#C68A4E" strokeWidth="2" strokeDasharray="6 6" className="callout-dash" />
      <path ref={pathRef} fill="none" stroke="#1E1B17" strokeOpacity="0.55" strokeWidth="1.5" />
      <circle ref={ringRef} r="12" fill="#C68A4E" fillOpacity="0.25" className="callout-ring" />
      <circle ref={dotRef} r="5" fill="#C68A4E" stroke="#fff" strokeWidth="2" />
    </svg>
  )
})

export default Callout
