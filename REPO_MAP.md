# REPO_MAP

Compact index of files, responsibilities, and coupled files for coding and audit workflows.

| Path | Responsibility | Read Together When Changing |
|---|---|---|
| `index.html` | App shell: Title, Origin Roll, Branching Map, Node/Reward, Battle screens | `src/ui/*`, `scripts/verify.mjs` |
| `manifest.webmanifest` | PWA metadata and vector icon declaration | `assets/icon.svg`, `sw.js` |
| `sw.js` | Offline cache lifecycle with timeout and normalized navigation fallback | `index.html`, `src/platform/pwa.js`, `scripts/verify.mjs` |
| `assets/icon.svg` | Single source of truth vector app icon (`128x128`) | `manifest.webmanifest`, `index.html` |
| `styles/tokens.css` | Low-glare tactical color palette, typography, spacing tokens | `styles/layout.css`, `styles/origin.css`, `styles/battle.css`, `styles/map.css` |
| `styles/layout.css` | Mobile-first responsive shell, HUD, cards, `360px` guards | `index.html`, `src/ui/shell-view.js` |
| `styles/origin.css` | Origin Roll chassis tabs, trait/flaw cards, Neow pact cards | `index.html`, `src/ui/origin-view.js` |
| `styles/battle.css` | Battle HUD, AP pips, Canvas arena wrapper, hand cards, result overlay | `index.html`, `src/ui/battle-view.js` |
| `styles/map.css` | SVG branching map graph, node states, reward/rest/shop/outcome panels | `index.html`, `src/ui/map-view.js`, `src/ui/node-view.js` |
| `src/main.js` | Entry wiring, full RunState screen routing, persistence | `src/core/*`, `src/battle/engine.js`, `src/ui/*` |
| `src/core/rng.js` | Pure deterministic Mulberry32 PRNG with isolated named streams | `tests/core.test.mjs`, `src/core/*` |
| `src/core/run-state.js` | Canonical `RunState` v1 schema, FSM transitions, alignment & chronicle | `src/core/origin.js`, `src/core/map-gen.js`, `src/core/rewards.js` |
| `src/core/hooks.js` | Priority-ordered hook pipeline for quirks, relics, and curses | `src/data/origin-pool.js`, `src/battle/resolver.js`, `tests/core.test.mjs` |
| `src/core/origin.js` | Pure Origin Roll generator, luck-adjusted gambit odds, pact resolution | `src/data/chassis.js`, `src/data/origin-pool.js`, `tests/origin.test.mjs` |
| `src/core/map-gen.js` | Deterministic 7-row multi-path sector map generator & node selector | `src/core/run-state.js`, `src/ui/map-view.js`, `tests/map-loop.test.mjs` |
| `src/core/rewards.js` | Battle reward 3-card draft, skip, rest (heal/reinforce/purge), shop/event | `src/core/map-gen.js`, `src/data/cards.js`, `src/ui/node-view.js`, `tests/map-loop.test.mjs` |
| `src/data/chassis.js` | 3 playable chassis specs (Ronin, Volt, Aegis), variance bounds, starter decks | `src/core/origin.js`, `src/data/cards.js`, `src/ui/origin-view.js` |
| `src/data/origin-pool.js` | Weighted quirks (10), flaws (6), and Neow-style starting pacts (6) | `src/core/origin.js`, `src/core/hooks.js` |
| `src/data/enemies.js` | Enemy archetypes (Stalker, Lancer, Bulwark, Reaver, Warden) & encounters | `src/battle/engine.js`, `src/battle/enemy-turn.js` |
| `src/data/cards.js` | 18 declarative cards (8 starter, 7 tactical, 3 signature) + reward pool | `src/battle/deck.js`, `src/battle/card-actions.js`, `src/core/rewards.js` |
| `src/battle/deck.js` | Pure deck cycle: draw, reshuffle discard, hand limit, exhaust | `src/battle/engine.js`, `tests/deck-timing.test.mjs` |
| `src/battle/timing.js` | Pure optional one-tap `Perfect Trigger` prompt & sweet-spot evaluator | `src/battle/engine.js`, `src/battle/fx-renderer.js`, `tests/deck-timing.test.mjs` |
| `src/battle/card-actions.js` | Declarative card interpreter (instant, aim-shot, strike Perfect bonuses) | `src/data/cards.js`, `src/battle/engine.js`, `src/battle/resolver.js` |
| `src/battle/enemy-turn.js` | Telegraphed enemy intent planner & enemy turn resolution (+Just Guard) | `src/battle/engine.js`, `src/data/enemies.js` |
| `src/battle/fx.js` | Pure battle FX state helpers (hitstop, shake, rings, particles, popups) | `src/battle/engine.js`, `src/battle/resolver.js`, `src/battle/fx-renderer.js` |
| `src/battle/fx-renderer.js` | Canvas renderer for battle FX and contracting Perfect Trigger timing ring | `src/battle/renderer.js`, `src/battle/timing.js` |
| `src/battle/physics.js` | Pure kinetic slingshot simulation, wall bounce/slam, enemy chain collision | `src/battle/engine.js`, `src/battle/renderer.js`, `tests/battle.test.mjs` |
| `src/battle/resolver.js` | Combat damage/hook resolution, dash card modifiers, post-battle sync | `src/battle/engine.js`, `src/core/hooks.js`, `src/core/run-state.js` |
| `src/battle/engine.js` | Turn-based battle FSM, deck/card selection, slingshot & timing coordination | `src/battle/*`, `tests/battle.test.mjs`, `tests/deck-timing.test.mjs` |
| `src/battle/renderer.js` | HTML5 Canvas arena renderer: telegraphs, slingshot/aim-shot preview, units | `src/battle/fx-renderer.js`, `src/ui/battle-view.js` |
| `src/platform/storage.js` | Safe `localStorage` persistence for run state and user prefs | `src/core/run-state.js`, `src/main.js` |
| `src/platform/pwa.js` | Service worker registration and URL `?seed=` query reader | `sw.js`, `src/main.js` |
| `src/ui/shell-view.js` | DOM rendering for Title screen and PWA update banner | `index.html`, `src/main.js` |
| `src/ui/origin-view.js` | DOM rendering for Origin Roll chassis, traits, reroll, and pacts | `index.html`, `styles/origin.css`, `src/main.js` |
| `src/ui/map-view.js` | SVG branching map view, node states, vitals HUD, chronicle strip | `index.html`, `styles/map.css`, `src/core/map-gen.js` |
| `src/ui/node-view.js` | DOM rendering for Reward, Rest, Shop, Event, Victory/Defeat panels | `index.html`, `styles/map.css`, `src/core/rewards.js` |
| `src/ui/battle-view.js` | Battle screen controller, hand UI, timing tap/Spacebar, rAF loop | `index.html`, `styles/battle.css`, `src/battle/renderer.js` |
| `scripts/verify.mjs` | Static guard: JS syntax, 300-line budget, SW assets, DOM IDs | `index.html`, `sw.js`, `src/**` |
| `tests/*.test.mjs` | Node built-in test suites (`core`, `origin`, `battle`, `deck-timing`, `map-loop`) | `src/core/*`, `src/battle/*`, `src/data/*` |
