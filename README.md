# LgrappaG — Portfolio

Personal portfolio for **LgrappaG (`Nor¹`)** — Game Developer & Systems Engineer.

- **Live:** https://lgrappag.github.io/portfolio/
- **GitHub:** https://github.com/LgrappaG

## Stack

- **App:** React 19, TypeScript, React Router 7 (`basename="/portfolio"`)
- **Build & Styling:** Vite 6, Tailwind CSS v4
- **Universe Graph:** Custom Canvas 2D force-directed physics & label collision avoidance (`src/lib/universe/`)
- **Data Sync:** Build-time GitHub API snapshot (`scripts/sync-github.mjs`) merged with curated entries in `src/data/projects.ts`
- **Hosting:** Static bundle deployed to GitHub Pages via `.github/workflows/deploy-pages.yml`

## Repository Layout

```text
portfolio/
├── .github/workflows/deploy-pages.yml   # Build, test, and GitHub Pages deploy
├── public/images/                       # Background poster & personal images
├── scripts/
│   ├── sync-github.mjs                  # Fetches public repos to repos.generated.json
│   ├── run-tests.mjs                    # Node test runner with @/ alias loader
│   └── postbuild.mjs                    # Emits dist/404.html & dist/.nojekyll
├── src/
│   ├── components/                      # Layout shell & project detail view
│   ├── data/                            # Curated project data + generated JSON snapshot
│   ├── lib/                             # Theme state & Universe graph/physics
│   ├── pages/                           # Work, Universe, About, Contact
│   └── styles/index.css                 # Palette tokens & typography
└── tests/universe.test.ts               # Graph & physics unit tests
```

## Development

Requires Node.js 20+.

```bash
npm install
npm run sync-github   # Optional: refresh src/data/repos.generated.json from GitHub API
npm run dev           # Start Vite dev server
```

### Checks & Build

```bash
npm run type-check    # tsc --noEmit
npm test              # Run Universe graph & physics tests
npm run build         # Type-check, build to dist/, and add SPA 404 fallback
npm run preview       # Preview production bundle on http://localhost:4173/portfolio/
```

## Deployment

Pushing to `main` triggers `.github/workflows/deploy-pages.yml`, which refreshes the GitHub snapshot using `GITHUB_TOKEN`, runs `type-check` and `test`, builds `dist/`, and publishes to GitHub Pages.
