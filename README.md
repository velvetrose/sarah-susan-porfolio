# Sarah Susan Abraham — Portfolio

Vite + React + TypeScript, Tailwind v4, three.js via @react-three/fiber + drei, GSAP ScrollTrigger, Lenis.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/ (Vercel / Netlify ready)
```

## Where things live
- `src/content.ts` — all copy (from the 2026 resume). Edit text here.
- `src/three/stages.ts` — one composition per section (her position, facing, camera, and the clip played on arrival). Desktop and portrait sets.
- `src/three/Character.tsx` — model loading, clip cross-fades, walking between sections, Blink layer, cursor look-at on Neck/Head/Eye bones.
- `src/three/Scene.tsx` — canvas, lighting, contact shadow, adaptive pixel ratio / poster fallback.
- `src/lib/motion.ts` — Lenis, scroll reveals, outlined-type and blob parallax.

## Model
- Original: `assets-src/Girl_Glasses_Rigged_v5.glb` (3.36 MB, untouched).
- Web copy: `public/models/Girl_Glasses_Rigged_v5.glb` (635 KB, meshopt + quantised, single shared skin).
  Re-create with `npm run model`.

## Poster & OG image
Static fallback images are rendered from the real model. With the dev server running open `/?capture`;
it writes `public/poster.png`, `public/poster-mobile.png` and `public/og-image.png`.

## Testing switches
- `?3d=1` / `?3d=0` force the 3D scene or the static poster.

## Before launch
Replace the placeholder domain `https://velvetrose.github.io/sarah-susan-porfolio` in `index.html`, `public/sitemap.xml` and `public/robots.txt`.
