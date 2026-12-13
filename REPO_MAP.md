# REPO_MAP

Compact index of files, responsibilities, and coupled files for coding and audit workflows.

| Path | Responsibility | Read Together When Changing |
|---|---|---|
| `index.html` | App shell: Title (+Hero SVG, Story/Tactical Mode, BGM/SFX), Codex, Pilot Select, Map, Node, Battle, Modals | `src/ui/*`, `scripts/verify.mjs` |
| `manifest.webmanifest` | PWA metadata and vector icon declaration | `assets/icon.svg`, `sw.js` |
| `sw.js` | Offline cache lifecycle with timeout and normalized navigation fallback | `index.html`, `src/platform/pwa.js`, `scripts/verify.mjs` |
| `assets/icon.svg` | Single source of truth vector app icon (`128x128`) | `manifest.webmanifest`, `index.html` |
| `styles/*.css` | `tokens`, `layout`, `origin`, `battle`, `map`, `codex`, `guide`, `onboarding`, `story`, `artwork` (all <=300 lines) | `index.html`, `src/ui/*` |
| `src/main.js` | Entry wiring, BGM/SFX routing, Story Mode/Scenes, Onboarding/Guide/Codex/Map/Node/Battle routing | `src/core/*`, `src/platform/*`, `src/ui/*` |
| `src/core/rng.js` | Pure deterministic Mulberry32 PRNG with isolated named streams | `tests/core.test.mjs`, `src/core/*` |
| `src/core/run-state.js` | Canonical `RunState` v1 schema, FSM transitions, Story Mode, Ascension & Endless fields | `src/core/*` |
| `src/core/hooks.js` | Priority-ordered hook pipeline for quirks, relics, and curses | `src/core/hook-sources.js`, `tests/core.test.mjs` |
| `src/core/hook-sources.js` | Shared collector merging pilot quirks, flaw, relics, and curses | `src/battle/setup.js`, `src/core/gambit.js`, `src/core/map-gen.js` |
| `src/core/endgame.js` | Ascension A0~A5 cumulative profiles, Endless Abyss scaling & entry | `src/core/origin.js`, `src/core/rewards.js`, `tests/endgame-pack.test.mjs` |
| `src/core/codex.js` | Pure Codex discovery/unlock tracker, progress stats, and 5 milestones | `src/platform/storage.js`, `src/ui/codex-view.js`, `tests/codex-share.test.mjs` |
| `src/core/onboarding.js` | Pure 3-step quick onboarding specs, first-visit guard, dismiss/pref updater | `src/ui/onboarding-view.js`, `src/platform/storage.js`, `tests/onboarding.test.mjs` |
| `src/core/narrative.js` | 3-Act story scene scheduler, choice resolver, chapter goals, Story Mode combat mods | `src/data/story-acts.js`, `src/ui/story-view.js`, `tests/narrative.test.mjs` |
| `src/core/origin.js` | Pure Origin Roll generator, Ascension start penalties/curse, Neow pacts | `src/core/endgame.js`, `src/data/chassis.js`, `tests/origin.test.mjs` |
| `src/core/map-gen.js` | Deterministic 7-row sector map generator & `ON_NODE_ENTER` hook dispatch | `src/core/run-state.js`, `src/ui/map-view.js`, `tests/map-loop.test.mjs` |
| `src/core/rewards.js` | Battle reward 3-card draft (balanced in Story Mode), rest, Endless boss loop | `src/core/endgame.js`, `src/data/cards.js`, `src/ui/node-view.js` |
| `src/core/gambit.js` | 3-tier probability event resolver, Story Mode core card/relic filtering, story flags | `src/core/story.js`, `src/data/events.js`, `tests/gambit-shop.test.mjs` |
| `src/core/shop.js` | Black market shop inventory & purchases (Story Mode core card/relic/upgrade filtering) | `src/data/relics.js`, `src/data/curses.js`, `tests/gambit-shop.test.mjs` |
| `src/core/story.js` | 3-axis Chronicle evaluator, story flag scheduler, 5-ending resolver | `src/data/story-chains.js`, `src/data/endings.js`, `tests/story-chains.test.mjs` |
| `src/core/boss-mutation.js` | Alignment & story-flag boss mutation resolver | `src/battle/setup.js`, `src/ui/map-view.js`, `tests/sector-endings.test.mjs` |
| `src/data/characters.js` | 8-character cast profiles (Kain/Sera/Bark, NOVA, Zero-Nine, Alpha/Beta/Omega) | `src/data/portraits.js`, `src/ui/story-view.js`, `src/ui/origin-view.js` |
| `src/data/portraits.js` | High-density 96x96 vector SVG portraits for all 8 cast members + DOM renderer | `src/ui/story-view.js`, `src/ui/origin-view.js`, `src/ui/map-view.js`, `tests/artwork.test.mjs` |
| `src/data/key-visuals.js` | Title hero squadron SVG banner (420x124) & 5 multi-ending + defeat SVG emblems (112x112) | `src/ui/shell-view.js`, `src/ui/node-view.js`, `tests/artwork.test.mjs` |
| `src/data/story-acts.js` | 3-Act main scenario scripts (Prologue, Act 2/3 intros, Boss 1~3 confrontations & choices) | `src/core/narrative.js`, `tests/narrative.test.mjs` |
| `src/data/story-epilogues.js` | 5 multi-ending dialogue theaters, defeat reflection, and live NOVA/Pilot map chatter | `src/core/narrative.js`, `src/ui/map-view.js` |
| `src/data/cards*.js` | 52 plain-Korean declarative cards + Story Mode core pool & balanced 3-card draft | `src/battle/card-actions.js`, `tests/narrative.test.mjs` |
| `src/data/relics*.js` | 30 hook-driven relics + Story Mode 20-relic intuitive core pool (`STORY_CORE_RELIC_IDS`) | `src/core/hook-sources.js`, `src/core/shop.js`, `tests/narrative.test.mjs` |
| `src/data/curses.js` | 8 hook-driven curses with purge costs and penalty hooks | `src/core/hook-sources.js`, `src/core/shop.js` |
| `src/data/chassis.js` | 3 playable chassis specs (Ronin, Volt, Aegis), variance bounds, starter decks | `src/core/origin.js`, `src/data/cards.js` |
| `src/data/origin-pool.js` | Weighted quirks (10), flaws (6), and Neow-style starting pacts (6) | `src/core/origin.js`, `src/core/hook-sources.js` |
| `src/data/enemies.js` | 12 enemy archetypes, 3 capital-ship bosses (`radius 30-33`), `shipClass`, 3 hazard specs | `src/battle/enemy-ships.js`, `tests/visual-anim.test.mjs` |
| `src/data/encounters.js` | 3 sector themes, floor-ramped 2→5 ship flagship+escort formations, 15 encounters | `src/battle/setup.js`, `tests/encounter-balance.test.mjs` |
| `src/data/endings.js` | 5 victory multi-endings (`END-01`~`END-05`) & defeat epilogue | `src/core/story.js`, `src/ui/node-view.js` |
| `src/data/events*.js` | 15 standalone `?` events (`events-a`, `events-b`, `events`) | `src/core/gambit.js` |
| `src/data/story-chains*.js` | 10 branching story chains (30 prelude/sequel events) + Korean flag labels | `src/core/story.js` |
| `src/data/guide*.js` | In-game Tactical Guide: basics, glossary, effects, 7 synergies, tips, live 90-item lookup | `src/ui/guide-view.js`, `tests/guide.test.mjs` |
| `src/battle/backdrop.js` | 3-sector space backdrop (planet/satellite, prism nebula, black hole) + 3-layer parallax stars | `src/battle/renderer.js`, `sw.js` |
| `src/battle/ships.js` | Shaded 3-chassis vector starships (`ronin`/`volt`/`aegis`), glass canopies & dash afterimages | `src/battle/renderer.js`, `src/battle/enemy-ships.js` |
| `src/battle/enemy-ships.js` | Shaded aim-rotating enemy starships, glowing cores, elite aura & dual-ring capital bosses | `src/battle/renderer.js`, `src/data/enemies.js` |
| `src/battle/tooltips.js` | Pure Korean intent formatter, threat summary, slingshot damage estimator & keyword tooltips | `src/ui/battle-hud.js`, `src/battle/enemy-turn.js`, `tests/battle-tooltips.test.mjs` |
| `src/battle/*` | Battle setup, engine, enemy-turn, deck, timing, card-actions, physics, debris/smoke/vignette FX, renderer | `src/ui/battle-view.js`, `tests/visual-anim.test.mjs` |
| `src/platform/audio.js` | Shared Web Audio SFX synth, 8-character voice presets, pentatonic combo pitch & aim tension | `src/platform/bgm.js`, `tests/audio-bgm.test.mjs` |
| `src/platform/bgm.js` | Procedural 4-theme Web Audio BGM engine (`ambient`/`story`/`battle`/`boss`) with 0.6s crossfade | `src/main.js`, `tests/audio-bgm.test.mjs` |
| `src/platform/share.js` | Challenge URL builder + 720x960 Canvas PNG poster with custom Ending Emblem Crest | `src/ui/node-view.js`, `tests/codex-share.test.mjs` |
| `src/platform/*` | `storage.js` (separate BGM/SFX prefs), `pwa.js`, `audio.js`, `bgm.js`, `share.js` | `src/main.js`, `sw.js` |
| `src/ui/*` | DOM views: `shell`, `codex`, `guide`, `onboarding`, `story`, `origin`, `map`, `node`, `event-shop`, `battle-hud`, `battle` | `index.html`, `src/main.js` |
| `scripts/verify.mjs` | Static guard: JS syntax, 300-line budget, SW assets, DOM IDs | `index.html`, `sw.js`, `src/**` |
| `tests/*.test.mjs` | 19 Node test suites (`core`..`artwork`, `run-simulation`) | `src/**` |
