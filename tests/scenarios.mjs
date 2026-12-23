// 원본 데이터(nanoka 등)로 확인한 규칙이 그대로 동작하는지 검사
import { autoRun, pickUlt } from '../sim/auto.js';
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

check('에바네시아: 훌솜보 → 같은 양의 에너지 (회당 100 제한), 비술 20pt', () => {
    const on = makeSim([['에바네시아', 130], ['링스', 120]]);
    const off = makeSim([['에바네시아', 130, { tech: false }], ['링스', 120]]);
    const techGain = on.state.units[0].energy - off.state.units[0].energy;
    let e0 = on.state.units[0].energy; on.state.punchline = 150; on.runAhaInstant();
    const aha = on.state.units[0].energy - e0;   // 환락 스킬 5 + 환락 스킬 훌솜보 5 + 아하 150 → 100 제한
    return (techGain === 20 && aha === 110) || `비술 ${techGain} / 아하 150 → ${aha}`;
});

check('에바네시아 행적: 앞 순번 동료 획득 50%(E2 75%), 동료 종료 50%(E2 100%)', () => {
    const r = ['E0', 'E2'].map(e => {
        const t = makeSim([['에바네시아', 130, { e }], ['개척자·환락', 140], ['링스', 120]]);
        let b = t.state.units[0].bangerPts; t.gainBanger(1, 20);
        const p1 = t.state.units[0].bangerPts - b;
        t.state.units[2].banger = 1; t.state.units[2].bangerPts = 40; b = t.state.units[0].bangerPts; t.endTurn(2);
        return [p1, t.state.units[0].bangerPts - b];
    });
    return (r[0][0] === 10 && r[0][1] === 20 && r[1][0] === 15 && r[1][1] === 40) || JSON.stringify(r);
});

check('개척자·환락 필살기: 대상 훌솜보 10 + 환락 스킬 즉시 1회', () => {
    const u = makeSim([['에바네시아', 130], ['개척자·환락', 140, { target: 0 }], ['링스', 120]]);
    u.state.units[1].energy = u.defs[1].maxEnergy;
    const e0 = u.state.units[0].energy, c0 = u.state.units[0].counts.elation;
    u.ult(1);
    return (u.state.units[0].energy - e0 === 20 && u.state.units[0].counts.elation - c0 === 1) || `에너지 ${u.state.units[0].energy - e0}, 환락 스킬 ${u.state.units[0].counts.elation - c0}`;
});

const ahaUlt = (s, a) => { s.state.units[a].m.force = 8; s.ult(a); while (s.state.ultMode) { const x = s.ultModeActions().filter(v => v.ok); if (!x.length) break; s.ultModeAct(x[0].kind); } };

check('환락만상: 아하가 있고 환락만상 중에만 1레벨, 아하 E2면 2레벨 (에바네시아 초과 에너지 0/60/240)', () => {
    const r = [null, 'E0', 'E2'].map(e => {
        const s = makeSim(e ? [['에바네시아', 130], ['에이언즈★아하', 120, { e }], ['링스', 110]] : [['에바네시아', 130], ['링스', 120]]);
        const pre = s.ascensionLevel();
        if (e) ahaUlt(s, 1);
        s.state.units[0].energy = 470; s.gainEnergy(0, 500, { fixed: true });
        return [pre, s.ascensionLevel(), s.state.units[0].energy - s.defs[0].maxEnergy];
    });
    return JSON.stringify(r) === JSON.stringify([[0, 0, 0], [0, 1, 60], [0, 2, 240]]) || JSON.stringify(r);
});

check('환락만상: 아하 타임 종료 시 소모한 쾌감 포인트 10% 환급', () => {
    const s = makeSim([['에바네시아', 130], ['에이언즈★아하', 120], ['링스', 110]]);
    ahaUlt(s, 1);
    s.state.punchline = 50; s.runAhaInstant();
    return s.state.punchline === s.elationUnits().length + 5 || `남은 웃음 포인트 ${s.state.punchline}`;
});

check('환락만상: 어벤츄린·웨이브 + 아하뿐 → 아군 속도 15% (E2 25%), 펄 보너스 턴 자원 10% (E2 20%) 유지', () => {
    const r = ['E0', 'E2'].map(e => {
        const v = makeSim([['어벤츄린·웨이브', 130], ['에이언즈★아하', 120, { e }], ['링스', 110], ['나타샤', 100]]);
        const base = v.state.units[2].spd; ahaUlt(v, 1); v.hookAll('onAllyTurnStart', 2);
        const p = makeSim([['펄', 120, { target: 1 }], ['효광', 150], ['에이언즈★아하', 130, { e }], ['개척자·환락', 140]]);
        ahaUlt(p, 2); p.state.punchline = 0; p.state.units[0].energy = p.defs[0].maxEnergy; p.ult(0); p.act(1, 'basic');
        return [Math.round(v.state.units[2].spd - base), p.state.punchline];
    });
    return (r[0][0] === 15 && r[1][0] === 25 && r[0][1] === 9 && r[1][1] === 15) || JSON.stringify(r);
});

check('스파키: 라이브 방송은 턴 유지, 슈퍼 선물 웃음 2·SP 2 / 일반 선물 웃음 1, 정산 일반 공격으로 턴 종료', () => {
    const s = makeSim([['스파키', 160], ['효광', 150], ['링스', 120], ['나타샤', 100]]);
    while (s.state.current !== 0) { const c = s.state.current; s.act(c, s.canAct(c, 'skill') ? 'skill' : 'basic'); }
    const sp0 = s.state.sp, p0 = s.state.punchline;
    s.act(0, 'skill', 'skill');
    const a = [s.state.sp - sp0, s.state.punchline - p0, s.state.current === 0];
    const sp1 = s.state.sp, p1 = s.state.punchline;
    s.act(0, 'skill', 'enhancedSkillNormal');
    const b = [s.state.sp - sp1, s.state.punchline - p1];
    s.act(0, 'basic');
    const ok = JSON.stringify(a) === '[1,2,true]' && JSON.stringify(b) === '[-1,1]' && s.state.current !== 0;
    return ok || JSON.stringify({ a, b, cur: s.state.current });
});

check('스파키 환락만상: 절묘한 솜씨 10pt당 슈퍼 선물 쾌감 +1 (최대 8, 아하 E2 12)', () => {
    const r = [['E0', 35], ['E0', 200], ['E2', 200]].map(([e, pts]) => {
        const a = makeSim([['스파키', 160], ['에이언즈★아하', 120, { e }], ['링스', 110]]); ahaUlt(a, 1);
        while (a.state.current !== 0) { const c = a.state.current; a.act(c, 'basic'); }
        a.state.units[0].bangerPts = pts; a.state.sp = 5; const pp = a.state.punchline; a.act(0, 'skill', 'skill');
        return a.state.punchline - pp;
    });
    return JSON.stringify(r) === '[5,10,14]' || JSON.stringify(r);
});

check('SP 최대치: 아처+스파클 9, 스파키+눈부신 파키의 세상(환락 3명) 8, 운명의 길 다르면 광추 효과 없음', () => {
    const lc = LCS.find(x => x.name === '눈부신 파키의 세상');
    const gear = { lightCone: lc, superimpose: 1, relics: [] };
    const a = makeSim([['아처', 120], ['스파클', 110], ['링스', 100]]).state.spMax;
    const b = makeSim([['스파키', 120, { gear }], ['효광', 110], ['개척자·환락', 105], ['링스', 100]]).state.spMax;
    const c = makeSim([['링스', 120, { gear }], ['스파키', 100]]).state.spMax;
    return (a === 9 && b === 8 && c === 5) || JSON.stringify([a, b, c]);
});

check('적 행동 지연·감속: 삼포 비술 25% 지연, 레이시오 비술 감속 15% → 다음 적 턴이 늦어짐', () => {
    const base = makeSim([['링스', 100], ['브로냐', 90]], { toughness: 1200 }).state.enemies[0].next;
    const sampo = makeSim([['삼포', 100], ['링스', 90]], { toughness: 1200 }).state.enemies[0].next;
    const ratio = makeSim([['Dr.레이시오', 100], ['링스', 90]], { toughness: 1200 }).state.enemies[0].next;
    const ok = Math.abs(sampo - base * 1.25) < 1e-6 && Math.abs(ratio - base / 0.85) < 1e-6;
    return ok || JSON.stringify({ base, sampo, ratio });
});

check('빠졌던 성혼·행적: 망귀인 E2 아군 행동 게이지 24%, 천야 충전 9 → 에너지 25, 연옥을 불사른 새로운 몸은 웨이브당 1회', () => {
    const a = makeSim([['망귀인', 100, { e: 'E2' }], ['링스', 90]]);
    const av0 = a.state.units[1].av; a.hook(0, 'afterUlt', 'ultimate');
    const adv = Math.abs((av0 - a.state.units[1].av) - (10000 / a.state.units[1].spd) * 0.24) < 1e-6;
    const b = makeSim([['천야·블레이드', 130], ['링스', 100]]);
    b.state.units[0].m.fury = true; const e0 = b.state.units[0].energy;
    for (let k = 0; k < 9; k++) b.onAttack(1, { key: 'basic' });
    const charge = b.state.units[0].energy - e0 >= 25 - 1e-6;
    const lc = LCS.find(x => x.name === '연옥을 불사른 새로운 몸');
    const c = makeSim([['아케론', 120, { gear: { lightCone: lc, superimpose: 1, relics: [] } }], ['링스', 100]]);
    let n = 0; const og = c.gainEnergy.bind(c); c.gainEnergy = (u, x, o) => { if (u === 0 && x === 20 && o && o.fixed) n++; return og(u, x, o); };
    auto(c, 60);
    return (adv && charge && n <= 1) || JSON.stringify({ adv, charge, purgatory: n });
});

check('개척자·환락은 자신에게 필살기 가능 (갤럭시 시티 웃음 포인트)', () => {
    const lc = LCS.find(x => x.name === '갤럭시 시티에 오신 것을 환영합니다');
    const s = makeSim([['개척자·환락', 120, { gear: { lightCone: lc, superimpose: 1, relics: [] }, target: 0 }], ['효광', 100]]);
    const p0 = s.state.punchline; s.hook(0, 'afterUlt', 'ultimate');
    return (s.allyTargetOf(0) === 0 && s.state.punchline - p0 >= 20) || `target ${s.allyTargetOf(0)} +${s.state.punchline - p0}`;
});

check('에버나이트: 비술 기억 물질 +1, 행적은 긴 밤 스킬에도 발동, E2는 획득마다 +2', () => {
    const on = makeSim([['에버나이트', 120], ['링스', 100]]).state.units[0].m.memoria;
    const off = makeSim([['에버나이트', 120, { tech: false }], ['링스', 100]]).state.units[0].m.memoria;
    const s = makeSim([['에버나이트', 120, { e: 'E2', tech: false }], ['링스', 100]]);
    const m = s.state.units[0].m; const b = m.memoria; m.rearm = false;
    s.hook(0, 'onSummonAction', 0, 'longnight');
    return (on - off === 1 && m.memoria - b === 3) || JSON.stringify({ on, off, e2gain: m.memoria - b });
});

check('자동 전투: 끝까지 멈추지 않고, 필살기는 우선순위(브로냐 6 > 반디 4) 순', () => {
    const s = makeSim([['반디', 130], ['브로냐', 120], ['링스', 100]], { toughness: 1200 });
    s.state.units[0].energy = s.defs[0].maxEnergy; s.state.units[1].energy = s.defs[1].maxEnergy;
    const first = pickUlt(s);
    const r = autoRun(s, { autoUlt: true });
    return (first === 1 && !r.stuck && s.state.ended) || JSON.stringify({ first, stuck: r.stuck, ended: s.state.ended });
});

check('2라운드 설정: 0라 300 + 1라 100 + 2라 100 = 500 AV, 라운드별 턴 집계', () => {
    const s = makeSim([['반디', 160], ['링스', 100]], { toughness: 1200, rounds: 2 });
    const r = autoRun(s, { autoUlt: true });
    const u = s.state.units[1];
    const sum = u.counts.rounds.reduce((a, b) => a + b, 0);
    // 링스 속도 100 → 100 AV마다 1턴: 0라 3턴(100·200·300), 1라 1턴(400), 2라 1턴(500)
    const ok = s.avLimit === 500 && s.state.ended && s.state.t <= 500 + 1e-6 && sum === u.counts.turns && u.counts.rounds.join() === '3,1,1';
    const s0 = makeSim([['링스', 100]], { toughness: 1200 });
    return (ok && s0.avLimit === 300) || JSON.stringify({ lim: s.avLimit, t: s.state.t, rounds: u.counts.rounds, turns: u.counts.turns, stuck: r.stuck });
});

check('에너지 회복효율: 일반 에너지에는 곱하고, 고정 에너지(정운 필살기·거울 속 지난날의 나 등)에는 안 곱함', () => {
    const s = makeSim([['반디', 130], ['링스', 100]], { toughness: 1200 });
    s.defs[0].err = 124.4;
    const u = s.state.units[0];
    let e = u.energy; s.gainEnergy(0, 20); const a = u.energy - e;
    e = u.energy; s.gainEnergy(0, 20, { fixed: true }); const b = u.energy - e;
    return (Math.abs(a - 24.88) < 1e-6 && b === 20) || JSON.stringify({ a, b });
});

check('고정 에너지: 더 헤르타 행적(명중 1기당 3)·펄 행적(90)은 에충을 안 곱함', () => {
    let s = makeSim([['더 헤르타', 130], ['링스', 100]], { toughness: 1200, enemyCount: 5 });
    s.defs[0].err = 150;
    while (s.state.current !== 0) s.act(s.state.current, 'basic');
    let e = s.state.units[0].energy; s.act(0, 'skill');
    const herta = s.state.units[0].energy - e;   // 30×1.5 + 3×3(확산 3기) = 54
    s = makeSim([['펄', 130], ['개척자·환락', 120]], { toughness: 1200 });
    s.defs[0].err = 150;
    s.state.units[1].energy = s.defs[1].maxEnergy; e = s.state.units[0].energy;
    s.ult(1);
    const pearl = s.state.units[0].energy - e;
    return (Math.abs(herta - 54) < 1e-6 && pearl === 90) || JSON.stringify({ herta, pearl });
});

check('비술 에너지는 에충 영향 없음 (정운 비술 50 등)', () => {
    const s = makeSim([['정운', 130], ['링스', 100]], { toughness: 1200 });
    const tech = s.defs[0].effects.find(e => e.op === 'startEnergy');
    // 백로 E1: 비술 [생명의 가호] 2턴이 끝나면 HP 가득인 아군 에너지 8 (고정)
    const b = makeSim([['백로', 120, { e: 'E1' }], ['링스', 100]], { toughness: 1200 });
    for (let k = 0; k < 8; k++) b.act(b.state.current, 'basic');
    const bailu = b.state.log.filter(x => /백로 E1/.test(x.text)).length;
    return (tech && tech.gate === 'technique' && bailu >= 2) || JSON.stringify({ tech, bailu });
});

check('키레네 계승자 효과: 아글라이아 = 에너지 70(고정) + 의상공 속도 스택 최대, 히실렌스 = 에너지 60(고정)', () => {
    const s = makeSim([['키레네', 130], ['아글라이아', 120], ['히실렌스', 110], ['링스', 100]], { toughness: 1200 });
    const mech = s.defs[0].mech;
    mech.ultModeAct(s, 0, 'memoSkill2:1'); mech.ultModeAct(s, 0, 'memoSkill2:2');
    const pe = s.state.units[0].m.pendingEnergy;
    const ok = pe[1] && pe[1].n === 70 && pe[1].fixed && pe[2] && pe[2].n === 60 && pe[2].fixed && s.state.units[1].m.stacks > 1;
    return ok || JSON.stringify({ pe, stacks: s.state.units[1].m.stacks });
});

check('키레네 [「천공」에 바치는 시]: 히아킨 에너지 E0 24 / E3 26.4 (고정)', () => {
    const got = ['E0', 'E3'].map(e => {
        const s = makeSim([['키레네', 130, { e }], ['히아킨', 120]], { toughness: 1200 });
        const before = s.state.units[1].energy;
        s.defs[0].mech.ultModeAct(s, 0, 'memoSkill2:1');
        return +(s.state.units[1].energy - before).toFixed(1);
    });
    return (got[0] === 24 && got[1] === 26.4) || JSON.stringify(got);
});

check('아스트라 야오·엘렌 [제로 커넥트]: 엘렌 필살기 → 빙해 잠영식 + 함께 하는 춤 + 아스트라 보너스 턴 / 엘렌 없으면 아스트라 필살기 에너지 +40', () => {
    const s = makeSim([['아스트라 야오', 140], ['엘렌', 130], ['링스', 100]], { toughness: 1200 });
    const startJaw = s.state.units[1].m.jaw;   // 행적 3 + 비술 3
    s.state.units[1].energy = 240;
    const a0 = s.state.units[0].energy;
    s.ult(1);
    const log = s.state.log.map(x => x.text).join('\n');
    const zc = /제로 커넥트: 엘렌 빙해 잠영식/.test(log) && /함께 하는 춤/.test(log) && s.state.current === 0;
    const astraGain = s.state.units[0].energy - a0;   // 함께 하는 춤 10
    const t = makeSim([['아스트라 야오', 140], ['링스', 100]], { toughness: 1200 });
    t.state.units[0].energy = 240; t.ult(0);
    return (startJaw === 6 && zc && astraGain === 10 && t.state.units[0].energy === 45) || JSON.stringify({ startJaw, zc, astraGain, solo: t.state.units[0].energy });
});

check('엘렌: 턱 힘 3 이상이면 일반 공격이 [빙해 잠영식]으로 바뀌고 턱 힘을 전부 소모', () => {
    const s = makeSim([['엘렌', 130], ['링스', 100]], { toughness: 1200 });
    while (s.state.current !== 0) s.act(s.state.current, 'basic');
    const before = s.state.units[0].m.jaw;
    const key = s.slotInfo(0, 'basic').key;
    s.act(0, 'basic');
    return (before >= 3 && key === 'enhancedBasic' && s.state.units[0].m.jaw === 0) || JSON.stringify({ before, key, after: s.state.units[0].m.jaw });
});

check('비술 전투 스킬 자동 발동(완·매·아스트라 야오 등)은 전투 스킬 에너지도 회복', () => {
    const on = makeSim([['완·매', 120], ['링스', 100]], { toughness: 1200 });
    const off = makeSim([['완·매', 120, { tech: false }], ['링스', 100]], { toughness: 1200 });
    const diff = on.state.units[0].energy - off.state.units[0].energy;
    return Math.abs(diff - 30) < 1e-6 || JSON.stringify({ on: on.state.units[0].energy, off: off.state.units[0].energy });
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
