# Poster-Backed Editorial — Portfolio Design Spec

- **Owner:** LgrappaG (`Nor¹`)
- **Target:** `https://lgrappag.github.io/portfolio/`
- **Concept:** Human editorial portfolio for LgrappaG (`Game Developer & Systems Engineer`) anchored by the original burnt-copper-on-charcoal gothic knight risograph poster (`public/images/Background.jpg`) as a subtly softened full-screen backdrop (`blur(3px)` + charcoal radial vignette), translucent charcoal surfaces (`rgba(20, 17, 16, 0.82)`), upright `Instrument Serif` display headings paired with `Inter` body copy and `IBM Plex Mono` metadata, and the Canvas 2D `Universe` graph as the single genuine interactive feature.
- **Stack:** Vite 6 + React 19 + TypeScript (strict) + Tailwind CSS v4 + React Router (`basename="/portfolio"`).
- **Color System:**
  - Dark (default): `#141110` charcoal canvas, `#EDE5D8` warm bone text, `#E08A54` burnt copper accent.
  - Light (warm risograph paper): `#F3ECE2` paper canvas, `#1A1614` soot ink text, `#B8531E` burnt sienna accent.
- **Personal Assets:**
  - `public/images/Background.jpg`: fixed full-screen poster backdrop.
  - `public/images/project.jpg`: quiet square thumbnail in the Work footer.
  - `public/images/about.jpg`: framed cleanly on About page.
  - `public/images/contact.png`: unboxed transparent cutout on Contact page.
- **Data Strategy:** Build-time `scripts/sync-github.mjs` writes `src/data/repos.generated.json` with graceful fallback, merged with curated descriptions and pipelines in `src/data/projects.ts`.
