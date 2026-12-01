import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, Check, ChevronDown, Heart, Menu, Search, ShoppingBag, Star, Truck, RotateCcw, ShieldCheck, User } from 'lucide-react'
import ShoeViewer from './components/ShoeViewer.jsx'
import FeatureCard from './components/FeatureCard.jsx'
import Callout from './components/Callout.jsx'
import BuyPanel from './components/BuyPanel.jsx'
import Loader from './components/Loader.jsx'
import IntroOverlay from './components/IntroOverlay.jsx'
import IntroVideo, { INTRO_VIDEO } from './components/IntroVideo.jsx'
import { preloadFile } from './lib/preload.js'

// true = play the Higgsfield intro film; false = the real-time 3D walk-in intro
const USE_VIDEO_INTRO = true
import { STEPS, COLORWAYS } from './data/features.js'

export default function App() {
  const progressRef = useRef(0)
  const scrollerRef = useRef(null)
  const cardRefs = useRef([])
  const calloutRef = useRef(null)
  const [active, setActive] = useState(0)
  const [loadPct, setLoadPct] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [colorway, setColorway] = useState(COLORWAYS[0])
  const [bag, setBag] = useState(0)
  const skipRef = useRef(false)
  // play intro only when starting at the top and motion is allowed
  const [introEnabled] = useState(
    () => window.scrollY < 10 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  // video intro (Higgsfield film) when enabled; the code-driven 3D intro is the alternative
  const useVideo = introEnabled && USE_VIDEO_INTRO
  const [videoDone, setVideoDone] = useState(!useVideo)
  const [introPhase, setIntroPhase] = useState(introEnabled && !useVideo ? 'pending' : 'done')
  const [loaderDone, setLoaderDone] = useState(false)
  const introDone = introPhase === 'done' && videoDone && loaderDone

  // ---- preload everything before the intro: 3D model, intro film, fonts ----
  const [videoPct, setVideoPct] = useState(useVideo ? 0 : 100)
  const [videoUrl, setVideoUrl] = useState(null)
  const [fontsReady, setFontsReady] = useState(false)
  const [videoBuffered, setVideoBuffered] = useState(!useVideo)
  useEffect(() => {
    let alive = true
    // request every weight the page uses so they download now, not on first paint
    const faces = ['500 1em "Bricolage Grotesque"', '700 1em "Bricolage Grotesque"', '800 1em "Bricolage Grotesque"',
      '400 1em Inter', '500 1em Inter', '600 1em Inter']
    if (document.fonts?.load) {
      Promise.allSettled(faces.map((f) => document.fonts.load(f)))
        .then(() => document.fonts.ready)
        .then(() => alive && setFontsReady(true))
    } else setFontsReady(true)
    return () => { alive = false }
  }, [])
  useEffect(() => {
    if (!useVideo) return undefined
    const ctrl = new AbortController()
    let url = null
    preloadFile(INTRO_VIDEO, (p) => setVideoPct(p * 100), ctrl.signal, 2_460_894)
      .then((u) => { url = u; setVideoUrl(u) })
      .catch(() => {})
    return () => {
      ctrl.abort()
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url)
    }
  }, [useVideo])
  // weight by file size: model ~12.3 MB, film ~2.5 MB
  const MODEL_MB = 12.3
  const FILM_MB = useVideo ? 2.5 : 0
  const totalPct = ((loadPct / 100) * MODEL_MB + (videoPct / 100) * FILM_MB) / (MODEL_MB + FILM_MB) * 100
  const allReady = loaded && fontsReady && (!useVideo || (!!videoUrl && videoBuffered))
  const loadItems = [
    { label: '3D model', pct: loadPct, done: loaded },
    ...(useVideo ? [{ label: 'Intro film', pct: videoPct, done: !!videoUrl && videoBuffered }] : []),
    { label: 'Typography', pct: fontsReady ? 100 : 0, done: fontsReady },
  ]
  // safety net: never trap the visitor on the loader if something hangs
  useEffect(() => {
    const t = setTimeout(() => { setLoaded(true); setFontsReady(true); setVideoUrl((u) => u ?? INTRO_VIDEO); setVideoBuffered(true) }, 30000)
    return () => clearTimeout(t)
  }, [])
  const onLoaderExit = useCallback(() => setLoaderDone(true), [])

  // lock scrolling while the intro plays
  useEffect(() => {
    document.documentElement.style.overflow = introDone ? '' : 'hidden'
    return () => { document.documentElement.style.overflow = '' }
  }, [introDone])

  useEffect(() => {
    const onScroll = () => {
      const el = scrollerRef.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      const p = Math.min(Math.max(-top / window.innerHeight, 0), STEPS.length - 1)
      progressRef.current = p
      setActive((prev) => (prev === Math.round(p) ? prev : Math.round(p)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const onAnchor = useCallback((x, y, vis, idx) => {
    calloutRef.current?.update(x, y, vis, cardRefs.current[idx], STEPS[idx]?.side)
  }, [])

  const goTo = (i) => {
    const el = scrollerRef.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY + i * window.innerHeight
    window.scrollTo({ top, behavior: 'smooth' })
  }

  const features = STEPS.map((s, i) => ({ ...s, i })).filter((s) => s.title)

  return (
    <div className="grain min-h-screen">
      {!loaderDone && <Loader pct={totalPct} ready={allReady} items={loadItems} onExit={onLoaderExit} />}
      {!videoDone && videoUrl && <IntroVideo src={videoUrl} ready={loaderDone} onBuffered={() => setVideoBuffered(true)} onDone={() => setVideoDone(true)} />}

      {/* NAV */}
      <header className="fixed inset-x-0 top-0 z-40">
        <div className="bg-ink py-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-leather">
          Free shipping on orders above ₹2,999 · Easy returns
        </div>
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 md:px-10">
          <a href="#" className="font-display text-2xl font-extrabold tracking-tight">
            one<span className="text-gum">8</span>
          </a>
          <ul className="hidden gap-8 text-sm font-semibold text-ink/80 md:flex">
            {['Featured', 'Women', 'Men', 'Kids'].map((l) => (
              <li key={l}>
                <a className="group inline-flex items-center gap-1 transition hover:text-ink" href="#">
                  {l} <ChevronDown size={14} className="transition group-hover:rotate-180" />
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-1">
            <button aria-label="Search for products" className="rounded-full p-2.5 transition hover:bg-ink/5"><Search size={20} /></button>
            <button aria-label="My account" className="hidden rounded-full p-2.5 transition hover:bg-ink/5 sm:block"><User size={20} /></button>
            <button aria-label="Wishlist" className="rounded-full p-2.5 transition hover:bg-ink/5"><Heart size={20} /></button>
            <button aria-label="Bag" className="relative rounded-full p-2.5 transition hover:bg-ink/5">
              <ShoppingBag size={20} />
              {bag > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-stitch text-[10px] font-bold text-white">{bag}</span>
              )}
            </button>
            <button aria-label="Menu" className="rounded-full p-2.5 transition hover:bg-ink/5 md:hidden"><Menu size={20} /></button>
          </div>
        </nav>
      </header>

      {/* SCROLL-DRIVEN 3D STORY */}
      <section ref={scrollerRef} className="relative" style={{ height: `${STEPS.length * 100}vh` }}>
        <div className="sticky top-0 h-screen overflow-hidden">
          {/* backdrop word */}
          <div
            className="pointer-events-none absolute inset-0 flex select-none items-center justify-center font-display text-[22vw] font-extrabold leading-none text-white/35 transition-opacity duration-700"
            style={{ opacity: active === 0 || active === STEPS.length - 1 ? 1 : 0.35 }}
          >
            SEAM
          </div>
          <ShoeViewer
            progressRef={progressRef}
            colorway={colorway}
            onAnchor={onAnchor}
            onProgress={setLoadPct}
            onLoaded={() => setLoaded(true)}
            introEnabled={introEnabled && !useVideo}
            onIntroPhase={setIntroPhase}
            skipRef={skipRef}
          />
          <IntroOverlay phase={introPhase} onSkip={() => { skipRef.current = true }} />
          <Callout ref={calloutRef} />

          {/* step rail */}
          <div className="absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 md:flex">
            {STEPS.map((s, i) => (
              <button
                key={s.id}
                onClick={() => goTo(i)}
                aria-label={`Go to ${s.title || s.id}`}
                className={`h-2.5 rounded-full transition-all duration-300 ${active === i ? 'w-8 bg-gum' : 'w-2.5 bg-ink/20 hover:bg-ink/40'}`}
              />
            ))}
          </div>
        </div>

        {/* overlay content, one screen per step */}
        <div className="absolute inset-0">
          {/* hero */}
          <div className="relative flex h-screen items-end px-5 pb-14 md:px-10">
            <div className={`max-w-xl transition-all duration-700 ${active === 0 && introDone ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-stitch/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-stitch">
                <span className="h-1.5 w-1.5 rounded-full bg-stitch" /> New drop · Seam Series
              </p>
              <h1 className="font-display text-5xl font-extrabold leading-[0.95] md:text-7xl">
                Seam XVIII <span className="text-gum">OG</span>
              </h1>
              <p className="mt-4 max-w-md text-ink/70">
                Full-grain white leather, natural gum cupsole and our signature infinity stitch. Scroll to explore every detail.
              </p>
              <button onClick={() => goTo(1)} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink">
                Explore the build <ArrowDown size={16} className="animate-bounce" />
              </button>
            </div>
          </div>

          {features.map((f) => (
            <div key={f.id} className="relative flex h-screen items-center px-5 md:pl-10 md:pr-16">
              <div className={`flex w-full ${f.side === 'right' ? 'md:justify-end' : 'md:justify-start'} justify-center`}>
                <FeatureCard
                  ref={(el) => { cardRefs.current[f.i] = el }}
                  feature={f}
                  index={features.indexOf(f) + 1}
                  total={features.length}
                  active={active === f.i}
                />
              </div>
            </div>
          ))}

          {/* buy */}
          <div className="relative flex h-screen items-center justify-center px-5 md:justify-end md:pl-10 md:pr-16">
            <BuyPanel
              active={active === STEPS.length - 1}
              colorway={colorway}
              setColorway={setColorway}
              onAdd={() => setBag((b) => b + 1)}
            />
          </div>
        </div>
      </section>

      {/* PERKS + FOOTER */}
      <section className="relative z-10 bg-ink text-leather">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 md:grid-cols-4 md:px-10">
          {[
            [Truck, 'Free shipping', 'On all orders over ₹2,999'],
            [RotateCcw, '30-day returns', 'Unworn, no questions asked'],
            [ShieldCheck, '1-year warranty', 'On stitching & sole bond'],
            [Star, '4.8 / 5 rating', 'From 2,140 verified buyers'],
          ].map(([Icon, t, d]) => (
            <div key={t} className="flex gap-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gum/20 text-gum-light"><Icon size={20} /></div>
              <div>
                <p className="font-semibold">{t}</p>
                <p className="text-sm text-leather/60">{d}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-leather/10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-sm text-leather/50 md:flex-row md:px-10">
            <p className="font-display text-lg font-extrabold text-leather">one<span className="text-gum">8</span></p>
            <p className="flex items-center gap-1.5"><Check size={14} /> Crafted for the court, made for the street.</p>
            <p>© 2026 one8</p>
          </div>
        </div>
      </section>
    </div>
  )
}
