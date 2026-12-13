# ROADMAP — RIFT GAMBIT (10-Slice Vertical Plan)

대형 볼륨까지 안정적으로 확장하기 위해 모든 기능을 **독립 검증 가능한 10개 수직 슬라이스**로 분할했습니다.  
각 슬라이스는 `node scripts/verify.mjs` + `node --test` 통과 및 GitHub Pages 즉시 실행 상태를 완료 기준(DoD)으로 삼습니다.

## 진행 현황 (10 / 10 완료 — v1.0)

- [x] **SL-01: 기반 스캐폴딩 & 시드 코어**
  - Zero-Build ESM 구조, `scripts/verify.mjs` 정적 가드 (300줄 제한 · 문법 · SW · DOM ID 검사)
  - 독립 스트림 시드 PRNG (`rng.js`), `RunState` 유한 상태 머신 (`run-state.js`), 훅 파이프라인 (`hooks.js`)
- [x] **SL-02: 확률성 초기 캐릭터 (`Origin Roll`)**
  - 기체 3종(로닌 / 볼트 / 이지스), 확률 특성 10종 · 결함 6종 · 네오우식 시작 거래 6종 (`src/core/origin.js`)
- [x] **SL-03: 전술 아레나 & 키네틱 물리 MVP**
  - 턴제 에너지(AP) · 적 의도 예고 · 슬링샷 돌진 · 벽 도탄 · 넉백 · 벽/연쇄 충돌 · 배럴 기폭 (`src/battle/physics.js`)
- [x] **SL-04: 덱빌딩 엔진 & 선택적 원탭 타이밍**
  - 선언형 카드 엔진, 드로우/버림/소멸 덱 순환, 공격·방어 선택적 원탭 `Perfect Trigger` (`src/battle/deck.js`, `src/battle/timing.js`)
- [x] **SL-05: 분기형 노드 맵 & 런 순환 루프**
  - 7층 다중 경로 분기 맵 생성기 & SVG 맵 화면, 정예·보스 교전, 카드 3택 보상, 휴식 3종, 3섹터 클리어/패배 순환 (`src/core/map-gen.js`, `src/core/rewards.js`)
- [x] **SL-06: 확률성 `?` 이벤트 · 유물 · 저주 · 상점**
  - 훅 기반 유물·저주 파이프라인, 3단계 확률 판정 `?` 이벤트 15종, 상점(유물·카드·기체강화·저주정화·덱제거) (`src/core/gambit.js`, `src/core/shop.js`)
- [x] **SL-07: 확률성 스토리 분기 & 연쇄 사건**
  - 성향 3축(질서/혼돈/심연) 항로 판정, 스토리 플래그 엔진, 연쇄 스토리 체인 10종(30개 사건) (`src/core/story.js`, `src/data/story-chains*.js`)
- [x] **SL-08: 3섹터 · 적 아키타입 · 보스 변이 & 멀티 엔딩**
  - 섹터 1~3 고유 지형 기믹(배럴/프리즘 범퍼/중력 코어), 적 12종, 섹터 보스 3종, 성향·플래그 보스 변이 & 멀티 엔딩 5종 (`src/core/boss-mutation.js`, `src/data/endings.js`)
- [x] **SL-09: 대형 콘텐츠 팩 & 엔드게임**
  - 선언형 카드 52종 · 훅 기반 유물 30종 · 승천 난이도 A0~A5 · 무한 심연(Endless Abyss) 모드 (`src/core/endgame.js`, `tests/endgame-pack.test.mjs`)
- [x] **SL-10: Web Audio · 도감 · 시드 공유 & PWA 완성**
  - Web Audio API 합성 SFX(대시/도탄/충돌/폭발/Perfect/가드/확률 판정/보스 경고/승패) 및 순수 전투 SFX 큐 (`src/platform/audio.js`, `src/battle/fx.js`)
  - 엔딩 5종 · 유물 30종 · 연쇄 스토리 10종 · 카드 52종 · 기체 클리어 · 영구 마일스톤 5종 도감(Codex) (`src/core/codex.js`, `src/ui/codex-view.js`)
  - `?seed=` & `&asc=` 챌린지 링크 복사/자동 로드 및 `720×960` Canvas PNG 결과 포스터 공유/저장 (`src/platform/share.js`, `src/platform/pwa.js`)
  - 도감·공유·SFX 큐 단위 테스트 (`tests/codex-share.test.mjs`) 및 PWA 오프라인 캐시 완결
