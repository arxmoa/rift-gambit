# ROADMAP — RIFT GAMBIT (10-Slice Vertical Plan)

대형 볼륨까지 안정적으로 확장하기 위해 모든 기능을 **독립 검증 가능한 10개 수직 슬라이스**로 분할합니다.  
각 슬라이스는 `node scripts/verify.mjs` + `node --test` 통과 및 GitHub Pages 즉시 실행 상태를 완료 기준(DoD)으로 삼습니다.

## 진행 현황

- [x] **SL-01: 기반 스캐폴딩 & 시드 코어**
  - Zero-Build ESM 구조, `scripts/verify.mjs` 정적 가드 (300줄 제한 · 문법 · SW · DOM ID 검사)
  - 독립 스트림 시드 PRNG (`rng.js`), `RunState` 유한 상태 머신 (`run-state.js`), 훅 파이프라인 (`hooks.js`)
- [x] **SL-02: 확률성 초기 캐릭터 (`Origin Roll`)**
  - 기체 3종(로닌 / 볼트 / 이지스), 확률 특성 10종 · 결함 6종 · 네오우식 시작 거래 6종 (`src/core/origin.js`)
- [x] **SL-03: 전술 아레나 & 키네틱 물리 MVP**
  - 턴제 에너지(AP) · 적 의도 예고 · 슬링샷 돌진 · 벽 도탄 · 넉백 · 벽/연쇄 충돌 · 배럴 기폭 (`src/battle/physics.js`)
- [x] **SL-04: 덱빌딩 엔진 & 선택적 원탭 타이밍**
  - 선언형 카드 18종, 드로우/버림/소멸 덱 순환, 공격·방어 선택적 원탭 `Perfect Trigger` (`src/battle/deck.js`, `src/battle/timing.js`)
- [x] **SL-05: 분기형 노드 맵 & 런 순환 루프**
  - 7층 다중 경로 분기 맵 생성기 & SVG 맵 화면, 정예·보스 교전, 카드 3택 보상, 휴식 3종, 3섹터 클리어/패배 순환 (`src/core/map-gen.js`, `src/core/rewards.js`)
- [x] **SL-06: 확률성 `?` 이벤트 · 유물 · 저주 · 상점**
  - 훅 기반 유물 15종 (`src/data/relics.js`) · 저주 8종 (`src/data/curses.js`) 및 통합 훅 수집기 (`src/core/hook-sources.js`)
  - `확정` vs `대성공 / 성공 / 불행` 3단계 확률 판정 · `Luck` & 훅 보정 · 기습 교전 전이 포함 `?` 이벤트 15종 (`src/data/events*.js`, `src/core/gambit.js`)
  - 암시장 상점 고도화: 유물 2종 · 전술 카드 3종 · 기체 영구 강화 · 긴급 수복 · 저주 정화 · 덱 카드 제거 (`src/core/shop.js`, `src/ui/event-shop-view.js`)
  - 전투(`ON_TURN_START`, `ON_DAMAGE_TAKEN`, `ON_COLLISION`) 및 맵(`ON_NODE_ENTER`) 훅 실연동 및 단위 테스트 (`tests/gambit-shop.test.mjs`)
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
