import { forwardRef } from 'react'
import { GlassLayers } from './Glass.jsx'
import PixelBorder from './PixelBorder.jsx'
import { CircleDot, Footprints, Layers, Link2, ShieldCheck, Sparkles, Check } from 'lucide-react'

const ICONS = { CircleDot, Footprints, Layers, Link2, ShieldCheck, Sparkles }

// halftone border colours per feature (like the reference cards: orange, violet, teal…)
const DOT_COLORS = {
  outsole: ['#EE6A2C', '#F6B04B'], // gum: orange → amber
  midsole: ['#8B5CF6', '#C084FC'], // cushioning: violet
  heel: ['#E9A23B', '#F25C3C'], // gold heel print: gold → coral
  collar: ['#F0568C', '#FDA4AF'], // padding: rose
  laces: ['#14B8A6', '#5EEAD4'], // laces: teal
  stitch: ['#2F9E6A', '#A3E635'], // green stitch: green → lime
}

// Child stagger: slow when entering, fast reset when leaving so the next reveal replays.
const item = (active) =>
  `transition-[opacity,transform] ease-out motion-reduce:translate-y-0 motion-reduce:transform-none ${
    active ? 'duration-500 translate-y-0 opacity-100' : 'duration-150 translate-y-6 opacity-0'
  }`

const FeatureCard = forwardRef(function FeatureCard({ feature, index, total, active }, ref) {
  const Icon = ICONS[feature.icon] || Sparkles
  const fromRight = feature.side === 'right'
  const num = String(index).padStart(2, '0')
  const delay = (i) => ({ transitionDelay: active ? `${250 + i * 80}ms` : '0ms' })

  const hiddenClip = '[clip-path:inset(100%_0_0_0)]' // every card wipes up from the bottom

  return (
    <article
      ref={ref}
      className={`relative isolate w-full max-w-sm overflow-hidden rounded-3xl p-7 text-[#222]
        transition-[opacity,transform,clip-path] ease-[cubic-bezier(0.22,1,0.36,1)]
        motion-reduce:transform-none motion-reduce:[clip-path:none]
        ${active
          ? 'duration-700 translate-y-0 opacity-100 [clip-path:inset(0_0_0_0)]'
          : `duration-200 translate-y-12 opacity-0 ${hiddenClip}`}`}
    >
      <GlassLayers radius="1.5rem" />
      <PixelBorder c1={(DOT_COLORS[feature.id] || [])[0]} c2={(DOT_COLORS[feature.id] || [])[1]} active={active} />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-6 right-3 select-none font-display text-[6.5rem] font-bold leading-none text-[#222]/[0.06] ${item(active)}`}
        style={delay(0)}
      >
        {num}
      </span>

      <div className={`relative mb-5 flex items-center justify-between ${item(active)}`} style={delay(0)}>
        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#222]">
          <Icon size={14} className="text-stitch" /> {feature.tag}
        </span>
        <span className="font-mono text-[11px] font-bold tracking-wider text-[#222]/40">
          {num} / {String(total).padStart(2, '0')}
        </span>
      </div>

      <h2 className={`relative font-display text-3xl font-bold leading-tight sm:text-4xl ${item(active)}`} style={delay(1)}>
        {feature.title}
      </h2>
      <p className={`relative mt-3 font-body text-[15px] leading-relaxed text-[#555] ${item(active)}`} style={delay(2)}>
        {feature.text}
      </p>

      <ul className="relative mt-5 space-y-2.5 border-t border-[#e5e5e5] pt-4">
        {feature.specs.map((s, i) => (
          <li key={s} className={`flex items-center gap-2.5 font-body text-sm font-medium ${item(active)}`} style={delay(3 + i)}>
            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-stitch/10 text-stitch">
              <Check size={11} strokeWidth={3} />
            </span>
            {s}
          </li>
        ))}
      </ul>
    </article>
  )
})

export default FeatureCard
