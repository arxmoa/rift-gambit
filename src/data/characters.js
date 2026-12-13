export const CHARACTERS = Object.freeze({
  ronin: Object.freeze({
    id: 'ronin',
    pilotName: '카인',
    callsign: '카인 (RONIN-01)',
    role: '추방된 궤도 검객',
    accent: '#22d3ee',
    tagline: '"궤도 너머에 남겨둔 동료를 데려오기 전까진, 칼을 거두지 않아."',
    backstory:
      '연방 제1기동대 출신 에이스. 3년 전 외곽 궤도 붕괴 때 명령을 어기고 민간선을 구하려다 추방당했다. 균열 속에서 옛 동료의 구조 신호가 잡히자 단신으로 출격했다.',
    simpleTrait: '벽에 튕겨 공격하면 피해가 크게 증가 (고화력)',
    avatarGlyph: '⚔',
  }),
  volt: Object.freeze({
    id: 'volt',
    pilotName: '세라',
    callsign: '세라 (VOLT-07)',
    role: '자유 해커 · 승부사',
    accent: '#fbbf24',
    tagline: '"확률이 1%라도 있으면 판은 아직 안 끝난 거야."',
    backstory:
      '연방의 검열망을 뚫고 살아온 무법 항해사. 균열 중심에 봉인된 "사라진 항해 일지"에 자신의 과거가 숨겨져 있다는 단서를 쫓아 도박에 뛰어들었다.',
    simpleTrait: '높은 행운 · 직선 관통 사격과 연쇄 감전 특화',
    avatarGlyph: '⚡',
  }),
  aegis: Object.freeze({
    id: 'aegis',
    pilotName: '바르크',
    callsign: '바르크 (AEGIS-09)',
    role: '최후의 구조함 선장',
    accent: '#34d399',
    tagline: '"내 방패 뒤에는 아무도 떨어뜨리지 않는다."',
    backstory:
      '노후한 방벽 순양함을 혼자 몰며 외곽 난민들을 지켜온 베테랑 선장. 봉쇄선이 닫히기 직전, 아직 균열 안에 갇힌 선행 탐사대를 구하기 위해 출항했다.',
    simpleTrait: '높은 체력과 단단한 방어막 (스토리 감상 추천)',
    avatarGlyph: '🛡',
  }),
  nova: Object.freeze({
    id: 'nova',
    pilotName: '노바 (NOVA)',
    callsign: 'NOVA · 항해 AI',
    role: '함선 동행 인공지능',
    accent: '#67e8f9',
    tagline: '"항로 계산 완료. 이번에도 무사히 돌아오셔야 합니다, 선장님."',
    avatarGlyph: '◈',
  }),
  signal: Object.freeze({
    id: 'signal',
    pilotName: '제로-나인',
    callsign: '미지의 조난 신호',
    role: '선행 탐사대 잔류 통신',
    accent: '#c084fc',
    tagline: '"…들리나요? 균열은 벽이 아닙니다. 닫혀버린 문이에요."',
    avatarGlyph: '✦',
  }),
  warden: Object.freeze({
    id: 'warden',
    pilotName: '알파',
    callsign: '궤도 감시자 알파',
    role: '제1막 · 연방 봉쇄 AI',
    accent: '#fb7185',
    tagline: '"봉쇄선 돌파는 반역이다. 질서를 위해 너를 소거한다."',
    avatarGlyph: '⬡',
  }),
  arbiter: Object.freeze({
    id: 'arbiter',
    pilotName: '베타',
    callsign: '프리즘 심판관 베타',
    role: '제2막 · 기억의 집행자',
    accent: '#38bdf8',
    tagline: '"지워진 시간의 파편을 훔쳐보는 자, 굴절의 빛으로 심판하리라."',
    avatarGlyph: '❖',
  }),
  sovereign: Object.freeze({
    id: 'sovereign',
    pilotName: '오메가',
    callsign: '심연 군주 오메가',
    role: '제3막 · 균열의 의지',
    accent: '#a78bfa',
    tagline: '"수천 번의 항로 끝에 드디어 도착했구나. 네 선택을 증명하라."',
    avatarGlyph: '◎',
  }),
});

export function getCharacter(id) {
  return CHARACTERS[id] || CHARACTERS.nova;
}

export function getPilotCharacter(chassisId) {
  return CHARACTERS[chassisId] || CHARACTERS.ronin;
}

export function getDominantAxis(alignment = {}) {
  const o = Number(alignment.order) || 0;
  const c = Number(alignment.chaos) || 0;
  const r = Number(alignment.rift) || 0;
  const max = Math.max(o, c, r);
  if (max < 2) return 'balanced';
  const winners = [
    o === max ? 'order' : null,
    c === max ? 'chaos' : null,
    r === max ? 'rift' : null,
  ].filter(Boolean);
  return winners.length === 1 ? winners[0] : 'balanced';
}
