import { useState } from 'react'
import { ArrowRight, Check, Instagram, RotateCcw, ShieldCheck, Star, Truck, Twitter, Youtube } from 'lucide-react'

const PERKS = [
  [Truck, 'Free shipping', 'On all orders over ₹2,999'],
  [RotateCcw, '30-day returns', 'Unworn, no questions asked'],
  [ShieldCheck, '1-year warranty', 'On stitching & sole bond'],
  [Star, '4.98 rating', 'Rated by one8 buyers'],
]

const COLUMNS = [
  ['Shop', ['Men', 'Women', 'Kids', 'Bestsellers', 'New Arrivals']],
  ['Help', ['Track order', 'Returns & exchange', 'Size guide', 'Contact us']],
  ['one8', ['Our story', 'Seam Series', 'Stores', 'Careers']],
]

export default function Footer() {
  const [email, setEmail] = useState('')
  const [joined, setJoined] = useState(false)
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  return (
    <footer className="relative z-10 overflow-hidden bg-[#16130F] text-[#F4F1EA]">
      {/* brand background: 3D leather one8 logo */}
      <img
        src="/brand/one8-3d.webp"
        alt=""
        aria-hidden="true"
        draggable="false"
        className="pointer-events-none absolute left-1/2 top-1/2 w-[min(92vw,1300px)] -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.10]"
      />
      {/* soft gum glow behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[70vw] -translate-x-1/2 rounded-full bg-gum/20 blur-[120px]" />

      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
        {/* perks: glass tiles */}
        <div className="grid gap-3 border-b border-white/10 py-6 sm:grid-cols-2 lg:grid-cols-4">
          {PERKS.map(([Icon, t, d]) => (
            <div key={t} className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gum/20 text-gum-light"><Icon size={17} /></div>
              <div className="relative">
                <p className="text-[14px] font-semibold leading-tight">{t}</p>
                <p className="text-[12px] text-white/55">{d}</p>
              </div>
            </div>
          ))}
        </div>

        {/* links + badge + newsletter */}
        <div className="grid items-start gap-8 py-9 lg:grid-cols-[1fr_2fr_1.4fr]">
          <div className="flex items-center gap-4 lg:flex-col lg:items-start">
            <img src="/brand/one8-badge.webp" alt="one8 Seam XVIII OG leather badge" className="h-20 w-20 shrink-0 -rotate-6 drop-shadow-[0_18px_30px_rgba(0,0,0,0.5)] transition duration-500 hover:rotate-0 hover:scale-105" />
            <p className="max-w-xs text-sm leading-relaxed text-white/55">
              Crafted for the court, made for the street. Full-grain leather, natural gum and the signature infinity stitch.
            </p>
          </div>

          <nav className="grid grid-cols-2 gap-8 sm:grid-cols-3" aria-label="Footer">
            {COLUMNS.map(([title, links]) => (
              <div key={title}>
                <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-gum-light">{title}</p>
                <ul className="space-y-1.5">
                  {links.map((l) => (
                    <li key={l}>
                      <a href="#" className="group inline-flex items-center gap-1 text-[14px] text-white/75 transition hover:text-white">
                        {l}
                        <ArrowRight size={13} className="-translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div>
            <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-gum-light">Join the drop list</p>
            <p className="mb-4 text-sm text-white/55">New colourways and restocks first. No spam.</p>
            <form
              onSubmit={(e) => { e.preventDefault(); if (valid) setJoined(true) }}
              className="relative flex items-center overflow-hidden rounded-full border border-white/15 bg-transparent p-1.5"
            >
              <label htmlFor="footer-email" className="sr-only">Email address</label>
              <input
                id="footer-email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setJoined(false) }}
                placeholder="you@email.com"
                className="relative min-w-0 flex-1 bg-transparent px-4 text-[15px] text-white outline-none placeholder:text-white/35"
              />
              <button
                type="submit"
                disabled={!valid}
                className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gum text-ink transition hover:bg-gum-light disabled:opacity-40"
                aria-label="Subscribe"
              >
                {joined ? <Check size={18} /> : <ArrowRight size={18} />}
              </button>
            </form>
            {joined && <p className="mt-2 text-sm text-gum-light">You're on the list.</p>}

            <div className="mt-4 flex gap-2">
              {[[Instagram, 'Instagram'], [Twitter, 'X'], [Youtube, 'YouTube']].map(([Icon, label]) => (
                <a key={label} href="#" aria-label={label} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white/70 transition hover:border-gum hover:text-gum-light">
                  <Icon size={17} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-5 py-4 text-[13px] text-white/45 md:flex-row md:px-10">
          <img src="/brand/one8-wordmark.svg" alt="one8" className="h-6 w-auto brightness-0 invert" />
          <p>© 2026 one8 · All rights reserved</p>
          <div className="flex gap-5">
            <a href="#" className="hover:text-white">Privacy</a>
            <a href="#" className="hover:text-white">Terms</a>
            <a href="#" className="hover:text-white">Shipping</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
