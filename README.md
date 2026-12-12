# RIFT GAMBIT

전략 중심 **턴제 덱빌딩 전술 × 키네틱 물리 슬링샷** 로그라이트 웹 게임입니다.  
외부 번들러·프레임워크 없이 순수 HTML5, CSS, Native ESM, Web Audio API로 구축하는 **Zero-Build PWA**입니다.

## 핵심 필러

- **전략 우선 턴제 전술 (75%):** 적의 공격 의도와 지형 기믹이 100% 예고되며, 에너지(AP)·핸드 카드·위치 각도를 설계해 수를 둡니다.
- **키네틱 물리 + 선택적 타이밍 액션 (25%):** 돌진·사격 카드는 슬링샷 각도로 발사해 벽 도탄·넉백·적 충돌 연쇄를 일으킵니다. 충돌/방어 순간 원탭 `Perfect Trigger`로 추가 보너스를 노릴 수 있습니다(실패해도 기본 전술 피해 정상 적용).
- **3대 확률성 로그라이크 시스템:**
  1. **Origin Roll:** 런 시작 시 기체별 스탯 편차·특성 2종·결함 1종 확률 생성(+1회 리롤 & 시작 거래)
  2. **Gambit 진행:** `?` 사건에서 `확정` vs `성공/대성공/불행(저주)` 선택 및 `Luck` 기반 확률 보정
  3. **Chronicle 분기:** 선택과 확률 결과가 **질서 / 혼돈 / 심연** 3축 성향과 연쇄 스토리·보스 변이·멀티 엔딩을 결정

## 개발 원칙 (Zero-Build ESM Guardrails)

- 모든 소스/문서 파일은 **300줄 이하** 유지 (`scripts/verify.mjs` 자동 검사)
- `src/core/*`와 `src/data/*`는 DOM/Canvas와 완전 분리하여 `node --test`로 무브라우저 검증
- 모든 확률은 단일 시드 PRNG의 **독립 스트림(`origin`, `map`, `battle`, `event`, `story`)** 사용

## 로컬 검증

```bash
node scripts/verify.mjs
node --test
```

정적 서버 실행 예시:

```bash
npx serve .
```

## 로드맵

세부 10단계 수직 슬라이스 계획은 [`ROADMAP.md`](./ROADMAP.md), 파일 책임 구조는 [`REPO_MAP.md`](./REPO_MAP.md)를 참고하세요.
