import { STORY_CHAINS_1 } from './story-chains-1.js';
import { STORY_CHAINS_2 } from './story-chains-2.js';
import { STORY_CHAINS_3 } from './story-chains-3.js';

export const STORY_CHAINS = Object.freeze([
  ...STORY_CHAINS_1,
  ...STORY_CHAINS_2,
  ...STORY_CHAINS_3,
]);

export const FLAG_LABELS = Object.freeze({
  ghost_saved: '유령 에이스 구출',
  ghost_corrupted: '유령 잔영 침식',
  ghost_reported: '구조대 인계',
  arc_ghost_ally: '결말: 유령 에이스 동맹',
  arc_ghost_abyss: '결말: 심연 잔영 동화',
  arc_ghost_purged: '결말: 잔영 완전 소거',

  courier_trusted: '철갑 특사 신뢰',
  courier_bounty: '용병 수배 낙인',
  courier_declined: '특사 의뢰 거절',
  arc_courier_oath: '결말: 연방 1급 보급 서약',
  arc_courier_outlaw: '결말: 무법자 돌파',

  oracle_blessed: '균열 예언 축복',
  oracle_cursed: '예언 낙인 역설',
  oracle_ignored: '예언 파형 차단',
  arc_oracle_sight: '결말: 확률의 예지',
  arc_oracle_paradox: '결말: 역설의 반전',

  ledger_cracked: '흑색 원장 확보',
  ledger_traced: '기업 역추적 노출',
  ledger_audited: '감사국 신고 완료',
  arc_ledger_kingpin: '결말: 암시장 거물',
  arc_ledger_whistle: '결말: 진실 폭로자',
  arc_ledger_fugitive: '결말: 기업 추적 돌파',

  ai_synced: '에코-9 AI 동조',
  ai_rogue: '에코-9 AI 폭주',
  ai_formatted: '에코-9 초기화',
  arc_ai_partner: '결말: AI 전술 공명',
  arc_ai_tamed: '결말: 폭주 AI 제압',
  arc_ai_overlord: '결말: 금단 AI 공생',

  cruiser_mapped: '기함 도면 확보',
  cruiser_trapped: '기함 방어망 각성',
  cruiser_skipped: '기함 외벽 수거',
  arc_cruiser_armory: '결말: 기함 무기고 계승',
  arc_cruiser_survivor: '결말: 기함 사선 돌파',

  twin_merged: '도플갱어 공명',
  twin_hostile: '적대 분신 출현',
  twin_avoided: '거울 차원 회피',
  arc_twin_unity: '결말: 시간선 합일',
  arc_twin_shattered: '결말: 거울 링크 절단',

  debt_forged: '시간 계약 조작',
  debt_marked: '시간 채무 낙인',
  debt_refused: '시간 계약 거절',
  arc_chronos_trickster: '결말: 시계공의 천적',
  arc_chronos_reclaimed: '결말: 채무 청산',

  warden_key_intact: '감시자 마스터 키',
  warden_key_alarm: '감시자 경보 발동',
  warden_log_only: '감시망 로그 수집',
  arc_warden_breach: '결말: 감시자 보안 돌파',
  arc_warden_hunted: '결말: 타격대 돌파',

  garden_bloomed: '에테르 포자 개화',
  garden_blighted: '결정 과증식 침식',
  garden_sold: '결정 표본 매각',
  arc_garden_bloom: '결말: 에테르 만개',
  arc_garden_ash: '결말: 연소 정화',
});

export function getStoryChainById(id) {
  return STORY_CHAINS.find((c) => c.id === id) || null;
}

export function getFlagLabel(flagId) {
  return FLAG_LABELS[flagId] || flagId;
}
