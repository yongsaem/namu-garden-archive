// ==========================================
// ★ 자동 전투 (게임의 자동 전투 규칙을 따라 한 번씩 진행)
// 출처: 붕괴: 스타레일 위키 Auto-Battle 항목
//  - 필살기: 쓸 수 있으면 바로 사용 (치유 필살기는 아군 HP 50% 이하일 때만)
//    여러 명이 동시에 가능하면 우선순위 높은 순 → 같으면 왼쪽 자리부터
//  - 전투 스킬: SP가 많을수록 더 자주 씀 (확률 수치는 공개되지 않음)
//    → 여기서는 "SP가 스킬 비용 이상이면 전투 스킬"로 단순화
//    초구는 SP 3 이상일 때만 / 치유 스킬은 HP 80% 미만 아군이 있을 때만
//  - 0 AV 에서는 필살기를 쓰지 않고 첫 턴 시작을 기다림
// ==========================================

// 필살기 우선순위 (위키 표, 숫자가 클수록 먼저). 표에 없는 캐릭터는 4
const ULT_PRIORITY = {
    6: ['아스타', '브로냐', '클라라', '게파드', '한아', '로빈', '완·매', '스파클', '토파즈&복순이', '개척자·화합', '운리'],
    5: ['어벤츄린', '블랙 스완', '부트힐', '갤러거', '초구', '영사', '루카', '나찰', 'Mar.7th', '페라', '삼포', '은랑', '웰트', '어공'],
    4: ['아젠티', '아를란', '단항·음월', '헤르타', '히메코', '경류', '경원', '카프카', 'Mar.7th·수렵', '개척자·파멸', '개척자·보존', '청작', '블레이드', '설의'],
    3: ['백로', '링스', '나타샤', '서벌'],
    2: ['아케론', '단항', 'Dr.레이시오', '비소', '부현', '계네빈', '후크', '미샤', '맥택', '라파', '제레', '소상', '연경'],
    1: ['곽향', '선데이', '정운'],
};
const PRIO = {};
Object.entries(ULT_PRIORITY).forEach(([lv, names]) => names.forEach(n => { PRIO[n] = Number(lv); }));
export const ultPriority = name => PRIO[name] !== undefined ? PRIO[name] : 4;

// 위키에서 '치유 필살기'로 다루는 캐릭터 (영사는 공격형으로 취급)
const HEAL_ULT = new Set(['백로', '링스', '나타샤', '나찰', '갤러거']);

const hpRatio = (sim, j) => {
    const u = sim.state.units[j], d = sim.defs[j];
    if (!d.maxHp || u.hp === undefined || u.hp === null) return 1;
    return u.hp / d.maxHp;
};
const anyAllyBelow = (sim, r) => sim.defs.some((_, j) => !sim.state.units[j].departed && hpRatio(sim, j) <= r);

// 전투 스킬이 치유 스킬인지 (설명에 치유·HP 회복이 있고 피해가 없으면)
function isHealSkill(d) {
    const t = d.descOf('skill') || '';
    return /치유|HP를? ?회복|체력을? ?회복/.test(t) && !/피해를 가한다|피해를 준다/.test(t);
}

function ultAllowed(sim, i) {
    const d = sim.defs[i];
    if (!sim.canUlt(i)) return false;
    if (HEAL_ULT.has(d.name)) return anyAllyBelow(sim, 0.5);
    return true;
}

// 지금 쓸 필살기 하나 (없으면 -1)
export function pickUlt(sim) {
    if (sim.state.t <= 1e-9 && sim.state.current === null) return -1;   // 0 AV 에서는 기다림
    const cand = sim.defs.map((_, i) => i).filter(i => ultAllowed(sim, i));
    if (!cand.length) return -1;
    cand.sort((a, b) => (ultPriority(sim.defs[b].name) - ultPriority(sim.defs[a].name)) || (sim.defs[a].slot - sim.defs[b].slot));
    return cand[0];
}

// 현재 턴 캐릭터가 할 행동 고르기 → 실행. 성공하면 행동 이름
function doTurn(sim) {
    const c = sim.state.current;
    if (c === null || c === undefined || c < 0) return null;
    const d = sim.defs[c];
    const tryAct = (slot) => {
        const info = sim.slotInfo(c, slot);
        if (!info || info.locked) return false;
        const pick = info.choices ? (info.choices.find(x => x.ok) || {}).key : undefined;
        if (!sim.canAct(c, slot, pick)) return false;
        return sim.act(c, slot, pick) ? (info.label || slot) : false;
    };
    // 전투 스킬을 쓸지
    let wantSkill = true;
    const sk = sim.slotInfo(c, 'skill');
    const cost = sk && sk.key ? Math.max(0, -sim.spCost(c, sk.key)) : 1;   // spCost: 소모는 음수
    if (d.name === '초구' && sim.state.sp < 3) wantSkill = false;
    if (isHealSkill(d) && !anyAllyBelow(sim, 0.8)) wantSkill = false;
    if (cost > 0 && sim.state.sp < cost) wantSkill = false;
    let done = wantSkill ? tryAct('skill') : false;
    if (!done) done = tryAct('basic');
    if (!done && wantSkill === false) done = tryAct('skill');   // 일반 공격이 막힌 캐릭터
    if (!done) {
        const m = d.manualActions && d.manualActions[0];
        if (m && sim.act(c, 'manual', m.key)) done = m.label || 'manual';
    }
    return done ? `${d.name}: ${done}` : null;
}

// 한 번 진행: (자동 필살기면) 쓸 수 있는 필살기를 다 쓰고 → 현재 턴 캐릭터 행동 1번
//  single: 필살기·필살기 선택·턴 행동 중 딱 하나만 하고 멈춤 (실시간 보기용)
//  반환: { did: [설명...], stuck?: 이유 }
export function autoStep(sim, { autoUlt = true, single = false } = {}) {
    const did = [];
    for (let guard = 0; guard < 40 && !sim.state.ended; guard++) {
        if (sim.state.ultMode) {
            const a = sim.ultModeActions().filter(x => x.ok);
            if (!a.length) return { did, stuck: '필살기 선택지가 없어요' };
            sim.ultModeAct(a[0].kind);
            did.push(`필살기 선택: ${a[0].label}`);
            if (single) return { did };
            continue;
        }
        if (autoUlt) {
            const u = pickUlt(sim);
            if (u >= 0) { sim.ult(u); did.push(`${sim.defs[u].name}: 필살기`); if (single) return { did }; continue; }
        }
        const t = doTurn(sim);
        if (!t) return { did, stuck: '행동할 수 있는 버튼이 없어요' };
        did.push(t);
        return { did };
    }
    return { did };
}

// 끝(설정한 라운드의 마지막 AV)까지 자동 진행
export function autoRun(sim, opts = {}) {
    const all = [];
    for (let k = 0; k < 400 && !sim.state.ended; k++) {
        const r = autoStep(sim, opts);
        all.push(...r.did);
        if (r.stuck) return { did: all, stuck: r.stuck };
    }
    return { did: all };
}
