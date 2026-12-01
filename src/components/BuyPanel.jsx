import { useState } from 'react'
import { GlassLayers, Reflection } from './Glass.jsx'
import PixelBorder from './PixelBorder.jsx'
import { Check, ShoppingBag, Star } from 'lucide-react'
import { COLORWAYS, SIZES } from '../data/features.js'

const row = (active) =>
  `transition-[opacity,transform] ease-out motion-reduce:transform-none ${
    active ? 'duration-500 translate-y-0 opacity-100' : 'duration-150 translate-y-6 opacity-0'
  }`

export default function BuyPanel({ active, colorway, setColorway, onAdd }) {
  const [size, setSize] = useState(null)
  const [added, setAdded] = useState(false)

  const add = () => {
    if (!size) return
    onAdd()
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  const delay = (i) => ({ transitionDelay: active ? `${200 + i * 80}ms` : '0ms' })

  return (
    <div
      className={`relative isolate w-full max-w-md overflow-hidden rounded-3xl p-7 [&>div]:relative font-body text-[#222] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transform-none
        ${active ? 'translate-y-0 opacity-100 duration-700' : 'pointer-events-none translate-y-16 opacity-0 duration-200'}`}
    >
      <GlassLayers radius="1.5rem" />
      <PixelBorder c1="#C68A4E" c2="#2F6B57" active={active} />
      <div className={row(active)} style={delay(0)}>
        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#222]/60">Men's Lifestyle</p>
          <img src="/brand/one8-badge.webp" alt="one8 Seam XVIII OG badge" className="pointer-events-none my-2 h-14 w-14 -rotate-6 drop-shadow-md" />
        <div className="mt-1 flex items-start justify-between gap-4">
          <h2 className="font-display text-3xl font-bold leading-tight">Seam XVIII OG</h2>
          <p className="pt-1 font-display text-xl font-bold">₹6,999.00</p>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-sm">
          <Star size={15} className="text-[#222]" fill="currentColor" />
          <span className="font-mono font-bold">4.98</span>
        </div>
      </div>

      <div className={`mt-6 border-t border-[#e5e5e5] pt-5 ${row(active)}`} style={delay(1)}>
        <p className="font-mono text-[11px] font-bold uppercase tracking-wider">
          Colorway <span className="ml-1 font-normal normal-case tracking-normal text-[#555]">{colorway.name}</span>
        </p>
        <div className="mt-3 flex gap-3">
          {COLORWAYS.map((c) => (
            <button
              key={c.name}
              onClick={() => setColorway(c)}
              aria-label={c.name}
              className={`h-11 w-11 overflow-hidden rounded-lg border ring-1 ring-offset-2 transition ${colorway.name === c.name ? 'border-[#222] ring-[#222]' : 'border-[#e5e5e5] ring-transparent hover:border-[#222]/50'}`}
            >
              <span className="block h-1/2" style={{ background: c.upper }} />
              <span className="block h-1/4" style={{ background: c.stitch }} />
              <span className="block h-1/4" style={{ background: c.gum }} />
            </button>
          ))}
        </div>
      </div>

      <div className={`mt-6 ${row(active)}`} style={delay(2)}>
        <p className="font-mono text-[11px] font-bold uppercase tracking-wider">Size (UK)</p>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => setSize(s)}
              className={`rounded-md border py-2.5 font-mono text-sm font-bold transition ${size === s ? 'border-black bg-black text-white' : 'border-[#e5e5e5] bg-white hover:border-[#222]'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className={row(active)} style={delay(3)}>
        <button
          onClick={add}
          disabled={!size}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-black py-4 font-mono text-sm font-bold uppercase tracking-wider text-white transition hover:bg-[#222]/85 disabled:cursor-not-allowed disabled:bg-[#222]/25 relative overflow-hidden"
        >
        <Reflection radius="0.375rem" />
          {added ? <><Check size={18} /> Added to Bag</> : <><ShoppingBag size={18} /> {size ? 'Add to Bag' : 'Select a size'}</>}
        </button>
      </div>
    </div>
  )
}
