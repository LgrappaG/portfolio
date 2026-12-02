# Engine Workbench — Portfolio Rewrite Design Spec

- **Owner:** LgrappaG (`Nor¹`)
- **Target:** `https://lgrappag.github.io/portfolio/`
- **Concept:** Engine Workbench ("Scene & Inspector") — fixed navigation rail on desktop (`240px`), hairline-divided project index + archive table, live sticky Inspector with SVG architecture pipeline schematics, and an upgraded collision-free Canvas 2D Universe graph.
- **Stack:** Vite 6 + React 19 + TypeScript (strict) + Tailwind CSS v4 + React Router (`basename="/portfolio"`).
- **Color System:** Cool technical white (`#F4F5F7`) / deep graphite (`#0E1014`) with 4 functional discipline inks:
  - Systems (`systems`): vermilion (`#C83E1D` light / `#F06443` dark)
  - 3D & Unity (`graphics`): cobalt (`#1D5BD6` light / `#5A96FF` dark)
  - Local AI (`ai`): emerald-teal (`#0D7A5F` light / `#2EC49D` dark)
  - Web Tools (`web`): ochre-gold (`#9A6305` light / `#E5A93B` dark)
- **Data Strategy:** Build-time `scripts/sync-github.mjs` writes `src/data/repos.generated.json` with graceful fallback, merged with curated descriptions and pipelines in `src/data/projects.ts`.
- **Personal Assets:** `public/images/about.jpg` and `public/images/contact.png` preserved and framed cleanly in `1px` hairline containers.
