# REPO_MAP

Compact index of files, responsibilities, and coupled files for coding and audit workflows.

| Path | Responsibility | Read Together When Changing |
|---|---|---|
| `index.html` | App shell, stylesheet imports, `<script type="module" src="./src/main.js">` | `src/ui/shell-view.js`, `src/main.js`, `scripts/verify.mjs` |
| `manifest.webmanifest` | PWA metadata and vector icon declaration | `assets/icon.svg`, `sw.js` |
| `sw.js` | Offline cache lifecycle with timeout and normalized navigation fallback | `index.html`, `src/platform/pwa.js`, `scripts/verify.mjs` |
| `assets/icon.svg` | Single source of truth vector app icon (`128x128`) | `manifest.webmanifest`, `index.html` |
| `styles/tokens.css` | Low-glare tactical color palette, typography, spacing tokens | `styles/layout.css` |
| `styles/layout.css` | Mobile-first responsive shell, HUD, cards, `360px` guards | `index.html`, `src/ui/shell-view.js` |
| `src/main.js` | Entry wiring, URL seed bootstrap, persistence, shell event handlers | `src/core/run-state.js`, `src/ui/shell-view.js`, `src/platform/storage.js` |
| `src/core/rng.js` | Pure deterministic Mulberry32 PRNG with isolated named streams | `tests/core.test.mjs`, `src/core/run-state.js` |
| `src/core/run-state.js` | Canonical `RunState` v1 schema, FSM transitions, alignment & chronicle helpers | `src/core/rng.js`, `src/platform/storage.js`, `tests/core.test.mjs` |
| `src/core/hooks.js` | Priority-ordered hook pipeline for quirks, relics, and curses | `tests/core.test.mjs` |
| `src/platform/storage.js` | Safe `localStorage` persistence with schema validation | `src/core/run-state.js`, `src/main.js` |
| `src/platform/pwa.js` | Service worker registration and URL `?seed=` query reader | `sw.js`, `src/main.js` |
| `src/ui/shell-view.js` | DOM rendering for Title and SL-01 Run State Dashboard | `index.html`, `src/main.js` |
| `scripts/verify.mjs` | Static guard: JS syntax, 300-line budget, SW assets, DOM IDs | `index.html`, `sw.js`, `src/**` |
| `tests/core.test.mjs` | Node built-in test suite (`node:test`) for `src/core/*` | `src/core/rng.js`, `src/core/run-state.js`, `src/core/hooks.js` |
| `.github/workflows/ci.yml` | Push/PR validation workflow (`verify.mjs` + `node --test`) | `scripts/verify.mjs`, `tests/core.test.mjs` |
