import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, Check, ChevronDown, Heart, Menu, Search, ShoppingBag, Star, Truck, RotateCcw, ShieldCheck, User } from 'lucide-react'
import ShoeViewer from './components/ShoeViewer.jsx'
import FeatureCard from './components/FeatureCard.jsx'
import Callout from './components/Callout.jsx'
import BuyPanel from './components/BuyPanel.jsx'
import Loader from './components/Loader.jsx'
import IntroOverlay from './components/IntroOverlay.jsx'
import Footer from './components/Footer.jsx'
import StepRail from './components/StepRail.jsx'
import { GlassFilter, Reflection, useGlassReflection } from './components/Glass.jsx'
import IntroVideo, { INTRO_VIDEO } from './components/IntroVideo.jsx'
import { preloadFile } from './lib/preload.js'
import { applyScrollFx } from './lib/scrollFx.js'

// true = play the Higgsfield intro film; false = the real-time 3D walk-in intro
const USE_VIDEO_INTRO = true
import { STEPS, COLORWAYS } from './data/features.js'

export default function App() {
  const progressRef = useRef(0)
  const scrollerRef = useRef(null)
  const cardRefs = useRef([])
  const calloutRef = useRef(null)
  const stageBgRef = useRef(null)
  const wordRef = useRef(null)
  const barRef = useRef(null)
  const heroRef = useRef(null)
  useGlassReflection()
  const tourRef = useRef(null)
  const heroLogoRef = useRef(null)
  const [active, setActive] = useState(0)
  const [loadPct, setLoadPct] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [colorway, setColorway] = useState(COLORWAYS[0])
  const [bag, setBag] = useState(0)
  const [scrolled, setScrolled] = useState(false)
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
    const faces = ['300 1em Outfit', '400 1em Outfit', '500 1em Outfit', '600 1em Outfit', '700 1em Outfit', '800 1em Outfit',
      '500 1em "Reddit Mono"', '700 1em "Reddit Mono"']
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
      setScrolled((s) => (s === window.scrollY > 40 ? s : window.scrollY > 40))
      applyScrollFx(p, { bg: stageBgRef.current, word: wordRef.current, bar: barRef.current, hero: heroRef.current, tour: tourRef.current, heroLogo: heroLogoRef.current })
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
      <GlassFilter />
      {!loaderDone && <Loader pct={totalPct} ready={allReady} items={loadItems} onExit={onLoaderExit} />}
      {!videoDone && videoUrl && <IntroVideo src={videoUrl} ready={loaderDone} onBuffered={() => setVideoBuffered(true)} onDone={() => setVideoDone(true)} />}

      {/* NAV — one8.com layout: menu left, logo centre, search + icons right */}
      <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 `}>
        <div className="bg-ink py-1.5 text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white">
          Free shipping on orders above ₹2,999 · Easy returns
        </div>
        <nav className="glass-pill-light relative mx-3 mt-2 grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center rounded-2xl px-5 py-2.5 md:mx-auto md:mt-3 md:px-8 xl:mx-auto">
          <Reflection radius="1rem" />
          <ul className="hidden gap-7 text-[14px] text-ink md:flex">
            {['Featured', 'Women', 'Men', 'Kids'].map((l) => (
              <li key={l}>
                <a className="group relative inline-flex items-center gap-1 py-1" href="#">
                  {l}
                  <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-ink transition-transform duration-300 group-hover:scale-x-100" />
                </a>
              </li>
            ))}
          </ul>
          <button aria-label="Menu" className="justify-self-start rounded-full p-2 md:hidden"><Menu size={22} /></button>

          <a href="#" aria-label="one8 home" className="flex flex-col items-center leading-none">
            <img src="/brand/one8-3d.webp" alt="one8" className="h-11 w-auto drop-shadow-[0_2px_3px_rgba(30,27,23,0.25)]" draggable="false" />
          </a>

          <div className="flex items-center justify-end gap-1 md:gap-2">
            <label className="relative hidden h-10 w-64 items-center gap-2 overflow-hidden rounded-xl border border-white/70 bg-white/45 px-3 text-[14px] shadow-[inset_0_1px_2px_rgba(30,27,23,0.08)] backdrop-blur lg:flex">
              <Search size={18} />
              <input type="search" placeholder="Search for Sneaker" className="w-full bg-transparent outline-none placeholder:text-ink" />
            </label>
            <button aria-label="Search" className="rounded-full p-2 lg:hidden"><Search size={21} /></button>
            <button aria-label="Wishlist" className="rounded-full p-2 transition hover:scale-110"><Heart size={22} strokeWidth={1.6} /></button>
            <button aria-label="My account" className="hidden rounded-full p-2 transition hover:scale-110 sm:block"><User size={22} strokeWidth={1.6} /></button>
            <button aria-label="Bag" className="relative rounded-full p-2 transition hover:scale-110">
              <ShoppingBag size={22} strokeWidth={1.6} />
              {bag > 0 && (
                <span className="absolute right-0 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 font-mono text-[10px] font-bold text-white">{bag}</span>
              )}
            </button>
          </div>
        </nav>
      </header>

      {/* SCROLL-DRIVEN 3D STORY */}
      <section ref={scrollerRef} className="relative" style={{ height: `${STEPS.length * 100}vh` }}>
        <div ref={stageBgRef} className="sticky top-0 h-screen overflow-hidden" style={{ background: 'radial-gradient(120% 95% at 50% 42%, #fff 0%, #fff 22%, #E9E7E3 100%)' }}>
          {/* scroll progress line under the header */}
          <div className="absolute inset-x-0 top-0 z-30 h-[2px] bg-ink/5">
            <div ref={barRef} className="h-full origin-left bg-ink" style={{ transform: 'scaleX(0)' }} />
          </div>
          {/* hero brand logo (Higgsfield 3D leather wordmark) */}
          <div ref={heroLogoRef} className="pointer-events-none absolute inset-x-0 top-[22%] flex justify-center will-change-transform">
            <img src="/brand/one8-3d.webp" alt="" className="w-[min(70vw,1000px)] select-none opacity-[0.22]" draggable="false" />
          </div>
          {/* backdrop word: changes per feature and drifts with scroll */}
          <div className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden pb-[12vh]">
            <span
              ref={wordRef}
              className="whitespace-nowrap font-display text-[26vw] font-bold leading-none tracking-[-0.04em] will-change-transform"
              style={{ backgroundImage: 'linear-gradient(180deg, rgba(30,27,23,0.17) 0%, rgba(30,27,23,0.07) 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}
            >
              SEAM
            </span>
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
            paused={!loaderDone || !videoDone}
          />
          <IntroOverlay phase={introPhase} onSkip={() => { skipRef.current = true }} />
          <Callout ref={calloutRef} />

          {/* 360° tour caption */}
          <div
            ref={tourRef}
            className="pointer-events-none absolute bottom-10 left-1/2 z-20 flex items-end gap-4 text-left"
            style={{ opacity: 0, transform: 'translate3d(-50%,0,0)' }}
          >
            <span data-n className="font-display text-6xl font-bold leading-none text-ink/15" />
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-stitch">360° view</p>
              <p data-t className="font-display text-3xl font-bold leading-tight text-ink" />
              <p data-d className="text-[14px] text-[#6B6B6B]" />
            </div>
          </div>

          {/* side navigation: little shoe walks down the track */}
          <StepRail steps={STEPS} onGo={goTo} progressRef={progressRef} />
        </div>

        {/* overlay content, one screen per step */}
        <div className="absolute inset-0">
          {/* hero */}
          {/* hero: top area = 3D shoe only (stage behind); bottom strip = all text + button */}
          <div ref={heroRef} className="relative flex h-screen cursor-grab select-none flex-col justify-end px-5 pb-6 will-change-transform active:cursor-grabbing md:px-10 md:pb-8" title="Drag to rotate">
            <div className={`mx-auto w-full max-w-[1440px] pt-5 transition-all duration-700 ${active === 0 && introDone ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
              <div className="grid items-center gap-5 text-center md:grid-cols-[1.3fr_auto_1fr] md:text-left">
                {/* left: label + title */}
                <div>
                                    <h1 className="font-display text-5xl font-bold leading-[0.95] tracking-tight text-ink lg:text-6xl">
                    Seam XVIII <span className="bg-gradient-to-b from-gum-light to-gum-dark bg-clip-text text-transparent">OG</span>
                  </h1>
                </div>

                {/* centre: button */}
                <button
                  onClick={() => goTo(1)}
                  className="glass-pill-light group relative mx-auto inline-flex select-none items-center gap-2 overflow-hidden rounded-full px-7 py-3.5 font-mono text-[12px] font-bold uppercase tracking-wider text-ink transition-shadow duration-300 hover:shadow-[0_18px_36px_-12px_rgba(30,27,23,0.4)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
                >
                  <Reflection /><span className="relative">Explore the build</span> <ArrowDown size={15} className="arrow-nudge relative" />
                </button>

                {/* right: description + price */}
                <div className="md:justify-self-end md:text-right">
                  <p className="mx-auto max-w-sm text-[14px] leading-relaxed text-[#6B6B6B] md:mr-0">
                    Full-grain white leather, natural <span className="font-semibold text-gum-dark">gum cupsole</span> and our signature{' '}
                    <span className="font-semibold text-stitch">infinity stitch</span>.
                  </p>
                  <p className="mt-2 flex items-baseline justify-center gap-3 md:justify-end">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#8A8A8A]">Men's Lifestyle</span>
                    <span className="font-display text-3xl font-bold text-ink">₹6,999</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* one empty screen per 360° tour step (the 3D stage does the work) */}
          {STEPS.filter((s) => s.tour).map((s) => (
            <div key={s.id} className="h-screen" aria-hidden="true" />
          ))}

          {features.map((f) => (
            <div key={f.id} className="relative flex h-screen items-center px-5 md:pl-10 md:pr-28">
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
          <div className="relative flex h-screen items-center justify-center px-5 md:justify-end md:pl-10 md:pr-28">
            <BuyPanel
              active={active === STEPS.length - 1}
              colorway={colorway}
              setColorway={setColorway}
              onAdd={() => setBag((b) => b + 1)}
            />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
