import { getDominantAxis, getPilotCharacter } from './characters.js';

export function buildEndingTheaterScene(run, ending) {
  const pilot = getPilotCharacter(run.pilot?.chassisId);
  const id = ending?.id || 'ending-wanderer';

  if (run.phase === 'DEFEAT') {
    return {
      id: `ending-defeat-s${run.sector}`,
      act: 'SIGNAL LOST',
      actTitle: '항해 기록 종료 · 잔향으로 남은 궤적',
      backdrop: 'defeat',
      lines: [
        {
          speaker: 'nova',
          text: `주 추진기 정지… 선체 한계 도달. ${pilot.pilotName}, 비상 블랙박스에 이번 항해의 기록을 전송했습니다.`,
        },
        {
          speaker: pilot.id,
          text: '여기서 멈추긴 아쉽군… 하지만 우리가 밝혀낸 항로는 다음 출격에 분명 남을 거야.',
        },
        {
          speaker: 'signal',
          text: '…신호가 멀어집니다. 하지만 문은 아직 열려 있습니다. 다시 돌아와 주세요.',
        },
      ],
      choices: [],
    };
  }

  const scripts = {
    'ending-true-weaver': [
      {
        speaker: 'sovereign',
        text: '질서도, 혼돈도, 심연도 어느 하나 버리지 않고 끌어안았구나… 시간의 매듭이 풀린다.',
      },
      {
        speaker: 'signal',
        text: `고맙습니다, ${pilot.pilotName}! 봉인되었던 선행 탐사대 전원이 지금 현실 성계로 귀환하고 있습니다.`,
      },
      {
        speaker: pilot.id,
        text: '우리가 지나온 모든 우연과 상처가 결국 이 문을 여는 열쇠였어. 다들 무사히 돌아왔군.',
      },
      {
        speaker: 'nova',
        text: '[진 엔딩 달성] 전 성계 항로가 다시 열렸습니다. 당신의 이름이 새로운 은하 크로니클의 첫 장에 새겨집니다.',
      },
    ],
    'ending-order-bastion': [
      {
        speaker: 'nova',
        text: '심연 군주 오메가 무력화 완료! 균열의 폭주가 안정 궤도로 수렴하고 있습니다.',
      },
      {
        speaker: 'signal',
        text: '봉쇄가 해제되고 구조 함대가 진입하고 있습니다. 덕분에 수많은 사람들이 집으로 돌아갑니다.',
      },
      {
        speaker: pilot.id,
        text: '지켜야 할 사람들을 지켰어. 이제 외곽 궤도에도 다시 평온한 별빛이 내리겠군.',
      },
      {
        speaker: 'nova',
        text: '수고하셨습니다, 수호자님. 원하신다면 이 너머의 [무한 심연] 탐사도 언제든 동행하겠습니다.',
      },
    ],
    'ending-chaos-sovereign': [
      {
        speaker: 'nova',
        text: '믿기지 않네요! 모든 봉쇄 관문이 동시에 열렸고, 연방의 통제망이 완전히 무력화되었습니다!',
      },
      {
        speaker: pilot.id,
        text: '하하, 완벽한 역전승이야! 이제 이 성계에서 누구도 자유로운 항로를 가로막지 못해.',
      },
      {
        speaker: 'signal',
        text: '닫혀있던 문 너머로 수백 척의 자유 함선들이 쏟아져 들어오고 있습니다. 새로운 시대가 시작됐군요.',
      },
      {
        speaker: 'nova',
        text: '역시 최고의 승부사답습니다. 더 큰 판을 원하신다면 [무한 심연]이 기다리고 있습니다.',
      },
    ],
    'ending-rift-avatar': [
      {
        speaker: 'sovereign',
        text: '훌륭하다… 이제 균열의 왕좌와 시공의 지평선은 네 의지에 응답할 것이다.',
      },
      {
        speaker: 'nova',
        text: `${pilot.pilotName}! 기체와 특이점 코어가 완전히 동조했습니다. 시간의 흐름이 손끝에서 읽히고 있습니다!`,
      },
      {
        speaker: pilot.id,
        text: '두려워할 건 없었어. 심연은 끝이 아니라, 우리가 아직 가보지 못한 또 하나의 우주였으니까.',
      },
      {
        speaker: 'signal',
        text: '당신과 함께라면 시공의 끝까지도 두렵지 않습니다. 새로운 심연의 지배자여.',
      },
    ],
    'ending-wanderer': [
      {
        speaker: 'nova',
        text: '오메가 격파 확인. 균열의 폭풍이 가라앉고 성계 외곽으로 나가는 안전한 항로가 열렸습니다.',
      },
      {
        speaker: 'signal',
        text: '당신 덕분에 갇혀있던 신호들이 바깥 세상에 닿았습니다. 어느 세력에도 물들지 않은 자유로운 항해사시군요.',
      },
      {
        speaker: pilot.id,
        text: '거창한 칭호는 사양이야. 할 일을 끝냈으니, 다음 별을 향해 엔진을 켜자고, 노바.',
      },
      {
        speaker: 'nova',
        text: '알겠습니다, 선장님. 다음 좌표는 언제든 당신의 선택에 맡기겠습니다.',
      },
    ],
  };

  return {
    id: `ending-theater-${id}`,
    act: `${ending.code} // EPILOGUE`,
    actTitle: ending.title,
    backdrop: `ending-${ending.tone || 'neutral'}`,
    lines: scripts[id] || scripts['ending-wanderer'],
    choices: [],
  };
}

export function getMapChatter(run) {
  const pilot = getPilotCharacter(run.pilot?.chassisId);
  const hpRatio = run.pilot.hp / Math.max(1, run.pilot.maxHp);
  const floor = run.floor || 0;
  const sector = run.sector || 1;
  const axis = getDominantAxis(run.alignment);

  if (run.endless) {
    return {
      speaker: 'nova',
      text: `무한 심연 DEPTH ${run.endlessDepth} 진입 중. 시공 밀도가 계속 높아지고 있습니다.`,
    };
  }
  if (floor >= 6) {
    return {
      speaker: 'nova',
      text: `전방에 섹터 ${sector} 보스의 거대 반응이 포착되었습니다! 정비 후 최후 결전에 대비하세요.`,
    };
  }
  if (hpRatio <= 0.4) {
    return {
      speaker: 'nova',
      text: `선체 내구도가 낮습니다(${run.pilot.hp}/${run.pilot.maxHp}). 가능하면 [+ 휴식]이나 [$ 상점] 항로를 권합니다.`,
    };
  }
  if (floor === 0 && sector === 1) {
    return {
      speaker: pilot.id,
      text: '봉쇄선 초입이야. 아래쪽 빛나는 노드를 골라 첫 항로를 열어보자.',
    };
  }
  if (sector === 2 && floor <= 2) {
    return {
      speaker: 'signal',
      text: '…프리즘 회랑의 [?] 신호들 속에는 잊혀진 동료들의 이야기가 숨겨져 있습니다.',
    };
  }
  if (sector === 3 && floor <= 2) {
    return {
      speaker: pilot.id,
      text: '이제 마지막 섹터야. 오메가가 있는 정상까지 한 걸음씩 밀고 올라가자.',
    };
  }
  if (axis === 'order') {
    return { speaker: 'nova', text: '질서 항로가 선명해지고 있습니다. 안정적인 방어와 구원 결말에 가까워지는 중입니다.' };
  }
  if (axis === 'chaos') {
    return { speaker: pilot.id, text: '혼돈의 기류가 강해졌어. [?] 사건에서 과감한 승부를 걸어볼 만한 흐름이야.' };
  }
  if (axis === 'rift') {
    return { speaker: 'signal', text: '…심연의 공명이 깊어지고 있습니다. 진실의 문이 곧 응답할 것입니다.' };
  }
  return {
    speaker: 'nova',
    text: `섹터 ${sector} 순항 중. [?] 이야기 노드를 밟으면 숨겨진 연쇄 사건과 특수 보상을 만날 수 있습니다.`,
  };
}
