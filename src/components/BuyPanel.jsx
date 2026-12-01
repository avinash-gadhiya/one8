import { useState } from 'react'
import { Check, ShoppingBag, Star } from 'lucide-react'
import { COLORWAYS, SIZES } from '../data/features.js'

export default function BuyPanel({ active, colorway, setColorway, onAdd }) {
  const [size, setSize] = useState(null)
  const [added, setAdded] = useState(false)

  const add = () => {
    if (!size) return
    onAdd()
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <div
      className={`w-full max-w-md rounded-3xl border border-white/70 bg-white/80 p-7 shadow-[0_20px_60px_-20px_rgba(30,27,23,0.35)] backdrop-blur-xl transition-all duration-700
        ${active ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-10 opacity-0'}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-stitch">Men's Lifestyle</p>
          <h2 className="font-display text-3xl font-extrabold">Seam XVIII OG</h2>
        </div>
        <p className="font-display text-2xl font-bold">₹7,999</p>
      </div>
      <div className="mt-2 flex items-center gap-1 text-gold">
        {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={15} fill="currentColor" />)}
        <span className="ml-1 text-sm text-ink/60">4.8 · 2,140 reviews</span>
      </div>

      <p className="mt-6 text-sm font-semibold">Colorway — <span className="font-normal text-ink/60">{colorway.name}</span></p>
      <div className="mt-3 flex gap-3">
        {COLORWAYS.map((c) => (
          <button
            key={c.name}
            onClick={() => setColorway(c)}
            aria-label={c.name}
            className={`h-11 w-11 overflow-hidden rounded-full ring-2 ring-offset-2 transition ${colorway.name === c.name ? 'ring-ink' : 'ring-transparent hover:ring-ink/30'}`}
          >
            <span className="block h-1/2" style={{ background: c.upper }} />
            <span className="block h-1/4" style={{ background: c.stitch }} />
            <span className="block h-1/4" style={{ background: c.gum }} />
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm font-semibold">Size (UK)</p>
      <div className="mt-3 grid grid-cols-7 gap-2">
        {SIZES.map((s) => (
          <button
            key={s}
            onClick={() => setSize(s)}
            className={`rounded-xl border py-2.5 text-sm font-semibold transition ${size === s ? 'border-ink bg-ink text-leather' : 'border-ink/15 hover:border-ink/50'}`}
          >
            {s}
          </button>
        ))}
      </div>

      <button
        onClick={add}
        disabled={!size}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-ink py-4 font-semibold uppercase tracking-widest text-leather transition hover:bg-gum-dark disabled:cursor-not-allowed disabled:bg-ink/20"
      >
        {added ? <><Check size={18} /> Added to Bag</> : <><ShoppingBag size={18} /> {size ? 'Add to Bag' : 'Select a size'}</>}
      </button>
    </div>
  )
}
