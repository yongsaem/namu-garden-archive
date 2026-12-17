// 원본 데이터(nanoka 등)로 확인한 규칙이 그대로 동작하는지 검사
import { makeSim, auto, logCount, RELICS, LCS } from './helpers.mjs';
import { BASE_AGGRO } from '../sim/aggro.js';

const cases = [];
const check = (name, fn) => cases.push({ name, fn });

check('길가메시: [흥이 오르는군!] 전 자동 일반 공격은 SP 0', () => {
    const sim = makeSim([['길가메시', 120], ['곽향', 140], ['로빈', 130], ['어벤츄린', 110]]);
    const sp = [];
    const orig = sim.changeSP.bind(sim);
    sim.changeSP = (ui, d) => { if (ui === 0) sp.push(d); return orig(ui, d); };
    auto(sim, 30);
    return sp.every(x => x === 0) || `SP 변화 ${JSON.stringify(sp)}`;
});

check('길가메시·세이버 합동 추가 공격: 길가메시 에너지 10', () => {
    const sim = makeSim([['길가메시', 120], ['세이버', 130], ['곽향', 140], ['어벤츄린', 110]]);
    let inJoint = false, got = null;
    const ol = sim.log.bind(sim);
    sim.log = (t) => { if (/합동/.test(t)) inJoint = true; return ol(t); };
    const og = sim.gainEnergy.bind(sim);
    sim.gainEnergy = (u, n, o) => { if (inJoint && u === 0 && got === null) { got = n; inJoint = false; } return og(u, n, o); };
    auto(sim, 60);
    return got === 10 || `받은 에너지 ${got}`;
});

check('브로냐 E4: 바람 약점이 없으면 0회, 있으면 발동', () => {
    const p = [['브로냐', 130, { e: 'E6' }], ['제레', 120], ['아스타', 110], ['나타샤', 100]];
    const a = makeSim(p, { weakness: [] }); auto(a, 40);
    const b = makeSim(p, { weakness: ['바람'] }); auto(b, 40);
    const na = logCount(a, /브로냐 추가 공격/), nb = logCount(b, /브로냐 추가 공격/);
    return (na === 0 && nb > 0) || `약점 없음 ${na}회 / 바람 ${nb}회`;
});

check('기본 도발 수치: 아글라이아 125, 게파드 150, 단항·등황 150', () =>
    (BASE_AGGRO['아글라이아'] === 125 && BASE_AGGRO['게파드'] === 150 && BASE_AGGRO['단항·등황'] === 150) || JSON.stringify([BASE_AGGRO['아글라이아'], BASE_AGGRO['게파드'], BASE_AGGRO['단항·등황']]));

check('클라라 필살기 후 피격 확률 +500% (2턴)', () => {
    const sim = makeSim([['클라라', 130], ['게파드', 90], ['Mar.7th', 110], ['어벤츄린', 95]], { bossSpd: 120 });
    for (let k = 0; k < 20 && !sim.canUlt(0); k++) auto(sim, 1);
    if (!sim.canUlt(0)) return '필살기를 쓸 수 없음';
    sim.ult(0);
    return sim.hook(0, 'aggroBonus') === 5 || `aggroBonus ${sim.hook(0, 'aggroBonus')}`;
});

check('Mar.7th 전투 스킬 실드: 3턴 + 행적 1턴 = 4턴', () => {
    const sim = makeSim([['Mar.7th', 150, { target: 1 }], ['제레', 120], ['로빈', 110], ['링스', 100]]);
    sim.act(sim.state.current, 'skill');
    const m = sim.state.units[0].m;
    return m.shieldTurns === 4 || `실드 ${m.shieldTurns}턴`;
});

check('달리아 [춤 파트너] = 전투 시작 캐릭터 (달리아가 시작하면 격파 특수효과 최고 동료)', () => {
    const a = makeSim([['반디', 130, { be: 250 }], ['달리아', 140, { be: 200 }], ['개척자·화합', 120, { be: 300 }], ['링스', 100]], { initiatorSlot: 0 });
    const b = makeSim([['달리아', 140, { be: 200 }], ['반디', 130, { be: 250 }], ['개척자·화합', 120, { be: 300 }], ['링스', 100]], { initiatorSlot: 0 });
    const sa = a.hook(1, 'status'), sb = b.hook(0, 'status');
    return (/춤 파트너: 반디/.test(sa) && /춤 파트너: 개척자·화합/.test(sb)) || `${sa} / ${sb}`;
});

check('전투 시작 캐릭터 자동: 비술을 체크한 공격형 비술 캐릭터 중 첫 번째 자리, 없으면 1번 자리', () => {
    const a = makeSim([['링스', 100], ['반디', 150, { be: 250 }], ['달리아', 140, { be: 200 }], ['개척자·화합', 120, { be: 300 }]]);
    const b = makeSim([['링스', 100], ['반디', 150, { be: 250, tech: false }], ['달리아', 140, { be: 200 }], ['개척자·화합', 120, { be: 300 }]]);
    return (a.initiator === 1 && b.initiator === 0 && /춤 파트너: 반디/.test(a.hook(2, 'status'))) || `자동 ${a.initiator} / 반디 비술 끔 ${b.initiator} / ${a.hook(2, 'status')}`;
});

check('약점 격파: 강인성 0이면 격파 없음, 1200이면 격파와 회복이 일어남', () => {
    const p = [['반디', 150, { be: 250 }], ['달리아', 140, { be: 200 }], ['개척자·화합', 145, { be: 300 }], ['링스', 100]];
    const off = makeSim(p, { toughness: 0 }); auto(off);
    const on = makeSim(p, { toughness: 1200 }); auto(on);
    const n0 = logCount(off, /약점 격파/), n1 = logCount(on, /약점 격파/), r1 = logCount(on, /강인성 회복/);
    return (n0 === 0 && n1 > 0 && r1 > 0) || `꺼짐 ${n0} / 켬 격파 ${n1} 회복 ${r1}`;
});

check('유성을 쫓는 괴도 4세트: 격파한 캐릭터 에너지 3', () => {
    const thief = RELICS.find(r => r.name === '유성을 쫓는 괴도');
    const sim = makeSim([['반디', 150, { be: 250, gear: { lightCone: null, relics: [{ data: thief, pc4: true }] } }], ['완·매', 145, { be: 180 }], ['개척자·화합', 125], ['링스', 110]], { toughness: 300 });
    let got = 0;
    const og = sim.gainEnergy.bind(sim);
    sim.hookAll = ((orig) => function (name, ...args) {
        if (name !== 'onWeaknessBreak') return orig.call(this, name, ...args);
        const before = sim.state.units[0].energy;
        const r = orig.call(this, name, ...args);
        if (args[0] === 0 && sim.state.units[0].energy > before) got++;
        return r;
    })(sim.hookAll);
    auto(sim);
    return got > 0 || '반디가 격파해도 에너지가 들어오지 않음';
});

check('망귀인 [서조의 불빛]: 격파 후 추가 강인성 소진 → 다시 약점 격파', () => {
    const sim = makeSim([['망귀인', 150, { be: 200 }], ['반디', 140, { be: 250 }], ['개척자·화합', 130, { be: 300 }], ['링스', 110]], { toughness: 600 });
    auto(sim);
    return logCount(sim, /서조의 불빛\] 소진/) > 0 || '두 번째 격파 없음';
});

check('보스 속도를 넣으면 격파 지연만큼 보스 턴이 밀림', () => {
    const p = [['미샤', 140, { be: 100 }], ['연경', 150], ['완·매', 130, { be: 150 }], ['링스', 110]];
    const a = makeSim(p, { bossSpd: 150, toughness: 0 }); auto(a);
    const b = makeSim(p, { bossSpd: 150, toughness: 600 }); auto(b);
    const na = logCount(a, /^보스 → /), nb = logCount(b, /^보스 → /);
    return nb < na || `격파 없음 ${na}회 / 격파 ${nb}회`;
});

check('초과 에너지: 세이버 최대 360+120, E6 첫 필살기 후 에너지 300', () => {
    const s0 = makeSim([['세이버', 130], ['길가메시', 110], ['로빈', 125], ['링스', 105]]);
    const s6 = makeSim([['세이버', 130, { e: 'E6' }], ['길가메시', 110], ['로빈', 125], ['링스', 105]]);
    let mx = 0;
    const og = s0.gainEnergy.bind(s0);
    s0.gainEnergy = (u, n, o) => { og(u, n, o); if (u === 0) mx = Math.max(mx, s0.state.units[0].energy); };
    s0.state.units[0].energy = 350; s0.gainEnergy(0, 500, { fixed: true });
    auto(s6);
    return (mx === 480 && logCount(s6, /세이버 E6/) > 0) || `최대 ${mx} / E6 ${logCount(s6, /세이버 E6/)}`;
});

check('로빈·서머레토 E6: Fever 중 필살기 2회 저장 (에너지 280까지)', () => {
    const sim = makeSim([['로빈·서머레토', 140, { e: 'E6', target: 1 }], ['반디', 130], ['링스', 110], ['선데이', 150]]);
    let mx = 0;
    const og = sim.gainEnergy.bind(sim);
    sim.gainEnergy = (u, n, o) => { og(u, n, o); if (u === 0) mx = Math.max(mx, sim.state.units[0].energy); };
    auto(sim);
    return mx > 140 || `최대 ${mx}`;
});

check('키레네 첫 필살기: 수로빈 E6(Fever) 280 = 2스택, 초과 저장분은 깎지 않음', () => {
    const sim = makeSim([['키레네', 160, { target: 1 }], ['로빈·서머레토', 140, { e: 'E6' }], ['세이버', 130], ['링스', 110]]);
    const R = sim.state.units[1], S = sim.state.units[2];
    R.m.fever = true; R.energy = 0; S.energy = 450;
    sim.activateUltimate(1); sim.activateUltimate(2);
    const r1 = R.energy;
    R.m.fever = false; R.energy = 0; sim.activateUltimate(1);
    return (r1 === 280 && R.energy === 140 && S.energy === 450) || `Fever ${r1} / 평소 ${R.energy} / 세이버 ${S.energy}`;
});

check('키레네 첫 필살기: 고유 자원(파이논·아케론·카스토리스)도 필살기 활성화', () => {
    const sim = makeSim([['키레네', 160], ['파이논', 120], ['아케론', 130], ['카스토리스', 110]]);
    [1, 2, 3].forEach(j => sim.activateUltimate(j));
    const r = [1, 2, 3].map(j => sim.canUlt(j));
    return r.every(Boolean) || `파이논 ${r[0]} / 아케론 ${r[1]} / 카스토리스 ${r[2]}`;
});

check('300 AV를 넘지 않음', () => {
    const sim = makeSim([['스파클', 160], ['제레', 150], ['브로냐', 145], ['링스', 140]]);
    auto(sim, 300);
    return sim.state.t <= 300 + 1e-6 || `t=${sim.state.t}`;
});

export function runScenarios() {
    let fails = 0;
    for (const c of cases) {
        let r;
        try { r = c.fn(); } catch (e) { r = `오류: ${e.message}`; }
        if (r === true) console.log(`    ✔ ${c.name}`);
        else { fails++; console.log(`    ✘ ${c.name} — ${r}`); }
    }
    return { name: '규칙 검사', runs: cases.length, fails };
}
