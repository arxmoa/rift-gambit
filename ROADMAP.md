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
  - 훅 기반 유물 15종 · 저주 8종, 3단계 확률 판정 `?` 이벤트 15종, 상점(유물·카드·기체강화·저주정화·덱제거) (`src/core/gambit.js`, `src/core/shop.js`)
- [x] **SL-07: 확률성 스토리 분기 & 연쇄 사건**
  - 성향 3축(질서/혼돈/심연) 항로 판정, 스토리 플래그 엔진, 연쇄 스토리 체인 10종(30개 사건) (`src/core/story.js`, `src/data/story-chains*.js`)
- [x] **SL-08: 3섹터 · 적 아키타입 · 보스 변이 & 멀티 엔딩**
  - 섹터 1~3 고유 지형 기믹: 플라즈마 배럴 / 프리즘 범퍼(도탄 가속·충격 반사) / 중력 코어(수렴·압궤 펄스) (`src/battle/hazards.js`, `src/battle/fx-renderer.js`)
  - 적 12종 아키타입 + 섹터 보스 3종(궤도 감시자 알파 / 프리즘 심판관 베타 / 심연 군주 오메가) + 신규 적 의도(`shield-all`, `drain`, `rift-pulse`) (`src/data/enemies.js`, `src/data/encounters.js`, `src/battle/enemy-turn.js`)
  - 성향 3축 + 스토리 플래그 기반 보스 변이 엔진 (`src/core/boss-mutation.js`) 및 멀티 엔딩 5종 (`END-01`~`END-05`) (`src/data/endings.js`, `src/core/story.js`)
  - 단위 테스트 (`tests/sector-endings.test.mjs`) 및 맵/전투/엔딩 UI 반영
- [ ] **SL-09: 대형 콘텐츠 팩 & 엔드게임**
  - 기체별 전용 카드 풀 확장(50장+), 유물 30종+, 승천 난이도, 무한 심연 모드
- [ ] **SL-10: Web Audio · 도감 · 시드 공유 & PWA 완성**
  - 합성 SFX, 엔딩/사건/유물 도감 & 영구 해금, `?seed=` 공유 & 결과 포스터
