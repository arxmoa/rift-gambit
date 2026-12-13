# REPO_MAP

Compact index of files, responsibilities, and coupled files for coding and audit workflows.

| Path | Responsibility | Read Together When Changing |
|---|---|---|
| `index.html` | App shell: Title, Origin Roll, Branching Map, Node/Reward/Shop/Event, Battle | `src/ui/*`, `scripts/verify.mjs` |
| `manifest.webmanifest` | PWA metadata and vector icon declaration | `assets/icon.svg`, `sw.js` |
| `sw.js` | Offline cache lifecycle with timeout and normalized navigation fallback | `index.html`, `src/platform/pwa.js`, `scripts/verify.mjs` |
| `assets/icon.svg` | Single source of truth vector app icon (`128x128`) | `manifest.webmanifest`, `index.html` |
| `styles/*.css` | `tokens`, `layout`, `origin`, `battle`, `map` stylesheets (all <=300 lines) | `index.html`, `src/ui/*` |
| `src/main.js` | Entry wiring, full RunState screen routing, persistence | `src/core/*`, `src/battle/engine.js`, `src/ui/*` |
| `src/core/rng.js` | Pure deterministic Mulberry32 PRNG with isolated named streams | `tests/core.test.mjs`, `src/core/*` |
| `src/core/run-state.js` | Canonical `RunState` v1 schema, FSM transitions, alignment & chronicle | `src/core/*` |
| `src/core/hooks.js` | Priority-ordered hook pipeline for quirks, relics, and curses | `src/core/hook-sources.js`, `tests/core.test.mjs` |
| `src/core/hook-sources.js` | Shared collector merging pilot quirks, flaw, relics, and curses | `src/battle/engine.js`, `src/core/gambit.js`, `src/core/map-gen.js` |
| `src/core/origin.js` | Pure Origin Roll generator, luck-adjusted gambit odds, pact resolution | `src/data/chassis.js`, `src/data/origin-pool.js`, `tests/origin.test.mjs` |
| `src/core/map-gen.js` | Deterministic 7-row sector map generator & `ON_NODE_ENTER` hook dispatch | `src/core/run-state.js`, `src/ui/map-view.js`, `tests/map-loop.test.mjs` |
| `src/core/rewards.js` | Battle reward 3-card draft, skip, rest (heal/reinforce/purge) | `src/core/map-gen.js`, `src/data/cards.js`, `src/ui/node-view.js` |
| `src/core/gambit.js` | 3-tier probability event resolver, story flag triggers, ambush battle | `src/core/story.js`, `src/data/events.js`, `tests/gambit-shop.test.mjs` |
| `src/core/shop.js` | Black market shop inventory & purchases (cards, relics, upgrades, purge) | `src/data/relics.js`, `src/data/curses.js`, `tests/gambit-shop.test.mjs` |
| `src/core/story.js` | 3-axis Chronicle evaluator, story flag scheduler, 5-ending resolver | `src/data/story-chains.js`, `src/data/endings.js`, `tests/story-chains.test.mjs` |
| `src/core/boss-mutation.js` | Alignment & story-flag boss mutation resolver | `src/battle/engine.js`, `src/ui/map-view.js`, `tests/sector-endings.test.mjs` |
| `src/data/chassis.js` | 3 playable chassis specs (Ronin, Volt, Aegis), variance bounds, starter decks | `src/core/origin.js`, `src/data/cards.js` |
| `src/data/origin-pool.js` | Weighted quirks (10), flaws (6), and Neow-style starting pacts (6) | `src/core/origin.js`, `src/core/hook-sources.js` |
| `src/data/enemies.js` | 12 enemy archetypes, 3 sector bosses, 3 hazard gimmick specs | `src/data/encounters.js`, `src/battle/*`, `tests/sector-endings.test.mjs` |
| `src/data/encounters.js` | 3 sector themes, 9 normal / 3 elite / 3 boss encounters | `src/data/enemies.js`, `src/battle/engine.js` |
| `src/data/endings.js` | 5 victory multi-endings (`END-01`~`END-05`) & defeat epilogue | `src/core/story.js`, `src/ui/node-view.js`, `tests/sector-endings.test.mjs` |
| `src/data/relics.js` | 15 hook-driven relics across battle, gambit, and map triggers | `src/core/hook-sources.js`, `src/core/shop.js`, `tests/gambit-shop.test.mjs` |
| `src/data/curses.js` | 8 hook-driven curses with purge costs and penalty hooks | `src/core/hook-sources.js`, `src/core/shop.js`, `tests/gambit-shop.test.mjs` |
| `src/data/events*.js` | 15 standalone `?` events split into `events-a.js`, `events-b.js`, `events.js` | `src/core/gambit.js`, `tests/gambit-shop.test.mjs` |
| `src/data/story-chains*.js` | 10 branching story chains (30 prelude/sequel events) + Korean flag labels | `src/core/story.js`, `tests/story-chains.test.mjs` |
| `src/data/cards.js` | 18 declarative cards (8 starter, 7 tactical, 3 signature) + reward pool | `src/battle/deck.js`, `src/battle/card-actions.js`, `src/core/rewards.js` |
| `src/battle/*` | Battle engine, deck, Perfect timing, hazards/physics, intents, FX/renderer | `src/ui/battle-view.js`, `tests/battle.test.mjs`, `tests/sector-endings.test.mjs` |
| `src/platform/*` | `localStorage` persistence & PWA service worker registration | `src/main.js`, `sw.js` |
| `src/ui/*` | DOM views: `shell`, `origin`, `map`, `node`, `event-shop`, `battle` | `index.html`, `src/main.js` |
| `scripts/verify.mjs` | Static guard: JS syntax, 300-line budget, SW assets, DOM IDs | `index.html`, `sw.js`, `src/**` |
| `tests/*.test.mjs` | Node suites (`core`, `origin`, `battle`, `deck-timing`, `map-loop`, `gambit-shop`, `story-chains`, `sector-endings`) | `src/core/*`, `src/battle/*`, `src/data/*` |
