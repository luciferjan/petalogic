# PETALOGIC

**Where Mathematics Meets Nature.** — An exploration of computational botany, generative art and digital nature.

PETALOGIC is an interactive generative botanical art laboratory: a Creative Studio, a Gallery, an animated Lifecycle, a Poster Lab and an About page. Every flower is produced by original procedural algorithms; there are no photographs, no stock images and no AI image generation.

© 2026 Alankar Janawalekar. All Rights Reserved. *(The year shown in the app is computed with `new Date().getFullYear()` in one shared footer component.)*
PETALOGIC © Alankar Janawalekar. All Rights Reserved. This notice states ownership; it is not a trademark or copyright registration.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173/petalogic/
npm test           # 99 automated tests
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
npm run preview:png -- previews     # (optional) render PNG contact sheets in Node
```

Requires Node 20+.

## Deploy to GitHub Pages (free)

1. Create a repository named **petalogic** under your account and push this folder to the `main` branch.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main`. `.github/workflows/deploy.yml` runs the tests, builds and publishes to **https://luciferjan.github.io/petalogic/**.

`vite.config.ts` sets `base: '/petalogic/'` and the app uses a **hash router** (`/#/studio`), so deep links and browser refresh work under the repository sub-path with no server rewrites. If you rename the repository, change `base` in `vite.config.ts`.
Deployment has not been performed from this environment; verify the live URL after your first push.

## How it works

| Layer | Where | What it does |
|---|---|---|
| Geometry | `src/engines/geometry` | Vectors, Catmull–Rom, Bézier, rose curves, Vogel phyllotaxis, golden angle |
| Determinism | `src/engines/core` | `mulberry32` seeded RNG with forkable streams; seeded Perlin noise |
| Petal model | `src/engines/botanical/petal.ts` | A petal is a 3D centre-line (elevation e(s)), width profile, cup, ruffle, twist, tip notch/teeth |
| Representations | `represent.ts` | **A** filament bundles with terminal particles · **B** translucent fills + glowing veins · **C** X-ray outlines with chromatic aberration |
| Species | `src/algorithms/*` | Ten independent builders (cosmos, lily, rose, cherry, hydrangea, baby's breath, dahlia, orchid, poppy, abstract) |
| Animation | `render.ts`, `lifecycle.ts` | Bloom/wilt/fall transforms on real geometry; ten-stage lifecycle; wind sway; per-strand flutter |
| Particles | `src/engines/particles` | Noise flow, cluster attraction, shell/pointer repulsion, lifespans, trails |
| Rendering | `render.ts`, `FlowerCanvas.tsx` | p5.js owns the canvas and loop; geometry is batched into few `stroke()` calls; additive blending; down-sampled bloom pass |
| Exports | `src/exporters` | PNG, SVG, WebM (MediaRecorder), GIF (gifenc), JSON config, poster PNG |

A **seed + parameters** reproduces the identical flower. Parameters that change geometry rebuild the scene; lighting, wind, bloom and growth are applied at render time, so sliders stay fluid.

### Honest notes and limitations
- p5.js hosts the sketch (canvas, pixel density, `draw` loop); the botanical rendering itself is a custom Canvas 2D pipeline with a lightweight 3D projection. **Three.js and custom GLSL shaders were deliberately not used** — they would not have improved this look and would add weight. Bloom is a cheap multi-scale down-sample/up-sample pass rather than a shader.
- SVG export contains the vector geometry (filaments, veins, petals, tips). Bloom and particle glow are raster effects and are not part of the SVG.
- WebM export records in real time via `MediaRecorder` (Chrome, Edge, Firefox; Safari support varies). GIF is rendered offline and capped at 540 px.
- Rendering quality (Low / Balanced / High) scales strand counts, curve resolution, particle caps and pixel density. Mobile defaults to Low.
- Hydrangea and Dahlia in Collection A are the heaviest scenes; use Balanced on older devices.
- The reference images guided mood and composition only. No reference artwork is reproduced.

## Tests
`npm test` runs Vitest: geometry maths, seed reproducibility for every species, parameter validation, rendering of all 10 species × 3 collections, that every Studio control changes the output, particles, lifecycle progression (including projected geometry evolving), JSON/SVG/PNG exporters, the shared copyright year, every route, and the About page details and links.

## Third-party licences
| Package | Licence |
|---|---|
| react, react-dom, react-router-dom | MIT |
| p5 | LGPL-2.1 |
| lucide-react | ISC |
| gifenc | MIT |
| vite, @vitejs/plugin-react, vitest, typescript, tsx, jsdom, @testing-library/react | MIT / Apache-2.0 |
| canvas (dev only, Node previews/tests) | MIT |
| Fonts: Cormorant Garamond, Manrope, IBM Plex Mono (Google Fonts) | SIL Open Font License 1.1 |

Run `npx license-checker --summary` for the full resolved list. The fonts, libraries and icons remain the property of their respective authors; PETALOGIC claims ownership only of its own source code and generated artwork.
