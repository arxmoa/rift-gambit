# ROADMAP — RIFT GAMBIT (10-Slice Vertical Plan)

대형 볼륨까지 안정적으로 확장하기 위해 모든 기능을 **독립 검증 가능한 10개 수직 슬라이스**로 분할합니다.  
각 슬라이스는 `node scripts/verify.mjs` + `node --test` 통과 및 GitHub Pages 즉시 실행 상태를 완료 기준(DoD)으로 삼습니다.

## 진행 현황

- [x] **SL-01: 기반 스캐폴딩 & 시드 코어**
  - Zero-Build ESM 구조, `scripts/verify.mjs` 정적 가드 (300줄 제한 · 문법 · SW · DOM ID 검사)
  - 독립 스트림 시드 PRNG (`rng.js`), `RunState` 유한 상태 머신 (`run-state.js`), 훅 파이프라인 (`hooks.js`)
  - `localStorage` 안전 저장/복구 및 SL-01 실행 셸 UI (`tests/core.test.mjs`)
- [x] **SL-02: 확률성 초기 캐릭터 (`Origin Roll`)**
  - 기체 3종(로닌 / 볼트 / 이지스) 기본 스펙·편차 범위·스타터 덱 정의 (`src/data/chassis.js`)
  - 확률 특성 10종 · 결함 6종 · 네오우식 시작 거래 6종(3택: 확정/거래/확률도박) (`src/data/origin-pool.js`)
  - 시드 기반 Origin Roll 엔진, 1회 리롤, `Luck` 확률 보정 및 확정 전이 (`src/core/origin.js`)
  - Origin Roll UI 화면 (`src/ui/origin-view.js`) 및 단위 테스트 (`tests/origin.test.mjs`)
- [x] **SL-03: 전술 아레나 & 키네틱 물리 MVP**
  - 적 3종(추적 드론 / 저격 랜서 / 중장갑 파수병), 플라즈마 배럴, 섹터 1 교전 3종 (`src/data/enemies.js`)
  - 턴제 에너지(AP) · 100% 적 의도 예고 · 방어 · 턴 종료 루프 (`src/battle/engine.js`, `src/battle/resolver.js`)
  - 드래그 슬링샷 돌진 · 벽 도탄 예측 & 도탄 증폭 · 적 넉백 · 벽 충돌 · 연쇄 충돌 · 배럴 기폭 (`src/battle/physics.js`)
  - HTML5 Canvas 렌더러 & 전투 UI (`src/battle/renderer.js`, `src/ui/battle-view.js`) 및 테스트 (`tests/battle.test.mjs`)
- [x] **SL-04: 덱빌딩 엔진 & 선택적 원탭 타이밍**
  - 선언형 카드 18종(스타터 8 · 공용 전술 7 · 기체 시그니처 3) (`src/data/cards.js`)
  - 드로우/버림/소멸/재셔플 덱 순환 (`src/battle/deck.js`) 및 카드 인터프리터 (`src/battle/card-actions.js`)
  - 공격(`STRIKE`)·방어(`GUARD`) 선택적 원탭 `Perfect Trigger`(실패 무페널티, `ON_PERFECT_TIMING` 훅 & 볼트 패시브 연동, `타이밍 ON/OFF` 토글) (`src/battle/timing.js`, `src/battle/fx-renderer.js`)
  - 하단 핸드 카드 UI · 덱 카운터 · 직선 사격 프리뷰 (`src/ui/battle-view.js`, `styles/battle.css`) 및 단위 테스트 (`tests/deck-timing.test.mjs`)
- [ ] **SL-05: 분기형 노드 맵 & 런 순환 루프**
  - 다중 경로 노드 맵 생성기(전투·엘리트·상점·휴식·`?`·보스)
  - 전투 보상(카드 3택·크레딧) 및 섹터 클리어/패배 순환
- [ ] **SL-06: 확률성 `?` 이벤트 · 유물 · 저주 · 상점**
  - `확정` vs `성공/대성공/불행` 확률 판정 & `Luck` 보정
  - `?` 이벤트 15종, 훅 기반 유물 15종·저주 8종, 상점(구매·강화·저주 정화)
- [ ] **SL-07: 확률성 스토리 분기 & 연쇄 사건**
  - 성향 3축(질서/혼돈/심연) & 스토리 플래그 엔진
  - 이전 확률 결과에 따라 후속 노드가 분기되는 연쇄 스토리 체인 10종
- [ ] **SL-08: 3섹터 · 적 아키타입 · 보스 변이 & 멀티 엔딩**
  - 섹터별 지형 기믹, 적 12종, 섹터 보스 3종
  - 성향·플래그 기반 보스 변이 패턴 & 멀티 엔딩 5종
- [ ] **SL-09: 대형 콘텐츠 팩 & 엔드게임**
  - 기체별 전용 카드 풀 확장(50장+), 유물 30종+, 승천 난이도, 무한 심연 모드
- [ ] **SL-10: Web Audio · 도감 · 시드 공유 & PWA 완성**
  - 합성 SFX, 엔딩/사건/유물 도감 & 영구 해금, `?seed=` 공유 & 결과 포스터
