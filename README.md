# one8 — Seam XVIII OG

3D product page for the Seam XVIII OG sneaker.

- Dot-matrix preloader that waits for the 3D model, intro film and fonts
- Full-screen intro film, then a scroll-driven 3D story of the shoe's features
- Colorway switcher, size picker and add-to-bag

**Stack:** React + Vite, Tailwind CSS, three.js, lucide-react

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Where things live

- `public/models/Seam_XVIII_OG.glb` — 3D model
- `public/intro/seam-intro.mp4` — intro film
- `src/data/features.js` — feature text and camera angles per scroll step
- `src/components/` — `ShoeViewer` (three.js), `Loader`, `IntroVideo`, `FeatureCard`, `BuyPanel`
