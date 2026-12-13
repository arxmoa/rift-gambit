(() => {
  'use strict';

  const CACHE_VERSION = 'rift-gambit-__CACHE_VERSION__';
  const NETWORK_TIMEOUT_MS = 2800;
  const STATIC_ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './assets/icon.svg',
    './styles/tokens.css',
    './styles/layout.css',
    './styles/origin.css',
    './styles/battle.css',
    './styles/map.css',
    './styles/codex.css',
    './styles/guide.css',
    './styles/onboarding.css',
    './styles/story.css',
    './styles/artwork.css',
    './src/main.js',
    './src/core/rng.js',
    './src/core/run-state.js',
    './src/core/hooks.js',
    './src/core/hook-sources.js',
    './src/core/endgame.js',
    './src/core/codex.js',
    './src/core/onboarding.js',
    './src/core/narrative.js',
    './src/core/origin.js',
    './src/core/map-gen.js',
    './src/core/rewards.js',
    './src/core/gambit.js',
    './src/core/shop.js',
    './src/core/story.js',
    './src/core/boss-mutation.js',
    './src/data/characters.js',
    './src/data/portraits.js',
    './src/data/key-visuals.js',
    './src/data/chassis.js',
    './src/data/origin-pool.js',
    './src/data/encounters.js',
    './src/data/enemies.js',
    './src/data/endings.js',
    './src/data/cards-base.js',
    './src/data/cards-common.js',
    './src/data/cards-chassis.js',
    './src/data/cards.js',
    './src/data/relics-base.js',
    './src/data/relics-extra.js',
    './src/data/relics.js',
    './src/data/curses.js',
    './src/data/events-a.js',
    './src/data/events-b.js',
    './src/data/events.js',
    './src/data/story-acts.js',
    './src/data/story-epilogues.js',
    './src/data/story-chains-1.js',
    './src/data/story-chains-2.js',
    './src/data/story-chains-3.js',
    './src/data/story-chains.js',
    './src/data/guide-basics.js',
    './src/data/guide-mechanics.js',
    './src/data/guide-strategy.js',
    './src/data/guide.js',
    './src/battle/backdrop.js',
    './src/battle/deck.js',
    './src/battle/timing.js',
    './src/battle/tooltips.js',
    './src/battle/card-actions.js',
    './src/battle/enemy-turn.js',
    './src/battle/hazards.js',
    './src/battle/setup.js',
    './src/battle/fx.js',
    './src/battle/fx-renderer.js',
    './src/battle/ships.js',
    './src/battle/enemy-ships.js',
    './src/battle/physics.js',
    './src/battle/resolver.js',
    './src/battle/engine.js',
    './src/battle/renderer.js',
    './src/platform/storage.js',
    './src/platform/pwa.js',
    './src/platform/audio.js',
    './src/platform/bgm.js',
    './src/platform/share.js',
    './src/ui/shell-view.js',
    './src/ui/codex-view.js',
    './src/ui/guide-view.js',
    './src/ui/onboarding-view.js',
    './src/ui/story-view.js',
    './src/ui/origin-view.js',
    './src/ui/battle-hud.js',
    './src/ui/battle-view.js',
    './src/ui/map-view.js',
    './src/ui/node-view.js',
    './src/ui/event-shop-view.js',
  ];

  self.addEventListener('install', (event) => {
    event.waitUntil(
      caches.open(CACHE_VERSION).then((cache) => cache.addAll(STATIC_ASSETS))
    );
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key !== CACHE_VERSION)
              .map((key) => caches.delete(key))
          )
        )
        .then(() => self.clients.claim())
    );
  });

  self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
  });

  function fetchWithTimeout(request, timeoutMs = NETWORK_TIMEOUT_MS) {
    if (typeof AbortController === 'undefined') {
      return fetch(request);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(request, { signal: controller.signal }).finally(() => {
      clearTimeout(timer);
    });
  }

  self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (request.mode === 'navigate') {
      event.respondWith(
        fetchWithTimeout(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const copy = response.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', copy)).catch(() => {});
            }
            return response;
          })
          .catch(() => caches.match('./index.html'))
      );
      return;
    }

    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetchWithTimeout(request).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
  });
})();
