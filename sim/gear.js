// ==========================================
// ★ 광추·유물 combat → 행동 순서·에너지·SP에 영향을 주는 효과만 연결
// - 광추: "key:a|b|c|d|e" (중첩 1~5), 유물: "2pc.key" / "4pc.key" (차원장신구는 접두어 없이 2세트)
// - 처치/피격/격파/확률/적 디버프 조건처럼 시뮬레이터에서 일어나지 않는 조건은 넣지 않는다
// ==========================================

import { debuffChance } from './generic.js?v=20261220i';

const U = (sim, ui) => sim.state.units[ui];
const D = (sim, ui) => sim.defs[ui];

// combat 배열 → { key: 값 } (중첩 단계 idx 적용, 숫자가 아니면 문자열 그대로)
function readCombat(combat, idx, prefixOk = () => true) {
    const map = {};
    for (const e of combat || []) {
        const i = e.indexOf(':');
        let key = i < 0 ? e : e.slice(0, i);
        const raw = i < 0 ? '' : e.slice(i + 1);
        const m = key.match(/^([24])pc\.(.+)$/);
        if (m) { if (!prefixOk(m[1])) continue; key = m[2]; }
        const parts = raw.split('|');
        const pick = parts[Math.min(idx, parts.length - 1)];
        const n = parseFloat(String(pick).replace('%', '').replace('+', ''));
        map[key] = Number.isFinite(n) && /^[+\-]?[\d.]+%?$/.test(String(pick).trim()) ? n : raw;
    }
    return map;
}

const others = (sim, ui) => sim.defs.map((_, j) => j).filter(j => j !== ui && !U(sim, j).departed);
const everyone = sim => sim.defs.map((_, j) => j).filter(j => !U(sim, j).departed);
const isAttackKey = (sim, ui, key) => sim.defs[ui].targetType(key) !== 'none';
function hitsOf(sim, who, key) {
    const t = sim.defs[who].targetType(key);
    const n = sim.enemyCount;
    return t === 'aoe' ? n : t === 'blast' ? Math.min(3, n) : t === 'single' ? 1 : 0;
}
// 아군 대상 필살기인지: 대상이 단일 아군이거나, 적에게 피해를 주지 않는 필살기
const ultOnAlly = (sim, ui) => /singleAlly|anyAlly/.test(String(D(sim, ui).raw('ultimateTarget') || '')) || D(sim, ui).targetType('ultimate') === 'none';
const st = (sim, ui, id) => { const g = U(sim, ui).gearState; return g[id] || (g[id] = {}); };
const turnId = (sim, ui) => U(sim, ui).counts.turns;
// 한 턴에 1회 (아무 아군 턴 기준: 행동 중인 아군과 그 턴 번호)
const anyTurnId = sim => `${sim.state.current}:${sim.state.current !== null ? sim.state.units[sim.state.current].counts.turns : -1}:${sim.state.t.toFixed(3)}`;

// 전투 스킬이 지정된 단일 아군 대상인지 (DB 키 또는 스킬 설명)
const singleAllySkillOf = d => /singleAlly/.test(String(d.raw('skillTarget') || '')) || /지정된 단일 아군|단일 아군 캐릭터/.test(d.descOf('skill'));

// ---------- 광추 ----------
function lightConeHandlers(lc, idx) {
    const v = readCombat(lc.combat, idx);
    const has = k => k in v;
    const id = `lc:${lc.name}`;
    const h = { label: lc.name };

    // 전투 스킬 포인트 최대치 (눈부신 파키의 세상: 파티 환락 캐릭터 1명당 1, 최대 3) — 전투 시작 전 상태 만들 때 읽음
    if (has('maxSpPerElationAlly')) h.spMaxBonus = (sim) => Math.min(v.maxSpBonusCap || 3, sim.defs.filter(x => x.isElation).length * v.maxSpPerElationAlly);

    // 전투 시작
    h.battleStart = (sim, ui) => {
        const d = D(sim, ui);
        if (has('battleStartEnergy')) sim.gainEnergy(ui, v.battleStartEnergy);
        if (has('waveStartEnergy')) sim.gainEnergy(ui, v.waveStartEnergy, { fixed: !!v.waveStartEnergyFixed });
        if (has('battleStartTeamEnergy')) everyone(sim).forEach(j => sim.gainEnergy(j, v.battleStartTeamEnergy));
        // 거울 속 지난날의 나: 웨이브 시작 모든 아군 에너지 — 에너지 회복효율 영향 없음 (붕스 위키 광추 문서 Gameplay Notes)
        if (has('waveStartTeamEnergy')) everyone(sim).forEach(j => sim.gainEnergy(j, v.waveStartTeamEnergy, { fixed: true }));
        if (has('battleStartAdvance')) sim.advance(ui, v.battleStartAdvance);
        if (has('buffTeamSpdPct') && String(v.buffTrigger) === 'battleStart') everyone(sim).forEach(j => sim.setSpeedMod(j, id, { pct: v.buffTeamSpdPct, turns: v.buffDuration || 2 }));
        if (has('battleStartSpdPct')) sim.setSpeedMod(ui, id, { pct: v.battleStartSpdPct });
        if (has('triggerSpdPct') && /battleStart/.test(String(v.trigger))) sim.setSpeedMod(ui, id, { pct: v.triggerSpdPct, turns: v.triggerDuration || 2 });
        if (has('battleStartTeamSpdFlat')) everyone(sim).forEach(j => sim.setSpeedMod(j, id, { flat: v.battleStartTeamSpdFlat, turns: v.battleStartDuration || 1 }));
        if (has('buffSelfEnergyRegen') && /battleStart/.test(String(v.buffTrigger))) sim.setErrMod(ui, id, { pct: v.buffSelfEnergyRegen, turns: v.buffDuration || 3 });
        if (has('spAmount') && /waveStart/.test(String(v.spTrigger))) sim.changeSP(ui, v.spAmount);
        // 두 번째 생명을 향해: 격파 특수효과 150% 이상이면 속도 증가
        if (has('condSpdPct') && has('condBreakEffectAtLeast') && d.breakEffect >= v.condBreakEffectAtLeast) sim.setSpeedMod(ui, id, { pct: v.condSpdPct });
    };

    h.onTurnStart = (sim, ui) => {
        if (has('turnStartEnergy')) {
            const s = st(sim, ui, id);
            // turnStartEnergyPerWave: 웨이브마다 N회만 (시뮬은 1웨이브)
            if (!has('turnStartEnergyPerWave') || (s.waveTurnEnergy || 0) < v.turnStartEnergyPerWave) {
                s.waveTurnEnergy = (s.waveTurnEnergy || 0) + 1;
                sim.gainEnergy(ui, v.turnStartEnergy, { fixed: !!v.turnStartEnergyFixed });
            }
        }
        // 등가교환: 에너지 50% 미만인 다른 아군 1명 (가장 낮은 아군으로 계산)
        if (has('turnStartAllyEnergy')) {
            const cand = others(sim, ui).filter(j => sim.defs[j].maxEnergy > 0 && !sim.defs[j].uniqueResource && U(sim, j).energy < sim.defs[j].maxEnergy * 0.5);
            cand.sort((a, b) => U(sim, a).energy / sim.defs[a].maxEnergy - U(sim, b).energy / sim.defs[b].maxEnergy);
            // 등가교환: 고정 수치라 장착자·받는 아군의 에너지 회복효율 영향 없음
            if (cand.length) sim.gainEnergy(cand[0], v.turnStartAllyEnergy, { fixed: true });
        }
    };

    h.afterAction = (sim, ui, key) => {
        const d = D(sim, ui);
        const s = st(sim, ui, id);
        const attack = isAttackKey(sim, ui, key);
        if (has('skillEnergy') && /skill/i.test(key) && (!v.skillEnergyOncePerTurn || s.skillTurn !== turnId(sim, ui))) { s.skillTurn = turnId(sim, ui); sim.gainEnergy(ui, v.skillEnergy); }
        if (has('skillTeamEnergy') && /skill/i.test(key)) everyone(sim).forEach(j => sim.gainEnergy(j, v.skillTeamEnergy));
        if (has('basicNextAdvance') && /^(basic|enhancedBasic\d*)$/.test(key)) sim.advance(ui, v.basicNextAdvance);
        if (attack) gearAttack(sim, ui, key, v, has, id);
        // 인법첩: 필살기 후 일반 공격 2회 행동 게이지 증가
        if (has('buffAdvance') && /^(basic|enhancedBasic\d*)$/.test(key) && s.basicsLeft > 0) { s.basicsLeft--; sim.advance(ui, v.buffAdvance); }
        // 대지로 돌아온 비행: 단일 아군 대상 전투 스킬
        if (/skillOrUltOnSingleAlly/.test(String(v.trigger)) && key === 'skill' && d.singleAllySkill && /singleAlly/.test(String(d.raw('skillTarget') || ''))) singleAllyTrigger(sim, ui, v, s);
        // 태양보다 밝게: 일반 공격 시 중첩 (최대 2, 2턴) → 에너지 회복효율
        if (has('stackEnergyRegen') && String(v.stackTrigger) === 'basic' && /^(basic|enhancedBasic\d*)$/.test(key)) {
            s.stacks = Math.min(v.stackMax || 2, (U(sim, ui).errMods[id] ? s.stacks || 0 : 0) + 1);
            sim.setErrMod(ui, id, { pct: v.stackEnergyRegen * s.stacks, turns: v.stackDuration || 2 });
        }
        // 그녀의 불꽃을 잊지 말라: 약점 부여 시 SP 1 (필살기마다 1회)
        if (has('implantWeaknessSP') && /약점을 (부여|추가)|약점이 추가/.test(d.descOf(key)) && !s.implantUsed) { s.implantUsed = true; sim.changeSP(ui, v.implantWeaknessSP); }
        // 갤럭시 시티: 일반 공격 3회마다 [자신에게 단일 필살기 웃음 포인트] 횟수 초기화
        if (has('selfSingleUltPunchline') && /^(basic|enhancedBasic\d*)$/.test(key)) { s.galaxyBasics = (s.galaxyBasics || 0) + 1; if (s.galaxyBasics >= (v.resetAfterBasicCount || 3)) { s.galaxyBasics = 0; s.galaxyUsed = 0; } }
        // 「아하」가 처음 울리는 순간: 다른 단일 아군에게 전투 스킬 → 웃음 포인트 (발동 후 자기 턴 1번 동안 재발동 불가)
        if (has('skillPunchline') && String(v.skillTarget) === 'otherSingleAlly' && key === 'skill' && singleAllySkillOf(d)) {
            const t = turnId(sim, ui);
            if (s.ahaLcTurn === undefined || t - s.ahaLcTurn > 1) { s.ahaLcTurn = t; sim.addPunchline(v.skillPunchline, ui); }
        }
    };

    h.afterUlt = (sim, ui, key) => {
        const d = D(sim, ui);
        const s = st(sim, ui, id);
        if (has('ultSP')) sim.changeSP(ui, v.ultSP);
        if (has('ultAttackSP') && isAttackKey(sim, ui, key || 'ultimate')) sim.changeSP(ui, v.ultAttackSP);
        if (has('ultSpdPct')) sim.setSpeedMod(ui, id, { pct: v.ultSpdPct, turns: v.ultDuration || 2 });
        if (has('ultTeamSpdFlat')) everyone(sim).forEach(j => sim.setSpeedMod(j, id, { flat: v.ultTeamSpdFlat, turns: v.ultDuration || 1 }));
        if (has('ultTeamAdvance')) everyone(sim).forEach(j => sim.advance(j, v.ultTeamAdvance));
        if (has('buffAdvance') && String(v.buffTrigger) === 'ultimate') s.basicsLeft = v.buffBasicCount || 2;
        if (has('condSP') && has('condUltEnergyAtLeast') && d.maxEnergy >= v.condUltEnergyAtLeast) sim.changeSP(ui, v.condSP);
        // 보답 없는 왕관: 에너지 최대치 300 이상이면 '에너지 최대치의 10%'를 고정으로 회복 (에충 영향 없음)
        if (has('condEnergyRestore') && has('condMaxEnergyAtLeast') && d.maxEnergy >= v.condMaxEnergyAtLeast) sim.gainEnergy(ui, d.maxEnergy * v.condEnergyRestore / 100, { fixed: true });
        if (has('condUltSP') && has('condBreakEffectAtLeast') && d.breakEffect >= v.condBreakEffectAtLeast) sim.changeSP(ui, v.condUltSP);
        if (has('implantWeaknessSP')) s.implantUsed = false;
        if (/skillOrUltOnSingleAlly/.test(String(v.trigger)) && /singleAlly/.test(String(d.raw('ultimateTarget') || ''))) singleAllyTrigger(sim, ui, v, s);
        if (has('buffSelfEnergyRegen') && /ultimateOnAlly/.test(String(v.buffTrigger)) && ultOnAlly(sim, ui)) sim.setErrMod(ui, id, { pct: v.buffSelfEnergyRegen, turns: v.buffDuration || 3 });
        // 찬란하게 빛나는 밤: 필살기 때 [노래] 중첩 소모
        if (has('stackEnergyRegen') && String(v.stackTrigger) === 'allyAttack' && v.buffConsumesStacks) { s.stacks = 0; sim.clearErrMod(ui, id); }
        if (isAttackKey(sim, ui, key || 'ultimate')) gearAttack(sim, ui, key || 'ultimate', v, has, id);
        countAllyUlt(sim, ui, v, has, s);
        // 갤럭시 시티: 자신에게 거는 단일 필살기 → 웃음 포인트 (일반 공격 3회 전까지 1회)
        const ultT = String(d.raw('ultimateTarget') || '');
        if (has('selfSingleUltPunchline') && (/^self/i.test(ultT) || sim.allyTargetOf(ui) === ui) && (s.galaxyUsed || 0) < (v.selfSingleUltMaxTimes || 1)) {
            s.galaxyUsed = (s.galaxyUsed || 0) + 1;
            sim.addPunchline(v.selfSingleUltPunchline, ui);
        }
    };

    // 아군 공격 (찬란하게 빛나는 밤: 아군 공격마다 [노래] 1중첩 → 에너지 회복효율)
    h.onAnyAttack = (sim, ui, who) => {
        if (has('debuffAttackerSpdPct') && st(sim, ui, id).honmi) sim.setSpeedMod(who, `${id}:honmi`, { pct: v.debuffAttackerSpdPct, turns: v.debuffAttackerSpdDuration || 3 });
        if (!(has('stackEnergyRegen') && String(v.stackTrigger) === 'allyAttack')) return;
        const s = st(sim, ui, id);
        s.stacks = Math.min(v.stackMax || 5, (s.stacks || 0) + 1);
        sim.setErrMod(ui, id, { pct: v.stackEnergyRegen * s.stacks });
    };

    h.onFollowup = (sim, ui, who) => { if (who === ui && has('followupEnergy')) sim.gainEnergy(ui, v.followupEnergy); };

    // ---- 광추가 적에게 디버프를 거는지 (아케론 [꿈 조각], 페라 특성, 「초보자 임무 시작 전」 등이 사용) ----
    //  보스가 행동하지 않아 디버프 지속 턴이 줄지 않으므로, '그 상태가 아닐 때만' 거는 광추는 적마다 한 번씩만 건다
    const desc = String((lc.skill && lc.skill.desc) || lc.skill || '');
    const onlyIfNot = /아닐 경우|상태가 아니면|보유하지 않은/.test(desc) || /WithoutCode/.test(String(v.debuffTargets || ''));
    h.debuffOnAbility = (sim, ui, key, a) => {
        const trig = String(v.debuffTrigger || '');
        let fires = false;
        let chance = has('debuffChance') ? v.debuffChance : 100;
        if (/^(hit|attack|attacked)$/.test(trig)) fires = a.attack;
        else if (trig === 'basic|skill|ultimate') fires = a.attack && !a.followup && /^(basic|skill|ultimate|enhanced(Basic|Skill|Ultimate)\d*)$/.test(key);
        else if (trig === 'skillAttack') fires = a.attack && !a.followup && /^(skill|enhancedSkill\d*)$/.test(key);
        else if (trig === 'ultimateAttack') fires = a.attack && !a.followup && /^(ultimate|enhancedUltimate)$/.test(key);
        else if (trig === 'followup') fires = !!a.followup;
        else if (has('followupDebuffChance')) { fires = !!a.followup; chance = v.followupDebuffChance; }
        else if (v.debuffCondTargetHasOwnDebuff) fires = a.attack && !!(sim.state.enemyDebuff && sim.state.enemyDebuff.by.includes(ui));
        // 모든 적 받는 피해 증가(지속 턴 있음 = 디버프): 기억 정령 스킬 시 / 환락 스킬 시
        else if (has('memoSkillAllEnemyDmgTaken')) fires = !!a.memo;
        else if (has('elationSkillAllEnemyDmgTaken') || has('elationSkillAllEnemyElationDmgTaken')) {
            fires = !!a.elation && (!v.elationSkillOnAllAllies || /모든 아군/.test(D(sim, ui).descOf(key)));
        }
        if (!fires) return false;
        const s = st(sim, ui, id);
        if (onlyIfNot) {
            if ((s.debuffed || 0) >= sim.enemyCount) return false;
            s.debuffed = Math.min(sim.enemyCount, (s.debuffed || 0) + Math.max(1, a.followup ? 1 : hitsOf(sim, ui, key)));
        }
        if (!debuffChance(sim, ui, chance)) { if (onlyIfNot) s.debuffed--; return false; }
        const turns = has('debuffDuration') ? v.debuffDuration : (has('memoSkillDuration') ? v.memoSkillDuration : (has('elationSkillDuration') ? v.elationSkillDuration : 2));
        if (onlyIfNot) s.left = turns;
        return { def: has('debuffDefDown'), turns };
    };
    // 보스 턴이 끝나면 지속 턴 감소 → '그 상태가 아닐 때만' 거는 광추는 풀린 뒤 다시 걸 수 있음
    h.onEnemyTurnEnd = (sim, ui) => {
        if (!onlyIfNot) return;
        const s = st(sim, ui, id);
        if (s.debuffed && --s.left <= 0) s.debuffed = 0;
    };

    // 기억 정령
    h.onSummonCreated = (sim, ui, owner) => {
        if (owner !== ui) return;
        const s = st(sim, ui, id);
        if (!s.firstMemo && (has('firstMemoSummonSP') || has('firstMemoSummonEnergy'))) {
            s.firstMemo = true;
            if (has('firstMemoSummonSP')) sim.changeSP(ui, v.firstMemoSummonSP);
            if (has('firstMemoSummonEnergy')) sim.gainEnergy(ui, v.firstMemoSummonEnergy);
        }
    };
    h.onSummonGone = (sim, ui, owner) => {
        if (owner !== ui) return;
        const s = st(sim, ui, id);
        if (has('memoGoneEnergy')) sim.gainEnergy(ui, v.memoGoneEnergy);
        if (has('memoGoneAdvance') && !s.memoGoneUsed) { if (v.memoGoneMaxTimes) s.memoGoneUsed = true; sim.advance(ui, v.memoGoneAdvance); }
    };
    if (has('memoGoneResetOn')) {
        const prev = h.afterUlt;
        h.afterUlt = (sim, ui, key) => { prev(sim, ui, key); st(sim, ui, id).memoGoneUsed = false; };
    }

    // 환락 스킬
    h.onElationSkill = (sim, ui) => {
        const s = st(sim, ui, id);
        if (has('elationSkillEnergy')) sim.gainEnergy(ui, v.elationSkillEnergy, { fixed: !!v.elationSkillEnergyFixed });
        // [바람길]: 지속 시간 표기가 없음 → 한 번 얻으면 유지 (중첩 없음)
        if (has('buffSpdPct') && String(v.buffTrigger) === 'elationSkill') sim.setSpeedMod(ui, id, { pct: v.buffSpdPct });
        if (has('spAmount') && /elationSkill3/.test(String(v.spTrigger))) { s.elation = (s.elation || 0) + 1; if (s.elation % 3 === 0) sim.changeSP(ui, v.spAmount); }
    };
    // 꿈의 몽타주: 약점 격파 상태의 적을 공격하면 에너지 (턴마다 2회)
    if (has('condAttackEnergy') && String(v.condTargetState) === '약점 격파') {
        const prev = h.onAnyAttack;
        h.onAnyAttack = (sim, ui, who, opts) => {
            if (prev) prev(sim, ui, who, opts);
            if (who !== ui || !sim.enemyBroken(0)) return;
            const s = st(sim, ui, id + ':montage');
            const t = anyTurnId(sim);
            if (s.turn !== t) { s.turn = t; s.n = 0; }
            if (s.n >= (v.condMaxPerTurn || 2)) return;
            s.n++;
            sim.gainEnergy(ui, v.condAttackEnergy);
        };
    }
    // 바다는 왜 노래하는가: [혼미]가 걸린 뒤 (보스가 행동하지 않아 유지)
    if (has('debuffAttackerSpdPct')) {
        const prevDebuff = h.debuffOnAbility;
        h.debuffOnAbility = (sim, ui, key, a) => { const r = prevDebuff(sim, ui, key, a); if (r) st(sim, ui, id).honmi = true; return r; };
    }
    // 별이 밤하늘을 밝힐 때: 전투 지원 스킬 발동 시 에너지 6 (장착자 = 전투 지원 스킬을 가진 히메코·노바)
    if (has('supportSkillEnergy')) {
        h.onAssist = (sim, ui) => { sim.gainEnergy(ui, v.supportSkillEnergy); };
        h.onFreeAssist = (sim, ui) => { sim.gainEnergy(ui, v.supportSkillEnergy); };
    }
    // 꿈은 어디로 돌아가야 하는가: 장착자의 격파 피해 → [궤멸] (적 속도 20%, 2턴)
    if (has('debuffSpdDown') && String(v.debuffTrigger) === 'breakDmg') {
        h.onWeaknessBreak = (sim, ui, breaker, e) => { if (breaker === ui) sim.slowEnemy(e, id, v.debuffSpdDown, v.debuffDuration || 2); };
    }
    // 누월재운의 뜻: 전투 시작·장착자 턴 시작마다 랜덤 효과 1개 (직전과 다른 것) — 행동 순서에는 에너지 회복효율만 영향
    if (has('randomTeamEnergyRegen')) {
        const pool = String(v.randomBuffPool || 'atk|critDmg|energyRegen').split('|');
        const roll = (sim, ui) => {
            const s = st(sim, ui, id);
            const cand = pool.filter(x => x !== s.cloud);
            s.cloud = cand[Math.floor(sim.rand() * cand.length)];
            everyone(sim).forEach(j => { if (s.cloud === 'energyRegen') sim.setErrMod(j, id, { pct: v.randomTeamEnergyRegen }); else sim.clearErrMod(j, id); });
            sim.log(`${lc.name}: ${s.cloud === 'energyRegen' ? '모든 아군 에너지 회복효율' : s.cloud === 'atk' ? '모든 아군 공격력' : '모든 아군 치명타 피해'}`);
        };
        const prevBS = h.battleStart, prevTS = h.onTurnStart;
        h.battleStart = (sim, ui) => { prevBS(sim, ui); roll(sim, ui); };
        h.onTurnStart = (sim, ui) => { prevTS(sim, ui); roll(sim, ui); };
    }
    return h;
}

// 공격 시 공통 (광추)
function gearAttack(sim, ui, key, v, has, id) {
    const s = st(sim, ui, id);
    const tid = turnId(sim, ui);
    const hits = hitsOf(sim, ui, key);
    // 초보자 임무 시작 전: 방어력 감소 상태의 적 공격 시 에너지
    // (이번 공격 '전'에 이미 방어력이 감소해 있어야 함 — 이번 공격이 거는 감소는 다음 공격부터)
    if (has('condAttackEnergy') && v.condTargetState === '방어력 감소' && sim.enemyDefReduced()) sim.gainEnergy(ui, v.condAttackEnergy);
    if (has('attackEnergy') && (!v.attackEnergyOncePerTurn || s.atkTurn !== tid)) { s.atkTurn = tid; sim.gainEnergy(ui, v.attackEnergy); }
    if (has('triggerEnergy') && /attack/.test(String(v.trigger)) && (!v.triggerOncePerTurn || s.trigTurn !== tid)) { s.trigTurn = tid; sim.gainEnergy(ui, v.triggerEnergy); }
    if (has('perOtherEnemyHitEnergy')) sim.gainEnergy(ui, v.perOtherEnemyHitEnergy * Math.min(v.perAttackEnergyMaxTimes || 3, hits));
    if (has('attackSpdPct')) { s.spdStacks = Math.min(v.attackSpdMaxStacks || 3, (s.spdStacks || 0) + 1); sim.setSpeedMod(ui, `lc-atkspd`, { pct: v.attackSpdPct * s.spdStacks }); }
    // 멈추지 않는 연산: 적 3기 이상 명중 시 속도 (1턴)
    if (has('condSpdPct') && has('condHitEnemiesAtLeast') && hits >= v.condHitEnemiesAtLeast) sim.setSpeedMod(ui, 'lc-hitspd', { pct: v.condSpdPct, turns: v.condDuration || 1 });
}

function singleAllyTrigger(sim, ui, v, s) {
    if (v.triggerEnergy) sim.gainEnergy(ui, v.triggerEnergy);
    if (v.everyTwoTriggersSP) { s.trig = (s.trig || 0) + 1; if (s.trig % 2 === 0) sim.changeSP(ui, v.everyTwoTriggersSP); }
}

// 아직 전투는 끝나지 않았다: 장착자가 필살기를 쓰면 SP 1 (필살기 2회마다 1번: 1·3·5번째)
function countAllyUlt(sim, ui, v, has, s) {
    if (!has('allyUltSP') || !ultOnAlly(sim, ui)) return;   // 아군에게 쓰는 필살기일 때만
    s.ults = (s.ults || 0) + 1;
    if (s.ults % (v.allyUltSPEveryNthUlt || 2) === 1) sim.changeSP(ui, v.allyUltSP);   // 첫 번째, 세 번째 … 에 회복
}

// ---------- 유물 / 차원장신구 ----------
function relicHandlers(set, pc4) {
    const v = readCombat(set.combat, 0, p => p === '2' || pc4);
    const has = k => k in v;
    const id = `relic:${set.name}`;
    const h = { label: set.name };
    const memoOnField = (sim, ui) => sim.hasSummon(ui);

    h.battleStart = (sim, ui) => {
        const d = D(sim, ui);
        let condOk = true;
        if (has('condSpdAtLeast')) condOk = d.townSpd >= v.condSpdAtLeast;
        if (has('condElationAtLeast')) condOk = d.elation ? d.elation >= v.condElationAtLeast : d.isElation;
        if (has('battleStartAdvance') && condOk) sim.advance(ui, v.battleStartAdvance);
        if (has('battleStartSP')) sim.changeSP(ui, v.battleStartSP);
        updateMemoSpeed(sim, ui);
    };
    const updateMemoSpeed = (sim, ui) => {
        if (has('teamSpdPct') && v.condMemoOnField) everyone(sim).forEach(j => memoOnField(sim, ui) ? sim.setSpeedMod(j, 'relic-amphoreus', { pct: v.teamSpdPct }) : sim.clearSpeedMod(j, 'relic-amphoreus'));
        if (has('condSpdPct') && v.condMemoOnField) memoOnField(sim, ui) ? sim.setSpeedMod(ui, id, { pct: v.condSpdPct }) : sim.clearSpeedMod(ui, id);
    };
    h.onSummonCreated = (sim, ui, owner) => { if (owner === ui) updateMemoSpeed(sim, ui); };
    h.onSummonGone = (sim, ui, owner) => { if (owner === ui) updateMemoSpeed(sim, ui); };

    h.afterUlt = (sim, ui) => {
        if (has('ultAdvance')) sim.advance(ui, v.ultAdvance);
        if (has('ultOnAllyTeamSpdPct') && ultOnAlly(sim, ui)) everyone(sim).forEach(j => sim.setSpeedMod(j, 'relic-messenger', { pct: v.ultOnAllyTeamSpdPct, turns: v.buffDuration || 1 }));
        if (healsAllies(sim, ui, 'ultimate')) healerTrigger(sim, ui);
    };
    // 태양과 번개의 여전사: 장착자(또는 기억 정령)가 자신 외의 아군을 치유하면 [단비] — 속도 6% 2턴, 턴마다 1회
    //  시뮬레이터가 실제로 계산하는 치유(sim.heal) + 스킬 설명에 '아군 … HP 회복'이 있는 행동
    const healerTrigger = (sim, ui) => {
        if (!(has('buffSpdPct') && String(v.buffTrigger) === 'healOtherAlly')) return;
        const s = st(sim, ui, id);
        const t = anyTurnId(sim);
        if (s.turn === t) return;
        s.turn = t;
        sim.setSpeedMod(ui, id, { pct: v.buffSpdPct, turns: v.buffDuration || 2 });
    };
    // 아군을 대상으로 하는 스킬이면서, 'HP … 회복' 문장이 있으면 치유로 본다 (자신만 회복하는 문장은 제외)
    const healsAllies = (sim, ui, key) => {
        const t = D(sim, ui).descOf(key);
        if (!/아군|동료/.test(t)) return false;
        return t.split(/\.(?!\d)/).some(sen => /(HP|체력)/.test(sen) && /회복/.test(sen) && !/^\s*자신/.test(sen) && !/자신의 HP/.test(sen));
    };
    h.afterAction = (sim, ui, key) => { if (healsAllies(sim, ui, key)) healerTrigger(sim, ui); };
    h.onHealGiven = (sim, ui, target, amount, src) => { if (src === ui && target !== ui && amount > 0) healerTrigger(sim, ui); };
    // 유성을 쫓는 괴도 4세트: 적의 약점을 격파한 후 에너지 3
    if (has('weaknessBreakEnergy')) h.onWeaknessBreak = (sim, ui, breaker) => { if (breaker === ui) sim.gainEnergy(ui, v.weaknessBreakEnergy); };
    return h;
}

// gearData → 핸들러 배열
export function buildGear(gearData) {
    const out = [];
    if (gearData.lightCone && gearData.lightCone.combat) out.push(lightConeHandlers(gearData.lightCone, Math.max(0, Math.min(4, (gearData.superimpose || 1) - 1))));
    for (const r of gearData.relics || []) if (r.data && r.data.combat) out.push(relicHandlers(r.data, !!r.pc4));
    return out;
}
