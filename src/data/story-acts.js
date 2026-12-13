import { getDominantAxis, getPilotCharacter } from './characters.js';

function buildPrologue(run) {
  const pilot = getPilotCharacter(run.pilot?.chassisId);
  const openingByPilot = {
    ronin: '3년 전 끊어졌던 4번 중계기의 구조 암호가 방금 다시 울렸어. 아직 살아있다는 뜻이야.',
    volt: '연방이 감춰둔 봉쇄 구역 안쪽에서 오래된 데이터 금고 신호가 잡혔어. 이건 놓칠 수 없는 판이지.',
    aegis: '봉쇄선이 완전히 닫히기까지 남은 시간은 길지 않아. 안에 남은 탐사대 전원을 데리고 나올 거다.',
  };

  return {
    id: 'main-prologue',
    act: 'PROLOGUE',
    actTitle: '서막 · 닫힌 하늘 너머의 신호',
    backdrop: 'sector-1',
    lines: [
      {
        speaker: 'nova',
        text: `출격 시퀀스 완료. 현재 위치는 연방 외곽 봉쇄선 바로 앞입니다, ${pilot.pilotName}.`,
      },
      {
        speaker: 'signal',
        text: '…치직… 들립니까… 선행 탐사대 제로-나인… 제3섹터 사건 지평선에서 송신합니다…',
      },
      {
        speaker: pilot.id,
        text: openingByPilot[pilot.id] || openingByPilot.ronin,
      },
      {
        speaker: 'nova',
        text: '전방에 3개의 봉쇄 섹터가 가로막고 있습니다. 항로를 열기 전, 어떤 신념으로 출항할지 기록하겠습니다.',
      },
    ],
    choices: [
      {
        id: 'oath-order',
        label: '「사람들을 구하고 질서를 되찾겠다」',
        tag: '질서 +2 · 최대 체력 +6',
        desc: '안전과 보호를 우선하는 항로로 출격합니다. 연방 잔류 세력과 호흡이 잘 맞습니다.',
        effect: { alignment: { order: 2 }, maxHp: 6, hp: 6, addFlag: 'oath_order' },
      },
      {
        id: 'oath-chaos',
        label: '「판 자체를 뒤집어 자유를 얻겠다」',
        tag: '혼돈 +2 · 크레딧 +35 · 행운 +2',
        desc: '규칙에 얽매이지 않는 승부사의 항로입니다. 암시장과 확률 사건에서 유리해집니다.',
        effect: { alignment: { chaos: 2 }, credits: 35, luck: 2, addFlag: 'oath_chaos' },
      },
      {
        id: 'oath-rift',
        label: '「균열의 진실을 끝까지 들여다보겠다」',
        tag: '심연 +2 · 돌진 피해 +2',
        desc: '미지의 심연과 공명하는 항로입니다. 강한 화력을 얻고 진실에 한 걸음 다가섭니다.',
        effect: { alignment: { rift: 2 }, baseDashDamage: 2, addFlag: 'oath_rift' },
      },
    ],
  };
}

function buildAct2Intro(run) {
  const pilot = getPilotCharacter(run.pilot?.chassisId);
  return {
    id: 'main-act-2',
    act: 'ACT 2',
    actTitle: '제2막 · 부서진 프리즘 회랑',
    backdrop: 'sector-2',
    lines: [
      {
        speaker: 'nova',
        text: '감시자 알파의 봉쇄선을 돌파했습니다! 회수한 블랙박스에서 충격적인 기록이 나왔습니다.',
      },
      {
        speaker: 'nova',
        text: '연방은 균열을 막으려던 게 아니라, 균열 안에 갇힌 선행 탐사대와 과거 시간선의 존재 자체를 은폐하고 있었습니다.',
      },
      {
        speaker: 'signal',
        text: '…알파를 넘으셨군요. 프리즘 회랑에 들어오시면 거울처럼 쪼개진 기억의 잔향들이 말을 걸 겁니다…',
      },
      {
        speaker: pilot.id,
        text: '빛이 뒤틀리는 성계군… 여기선 적의 방어와 굴절 범퍼를 역이용해야겠어. 노바, 다음 방침을 정하자.',
      },
    ],
    choices: [
      {
        id: 'act2-shelter',
        label: '난민 구조 포드를 회수하며 전진한다',
        tag: '질서 +2 · 체력 +12 회복',
        desc: '표류하던 민간 구명정을 인양해 동행을 늘리고 기체를 정비합니다.',
        effect: { alignment: { order: 2 }, hp: 12, addFlag: 'act2_rescued_pods' },
      },
      {
        id: 'act2-vault',
        label: '부서진 프리즘 금고를 털어 장비를 보강한다',
        tag: '혼돈 +2 · 크레딧 +45 · 행운 +2',
        desc: '봉쇄로 버려진 군수 보급고를 해킹해 상점 자금과 확률 보정을 챙깁니다.',
        effect: { alignment: { chaos: 2 }, credits: 45, luck: 2, addFlag: 'act2_raided_vault' },
      },
      {
        id: 'act2-echo',
        label: '균열의 잔향 통신에 주파수를 동조한다',
        tag: '심연 +2 · 돌진 피해 +2',
        desc: '제로-나인의 파장에 깊이 접속해 심연의 에너지를 추진기에 끌어옵니다.',
        effect: { alignment: { rift: 2 }, baseDashDamage: 2, addFlag: 'act2_tuned_echo' },
      },
    ],
  };
}

function buildAct3Intro(run) {
  const pilot = getPilotCharacter(run.pilot?.chassisId);
  return {
    id: 'main-act-3',
    act: 'ACT 3',
    actTitle: '제3막 · 사건 지평선의 진실',
    backdrop: 'sector-3',
    lines: [
      {
        speaker: 'signal',
        text: `드디어 여기까지 오셨군요, ${pilot.pilotName}. 이제 숨길 이유가 없습니다.`,
      },
      {
        speaker: 'signal',
        text: '선행 탐사대 제로-나인은 사라진 게 아닙니다. 우리는 붕괴하는 별을 멈추기 위해 스스로 시간의 문 안쪽에 남았습니다.',
      },
      {
        speaker: 'nova',
        text: '스캔 확인… 제로-나인의 생체 신호가 제3섹터 중심, "심연 군주 오메가"의 코어와 완전히 겹쳐 있습니다!',
      },
      {
        speaker: pilot.id,
        text: '그럼 오메가가 지키고 있는 건 파괴가 아니라, 마지막 문이라는 거군. 끝까지 가서 직접 결판을 내자.',
      },
    ],
    choices: [
      {
        id: 'act3-seal',
        label: '「모두를 지키기 위해 균열을 안전하게 봉인하겠다」',
        tag: '질서 +2 · 최대 체력 +8 · 체력 +12',
        desc: '희생을 끝내고 성계를 안정시키는 수호자의 결단입니다.',
        effect: { alignment: { order: 2 }, maxHp: 8, hp: 12, addFlag: 'act3_vow_seal' },
      },
      {
        id: 'act3-break',
        label: '「닫힌 문을 부수고 새 항로를 열겠다」',
        tag: '혼돈 +2 · 행운 +3 · 크레딧 +40',
        desc: '낡은 봉쇄와 굴레를 깨고 무한한 가능성을 택하는 개척자의 결단입니다.',
        effect: { alignment: { chaos: 2 }, luck: 3, credits: 40, addFlag: 'act3_vow_break' },
      },
      {
        id: 'act3-merge',
        label: '「제로-나인의 기억을 받아들이고 심연을 넘겠다」',
        tag: '심연 +2 · 돌진 피해 +3',
        desc: '균열의 본질과 하나가 되어 시간의 경계를 초월하는 결단입니다.',
        effect: { alignment: { rift: 2 }, baseDashDamage: 3, addFlag: 'act3_vow_merge' },
      },
    ],
  };
}

function buildBossIntro(run, sector) {
  const pilot = getPilotCharacter(run.pilot?.chassisId);
  const axis = getDominantAxis(run.alignment);

  if (sector === 1) {
    return {
      id: 'boss-intro-1',
      act: 'ACT 1 BOSS',
      actTitle: '봉쇄선 결전 · 궤도 감시자 알파',
      backdrop: 'boss-1',
      lines: [
        {
          speaker: 'warden',
          text: `미인가 기체 [${pilot.callsign}] 포착. 외곽 봉쇄 구역 이탈 시도는 즉시 무력화 대상이다.`,
        },
        {
          speaker: pilot.id,
          text: '사람들이 저 너머에서 구조를 요청하고 있어. 네가 지키는 건 질서가 아니라 은폐야.',
        },
        {
          speaker: 'warden',
          text: '감정은 변수, 변수는 붕괴를 부른다. 전 포문 전개 — 봉쇄 프로토콜을 집행한다.',
        },
        {
          speaker: 'nova',
          text: '보스 기함 출현! 양옆의 플라즈마 배럴을 노리면 호위 드론과 함께 큰 타격을 줄 수 있습니다!',
        },
      ],
      choices: [],
    };
  }

  if (sector === 2) {
    const arbiterLine =
      axis === 'order'
        ? '질서의 기운을 품고도 연방의 금기를 넘었는가. 모순된 수호자는 여기서 정지시켜야 한다.'
        : axis === 'chaos'
          ? '규칙을 비웃는 무법자의 궤적이로군. 프리즘의 거울 앞에서 네 행운도 산산조각 날 것이다.'
          : axis === 'rift'
            ? '벌써 심연의 파장이 네 선체에 스며들었구나… 더 늦기 전에 네 기억을 절단하겠다.'
            : '어느 쪽에도 속하지 못한 방랑자여, 프리즘 회랑을 지나려면 네 의지의 무게를 증명하라.';

    return {
      id: 'boss-intro-2',
      act: 'ACT 2 BOSS',
      actTitle: '회랑의 심판 · 프리즘 심판관 베타',
      backdrop: 'boss-2',
      lines: [
        { speaker: 'arbiter', text: arbiterLine },
        {
          speaker: pilot.id,
          text: '지워진 기억을 되찾는 게 죄라면 기꺼이 심판을 받아주지. 비켜라, 베타!',
        },
        {
          speaker: 'nova',
          text: '베타는 [전원방어]로 아군 전체에 방어막을 씌웁니다. 프리즘 범퍼 도탄과 방어 무시 카드를 활용하세요!',
        },
      ],
      choices: [],
    };
  }

  const omegaGreeting =
    axis === 'order'
      ? '끝까지 질서와 생명을 지키려 애썼구나. 그렇다면 네 방패가 시간의 파도를 견딜 수 있는지 시험하겠다.'
      : axis === 'chaos'
        ? '모든 확률을 비틀며 여기까지 달려온 승부사여. 마지막 동전 던지기에 네 운명을 걸어라.'
        : axis === 'rift'
          ? '심연의 목소리에 가장 가까이 닿은 자여. 나와 맞부딪쳐 진정한 경계를 열어젖혀라.'
          : '질서와 혼돈, 심연의 경계를 걸어온 항해사여. 네가 엮어온 이야기의 결말을 지금 이곳에서 확정하라.';

  return {
    id: 'boss-intro-3',
    act: 'FINAL BOSS',
    actTitle: '최후의 대치 · 심연 군주 오메가',
    backdrop: 'boss-3',
    lines: [
      { speaker: 'sovereign', text: omegaGreeting },
      {
        speaker: 'signal',
        text: `${pilot.pilotName}, 오메가의 외각을 깨뜨리면 봉인된 문이 열립니다. 마지막 한 걸음만 버텨주세요!`,
      },
      {
        speaker: pilot.id,
        text: '지금까지의 모든 선택을 이 한 판에 담겠어. 노바, 전 출력 개방!',
      },
    ],
    choices: [
      {
        id: 'omega-brace',
        label: '「방어막을 전개해 침착하게 받아낸다」',
        tag: '체력 +8 회복 · 질서 +1',
        desc: '전투 직전 선체를 안정화하고 최후 결전에 돌입합니다.',
        effect: { hp: 8, alignment: { order: 1 } },
      },
      {
        id: 'omega-overdrive',
        label: '「전 출력 돌진으로 단숨에 코어를 노린다」',
        tag: '돌진 피해 +2 · 혼돈 +1',
        desc: '추진기 제한을 해제해 최종전 화력을 끌어올립니다.',
        effect: { baseDashDamage: 2, alignment: { chaos: 1 } },
      },
      {
        id: 'omega-resonate',
        label: '「제로-나인의 파장과 공명한다」',
        tag: '행운 +3 · 심연 +1',
        desc: '균열의 파동을 받아들여 기적 같은 변수들을 끌어옵니다.',
        effect: { luck: 3, alignment: { rift: 1 } },
      },
    ],
  };
}

export function getMainStoryScene(sceneKey, run) {
  if (sceneKey === 'prologue') return buildPrologue(run);
  if (sceneKey === 'act-2') return buildAct2Intro(run);
  if (sceneKey === 'act-3') return buildAct3Intro(run);
  if (sceneKey === 'boss-1') return buildBossIntro(run, 1);
  if (sceneKey === 'boss-2') return buildBossIntro(run, 2);
  if (sceneKey === 'boss-3') return buildBossIntro(run, 3);
  return null;
}
