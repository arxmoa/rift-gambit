export const MULTI_ENDINGS = Object.freeze([
  Object.freeze({
    id: 'ending-order-bastion',
    code: 'END-01',
    axis: 'order',
    tone: 'order',
    title: '질서의 수호자 · 연방 재건',
    subtitle: '연방 프로토콜이 모든 섹터의 균열을 봉쇄했습니다.',
    epilogue:
      '심연 군주 오메가가 붕괴한 자리에서 연방 안정화 비콘이 일제히 점등되었습니다. 당신의 정밀한 판단은 혼란에 빠진 궤도망에 새로운 질서를 세웠습니다.',
  }),
  Object.freeze({
    id: 'ending-chaos-freebooter',
    code: 'END-02',
    axis: 'chaos',
    tone: 'chaos',
    title: '혼돈의 패왕 · 자유 항로',
    subtitle: '연방도 심연도 거부한 무법의 전설이 탄생했습니다.',
    epilogue:
      '보스의 잔해 사이로 암시장과 외곽 용병단의 환호가 쏟아집니다. 규율을 비웃으며 확률의 극한을 뚫어낸 당신은 궤도 전역의 자유 항로를 손에 넣었습니다.',
  }),
  Object.freeze({
    id: 'ending-rift-ascendant',
    code: 'END-03',
    axis: 'rift',
    tone: 'rift',
    title: '심연의 화신 · 차원 동화',
    subtitle: '균열을 닫는 대신, 새로운 차원의 지배자가 되었습니다.',
    epilogue:
      '오메가의 중력 코어가 당신의 기체와 하나로 공명하며 붉은 하늘이 갈라집니다. 인간의 규격을 벗어난 기체는 이제 시간선 너머의 모든 확률을 굽어봅니다.',
  }),
  Object.freeze({
    id: 'ending-drifter-horizon',
    code: 'END-04',
    axis: 'balanced',
    tone: 'balanced',
    title: '경계선의 방랑자 · 미지의 귀환',
    subtitle: '어느 진영에도 속하지 않은 채 균열 너머에서 생환했습니다.',
    epilogue:
      '질서와 혼돈, 심연의 유혹 어느 쪽에도 완전히 기울지 않은 채 모든 섹터를 돌파했습니다. 당신의 기체는 기록되지 않은 다음 균열을 향해 다시 엔진을 점화합니다.',
  }),
  Object.freeze({
    id: 'ending-chronicle-sovereign',
    code: 'END-05',
    axis: 'true',
    tone: 'true',
    title: '운명의 직조자 · 진 엔딩',
    subtitle: '세 축의 균형과 연쇄 크로니클을 모두 꿰뚫은 특이점 해방.',
    epilogue:
      '질서·혼돈·심연의 모든 분기를 직접 통과하고 수많은 연쇄 사건을 매듭지은 순간, 차원 균열 자체가 당신의 의지에 맞춰 재편됩니다. 궤도의 새로운 역사가 여기서 시작됩니다.',
  }),
]);

export const DEFEAT_ENDING = Object.freeze({
  id: 'ending-defeat',
  code: 'LOST',
  axis: 'defeat',
  tone: 'defeat',
  title: '신호 두절 · 궤도 표류',
  subtitle: '균열의 압력을 버티지 못하고 기체가 대파되었습니다.',
  epilogue:
    '마지막 교전 기록이 블랙박스에 암호화되어 차원 틈새로 흘러들어갔습니다. 언젠가 다른 시간선의 파일럿이 이 좌표를 다시 건져 올릴 것입니다.',
});

export function getEndingById(id) {
  if (id === DEFEAT_ENDING.id) return DEFEAT_ENDING;
  return MULTI_ENDINGS.find((e) => e.id === id) || MULTI_ENDINGS[3];
}
