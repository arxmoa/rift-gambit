# REPO_MAP

Compact index of files, responsibilities, and coupled files for coding and audit workflows.

| Path | Responsibility | Read Together When Changing |
|---|---|---|
| `index.html` | App shell: Title (+Ascension/Audio/Share), Codex, Origin, Map, Node, Battle | `src/ui/*`, `scripts/verify.mjs` |
| `manifest.webmanifest` | PWA metadata and vector icon declaration | `assets/icon.svg`, `sw.js` |
| `sw.js` | Offline cache lifecycle with timeout and normalized navigation fallback | `index.html`, `src/platform/pwa.js`, `scripts/verify.mjs` |
| `assets/icon.svg` | Single source of truth vector app icon (`128x128`) | `manifest.webmanifest`, `index.html` |
| `styles/*.css` | `tokens`, `layout`, `origin`, `battle`, `map`, `codex` stylesheets (all <=300 lines) | `index.html`, `src/ui/*` |
| `src/main.js` | Entry wiring, Codex/Origin/Map/Node/Battle routing, audio & share hooks | `src/core/*`, `src/platform/*`, `src/ui/*` |
| `src/core/rng.js` | Pure deterministic Mulberry32 PRNG with isolated named streams | `tests/core.test.mjs`, `src/core/*` |
| `src/core/run-state.js` | Canonical `RunState` v1 schema, FSM transitions, Ascension & Endless fields | `src/core/*` |
| `src/core/hooks.js` | Priority-ordered hook pipeline for quirks, relics, and curses | `src/core/hook-sources.js`, `tests/core.test.mjs` |
| `src/core/hook-sources.js` | Shared collector merging pilot quirks, flaw, relics, and curses | `src/battle/setup.js`, `src/core/gambit.js`, `src/core/map-gen.js` |
| `src/core/endgame.js` | Ascension A0~A5 cumulative profiles, Endless Abyss scaling & entry | `src/core/origin.js`, `src/core/rewards.js`, `tests/endgame-pack.test.mjs` |
| `src/core/codex.js` | Pure Codex discovery/unlock tracker, progress stats, and 5 milestones | `src/platform/storage.js`, `src/ui/codex-view.js`, `tests/codex-share.test.mjs` |
| `src/core/origin.js` | Pure Origin Roll generator, Ascension start penalties/curse, Neow pacts | `src/core/endgame.js`, `src/data/chassis.js`, `tests/origin.test.mjs` |
| `src/core/map-gen.js` | Deterministic 7-row sector map generator & `ON_NODE_ENTER` hook dispatch | `src/core/run-state.js`, `src/ui/map-view.js`, `tests/map-loop.test.mjs` |
| `src/core/rewards.js` | Battle reward 3-card draft, rest (Ascension-scaled), Endless boss loop | `src/core/endgame.js`, `src/data/cards.js`, `src/ui/node-view.js` |
| `src/core/gambit.js` | 3-tier probability event resolver, A4 penalty, story flag triggers | `src/core/story.js`, `src/data/events.js`, `tests/gambit-shop.test.mjs` |
| `src/core/shop.js` | Black market shop inventory & purchases (cards, relics, upgrades, purge) | `src/data/relics.js`, `src/data/curses.js`, `tests/gambit-shop.test.mjs` |
| `src/core/story.js` | 3-axis Chronicle evaluator, story flag scheduler, 5-ending resolver | `src/data/story-chains.js`, `src/data/endings.js`, `tests/story-chains.test.mjs` |
| `src/core/boss-mutation.js` | Alignment & story-flag boss mutation resolver | `src/battle/setup.js`, `src/ui/map-view.js`, `tests/sector-endings.test.mjs` |
| `src/data/cards*.js` | 52 declarative cards (`cards-base`, `cards-common`, `cards-chassis`, `cards`) | `src/battle/card-actions.js`, `tests/endgame-pack.test.mjs` |
| `src/data/relics*.js` | 30 hook-driven relics (`relics-base`, `relics-extra`, `relics`) | `src/core/hook-sources.js`, `src/core/shop.js`, `tests/endgame-pack.test.mjs` |
| `src/data/curses.js` | 8 hook-driven curses with purge costs and penalty hooks | `src/core/hook-sources.js`, `src/core/shop.js` |
| `src/data/chassis.js` | 3 playable chassis specs (Ronin, Volt, Aegis), variance bounds, starter decks | `src/core/origin.js`, `src/data/cards.js` |
| `src/data/origin-pool.js` | Weighted quirks (10), flaws (6), and Neow-style starting pacts (6) | `src/core/origin.js`, `src/core/hook-sources.js` |
| `src/data/enemies.js` | 12 enemy archetypes, 3 sector bosses, 3 hazard gimmick specs | `src/data/encounters.js`, `src/battle/*` |
| `src/data/encounters.js` | 3 sector themes, rotating Endless support, 9 normal / 3 elite / 3 boss fights | `src/data/enemies.js`, `src/battle/setup.js` |
| `src/data/endings.js` | 5 victory multi-endings (`END-01`~`END-05`) & defeat epilogue | `src/core/story.js`, `src/ui/node-view.js` |
| `src/data/events*.js` | 15 standalone `?` events (`events-a`, `events-b`, `events`) | `src/core/gambit.js` |
| `src/data/story-chains*.js` | 10 branching story chains (30 prelude/sequel events) + Korean flag labels | `src/core/story.js` |
| `src/battle/*` | Battle setup, engine, deck, timing, card-actions, hazards, physics, FX/SFX queue, renderer | `src/ui/battle-view.js`, `tests/battle.test.mjs` |
| `src/platform/storage.js` | Safe `localStorage` persistence for run, prefs, meta, and Codex | `src/core/codex.js`, `src/main.js` |
| `src/platform/pwa.js` | Service worker registration and `?seed=`/`&asc=` URL reader | `sw.js`, `src/main.js`, `tests/codex-share.test.mjs` |
| `src/platform/audio.js` | Zero-asset Web Audio API synthesizer + haptic helper | `src/ui/battle-view.js`, `src/main.js` |
| `src/platform/share.js` | `?seed=` challenge URL copy & 720x960 Canvas PNG result poster generator | `src/ui/node-view.js`, `src/main.js`, `tests/codex-share.test.mjs` |
| `src/ui/*` | DOM views: `shell`, `codex`, `origin`, `map`, `node`, `event-shop`, `battle` | `index.html`, `src/main.js` |
| `scripts/verify.mjs` | Static guard: JS syntax, 300-line budget, SW assets, DOM IDs | `index.html`, `sw.js`, `src/**` |
| `tests/*.test.mjs` | 10 Node test suites (`core`, `origin`, `battle`, `deck-timing`, `map-loop`, `gambit-shop`, `story-chains`, `sector-endings`, `endgame-pack`, `codex-share`) | `src/**` |
