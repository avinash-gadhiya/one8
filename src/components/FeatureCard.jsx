import { forwardRef } from 'react'
import { CircleDot, Footprints, Layers, Link2, ShieldCheck, Sparkles, Check } from 'lucide-react'

const ICONS = { CircleDot, Footprints, Layers, Link2, ShieldCheck, Sparkles }

const FeatureCard = forwardRef(function FeatureCard({ feature, index, total, active }, ref) {
  const Icon = ICONS[feature.icon] || Sparkles
  const fromRight = feature.side === 'right'
  return (
    <article
      ref={ref}
      className={`w-full max-w-sm rounded-3xl border border-white/70 bg-white/75 p-6 shadow-[0_20px_60px_-20px_rgba(30,27,23,0.35)] backdrop-blur-xl transition-all duration-700 ease-out
        ${active ? 'translate-x-0 opacity-100' : `${fromRight ? 'translate-x-10' : '-translate-x-10'} opacity-0`}`}
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="inline-flex items-center gap-2 rounded-full bg-gum/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-gum-dark">
          <Icon size={14} /> {feature.tag}
        </span>
        <span className="font-display text-sm font-bold text-ink/30">
          {String(index).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>
      <h2 className="font-display text-3xl font-extrabold leading-tight">{feature.title}</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink/70">{feature.text}</p>
      <ul className="mt-5 space-y-2">
        {feature.specs.map((s) => (
          <li key={s} className="flex items-center gap-2.5 text-sm font-medium">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-stitch text-white"><Check size={12} strokeWidth={3} /></span>
            {s}
          </li>
        ))}
      </ul>
    </article>
  )
})

export default FeatureCard
