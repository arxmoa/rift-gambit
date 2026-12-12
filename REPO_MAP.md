# REPO_MAP

Compact index of files, responsibilities, and coupled files for coding and audit workflows.

| Path | Responsibility | Read Together When Changing |
|---|---|---|
| `index.html` | App shell: Title, Origin Roll, Battle Arena, Active Run screens | `src/ui/*`, `scripts/verify.mjs` |
| `manifest.webmanifest` | PWA metadata and vector icon declaration | `assets/icon.svg`, `sw.js` |
| `sw.js` | Offline cache lifecycle with timeout and normalized navigation fallback | `index.html`, `src/platform/pwa.js`, `scripts/verify.mjs` |
| `assets/icon.svg` | Single source of truth vector app icon (`128x128`) | `manifest.webmanifest`, `index.html` |
| `styles/tokens.css` | Low-glare tactical color palette, typography, spacing tokens | `styles/layout.css`, `styles/origin.css`, `styles/battle.css` |
| `styles/layout.css` | Mobile-first responsive shell, HUD, cards, `360px` guards | `index.html`, `src/ui/shell-view.js` |
| `styles/origin.css` | Origin Roll chassis tabs, trait/flaw cards, Neow pact cards | `index.html`, `src/ui/origin-view.js` |
| `styles/battle.css` | Battle HUD, AP pips, Canvas arena wrapper, result overlay | `index.html`, `src/ui/battle-view.js` |
| `src/main.js` | Entry wiring, Origin/Battle/Run screen routing, persistence | `src/core/*`, `src/battle/engine.js`, `src/ui/*` |
| `src/core/rng.js` | Pure deterministic Mulberry32 PRNG with isolated named streams | `tests/core.test.mjs`, `src/core/origin.js` |
| `src/core/run-state.js` | Canonical `RunState` v1 schema, FSM transitions, alignment & chronicle helpers | `src/core/origin.js`, `src/battle/resolver.js`, `tests/core.test.mjs` |
| `src/core/hooks.js` | Priority-ordered hook pipeline for quirks, relics, and curses | `src/data/origin-pool.js`, `src/battle/resolver.js`, `tests/core.test.mjs` |
| `src/core/origin.js` | Pure Origin Roll generator, luck-adjusted gambit odds, pact resolution | `src/data/chassis.js`, `src/data/origin-pool.js`, `tests/origin.test.mjs` |
| `src/data/chassis.js` | 3 playable chassis specs (Ronin, Volt, Aegis), variance bounds, starter decks | `src/core/origin.js`, `src/ui/origin-view.js` |
| `src/data/origin-pool.js` | Weighted quirks (10), flaws (6), and Neow-style starting pacts (6) | `src/core/origin.js`, `src/core/hooks.js` |
| `src/data/enemies.js` | Enemy archetypes (Stalker, Lancer, Bulwark), barrels, Sector 1 encounters | `src/battle/engine.js`, `src/battle/physics.js` |
| `src/battle/fx.js` | Pure battle FX state helpers (hitstop, shake, rings, particles, popups) | `src/battle/engine.js`, `src/battle/resolver.js`, `src/battle/renderer.js` |
| `src/battle/physics.js` | Pure kinetic slingshot simulation, wall bounce/slam, enemy chain collision | `src/battle/engine.js`, `src/battle/renderer.js`, `tests/battle.test.mjs` |
| `src/battle/resolver.js` | Combat damage/hook resolution, barrel blast, RunState post-battle sync | `src/battle/engine.js`, `src/core/hooks.js`, `src/core/run-state.js` |
| `src/battle/engine.js` | Turn-based battle FSM, AP economy, telegraphed enemy intents, enemy turn | `src/battle/physics.js`, `src/battle/resolver.js`, `tests/battle.test.mjs` |
| `src/battle/renderer.js` | HTML5 Canvas arena renderer: telegraphs, laser trajectory, units, FX | `src/battle/physics.js`, `src/ui/battle-view.js` |
| `src/platform/storage.js` | Safe `localStorage` persistence for run state and user prefs | `src/core/run-state.js`, `src/main.js` |
| `src/platform/pwa.js` | Service worker registration and URL `?seed=` query reader | `sw.js`, `src/main.js` |
| `src/ui/shell-view.js` | DOM rendering for Title and Active Run Dashboard | `index.html`, `src/main.js` |
| `src/ui/origin-view.js` | DOM rendering for Origin Roll chassis, traits, reroll, and pacts | `index.html`, `styles/origin.css`, `src/main.js` |
| `src/ui/battle-view.js` | Battle screen controller, pointer slingshot input, rAF loop | `index.html`, `styles/battle.css`, `src/battle/renderer.js` |
| `scripts/verify.mjs` | Static guard: JS syntax, 300-line budget, SW assets, DOM IDs | `index.html`, `sw.js`, `src/**` |
| `tests/core.test.mjs` | Node built-in test suite for RNG, RunState FSM, and hooks | `src/core/rng.js`, `src/core/run-state.js`, `src/core/hooks.js` |
| `tests/origin.test.mjs` | Node built-in test suite for Origin Roll, reroll, and Neow pacts | `src/core/origin.js`, `src/data/chassis.js`, `src/data/origin-pool.js` |
| `tests/battle.test.mjs` | Node built-in test suite for trajectory, ricochet, knockback, chain hits, turns | `src/battle/engine.js`, `src/battle/physics.js` |
