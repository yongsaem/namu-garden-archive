// ==========================================
// ★ 공통 규칙 + 가벼운 개별 규칙
// - UNIVERSAL: 모든 캐릭터에 적용되는 combat 키 규칙 (행적 추가 에너지, 턴 시작 에너지, 첫 전투 스킬 SP 등)
//   고유 메커니즘이 같은 키를 직접 처리하면 mech.handles 에 키 이름을 적어서 중복을 막는다
// - GENERIC: 고유 메커니즘(mechanics.js)이 없는 캐릭터의 행동 순서·에너지·SP 관련 효과
// 처치/피격/적 턴(지속 피해 발동)/격파/확률에 따른 효과는 이 시뮬레이터에서 일어나지 않으므로 넣지 않는다
// ==========================================

import { ascVal } from './ascension.js?v=20261220i';

const D = (sim, ui) => sim.defs[ui];
const U = (sim, ui) => sim.state.units[ui];
const M = (sim, ui) => sim.state.units[ui].m;
// 공통 규칙 전용 상태 (고유 메커니즘 상태와 섞이지 않게)
const G = (sim, ui) => { const m = sim.state.units[ui].m; return m.__g || (m.__g = {}); };

// 출처 접두어(passive2, e4, talent …)를 뗀 이름이 body 인 키들의 값 합계 (성혼·비술 조건 적용)
function bodySum(d, body) {
    let sum = 0;
    for (const k of d.combatKeys) {
        if (k.body !== body) continue;
        if (d.mech && d.mech.handles && d.mech.handles.includes(k.key)) continue;
        sum += d.c(k.key, 0);
    }
    return sum;
}
function bodyKeys(d, re) { return d.combatKeys.filter(k => re.test(k.body) && !(d.mech && d.mech.handles && d.mech.handles.includes(k.key))); }

// 행동 하나가 명중하는 적 수 (전체/확산/단일 + 적 수 설정)
function hitsOf(sim, who, key) {
    const type = sim.defs[who].targetType(key);
    const n = sim.enemyCount;
    return type === 'aoe' ? n : type === 'blast' ? Math.min(3, n) : type === 'single' ? 1 : 0;
}
const isAttack = (sim, ui, key) => sim.defs[ui].targetType(key) !== 'none';
const others = (sim, ui) => sim.defs.map((_, j) => j).filter(j => j !== ui && !U(sim, j).departed);
const everyone = sim => sim.defs.map((_, j) => j).filter(j => !U(sim, j).departed);
const tierIdx = d => d.eidolon >= 5 ? 2 : d.eidolon >= 3 ? 1 : 0;

// ---- 공통 규칙 ----
// 약점 속성 이름 (combat 값 → 한국어)
const ELEMENT_KO = { physical: '물리', fire: '화염', ice: '얼음', lightning: '번개', wind: '바람', quantum: '양자', imaginary: '허수' };
const ALL_ELEMENTS = ['물리', '화염', '얼음', '번개', '바람', '양자', '허수'];
// {행동}ImplantWeakness:<속성> (반디 강화 전투 스킬, 부트힐 필살기, 아처 E2 필살기) → 공격 중 약점 부여
// 비술 키는 'technique' 접두어를 뗀 이름으로 저장되어 있음
function techKey(d, body) { return d.combatKeys.find(k => k.gate === 'technique' && k.body === body); }
function implantByKeys(sim, ui, key) {
    const d = D(sim, ui);
    bodyKeys(d, new RegExp(`^${key}ImplantWeakness$`)).forEach(k => {
        const el = ELEMENT_KO[String(d.raw(k.key) || '').trim()];
        if (el) sim.implantWeakness(ui, [el], bodySum(d, `${key}WeaknessDuration`) || 2, { attack: true });
    });
    // 부트힐: 비술 사용 후 첫 전투 스킬 → 물리 약점
    if (key === 'skill' && !G(sim, ui).techSkillImplant) {
        const k = techKey(d, 'firstSkillImplantWeakness');
        if (k) {
            G(sim, ui).techSkillImplant = true;
            const el = ELEMENT_KO[String(d.raw(k.key) || '').trim()];
            if (el) sim.implantWeakness(ui, [el], d.c('techniqueWeaknessDuration', 2), { attack: true });
        }
    }
}

function afterAny(sim, ui, key) {
    const d = D(sim, ui);
    const g = G(sim, ui);
    implantByKeys(sim, ui, key);
    // {행동}ExtraEnergy : 행동 후 추가 에너지 (행적)
    const ex = bodySum(d, `${key}ExtraEnergy`);
    if (ex) sim.gainEnergy(ui, ex);
    // {행동}ExtraSP : 행동 후 추가 SP (스파클 e4 등)
    const exSP = bodySum(d, `${key}ExtraSP`);
    if (exSP) sim.changeSP(ui, exSP);
    // 행적으로 붙은 {행동}SP (개척자·환락 passive2UltimateSP, 효광 passive2ElationSP 는 환락 스킬 쪽에서)
    // (청작 행적처럼 턴마다 1회로 보고, 같은 턴에 여러 번 써도 한 번만)
    const trSP = bodyKeys(d, new RegExp(`^${key}SP$`)).filter(k => k.gate === 'trace').reduce((a, k) => a + d.c(k.key, 0), 0);
    const turnId = U(sim, ui).counts.turns;
    if (trSP && g[`trSP_${key}`] !== turnId) { g[`trSP_${key}`] = turnId; sim.changeSP(ui, trSP); }
    // 첫 전투 스킬 SP 환급 (아낙사·개척자·화합 e1, 망귀인 행적)
    if (key === 'skill' && !g.firstSkillDone) {
        g.firstSkillDone = true;
        const f = bodySum(d, 'firstSkillSP');
        if (f) sim.changeSP(ui, f);
    }
    // 필살기 대상 아군 에너지 (정운 50, 선데이 최대치 20%(최소 40), 로빈·서머레토)
    if (/^(ultimate|enhancedUltimate)$/.test(key)) {
        const flat = bodySum(d, 'ultimateTargetEnergy') + bodySum(d, 'ultimateTargetExtraEnergy');
        const pct = bodySum(d, 'ultimateTargetEnergyPercent');
        if (flat || pct) {
            const t = sim.targetOf(ui);
            if (t >= 0 && t !== ui) {
                let amt = flat + sim.defs[t].maxEnergy * pct / 100;
                if (pct) amt = Math.max(amt, bodySum(d, 'ultimateEnergyMin'));
                sim.gainEnergy(t, amt, { fixed: true });
            }
        }
        // 개척자·환락: 환락이 아닌 대상은 행동 게이지 50%
        const na = bodySum(d, 'ultimateTargetNoElationAdvance');
        if (na) { const t = sim.allyTargetOf(ui); if (t >= 0 && !sim.defs[t].isElation) sim.advance(t, na); }
    }
    // {행동}NextActionAdvance : 그 행동 후 다음 행동 게이지 증가 (브로냐 특성, 제레 행적)
    const adv = bodySum(d, `${key}NextActionAdvance`) + bodySum(d, `after${key[0].toUpperCase()}${key.slice(1)}NextActionAdvance`);
    if (adv) sim.advance(ui, adv);
}

// 기억 정령 스킬로 행동하는 소환체 id (복순이·신군·부원처럼 추가 공격으로 처리되는 소환물은 제외)
const MEMO_IDS = { mem: 'memoSkill', servant: 'memoSkill', longnight: 'memoSkill', ika: 'memoSkill', session: 'memoSkill' };

// 어벤츄린·웨이브 [열의]: 문턱(10, E1 10·20·30, E2 10~50)을 넘을 때마다 환락 스킬 즉시 1회 (웃음 포인트 20 고정)
function waveHeat(sim, ui, n) {
    if (!n) return;
    const d = D(sim, ui);
    const m = M(sim, ui);
    const max = d.c('e2HeatMax', 0) || d.c('heatMax', 30);
    const th = String(d.raw('e2HeatThresholds') || d.raw('e1HeatThresholds') || d.raw('heatThresholds') || '10').split('|').map(Number);
    const before = m.heat;
    m.heat = Math.min(max, m.heat + n);
    th.filter(t => before < t && m.heat >= t).forEach(t => {
        sim.log(`어벤츄린·웨이브: 열의 ${t} → 환락 스킬 (웃음 포인트 ${d.c('heatThresholdFixedPunchline', 20)} 고정)`);
        sim.castElationSkill(ui, d.c('heatThresholdFixedPunchline', 20));
        if (d.has('heatThresholdEnhanceNextAhaSkill')) m.enhNext = true;
    });
}
function waveTeamSpeed(sim, ui) {
    const m = M(sim, ui);
    const pct = m.soloAha ? ascVal(sim, '어벤츄린·웨이브', 'teamSpd') : 0;
    if (m.ascSpd === pct) return;
    m.ascSpd = pct;
    sim.defs.forEach((_, j) => { if (pct) sim.setSpeedMod(j, 'wave-ascension', { pct }); else sim.clearSpeedMod(j, 'wave-ascension'); });
}

// 스파키 [상호작용 함정] 선물: 슈퍼 = 웃음 포인트 2 + SP 2 (+환락만상: 절묘한 솜씨 10pt당 쾌감 1, 최대 8/12), 일반 = 웃음 포인트 1
function sparxieGift(sim, ui, superGift) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.traps++;
    if (superGift) {
        const per = ascVal(sim, '스파키', 'giftPer');
        const extra = per ? Math.min(ascVal(sim, '스파키', 'giftMax'), Math.floor(U(sim, ui).bangerPts / per) * ascVal(sim, '스파키', 'giftExtra')) : 0;
        sim.addPunchline(d.c('enhancedSkillSuperGiftPunchline', 2) + extra, ui);
        sim.changeSP(ui, d.c('enhancedSkillSuperGiftSP', 2));
        if (extra) sim.log(`스파키 환락만상: 슈퍼 선물 쾌감 포인트 +${extra}`);
    } else {
        sim.addPunchline(d.c('enhancedSkillNormalGiftPunchline', 1), ui);
    }
}

export const UNIVERSAL = {
    // 비술로 전투 시작 시 약점 부여: 반디(화염), 아낙사(전투를 시작한 캐릭터의 속성)
    battleStart(sim, ui) {
        const d = D(sim, ui);
        const dur = d.c('techniqueWeaknessDuration', 2);
        ['waveStartImplantWeakness', 'implantWeakness'].forEach(body => {
            const k = techKey(d, body);
            if (!k) return;
            const v = String(d.raw(k.key) || '').trim();
            const el = v === 'attackerElement' ? sim.defs[sim.initiator].element : ELEMENT_KO[v];
            // 필드에서 쓴 비술이라 전투 중 '공격 발동'으로 보지 않음 (달리아 행적 에너지 X, 속도 O)
            if (el) sim.implantWeakness(ui, [el], dur, { attack: false });
        });
        // 비술: 전투 시작 시 [훌륭한 솜씨에는 보상을] (에바네시아 20pt 등)
        const tb = d.c('techniqueBanger', 0);
        if (tb && d.useTech) sim.gainBanger(ui, tb, { src: 'technique' });
    },
    // [훌륭한 솜씨에는 보상을] 지속 시간 연장 (에바네시아 E6 +1턴)
    bangerExtraDuration(sim, ui) { return bodySum(D(sim, ui), 'bangerExtraDuration') || undefined; },
    onSummonAction(sim, ui, owner, id) { if (ui === owner && MEMO_IDS[id]) sim.memoSkillUsed(owner, MEMO_IDS[id]); },
    // 초과 에너지 최대치: 세이버 행적 120 (E6 200), 천야·블레이드 행적 80
    energyOverflow(sim, ui) {
        const d = D(sim, ui);
        const n = d.c('e6OverflowEnergyMax', 0) || d.c('passive2OverflowEnergyMax', 0) || d.c('passive1OverflowEnergyMax', 0);
        return n || undefined;
    },
    // ---- 약점 격파 (설정에서 적 강인성을 넣었을 때) ----
    // 적이 격파될 때: 개척자·화합 에너지 10, 망귀인 E2 에너지 3, 소상 속도 20%, 라파 에너지 10(정예 이상), 은랑 [결함], 반디 카운트다운 지연·E2 보너스 턴
    onWeaknessBreak(sim, ui, breaker, e, key) {
        const d = D(sim, ui);
        if (d.has('talentEnergyPerBrokenEnemy')) sim.gainEnergy(ui, d.c('talentEnergy', 10));
        if (d.has('e2WeaknessBreakEnergy')) sim.gainEnergy(ui, d.c('e2WeaknessBreakEnergy', 3));
        if (d.has('talentBreakSpeedPercent')) {
            const g = G(sim, ui);
            const max = d.c('e6SpeedMaxStacks', 1);
            g.sushangStacks = Math.min(max, (g.sushangStacks || 0) + 1);
            sim.setSpeedMod(ui, 'sushang-talent', { pct: d.c('talentBreakSpeedPercent', 20) * g.sushangStacks, turns: d.c('talentSpeedDuration', 2) });
        }
        if (d.has('passive1EliteBreakEnergy')) sim.gainEnergy(ui, d.c('passive1EliteBreakEnergy', 10));   // 보스는 정예급 이상
        if (d.has('passive1BreakBugChance') && debuffChance(sim, ui, d.c('passive1BreakBugChance', 100))) {
            sim.markDebuffBy(ui, false, 3);
            sim.hookAll('onDebuffApplied', ui, 'talent', {});
        }
        // 반디: 완전연소 중 강화 공격으로 격파 → 카운트다운 행동 게이지 10% 감소 (완전연소마다 3회), E2 보너스 턴 (턴마다 1회)
        if (breaker === ui && d.name === '반디' && /^enhanced(Basic|Skill)$/.test(key) && M(sim, ui).combustion) {
            const g = G(sim, ui);
            const ultNo = U(sim, ui).counts.ultimate;
            if (g.ffUlt !== ultNo) { g.ffUlt = ultNo; g.ffDelay = 0; }
            const cd = sim.getEntity('firefly-countdown');
            if (cd && g.ffDelay < 3 && d.has('passive1BreakCountdownDelay')) {
                g.ffDelay++;
                cd.av += (10000 / cd.spd) * d.c('passive1BreakCountdownDelay', 10) / 100;
                sim.log('반디: 완전연소 카운트다운 지연');
            }
            const turnNo = U(sim, ui).counts.turns;
            if (d.has('e2BonusTurn') && g.ffE2 !== turnNo) { g.ffE2 = turnNo; sim.addBonusTurn(ui, 'firefly-e2'); sim.log('반디 E2: 보너스 턴'); }
        }
    },
    // 격파 시 추가 행동 지연: 망귀인 행적 15%, 개척자·화합 행적 30%
    breakDelayBonus(sim, ui) {
        const d = D(sim, ui);
        let n = d.c('passive1BreakEnemyActionDelay', 0);
        if (d.name === '개척자·화합') n += 30;
        return n || undefined;
    },
    // 약점 격파 효율 (ui = 효과를 가진 아군, attacker = 공격한 아군)
    breakEfficiency(sim, ui, attacker, key) {
        const d = D(sim, ui);
        const m = M(sim, ui);
        let n = 0;
        switch (d.name) {
            case '달리아': if (m.zone > 0) n += 50; break;                                   // 결계 동안 모든 아군 50%
            case '완·매': if (m.strings > 0) n += 50; break;                                 // [현의 여음] 동안 모든 아군 50%
            case '반디': if (attacker === ui && /^enhanced(Basic|Skill)$/.test(key)) n += 50 + (d.eidolon >= 6 ? 50 : 0); break;
            case '라파': if (attacker === ui && m.seal) n += 50; break;                       // [결인] 동안
            case '비소': if (attacker === ui && /^(ultimate|enhancedUltimate\d*)$/.test(key) && !sim.enemyBroken(0)) n += 100; break;
            case '망귀인':
                if (d.eidolon >= 1 && attacker === sim.targetOf(ui) && attacker !== ui) n += 50;    // E1 [여우의 기도] 보유 아군
                if (d.eidolon >= 6 && attacker === ui) n += 50;
                break;
            case '갤러거': if (d.eidolon >= 6 && attacker === ui) n += 20; break;
            case '영사': if (d.eidolon >= 1 && attacker === ui) n += 50; break;
            case '에버나이트': if (d.eidolon >= 4 && /^memo/.test(key)) n += attacker === ui ? 50 : 25; break;
        }
        return n || undefined;
    },
    afterAction(sim, ui, key) { afterAny(sim, ui, key); },
    afterUlt(sim, ui, key) { afterAny(sim, ui, key || 'ultimate'); },
    onTurnStart(sim, ui) {
        const d = D(sim, ui);
        const e = bodySum(d, 'turnStartEnergy');
        if (e) sim.gainEnergy(ui, e);
        const sp = bodySum(d, 'turnStartSP');
        if (sp) sim.changeSP(ui, sp);
    },
    onElationSkill(sim, ui) {
        const d = D(sim, ui);
        const sp = d.combatKeys.filter(k => k.gate === 'trace' && k.body === 'elationSP').reduce((a, k) => a + d.c(k.key, 0), 0);
        if (sp) sim.changeSP(ui, sp);
        // 환락 스킬로 얻는 [훌륭한 솜씨에는 보상을] (에바네시아 5pt)
        const eb = d.c('elationSkillBanger', 0);
        if (eb) sim.gainBanger(ui, eb, { src: 'elationSkill' });
    },
};

// =====================================================================
// 개별 규칙 (고유 메커니즘이 없는 캐릭터)
// =====================================================================
export const GENERIC = {
    // ---------- 카프카: 동료가 공격하면 추가 공격 (최대 2회, 카프카 턴 종료 시 1회 회복, 필살기 시 1회 회복), 에너지 10 ----------
    "카프카": {
        init(sim, ui) { M(sim, ui).charges = D(sim, ui).c('talentFollowupCharges', 2); },
        onTurnEnd(sim, ui) { const d = D(sim, ui); const m = M(sim, ui); m.charges = Math.min(d.c('talentFollowupCharges', 2), m.charges + d.c('talentFollowupRecharge', 1)); },
        afterUlt(sim, ui) { const d = D(sim, ui); const m = M(sim, ui); m.charges = Math.min(d.c('talentFollowupCharges', 2), m.charges + d.c('passive3UltimateFollowupCharge', 0)); m.shock = 2; },
        battleStart(sim, ui) { if (D(sim, ui).useTech) M(sim, ui).shock = D(sim, ui).c('techniqueShockDuration', 2); },
        onFollowup(sim, ui, who, src) { if (src === 'kafka') M(sim, ui).shock = 2; },
        // E4: 카프카의 감전이 적 턴 시작 시 피해를 주면 에너지 2
        onEnemyTurnStart(sim, ui) { const m = M(sim, ui); if (m.shock > 0) { sim.gainEnergy(ui, D(sim, ui).c('e4ShockTickEnergy', 0)); m.shock--; } },
        onAnyAttack(sim, ui, who, opts = {}) {
            const m = M(sim, ui);
            if (who === ui || opts.src === 'kafka' || m.charges <= 0) return;
            m.charges--;
            sim.log('카프카 추가 공격');
            sim.gainEnergy(ui, 10);
            sim.onAttack(ui, { followup: true, src: 'kafka' });
        },
        status(sim, ui) { return `추가 공격 ${M(sim, ui).charges}회`; },
    },

    // ---------- 페라: 디버프 상태의 적을 공격하면 에너지 10 ----------
    "페라": {
        // 공격 '후' 적이 디버프 상태면 → 이번 공격이 디버프를 걸었거나(필살기 [노출]) 이미 걸려 있으면 에너지 10 (공격 1회당 1번)
        afterAction(sim, ui, key) { if (isAttack(sim, ui, key) && (sim.enemyDebuffed() || D(sim, ui).appliesDebuff(key))) sim.gainEnergy(ui, D(sim, ui).c('talentDebuffedTargetEnergy', 10)); },
        afterUlt(sim, ui, key) { if (sim.enemyDebuffed() || D(sim, ui).appliesDebuff(key || 'ultimate')) sim.gainEnergy(ui, D(sim, ui).c('talentDebuffedTargetEnergy', 10)); },
    },

    // ---------- 은랑: E1 필살기 후 적의 디버프 1개당 에너지 7 (최대 5개) ----------
    "은랑": {
        init(sim, ui) { Object.assign(M(sim, ui), { skillUsed: false, attacks: 0 }); },
        afterAction(sim, ui, key) {
            const m = M(sim, ui);
            if (key === 'skill') {
                m.skillUsed = true;
                // 전투 스킬: 파티 속성 중 적에게 없는 약점 1개 부여 (1번 자리 아군부터), 120% 기본 확률, 3턴
                const d = D(sim, ui);
                if (debuffChance(sim, ui, d.c('skillImplantWeaknessChance', 120))) {
                    const el = sim.defs.map(x => x.element).find(e => e && !sim.hasWeakness(e));
                    if (el) sim.implantWeakness(ui, [el], d.c('skillWeaknessDuration', 3), { attack: true });
                }
            }
            if (isAttack(sim, ui, key)) m.attacks++;
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            if (!d.has('e1UltimateEnergyPerDebuff')) return;
            const m = M(sim, ui);
            // 디버프 수 추정: 필살기 방어력 감소 1 + 전투 스킬(약점 부여·전속성 저항 감소) 2 + 특성 버그(공격마다 1종, 최대 3종)
            //   + 다른 아군이 건 디버프(아군 1명당 1개)
            const allyDebuffs = sim.state.enemyDebuff ? sim.state.enemyDebuff.by.filter(j => j !== ui).length : 0;
            const n = Math.min(d.c('e1UltimateEnergyMaxCount', 5), 1 + (m.skillUsed ? 2 : 0) + Math.min(3, m.attacks + 1) + allyDebuffs);
            sim.gainEnergy(ui, n * d.c('e1UltimateEnergyPerDebuff', 7));
        },
    },

    // ---------- 아낙사: 공격이 1번 명중할 때마다 적에게 없는 약점 1개 부여 (3턴)
    //  적의 약점이 5종 이상이면 [질적 공개] → 일반 공격·전투 스킬 후 전투 스킬 1회 추가 발동 (SP 소모 없음, 연쇄 없음)
    //  행적: 턴 시작 시 [질적 공개] 상태의 적이 없으면 에너지 30 / E2: 적이 필드에 들어오면 약점 1개 ----------
    "아낙사": {
        battleStart(sim, ui) { const d = D(sim, ui); if (d.has('e2EnemyEnterImplantWeakness')) anaxaImplant(sim, ui, d.c('e2EnemyEnterImplantWeakness', 1), false); },
        onTurnStart(sim, ui) {
            const d = D(sim, ui);
            if (sim.weaknessList().length < d.c('qualitativeDisclosureThreshold', 5)) sim.gainEnergy(ui, d.c('passive1TurnStartEnergyIfNoDisclosure', 0));
        },
        afterAction(sim, ui, key) {
            if (key !== 'basic' && key !== 'skill') return;
            const d = D(sim, ui);
            anaxaImplant(sim, ui, anaxaHitsOnTarget(sim, ui, key), true);
            if (sim.weaknessList().length < d.c('qualitativeDisclosureThreshold', 5)) return;
            // [질적 공개]: 전투 스킬 1회 추가 (SP 0)
            sim.log('아낙사 [질적 공개] → 전투 스킬 추가 발동');
            const en = d.energyTable.skill;
            if (en) sim.gainEnergy(ui, en.n);
            sim.onAttack(ui, { key: 'skill', src: 'anaxa' });
            sim.resolveDebuffs(ui, 'skill', {});
            anaxaImplant(sim, ui, anaxaHitsOnTarget(sim, ui, 'skill'), true);
        },
        status(sim, ui) { const w = sim.weaknessList(); return `적 약점 ${w.length}종${w.length >= D(sim, ui).c('qualitativeDisclosureThreshold', 5) ? ' · 질적 공개' : ''}`; },
    },

    // ---------- 히실렌스: 결계를 펼칠 때마다 SP 1 (전투 시작 결계 + 필살기) ----------
    "히실렌스": {
        battleStart(sim, ui) { const d = D(sim, ui); if (d.has('passive1BattleStartZone')) sim.changeSP(ui, d.c('passive1ZoneDeploySP', 1)); },
        afterUlt(sim, ui) { sim.changeSP(ui, D(sim, ui).c('passive1ZoneDeploySP', 1)); },
    },

    // ---------- 부현: [궁관진]이 켜져 있을 때 전투 스킬을 쓰면 에너지 20 ----------
    "부현": {
        // E4: [궁관진] 중 다른 아군이 피격되면 부현 에너지 5
        onAllyHit(sim, ui, target) { const d = D(sim, ui); if (target !== ui && M(sim, ui).matrix > 0) sim.gainEnergy(ui, d.c('e4MatrixAllyHitEnergy', 0)); },
        init(sim, ui) { M(sim, ui).matrix = 0; },
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech && d.has('techniqueBattleStartMatrix')) M(sim, ui).matrix = d.c('techniqueMatrixDuration', 2); },
        onTurnStart(sim, ui) { const m = M(sim, ui); if (m.matrix > 0) m.matrix--; },
        afterAction(sim, ui, key) {
            if (key !== 'skill') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (m.matrix > 0) sim.gainEnergy(ui, d.c('passive1MatrixSkillEnergy', 20));
            m.matrix = d.c('skillMatrixDuration', 3);
        },
        status(sim, ui) { const m = M(sim, ui); return m.matrix > 0 ? `궁관진 ${m.matrix}턴` : '궁관진 없음'; },
    },

    // ---------- 맥택: 전투 스킬 → [사냥감] + 충전 9, 퇴장. 아군이 사냥감을 공격하면 충전 -1, 3pt마다 추가 공격. 0이면 복귀 + 행동 게이지 20% ----------
    "맥택": {
        init(sim, ui) { Object.assign(M(sim, ui), { charge: 0, spent: 0, spReady: true }); },
        ultWhileDeparted() { return true; },
        departedLabel(sim, ui) { return `[사냥감] 추격 중 · 퇴장 (충전 ${M(sim, ui).charge})`; },
        onAllyTurnStart(sim, ui) { M(sim, ui).spReady = true; },
        afterAction(sim, ui, key) {
            if (key !== 'skill') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.charge = d.c('skillCharge', 9);
            m.spent = 0;
            U(sim, ui).departed = true;   // 턴이 끝나면 행동 서열에서 빠짐
        },
        afterUlt(sim, ui) { mozeFollowup(sim, ui); },
        onAnyAttack(sim, ui, who, opts = {}) {
            const m = M(sim, ui);
            if (who === ui || m.charge <= 0 || opts.src === 'moze') return;
            const d = D(sim, ui);
            m.charge -= d.c('talentChargeCostPerHit', 1);
            m.spent++;
            sim.gainEnergy(ui, d.c('e1AdditionalDamageEnergy', 0));
            if (m.spent % d.c('talentFollowupPerChargeSpent', 3) === 0) mozeFollowup(sim, ui);
            if (m.charge <= 0) {
                m.charge = 0;
                U(sim, ui).departed = false;
                sim.advance(ui, d.c('passive2ReturnSelfAdvance', 20));
                sim.log('맥택 복귀');
            }
        },
        status(sim, ui) { const m = M(sim, ui); return m.charge > 0 ? `충전 ${m.charge}` : ''; },
    },

    // ---------- 소상: 필살기 후 즉시 행동 ----------
    //  행적: 일반 공격·전투 스킬 후 격파 상태의 적이 있으면 행동 게이지 15% / E1: 격파 상태의 적에게 전투 스킬 → SP 1
    "소상": {
        afterUlt(sim, ui) { if (D(sim, ui).has('ultimateImmediateAction')) sim.actNow(ui); },
        afterResolve(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'skill' && sim.enemyBroken(0)) sim.changeSP(ui, d.c('e1BrokenSkillSP', 0));
            if ((key === 'basic' || key === 'skill') && sim.anyEnemyBroken() && d.has('passive3BrokenEnemyAdvance')) sim.advance(ui, d.c('passive3BrokenEnemyAdvance', 15));
        },
    },

    // ---------- 에바네시아: 에너지를 누적 240 얻을 때마다 [여우 선생님] 추가 공격 + 에너지 10 (한 번에 세는 양은 최대 240)
    //  E6: 첫 필살기 후 에너지 120(고정), 이후 필살기 4회마다 / 아하 E2 + [환락만상] 중: 초과 에너지 240 저장 ----------
    "에바네시아": {
        init(sim, ui) { Object.assign(M(sim, ui), { acc: 0, ults: 0 }); },
        onEnergyGain(sim, ui, who, amt) {
            if (who !== ui) return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            const need = d.c('talentFoxEnergyThreshold', 240);
            m.acc += Math.min(amt, d.c('talentFoxEnergyGainCountCap', 240));
            while (m.acc >= need) {
                m.acc -= need;
                sim.log('에바네시아: [여우 선생님] 추가 공격');
                sim.onAttack(ui, { followup: true, src: 'fox' });
                sim.gainEnergy(ui, d.c('talentFoxEnergyRestore', 10));
                // E1: [여우 선생님] 공격 후 환락 스킬 1회, 이 환락 스킬로 [훌륭한 솜씨에는 보상을] 10pt 추가
                if (d.has('e1FoxExtraElationSkill')) {
                    sim.log('에바네시아 E1: 환락 스킬');
                    sim.gainBanger(ui, d.c('e1FoxExtraElationSkillBanger', 10), { src: 'e1' });
                    sim.castElationSkill(ui);
                }
            }
        },
        // 특성: [훌륭한 솜씨에는 보상을]을 얻으면 같은 양의 에너지 (회당 최대 100pt, 에너지 회복효율 적용, 되먹임 없음)
        //  행적 [환희의 조망자]: 출연 번호가 더 앞인 환락 동료가 얻으면 50%를 자신의 것으로 (E2 +50%)
        onBangerGain(sim, ui, who, pts) {
            const d = D(sim, ui);
            if (who === ui) {
                if (d.has('talentBangerToEnergy')) sim.gainEnergy(ui, Math.min(d.c('talentBangerFromEnergyCap', 100), pts));
                return;
            }
            if (!d.has('passive1BangerTrigger') || !sim.elationUnits().includes(who) || !(sim.defs[who].elationOrder < d.elationOrder)) return;
            const x = pts * d.c('passive1BangerTransfer', 50) / 100;
            sim.gainBanger(ui, x * (1 + d.c('e2Passive1ExtraBanger', 0) / 100), { src: 'passive1' });
        },
        //  행적 [지지 않는 꽃]: 파티원의 [훌륭한 솜씨에는 보상을]이 끝나면 50%를 자신의 것으로 (E2 +100%)
        onBangerExpire(sim, ui, who, pts) {
            const d = D(sim, ui);
            if (who === ui || !d.has('passive3BangerTrigger')) return;
            const x = pts * d.c('passive3BangerTransfer', 50) / 100;
            sim.gainBanger(ui, x * (1 + d.c('e2Passive3ExtraBanger', 0) / 100), { src: 'passive3' });
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.ults++;
            const every = d.c('e6UltimateEnergyRestoreInterval', 4);
            if (d.has('e6UltimateEnergyRestore') && (m.ults - 1) % every === 0) sim.gainEnergy(ui, d.c('e6UltimateEnergyRestore', 120), { fixed: true });
        },
        // 환락만상 승격: 초과 에너지 60 저장 (아하 E2면 240)
        energyOverflow(sim, ui) { return ascVal(sim, '에바네시아', 'overflow') || undefined; },
        status(sim, ui) { return `여우 선생님까지 ${Math.max(0, Math.ceil(D(sim, ui).c('talentFoxEnergyThreshold', 240) - M(sim, ui).acc))} · 훌솜보 ${Math.round(U(sim, ui).bangerPts)}`; },
    },

    // ---------- 히메코: 적이 격파될 때 충전 1 (E4 전투 스킬로 격파 시 +1), 최대 3 → 아군 공격 후 추가 공격 (에너지 10), 전투 시작 충전 1
    //  E1: 추가 공격 후 속도 20% (2턴) ----------
    "히메코": {
        init(sim, ui) { M(sim, ui).charge = 0; },
        battleStart(sim, ui) { M(sim, ui).charge = D(sim, ui).c('talentBattleStartCharge', 1); },
        onWeaknessBreak(sim, ui, breaker, e, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.charge = Math.min(d.c('chargeMax', 3), m.charge + d.c('talentBreakCharge', 1) + (breaker === ui && key === 'skill' ? d.c('e4SkillBreakExtraCharge', 0) : 0));
        },
        onAnyAttack(sim, ui, who, opts = {}) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (opts.src === 'himeko' || m.charge < d.c('chargeMax', 3)) return;
            m.charge = 0;
            sim.log('히메코 추가 공격');
            sim.gainEnergy(ui, 10);
            if (d.has('e1FollowupSpeedPercent')) sim.setSpeedMod(ui, 'himeko-e1', { pct: d.c('e1FollowupSpeedPercent', 20), turns: d.c('e1SpeedDuration', 2) });
            sim.onAttack(ui, { followup: true, src: 'himeko' });
        },
        status(sim, ui) { return `충전 ${M(sim, ui).charge}`; },
    },

    // ---------- 아처: [회로접속] 중 전투 스킬은 턴을 끝내지 않음 (5회 또는 SP 부족 시 종료), 동료 공격 시 충전 1 → 추가 공격 + SP 1 ----------
    "아처": {
        init(sim, ui) { Object.assign(M(sim, ui), { charge: 0, skills: 0, e1Done: false }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.charge = Math.min(d.c('chargeMax', 4), d.c('passive2BattleStartCharge', 0) + (d.useTech ? d.c('techniqueCharge', 1) : 0));
        },
        onTurnStart(sim, ui) { const m = M(sim, ui); m.skills = 0; m.e1Done = false; },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key !== 'skill') return;
            m.skills++;
            if (!m.e1Done && d.has('e1SP') && m.skills >= d.c('e1SkillsPerTurnThreshold', 3)) { m.e1Done = true; sim.changeSP(ui, d.c('e1SP', 2)); }
        },
        endsTurn(sim, ui, key) {
            if (key !== 'skill') return true;
            const d = D(sim, ui);
            const m = M(sim, ui);
            // 5회 직접 발동했거나 다음 전투 스킬 SP가 부족하면 회로접속 종료 → 턴 종료
            if (m.skills >= d.c('circuitEndOnDirectSkills', 5)) return true;
            if (!sim.canPay(ui, 'skill')) return true;
            return false;
        },
        afterUlt(sim, ui) { const d = D(sim, ui); const m = M(sim, ui); m.charge = Math.min(d.c('chargeMax', 4), m.charge + d.c('ultimateCharge', 2)); },
        onAnyAttack(sim, ui, who, opts = {}) {
            const m = M(sim, ui);
            if (who === ui || m.charge <= 0 || opts.src === 'archer') return;
            const d = D(sim, ui);
            m.charge -= d.c('talentFollowupChargeCost', 1);
            sim.log('아처 추가 공격');
            sim.changeSP(ui, d.c('talentFollowupSP', 1));
            sim.onAttack(ui, { followup: true, src: 'archer' });
        },
        status(sim, ui) { const m = M(sim, ui); return `충전 ${m.charge}${m.skills ? ` · 이번 턴 전투 스킬 ${m.skills}회` : ''}`; },
    },

    // ---------- 연경: 치명타가 터지면 속도 10% (2턴) ----------
    //  치명타 확률 = 1~4번 탭의 치명타 확률 + [신검합일] 20% + 필살기 60%
    //  공격 한 번의 피해 횟수(일반 3회, 전투 스킬 4회, 필살기 2회) 중 한 번이라도 치명타면 발동 → 시뮬레이터 난수로 판정
    "연경": {
        init(sim, ui) { Object.assign(M(sim, ui), { sync: 0, ultBuff: 0 }); },
        onTurnStart(sim, ui) { const m = M(sim, ui); if (m.sync > 0) m.sync--; if (m.ultBuff > 0) m.ultBuff--; },
        afterAction(sim, ui, key) {
            const m = M(sim, ui);
            if (isAttack(sim, ui, key)) yanqingCrit(sim, ui, key);
            if (key === 'skill') m.sync = 2;   // [신검합일] 1턴: 다음 자기 턴이 끝날 때까지
        },
        afterUlt(sim, ui) { M(sim, ui).ultBuff = 2; yanqingCrit(sim, ui, 'ultimate'); },
        status(sim, ui) {
            const d = D(sim, ui);
            if (d.critRate === null) return '치명타 확률을 1~4번 탭에서 못 가져와서 항상 치명타로 계산';
            return `치명타 확률 ${yanqingCR(sim, ui, 'basic').toFixed(1)}%${M(sim, ui).sync > 0 ? ' (신검합일 포함)' : ''}`;
        },
    },

    // ---------- 제레: 전투 스킬 후 속도 25% (중첩 1, E2 2) ----------
    "제레": {
        init(sim, ui) { M(sim, ui).stacks = 0; },
        afterAction(sim, ui, key) {
            if (key !== 'skill') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            const max = d.c('e2SkillSpeedMaxStacks', 1);
            const mod = U(sim, ui).mods['seele-skill'];
            m.stacks = mod ? Math.min(max, m.stacks + 1) : 1;
            sim.setSpeedMod(ui, 'seele-skill', { pct: d.c('skillSpeedPercent', 25) * m.stacks, turns: d.c('skillSpeedDuration', 2) });
        },
    },

    // ---------- 서벌: E2 감전 상태 적에게 추가 피해 시 에너지 4 (전투 스킬 사용 후부터) ----------
    "서벌": {
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') m.shock = true;
            if (m.shock && isAttack(sim, ui, key)) sim.gainEnergy(ui, d.c('e2AdditionalDamageEnergy', 0));
        },
    },

    // ---------- 아젠티: 적 1기 명중마다 에너지 3, 적이 전장에 들어올 때 에너지 2, 필살기 90/180 ----------
    "아젠티": {
        battleStart(sim, ui) { const d = D(sim, ui); sim.gainEnergy(ui, d.c('passive2EnemyEnterEnergy', 0) * sim.enemyCount); },
        // 필살기 선택 (카드의 설정): auto = 180 모이면 강화판, 아니면 90 / 90 = 항상 90짜리
        ultPrefOptions: [{ value: 'auto', label: '180 모이면 강화 필살기' }, { value: '90', label: '항상 90 필살기' }],
        resolveUlt(sim, ui) {
            const d = D(sim, ui);
            if (d.ultPref === '90') return { key: 'ultimate' };
            return { key: U(sim, ui).energy >= d.c('enhancedUltimateEnergyCost', 180) - 1e-9 ? 'enhancedUltimate' : 'ultimate' };
        },
        afterAction(sim, ui, key) { sim.gainEnergy(ui, hitsOf(sim, ui, key) * D(sim, ui).c('talentHitEnergy', 3)); },
        afterUlt(sim, ui, key) {
            const d = D(sim, ui);
            const extra = key === 'enhancedUltimate' ? 6 : 0;   // 강화 필살기: 전체 공격 + 추가 6회
            sim.gainEnergy(ui, (hitsOf(sim, ui, key) + extra) * d.c('talentHitEnergy', 3));
        },
    },

    // ---------- 제이드: 전투 스킬 대상 [빚 수금자] 속도 +30 (제이드 3턴) ----------
    "제이드": {
        // 특성: 제이드 또는 [빚 수금자]가 공격하면 명중한 적 1기당 충전 1 → 8pt마다 추가 공격 (에너지 10)
        onAnyAttack(sim, ui, who, opts = {}) {
            const m = M(sim, ui);
            if (opts.src === 'jade' || (who !== ui && who !== m.collector)) return;
            const d = D(sim, ui);
            m.charge = (m.charge || 0) + (opts.key ? hitsOf(sim, who, opts.key) : 1) * d.c('talentChargePerEnemyHit', 1);
            const need = d.c('talentChargeThreshold', 8);
            while (m.charge >= need) {
                m.charge -= d.c('talentChargeCost', 8);
                sim.log('제이드 추가 공격');
                sim.gainEnergy(ui, 10);
                sim.onAttack(ui, { followup: true, src: 'jade' });
            }
        },
        init(sim, ui) { Object.assign(M(sim, ui), { collector: -1, turns: 0 }); },
        onTurnStart(sim, ui) {
            const m = M(sim, ui);
            if (m.turns > 0 && --m.turns === 0 && m.collector >= 0) { sim.clearSpeedMod(m.collector, 'jade-collector'); m.collector = -1; }
        },
        afterAction(sim, ui, key) {
            if (key !== 'skill') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            const t = sim.targetOf(ui);
            if (m.collector >= 0 && m.collector !== t) sim.clearSpeedMod(m.collector, 'jade-collector');
            m.collector = t;
            m.turns = 3;
            if (t >= 0 && t !== ui) sim.setSpeedMod(t, 'jade-collector', { flat: d.c('collectorSpeedFlat', 30) });
        },
        status(sim, ui) { const m = M(sim, ui); return `${m.collector >= 0 ? `빚 수금자: ${U(sim, m.collector).name} (${m.turns}턴) · ` : ''}충전 ${m.charge || 0}/8`; },
    },

    // ---------- 미샤: 아군이 SP를 1 소모할 때마다 에너지 2 (에너지 회복효율 무관) ----------
    "미샤": {
        onSPChange(sim, ui, real) { if (real < 0) sim.gainEnergy(ui, -real * D(sim, ui).c('talentEnergyPerSP', 2), { fixed: true }); },
    },

    // ---------- 길가메시: 다른 아군 행동마다 [흥미] 1 → 1pt당 속도 10%, 10pt 첫 도달 시 [흥이 오르는군!] (전투 스킬만), 전투 스킬 후 [흥미] 초기화 ----------
    "길가메시": {
        init(sim, ui) { Object.assign(M(sim, ui), { interest: 0, state: false }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            addInterest(sim, ui, (d.useTech ? d.c('techniqueInterest', 0) : 0) + d.c('e2BattleStartInterest', 0));
        },
        resolve(sim, ui, slot) {
            const m = M(sim, ui);
            if (!m.state && slot === 'skill') return { key: 'skill', locked: true, reason: '[흥이 오르는군!] 전에는 자동 일반 공격' };
            if (m.state && slot === 'basic') return { key: 'basic', locked: true, reason: '[흥이 오르는군!] 상태에서는 전투 스킬만' };
            return { key: slot };
        },
        afterAction(sim, ui, key) { if (key === 'skill') { M(sim, ui).interest = 0; updateInterestSpeed(sim, ui); } },
        // [흥이 오르는군!] 전 턴 시작 시 자동으로 나가는 일반 공격은 별도 스킬(nanoka 150909: 에너지 20, SP 회복 없음)
        spOverride(sim, ui, action) { if (action === 'basic' && !M(sim, ui).state) return 0; },
        afterUlt(sim, ui) { const d = D(sim, ui); addInterest(sim, ui, d.c('passive1UltimateInterest', 0) + d.c('e2UltimateExtraInterest', 0)); },
        onAllyAction(sim, ui) { addInterest(sim, ui, D(sim, ui).c('talentOtherAllyActionInterest', 1)); },
        // 행적: 다른 아군이 필살기를 쓰면 [흥미] + 그 필살기가 소모한 에너지의 30%를 고정으로 회복
        onAllyUlt(sim, ui, who) {
            const d = D(sim, ui);
            addInterest(sim, ui, d.c('passive1AllyUltimateInterest', 0));
            const pct = d.c('passive1AllyUltimateEnergyRefund', 0);
            if (pct && !sim.defs[who].uniqueResource) sim.gainEnergy(ui, sim.ultCost(who) * pct / 100, { fixed: true });
        },
        // 강화 특성(세이버가 파티에 있을 때): 길가메시·세이버의 공격 8회마다 합동 추가 공격 → 길가메시 에너지 10, [흥미] 3, 세이버 에너지 120(고정)
        onAnyAttack(sim, ui, who, opts = {}) {
            if (opts.src === 'gil') return;
            const saber = sim.defs.findIndex(d => d.name === '세이버');
            if (saber < 0 || (who !== ui && who !== saber)) return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.tally = (m.tally || 0) + 1;
            if (m.tally >= d.c('enhancedTalentAttackCount', 8)) {
                m.tally = 0;
                sim.log('길가메시·세이버 합동 추가 공격');
                addInterest(sim, ui, d.c('enhancedTalentFollowupInterest', 3));
                // 합동 추가 공격 에너지 10 (nanoka 스킬 표, 에너지 회복효율 적용)
                sim.gainEnergy(ui, (d.energyTable.enhancedTalent && d.energyTable.enhancedTalent.n) || d.c('enhancedTalentEnergy', 10));
                sim.gainEnergy(saber, d.c('enhancedTalentSaberEnergy', 120), { fixed: true });
                sim.onAttack(ui, { followup: true, src: 'gil' });
            }
        },
        status(sim, ui) { const m = M(sim, ui); return `흥미 ${m.interest}${m.state ? ' · 흥이 오르는군!' : ''}`; },
    },

    // ---------- 곽향: 필살기 → 다른 아군 에너지 최대치 20%, E1 [양명] 동안 모든 아군 속도 12% ----------
    "곽향": {
        init(sim, ui) { M(sim, ui).yangming = 0; },
        battleStart(sim, ui) { const d = D(sim, ui); setYangming(sim, ui, d.c('passive1BattleStartYangmingDuration', 0)); },
        onTurnStart(sim, ui) { const m = M(sim, ui); if (m.yangming > 0) setYangming(sim, ui, m.yangming - 1); },
        afterAction(sim, ui, key) { if (key === 'skill') { const d = D(sim, ui); setYangming(sim, ui, d.c('skillYangmingDuration', 3) + d.c('e1TalentYangmingExtraDuration', 0)); } },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const pct = d.c('ultimateEnergyPercent', 20);
            others(sim, ui).forEach(j => sim.gainEnergy(j, sim.defs[j].maxEnergy * pct / 100, { fixed: true }));
            setYangming(sim, ui, d.c('ultimateYangmingDuration', 3) + d.c('e1TalentYangmingExtraDuration', 0));
        },
        status(sim, ui) { const m = M(sim, ui); return m.yangming > 0 ? `양명 ${m.yangming}턴` : ''; },
    },

    // ---------- 아스타: 필살기 → 모든 아군 속도 +50 (2턴) ----------
    "아스타": {
        // 특성 [충전]: 공격으로 명중한 적 1기당 1 (최대 5), 2번째 턴부터 턴 시작 시 3 감소 / E4: 충전 2 이상이면 에너지 회복효율 15%
        init(sim, ui) { Object.assign(M(sim, ui), { charge: 0, turns: 0 }); },
        onTurnStart(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (++m.turns >= 2) m.charge = Math.max(0, m.charge - (d.c('talentChargeDecayAmount', 3) - d.c('e6ChargeDecayReduction', 0)));
            astaE4(sim, ui);
        },
        afterAction(sim, ui, key) {
            if (!isAttack(sim, ui, key)) return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.charge = Math.min(d.c('talentChargeMax', 5), m.charge + hitsOf(sim, ui, key) * d.c('talentChargePerEnemy', 1));
            astaE4(sim, ui);
        },
        status(sim, ui) { return `충전 ${M(sim, ui).charge}`; },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            everyone(sim).forEach(j => sim.setSpeedMod(j, 'asta-ult', { flat: d.c('ultimateTeamSpeedFlat', 50), turns: d.c('ultimateTeamSpeedDuration', 2) }));
        },
    },

    // ---------- 어공: [활시위 호령] 중 아군 행동 시 에너지 2, E1 전투 시작 모든 아군 속도 10% (2턴) ----------
    "어공": {
        init(sim, ui) { Object.assign(M(sim, ui), { bow: 0, skipDec: false }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech) M(sim, ui).bow = d.c('techniqueBowstring', 2);
            if (d.has('e1BattleStartTeamSpeedPercent')) everyone(sim).forEach(j => sim.setSpeedMod(j, 'yukong-e1', { pct: d.c('e1BattleStartTeamSpeedPercent', 10), turns: d.c('e1TeamSpeedDuration', 2) }));
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') { m.bow = d.c('bowstringMax', 2); m.skipDec = true; }
            bowEnergy(sim, ui);
        },
        onAllyAction(sim, ui) { bowEnergy(sim, ui); },
        onTurnEnd(sim, ui) { yukongTurnEnd(sim, ui); },
        onAllyTurnEnd(sim, ui) { yukongTurnEnd(sim, ui); },
        status(sim, ui) { const m = M(sim, ui); return `활시위 호령 ${m.bow}`; },
    },

    // ---------- 정운: 필살기 대상 에너지 50(공통 규칙), 전투 스킬 후 자신 속도 20% (1턴), E1 [축복] 대상이 필살기 쓰면 속도 20% (1턴) ----------
    "정운": {
        init(sim, ui) { M(sim, ui).blessed = -1; },
        afterAction(sim, ui, key) {
            if (key !== 'skill') return;
            const d = D(sim, ui);
            M(sim, ui).blessed = sim.targetOf(ui);
            sim.setSpeedMod(ui, 'tingyun-p1', { pct: d.c('passive1AfterSkillSelfSpeedPercent', 20), turns: d.c('passive1AfterSkillSelfSpeedDuration', 1) });
        },
        onAllyUlt(sim, ui, who) {
            const d = D(sim, ui);
            if (who === M(sim, ui).blessed && d.has('e1BlessedAllyAfterUltimateSpeedPercent')) sim.setSpeedMod(who, 'tingyun-e1', { pct: d.c('e1BlessedAllyAfterUltimateSpeedPercent', 20), turns: d.c('e1BlessedAllyAfterUltimateSpeedDuration', 1) });
        },
    },

    // ---------- 한아: [부담] — 아군 행동 2회마다 SP 1 (최대 2회) + 한아 에너지 2, 필살기 대상 속도 + 한아 속도 20% ----------
    "한아": {
        init(sim, ui) { Object.assign(M(sim, ui), { burden: false, acts: 0, restores: 0 }); },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') {
                if (m.burden) burdenCount(sim, ui);
                Object.assign(m, { burden: true, acts: 0, restores: 0 });
                if (d.has('e2AfterSkillSelfSpeedPercent')) sim.setSpeedMod(ui, 'hanya-e2', { pct: d.c('e2AfterSkillSelfSpeedPercent', 20), turns: d.c('e2AfterSkillSelfSpeedDuration', 1) });
            } else if (isAttack(sim, ui, key)) burdenCount(sim, ui);
        },
        onAllyAction(sim, ui, who, key) { if (isAttack(sim, who, key)) burdenCount(sim, ui); },
        onAllyUlt(sim, ui, who) { burdenCount(sim, ui); },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const t = sim.targetOf(ui);
            if (t < 0) return;
            const flat = U(sim, ui).spd * d.c('ultimateTargetSpeedPercent', 20) / 100;
            sim.setSpeedMod(t, 'hanya-ult', { flat, turns: d.c('ultimateBuffDuration', 2) });
        },
        status(sim, ui) { const m = M(sim, ui); return m.burden ? `부담: 행동 ${m.acts}/2 · SP 회복 ${m.restores}/2` : ''; },
    },

    // ---------- 로빈: 필살기 → 다른 아군 행동 게이지 100%, 로빈은 [협주] (턴 정지, 카운트다운 속도 90), 아군 공격마다 에너지 2 ----------
    "로빈": {
        init(sim, ui) { M(sim, ui).concert = false; },
        departedLabel(sim, ui) { return '[협주] · 로빈 턴 정지 (카운트다운이 행동하면 복귀 후 즉시 행동)'; },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            others(sim, ui).forEach(j => sim.advance(j, d.c('ultimateConcertAdvanceOtherAllies', 100)));
            m.concert = true;
            U(sim, ui).departed = true;
            sim.addCountdown(ui, 'robin-concert', '협주 카운트다운', d.c('ultimateConcertCountdownSpeed', 90));
            if (d.has('e2ConcertTeamSpeedPercent')) everyone(sim).forEach(j => sim.setSpeedMod(j, 'robin-e2', { pct: d.c('e2ConcertTeamSpeedPercent', 16) }));
        },
        onCountdown(sim, ui, id) {
            if (id !== 'robin-concert') return;
            const m = M(sim, ui);
            m.concert = false;
            U(sim, ui).departed = false;
            sim.defs.forEach((_, j) => sim.clearSpeedMod(j, 'robin-e2'));
            sim.actNow(ui);
            sim.log('로빈 [협주] 종료 · 즉시 행동');
        },
        onAnyAttack(sim, ui) { const d = D(sim, ui); sim.gainEnergy(ui, d.c('talentAfterAllyAttackEnergy', 2) + d.c('e2TalentExtraEnergy', 0)); },
        status(sim, ui) { return M(sim, ui).concert ? '협주 중' : ''; },
    },

    // ---------- 브로냐: E2 전투 스킬 대상이 다음에 행동하면 속도 30% (1턴) ----------
    "브로냐": {
        init(sim, ui) { M(sim, ui).e2Target = -1; },
        afterAction(sim, ui, key) { if (key === 'skill' && D(sim, ui).has('e2SkillTargetAfterActionSpeedPercent')) M(sim, ui).e2Target = sim.targetOf(ui); },
        onAllyAction(sim, ui, who, key) {
            const m = M(sim, ui);
            const d = D(sim, ui);
            // E4: 다른 아군이 바람 약점이 있는 적에게 일반 공격을 하면 추가 공격 (턴마다 1회)
            //   바람 약점 = 설정의 적 약점 + 아군이 부여한 약점 (은랑·달리아 [영락]·아낙사 등)
            if (d.has('e4FollowupAttack') && /^(basic|enhancedBasic\d*)$/.test(key) && isAttack(sim, who, key) && sim.hasWeakness('바람')) {
                const t = `${sim.state.current}:${sim.state.t.toFixed(3)}`;
                if (m.e4Turn !== t) {
                    m.e4Turn = t;
                    sim.log('브로냐 추가 공격 (E4)');
                    const en = d.energyTable.talent;
                    if (en) sim.gainEnergy(ui, en.n);
                    sim.onAttack(ui, { followup: true, src: 'bronya' });
                }
            }
            if (who !== m.e2Target) return;
            m.e2Target = -1;
            sim.setSpeedMod(who, 'bronya-e2', { pct: d.c('e2SkillTargetAfterActionSpeedPercent', 30), turns: d.c('e2SkillTargetAfterActionSpeedDuration', 1) });
        },
    },

    // ---------- 선데이: 필살기 대상 [은혜 입은 자]에게 전투 스킬 → SP 1, E2 첫 필살기 SP 2 ----------
    "선데이": {
        init(sim, ui) { Object.assign(M(sim, ui), { beatified: -1, ultCount: 0 }); },
        afterAction(sim, ui, key) {
            const m = M(sim, ui);
            if (key === 'skill' && m.beatified >= 0 && sim.targetOf(ui) === m.beatified) sim.changeSP(ui, D(sim, ui).c('skillGraceTargetSPRestore', 1));
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.beatified = sim.targetOf(ui);
            if (m.ultCount++ === 0) sim.changeSP(ui, d.c('e2FirstUltimateSP', 0));
        },
    },

    // ---------- 스파클: 버프 대상이 SP를 소모하면 1pt당 에너지 1, E1 전투 시작·전투 스킬 후 속도 15% (2턴) ----------
    "스파클": {
        battleStart(sim, ui) { sparkleE1(sim, ui); },
        afterAction(sim, ui, key) { if (key === 'skill') { M(sim, ui).buffed = sim.targetOf(ui); sparkleE1(sim, ui); } },
        onSPChange(sim, ui, real, who) {
            if (real < 0 && who === M(sim, ui).buffed && who !== ui) sim.gainEnergy(ui, -real * D(sim, ui).c('passive1BuffedAllySPConsumeEnergy', 1));
        },
    },

    // ---------- 완·매: 전투 시작부터 다른 아군 속도 10% ----------
    //  전투 스킬 [현의 여음] 3턴: 모든 아군 약점 격파 효율 50% / 필살기 결계 2턴(E6 +1): 공격받은 적에게 [다시 핀 매화]
    //  [다시 핀 매화]: 적이 격파에서 회복하려 할 때 격파 연장 + 행동 지연 (격파 특수효과의 20% + 10%), 회복 전까지 다시 부여 불가
    "완·매": {
        init(sim, ui) { Object.assign(M(sim, ui), { strings: 0, zone: 0 }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            const pct = d.c('talentOtherAlliesSpeedPercent', 10);
            sim.defs.forEach((_, j) => { if (j !== ui) sim.setSpeedMod(j, 'ruanmei-talent', { pct }); });
            if (d.useTech && d.has('techniqueAutoSkill')) M(sim, ui).strings = d.c('skillBuffDuration', 3);
        },
        afterAction(sim, ui, key) { if (key === 'skill') M(sim, ui).strings = D(sim, ui).c('skillBuffDuration', 3); },
        afterUlt(sim, ui) { const d = D(sim, ui); M(sim, ui).zone = d.c('ultimateZoneDuration', 2) + d.c('e6UltimateZoneExtraDuration', 0); },
        onTurnStart(sim, ui) { const m = M(sim, ui); if (m.strings > 0) m.strings--; if (m.zone > 0) m.zone--; },
        onAnyAttack(sim, ui) { if (M(sim, ui).zone > 0) (sim.state.enemies || []).forEach(en => { en.mark = true; }); },
        onRecoverAttempt(sim, ui, e) {
            const en = sim.state.enemies[e];
            if (!en || !en.mark || en.rebloomed) return;
            en.rebloomed = true;
            en.mark = false;
            return 10 + 0.2 * (D(sim, ui).breakEffect || 0);
        },
        onToughnessRecover(sim, ui, e) { const en = sim.state.enemies[e]; if (en) en.rebloomed = false; },
        status(sim, ui) { const m = M(sim, ui); return [m.strings > 0 ? `현의 여음 ${m.strings}턴` : '', m.zone > 0 ? `결계 ${m.zone}턴` : ''].filter(Boolean).join(' · '); },
    },

    // ---------- 케리드라: 전투 스킬 → 자신과 [군공] 보유자 속도 +20 (3턴), [군공] 보유자 일반 공격/전투 스킬 시 케리드라 에너지 5 ----------
    "케리드라": {
        init(sim, ui) { M(sim, ui).holder = -1; },
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech && d.has('techniqueMilitaryMerit')) M(sim, ui).holder = sim.targetOf(ui); },
        afterAction(sim, ui, key) {
            if (key !== 'skill') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.holder = sim.targetOf(ui);
            if (m.holder >= 0) sim.gainEnergy(m.holder, d.c('e1SkillTargetEnergy', 0));   // E1: [군공] 대상 에너지 2
            if (!d.has('passive3SkillSpeed')) return;
            const opt = { flat: d.c('passive3SkillSpeed', 20), turns: d.c('passive3SkillSpeedDuration', 3) };
            sim.setSpeedMod(ui, 'cerydra-p3', opt);
            if (m.holder >= 0) sim.setSpeedMod(m.holder, 'cerydra-p3', opt);
        },
        onAllyAction(sim, ui, who, key) {
            const d = D(sim, ui);
            if (who !== M(sim, ui).holder) return;
            if (/^basic|^enhancedBasic/.test(key)) sim.gainEnergy(ui, d.c('passive3MilitaryMeritBasicEnergy', 0));
            else if (/skill/i.test(key)) sim.gainEnergy(ui, d.c('passive3MilitaryMeritSkillEnergy', 0));
        },
        status(sim, ui) { const h = M(sim, ui).holder; return h >= 0 ? `군공: ${U(sim, h).name}` : ''; },
    },

    // ---------- 트리비: 아군이 공격하면 명중한 적 1기당 에너지 1.5 ----------
    "트리비": {
        onAllyAction(sim, ui, who, key) { sim.gainEnergy(ui, hitsOf(sim, who, key) * D(sim, ui).c('passive3AllyAttackEnergyPerTarget', 0)); },
        onAllyUlt(sim, ui, who) {
            const d = D(sim, ui);
            sim.gainEnergy(ui, hitsOf(sim, who, 'ultimate') * d.c('passive3AllyAttackEnergyPerTarget', 0));
            const m = M(sim, ui);
            m.used = m.used || {};
            if (m.used[who]) return;
            m.used[who] = true;
            sim.log('트리비 추가 공격');
            const en = d.energyTable.talent;
            if (en) sim.gainEnergy(ui, en.n);
            sim.onAttack(ui, { followup: true, src: 'tribbie' });
        },
        afterUlt(sim, ui) { M(sim, ui).used = {}; },
    },

    // ---------- 개척자·환락: 공격 후 에너지 10 (고정) ----------
    //  전투 스킬: [훌륭한 솜씨에는 보상을] 20pt (+행적: 아군 환락 스킬 후 다음 전투 스킬 2pt), E1: 전투 스킬 후 다음 필살기 대상 +2pt (최대 3스택)
    //  필살기: 대상이 환락 스킬 보유 시 [훌륭한 솜씨에는 보상을] 10pt + 웃음 포인트 20pt 고정 집계 환락 스킬 즉시 1회 (소모 안 함)
    "개척자·환락": {
        init(sim, ui) { Object.assign(M(sim, ui), { nextSkillBanger: 0, ultStacks: 0 }); },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (isAttack(sim, ui, key)) sim.gainEnergy(ui, d.c('talentAfterAttackEnergy', 0), { fixed: true });
            if (key === 'skill') {
                sim.gainBanger(ui, d.c('skillBanger', 0) + m.nextSkillBanger, { src: 'skill' });
                m.nextSkillBanger = 0;
                if (d.has('e1AfterSkillUltimateBangerStack')) m.ultStacks = Math.min(d.c('e1UltimateBangerStackMax', 3), m.ultStacks + d.c('e1AfterSkillUltimateBangerStack', 1));
            }
        },
        onAllyElationSkill(sim, ui) { const d = D(sim, ui); if (d.has('passive3AfterAllyElationSkillNextSkillBanger')) M(sim, ui).nextSkillBanger = d.c('passive3AfterAllyElationSkillNextSkillBanger', 2); },
        afterUlt(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (isAttack(sim, ui, key || 'ultimate')) sim.gainEnergy(ui, d.c('talentAfterAttackEnergy', 0), { fixed: true });
            const t = sim.allyTargetOf(ui);
            if (t < 0 || !d.has('ultimateTargetExtraElationSkill') || !sim.elationUnits().includes(t)) return;
            const pts = d.c('ultimateTargetElationSkillBanger', 10) + m.ultStacks * d.c('e1UltimateTargetBangerPerStack', 0);
            m.ultStacks = 0;
            sim.gainBanger(t, pts, { src: 'tb-ult' });
            // 환락만상 승격: 대상이 에이언즈★아하면 아하의 환락 스킬 전에 개척자 자신의 환락 스킬 1회
            if (sim.defs[t].name === '에이언즈★아하' && ascVal(sim, '개척자·환락', 'extraElation') && t !== ui) {
                sim.log('개척자·환락 환락만상: 개척자 환락 스킬');
                sim.castElationSkill(ui, d.c('ultimateTargetElationSkillFixedPunchline', 20));
            }
            sim.log(`개척자·환락 필살기: ${sim.defs[t].name} 환락 스킬 (웃음 포인트 ${d.c('ultimateTargetElationSkillFixedPunchline', 20)} 고정)`);
            sim.castElationSkill(t, d.c('ultimateTargetElationSkillFixedPunchline', 20));
        },
        status(sim, ui) { const m = M(sim, ui); return m.ultStacks ? `필살기 훌솜보 +${m.ultStacks * 2}` : ''; },
    },

    // ---------- 스파키: E2 아하 타임 종료 시 보너스 턴 ----------
    // ---------- 스파키 ----------
    //  전투 스킬 [소리 질러! 파키는 방송 중] (SP 1): 라이브 방송 시작 + [상호작용 함정] 1회 포함, 턴이 끝나지 않음
    //    방송 중 전투 스킬 = [상호작용 함정] (SP 1, 이번 스킬 동안 최대 20회), 일반 공격 = [만개한 꽃, 승자독식!] (방송 정산, 턴 종료)
    //    [상호작용 함정] 선물은 랜덤 (확률 비공개라 버튼에서 직접 고름): [슈퍼 선물] 웃음 포인트 2 + SP 2 / [일반 선물] 웃음 포인트 1
    //  [킬링 포인트]: 자신의 SP 소모를 대신함. 환락 스킬 2개, 행적 필살기 1/1/4개 (파티 환락 1/2/3명 이상), E2 아하 타임 종료 2개
    //  필살기: 웃음 포인트 2 (+행적 2/4/8, E4 +5) / E1: 아하 타임 종료 웃음 포인트 5 / E2: 아하 타임 종료 보너스 턴
    //  환락만상 승격: 보유한 [절묘한 솜씨는 함께 감상을] 10pt당 [슈퍼 선물] 쾌감 포인트 +1 (최대 8, 아하 E2 12)
    "스파키": {
        init(sim, ui) { Object.assign(M(sim, ui), { live: false, traps: 0, kp: 0 }); },
        resolve(sim, ui, slot) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (!m.live) return slot === 'skill' ? { key: 'skill', choices: ['skill', 'skillNormal'] } : { key: slot };
            if (slot === 'basic') return { key: 'enhancedBasic' };
            if (m.traps >= d.c('skillEnhancedSkillMax', 20)) return { key: 'enhancedSkill', ...{ locked: true, reason: `[상호작용 함정] 최대 ${d.c('skillEnhancedSkillMax', 20)}회` } };
            return { key: 'enhancedSkill', choices: ['enhancedSkill', 'enhancedSkillNormal'] };
        },
        actionLabel(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'skill' && !M(sim, ui).live) return `${d.actionName('skill')} · 슈퍼 선물`;
            if (key === 'skillNormal') return `${d.actionName('skill')} · 일반 선물`;
            if (key === 'enhancedSkill') return `${d.actionName('enhancedSkill')} · 슈퍼 선물`;
            if (key === 'enhancedSkillNormal') return `${d.actionName('enhancedSkill')} · 일반 선물`;
            return undefined;
        },
        spOverride(sim, ui, key) { return (key === 'skillNormal' || key === 'enhancedSkillNormal') ? -1 : undefined; },
        altSP(sim, ui) { return M(sim, ui).kp; },
        payAltSP(sim, ui, need) { const m = M(sim, ui); const n = Math.min(m.kp, need); m.kp -= n; return n; },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill' || key === 'skillNormal') { m.live = true; m.traps = 0; }
            if (key === 'skill' || key === 'enhancedSkill') sparxieGift(sim, ui, true);
            if (key === 'skillNormal' || key === 'enhancedSkillNormal') sparxieGift(sim, ui, false);
            if (key === 'enhancedBasic') { m.live = false; m.traps = 0; }
        },
        endsTurn(sim, ui, key) { return /^(skill|skillNormal|enhancedSkill|enhancedSkillNormal)$/.test(key) ? false : undefined; },
        // 라이브 방송·[상호작용 함정]은 전투 스킬 사용으로 간주하지 않음
        notSkillUse(sim, ui, key) { return /^(skill|skillNormal|enhancedSkill|enhancedSkillNormal)$/.test(key) || undefined; },
        onElationSkill(sim, ui) { M(sim, ui).kp += D(sim, ui).c('elationSkillKillingPoints', 2); },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            const n = sim.defs.filter(x => x.isElation).length;
            const idx = n >= 3 ? 2 : n === 2 ? 1 : n === 1 ? 0 : -1;
            const list = k => String(d.raw(k) || '').split('|').map(Number);
            if (idx >= 0 && d.has('passive2UltimateExtraPunchline')) {
                sim.addPunchline(list('passive2UltimateExtraPunchline')[idx] || 0, ui);
                m.kp += list('passive2UltimateKillingPoints')[idx] || 0;
            }
            sim.addPunchline(d.c('e4UltimateExtraPunchline', 0), ui);
        },
        onAhaInstantEnd(sim, ui, counted, consume) {
            const d = D(sim, ui);
            if (!consume) return;
            sim.addPunchline(d.c('e1AhaTimeEndPunchline', 0), ui);
            if (d.has('e2AhaTimeEndBonusTurn') && !U(sim, ui).departed) { sim.addBonusTurn(ui, 'sparxie-e2'); M(sim, ui).kp += d.c('e2AhaTimeEndKillingPoints', 2); }
        },
        status(sim, ui) { const m = M(sim, ui); return `${m.live ? `방송 중 · 함정 ${m.traps}회 · ` : ''}킬링 포인트 ${m.kp}`; },
    },

    // ---------- 어벤츄린·웨이브 ----------
    //  필살기 후 속도 30% (4턴)
    //  [열의]: 전투 스킬 4, 필살기 8, 비술 2, 동료 공격 1, 행적3 동료 행동 2(최대 6회, 자신 전투 스킬 시 초기화), E2 환락 스킬 후 4
    //    10 도달(E1 10·20·30, E2 10~50) 시 웃음 포인트 20 고정 집계 환락 스킬 즉시 1회 → 다음 아하 타임 환락 스킬 강화(열의 전부 소모)
    //  행적2 1인 효과: 파티의 환락 캐릭터가 자신뿐이면 동료 공격 후 훌솜보 2, 웃음 포인트 1, 아하 속도 +25 (아하 타임 종료까지, 중첩 안 함)
    //  환락만상 승격: 환락 동료가 에이언즈★아하뿐이면 1인 효과도 적용 + 모든 아군 속도 15% (E2 25%), 동료 공격 시 열의·쾌감 +1 (E2 +2)
    "어벤츄린·웨이브": {
        init(sim, ui) { Object.assign(M(sim, ui), { heat: 0, p3: 0, enhNext: false, soloBase: false, soloAha: false }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            const others = sim.defs.map((x, i) => i).filter(i => i !== ui && sim.defs[i].isElation);
            m.soloBase = d.has('passive2SoloAllyAttackBanger') && others.length === 0;
            m.soloAha = others.length === 1 && sim.defs[others[0]].name === '에이언즈★아하';
            if (d.useTech) waveHeat(sim, ui, d.c('techniqueHeat', 0));
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') { m.p3 = 0; waveHeat(sim, ui, d.c('skillHeat', 0)); }
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            sim.setSpeedMod(ui, 'aventurine-ult', { pct: d.c('ultimateSpeedPercent', 30), turns: d.c('ultimateSpeedDuration', 4) });
            waveHeat(sim, ui, d.c('ultimateHeat', 0));
        },
        onAnyAttack(sim, ui, who) {
            if (who === ui) return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            const ascOn = m.soloAha && sim.ascensionLevel() > 0;
            let heat = d.c('talentAllyAttackHeat', 0) + (ascOn ? ascVal(sim, '어벤츄린·웨이브', 'heat') : 0);
            if (d.has('passive3AllyActionHeat') && m.p3 < d.c('passive3TriggerLimit', 6)) { m.p3++; heat += d.c('passive3AllyActionHeat', 2); }
            if (m.soloBase || ascOn) {
                sim.gainBanger(ui, d.c('passive2SoloAllyAttackBanger', 2), { src: 'wave-solo' });
                sim.addPunchline(d.c('passive2SoloAllyAttackPunchline', 1) + (ascOn ? ascVal(sim, '어벤츄린·웨이브', 'pleasure') : 0), ui);
                if ((sim.state.ahaFlatSpd || 0) < d.c('passive2SoloAllyAttackAhaSpeed', 25)) { sim.state.ahaFlatSpd = d.c('passive2SoloAllyAttackAhaSpeed', 25); sim.updateAhaSpeed(); }
            }
            waveHeat(sim, ui, heat);
        },
        // 환락만상 승격 중 모든 아군 속도 (조건이 풀리면 해제)
        onAllyTurnStart(sim, ui) { waveTeamSpeed(sim, ui); },
        elationSkillKey(sim, ui) { return (M(sim, ui).enhNext && sim.state.inAha) ? 'enhancedelationSkill' : undefined; },
        onElationSkill(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'enhancedelationSkill') { m.heat = 0; m.enhNext = false; }
            if (m.soloBase || (m.soloAha && sim.ascensionLevel() > 0)) sim.hookAll('onFollowup', ui, 'wave');   // 1인 효과: 환락 스킬 = 추가 공격
            waveHeat(sim, ui, d.c('e2AfterElationSkillHeat', 0));
        },
        status(sim, ui) { const m = M(sim, ui); return `열의 ${m.heat}${m.enhNext ? ' · 다음 아하 타임 강화' : ''}${m.soloBase ? ' · 1인 효과' : (m.soloAha && sim.ascensionLevel() > 0 ? ' · 환락만상 1인 효과' : '')}`; },
    },

    // ---------- 효광: 필살기 → 아하 보너스 턴 (웃음 포인트 20 고정, E1 40, 소모 안 함), E2 결계 중 모든 아군 속도 12% ----------
    "효광": {
        init(sim, ui) { M(sim, ui).zone = 0; },
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech && d.has('techniqueAutoSkill')) setYaoZone(sim, ui, d.c('zoneDuration', 3)); },
        onTurnStart(sim, ui) { const m = M(sim, ui); if (m.zone > 0) setYaoZone(sim, ui, m.zone - 1); },
        afterAction(sim, ui, key) { if (key === 'skill') setYaoZone(sim, ui, D(sim, ui).c('zoneDuration', 3)); },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            if (!d.has('ultimateAhaBonusTurn')) return;
            const fixed = d.has('e1AhaFixedPunchline') ? d.c('e1AhaFixedPunchline', 40) : d.c('ultimateAhaFixedPunchline', 20);
            // 환락만상 승격: 필살기 후 에너지 12(고정) + 쾌감 포인트 10 (아하 E2면 에너지 30)
            const en = ascVal(sim, '효광', 'energy');
            if (en) { sim.gainEnergy(ui, en, { fixed: true }); sim.addPunchline(ascVal(sim, '효광', 'pleasure'), ui); sim.log(`효광 환락만상: 에너지 ${en}, 쾌감 포인트 ${ascVal(sim, '효광', 'pleasure')}`); }
            sim.bonusAhaInstant(fixed, false);
        },
        status(sim, ui) { const m = M(sim, ui); return m.zone > 0 ? `결계 ${m.zone}턴` : '결계 없음'; },
    },
    // =====================================================================
    // 보스가 행동할 때 (설정에서 보스 속도를 넣었을 때만): 반격·피격 반응·적 턴 지속 피해
    // =====================================================================

    // ---------- 클라라: 자신이 피격되면 반격 (에너지 5), 필살기 후 강화 반격 2회는 아군 피격에도 발동 ----------
    "클라라": {
        init(sim, ui) { Object.assign(M(sim, ui), { enh: 0, aggroTurns: 0 }); },
        // 비술: 전투 진입 후 2턴 동안 피격 확률 증가 (nanoka 숨은 수치 +500%)
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech) M(sim, ui).aggroTurns = d.c('techniqueAggroUpDuration', 2); },
        // 필살기: 2턴 동안 피격 확률 대폭 증가 (nanoka 숨은 수치 +500%), 강화 반격 2회
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.enh = d.c('ultimateEnhancedCounters', 2) + d.c('e6ExtraEnhancedCounters', 0);
            m.aggroTurns = d.c('ultimateDmgReductionDuration', 2);
            m.aggroFresh = !!U(sim, ui).inTurn;
        },
        aggroBonus(sim, ui) { return M(sim, ui).aggroTurns > 0 ? 5 : 0; },
        // 지속 턴은 클라라 자신의 턴이 끝날 때 감소 (자기 턴 중에 얻었으면 그 턴은 세지 않음)
        onAnyTurnEnd(sim, ui, who) {
            const m = M(sim, ui);
            if (who !== ui || m.aggroTurns <= 0) return;
            if (m.aggroFresh) { m.aggroFresh = false; return; }
            m.aggroTurns--;
        },
        onAllyHit(sim, ui, target) {
            const m = M(sim, ui);
            if (target !== ui && m.enh <= 0) return;
            if (m.enh > 0) m.enh--;
            sim.log(`클라라 반격${target !== ui ? ' (강화, 아군 피격)' : ''}`);
            sim.gainEnergy(ui, 5);
            sim.onAttack(ui, { followup: true, src: 'clara', counter: true });
        },
        status(sim, ui) { const m = M(sim, ui); return [m.enh > 0 ? `강화 반격 ${m.enh}회` : '', m.aggroTurns > 0 ? `피격 확률 증가 ${m.aggroTurns}턴` : ''].filter(Boolean).join(' · '); },
    },

    // ---------- 운리: 피격 시 에너지 15 + 반격, 필살기 [받아치기] (도발) → 적이 행동하면 「직감: 참살」, 아니면 다음 턴 끝에 「직감: 일섬」 ----------
    "운리": {
        init(sim, ui) { M(sim, ui).parry = false; },
        battleStart(sim, ui) { if (D(sim, ui).useTech && D(sim, ui).has('techniqueParry')) M(sim, ui).parry = true; },
        isTaunting(sim, ui) { const m = M(sim, ui); return m.parry || m.culled; },
        afterUlt(sim, ui) { M(sim, ui).parry = true; },
        onEnemyTurnStart(sim, ui) {
            const m = M(sim, ui);
            if (!m.parry) return;
            // 적이 스킬을 쓰면 누구를 공격하든 「직감: 참살」 (이번 적 턴의 반격은 이것으로 대신함, 도발은 이번 공격까지 유지)
            m.parry = false;
            m.culled = true;
            sim.log('운리 [받아치기] → 직감: 참살');
            sim.onAttack(ui, { followup: true, src: 'yunli', counter: true });
        },
        onEnemyTurnEnd(sim, ui) { M(sim, ui).culled = false; },
        onAllyHit(sim, ui, target) {
            if (target !== ui) return;
            sim.gainEnergy(ui, D(sim, ui).c('talentHitEnergy', 15));
            if (M(sim, ui).culled) return;
            sim.log('운리 반격');
            sim.gainEnergy(ui, 10);
            sim.onAttack(ui, { followup: true, src: 'yunli', counter: true });
        },
        // [받아치기]는 '다음 아군 또는 적의 턴'이 끝날 때까지 → 적이 행동하지 않고 아군 턴이 끝나면 「직감: 일섬」
        onAnyTurnEnd(sim, ui, who) {
            const m = M(sim, ui);
            if (!m.parry || who === -1) return;
            m.parry = false;
            sim.log('운리 [받아치기] 종료 → 직감: 일섬');
            sim.onAttack(ui, { followup: true, src: 'yunli', counter: true });
        },
        status(sim, ui) { return M(sim, ui).parry ? '[받아치기] 중 (도발)' : ''; },
    },

    // ---------- Mar.7th: 실드를 가진 아군이 피격되면 반격 (턴마다 2회, E4 3회), 에너지 10 ----------
    //  전투 스킬 실드: 3턴 + 행적 1턴 = 4턴 (실드를 받은 아군의 턴이 끝날 때 감소), HP 30% 이상이면 피격 확률 대폭 증가 (nanoka 숨은 수치 +500%)
    "Mar.7th": {
        init(sim, ui) { Object.assign(M(sim, ui), { shield: -1, shieldTurns: 0, used: 0 }); },
        afterAction(sim, ui, key) {
            if (key !== 'skill') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.shield = sim.targetOf(ui) >= 0 && d.singleAllySkill ? sim.targetOf(ui) : ui;
            m.shieldTurns = d.c('skillShieldDuration', 3) + d.c('passive2SkillShieldExtraDuration', 0);
            m.fresh = m.shield === ui;   // 자기 자신에게 걸면 이번 턴 끝에는 줄지 않음
        },
        onAnyTurnEnd(sim, ui, who) {
            const m = M(sim, ui);
            if (who < 0 || who !== m.shield || m.shieldTurns <= 0) return;
            if (m.fresh) { m.fresh = false; return; }
            if (--m.shieldTurns === 0) m.shield = -1;
        },
        // HP를 깎지 않으므로 실드 대상은 항상 HP 30% 이상
        aggroBonusFor(sim, ui, target) { const m = M(sim, ui); return m.shieldTurns > 0 && target === m.shield ? 5 : 0; },
        onEnemyTurnStart(sim, ui) { M(sim, ui).used = 0; },
        onAllyHit(sim, ui, target) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (target !== m.shield || m.used >= 2 + d.c('e4CounterLimitBonus', 0)) return;
            m.used++;
            sim.log('Mar.7th 반격');
            sim.gainEnergy(ui, 10);
            sim.onAttack(ui, { followup: true, src: 'march', counter: true });
        },
        status(sim, ui) { const m = M(sim, ui); return m.shield >= 0 ? `실드: ${U(sim, m.shield).name} (${m.shieldTurns}턴)` : ''; },
    },

    // ---------- 어벤츄린: [블라인드 베팅] 7 → 추가 공격 7회(E4 +3), 실드 아군 피격 +1(본인 피격 +1 추가), 실드 아군 추가 공격 +1, 필살기 1~7 ----------
    //  [견고한 칩] 실드는 아군마다 3턴 (각자 자기 턴이 끝날 때 감소): 전투 시작(행적), 전투 스킬, E1 필살기, 특성 추가 공격 후(행적)
    "어벤츄린": {
        init(sim, ui) { Object.assign(M(sim, ui), { bet: 0, wager: sim.defs.map(() => 0), fresh: sim.defs.map(() => false), fuGain: 0 }); },
        battleStart(sim, ui) { const d = D(sim, ui); if (d.has('passive2BattleStartShield')) aventurineShield(sim, ui, d.c('passive2ShieldDuration', 3)); },
        afterAction(sim, ui, key) { if (key === 'skill') aventurineShield(sim, ui, D(sim, ui).c('skillShieldDuration', 3)); },
        onTurnStart(sim, ui) { M(sim, ui).fuGain = 0; },
        onAnyTurnEnd(sim, ui, who) {
            const m = M(sim, ui);
            if (who < 0 || m.wager[who] <= 0) return;
            if (m.fresh[who]) { m.fresh[who] = false; return; }
            m.wager[who]--;
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            addBet(sim, ui, d.c('ultimateBlindBetMin', 1) + Math.floor(sim.rand() * (d.c('ultimateBlindBetMax', 7) - d.c('ultimateBlindBetMin', 1) + 1)));
            if (d.has('e1UltimateTeamShield')) aventurineShield(sim, ui, 3);
        },
        // [견고한 칩]을 가진 아군이 피격되면 +1, 어벤츄린 본인이 피격되면 추가로 +1
        onAllyHit(sim, ui, target) {
            const m = M(sim, ui);
            if (m.wager[target] > 0) addBet(sim, ui, D(sim, ui).c('talentShieldedAllyHitBlindBet', 1));
            if (target === ui) addBet(sim, ui, 1);
        },
        // [견고한 칩]을 가진 동료가 추가 공격 → +1 (어벤츄린 턴마다 최대 3회)
        onFollowup(sim, ui, who, src) {
            const m = M(sim, ui);
            const d = D(sim, ui);
            if (who === ui || src === 'aventurine' || !(m.wager[who] > 0) || m.fuGain >= d.c('passive3TriggerLimit', 3)) return;
            m.fuGain++;
            addBet(sim, ui, d.c('passive3ShieldedAllyFollowupBlindBet', 0));
        },
        status(sim, ui) { const m = M(sim, ui); const n = m.wager.filter(t => t > 0).length; return `블라인드 베팅 ${m.bet}${n ? ` · 실드 ${n}명` : ''}`; },
    },

    // ---------- 나타샤 E4: 피격 후 에너지 5 / 링스 행적: [생존 반응] 대상이 피격되면 링스 에너지 2 ----------
    "나타샤": {
        onAllyHit(sim, ui, target) { if (target === ui) sim.gainEnergy(ui, D(sim, ui).c('e4AfterSelfHitEnergy', 0)); },
    },
    "링스": {
        init(sim, ui) { Object.assign(M(sim, ui), { sr: -1, srTurns: 0 }); },
        afterAction(sim, ui, key) { if (key === 'skill') { const m = M(sim, ui); m.sr = sim.targetOf(ui); m.srTurns = 2; } },
        onAllyTurnStart(sim, ui, who) { const m = M(sim, ui); if (who === m.sr && m.srTurns > 0 && --m.srTurns === 0) m.sr = -1; },
        onAllyHit(sim, ui, target) { if (target === M(sim, ui).sr) sim.gainEnergy(ui, D(sim, ui).c('passive1SurvivalResponseHitEnergy', 0)); },
    },

    // ---------- 블랙 스완 E4: 필살기 [계시] (2턴) 상태의 적이 턴을 시작하면 에너지 8 / 계네빈 E4: 연소가 적 턴 시작 시 피해를 주면 에너지 2 ----------
    "블랙 스완": {
        afterUlt(sim, ui) { M(sim, ui).epiphany = D(sim, ui).c('ultimateEpiphanyDuration', 2); },
        onEnemyTurnStart(sim, ui) { const m = M(sim, ui); if (m.epiphany > 0) { sim.gainEnergy(ui, D(sim, ui).c('e4EpiphanyTurnStartEnergy', 0)); m.epiphany--; } },
    },
    "계네빈": {
        battleStart(sim, ui) { if (D(sim, ui).useTech) M(sim, ui).burn = 2; },
        // 전투 스킬 100%, 일반 공격 80% 기본 확률 (효과 명중 반영)
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if ((key === 'skill' && debuffChance(sim, ui, d.c('skillBurnChance', 100))) || (key === 'basic' && debuffChance(sim, ui, d.c('passive1BasicBurnChance', 80)))) M(sim, ui).burn = d.c('burnDuration', 2);
        },
        onEnemyTurnStart(sim, ui) { const m = M(sim, ui); if (m.burn > 0) { sim.gainEnergy(ui, D(sim, ui).c('e4BurnTickEnergy', 0)); m.burn--; } },
    },

    // =====================================================================
    // 아군 행동으로 터지는 추가 공격
    // =====================================================================

    // ---------- 달리아: 다른 [춤 파트너]가 공격하면 추가 공격 (달리아 턴마다 1회), 에너지 2×5회, 2회마다 SP 1, E6 춤 파트너 행동 게이지 20% ----------
    //  [춤 파트너] = 전투를 시작한 동료 (설정의 '전투 시작 캐릭터'), 달리아 본인이 시작했으면 격파 특수효과가 가장 높은 동료
    //  필살기 [영락] 4턴: 달리아·춤 파트너 속성 약점 부여 / E2: 전투 시작 시 [영락] 3턴
    //  행적: 아군이 약점을 부여하면 그 아군 속도 30% (2턴), 화염 아군이 공격 중 부여하면 에너지 최대치 10% (누적 최대 50%)
    "달리아": {
        init(sim, ui) { Object.assign(M(sim, ui), { ready: true, count: 0, zone: 0, fireEnergy: sim.defs.map(() => 0) }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech && d.has('techniqueBattleStartZone')) M(sim, ui).zone = d.c('skillZoneDuration', 3);
            if (d.has('e2EnemyEnterWiltDuration')) sim.implantWeakness(ui, wiltElements(sim, ui), d.c('e2EnemyEnterWiltDuration', 3), { attack: false });
        },
        // 결계 3턴 (달리아 턴 시작 시 1 감소) — 약점 격파 효율 50%
        afterAction(sim, ui, key) { if (key === 'skill') M(sim, ui).zone = D(sim, ui).c('skillZoneDuration', 3); },
        afterUlt(sim, ui) { sim.implantWeakness(ui, wiltElements(sim, ui), D(sim, ui).c('ultimateWiltDuration', 4), { attack: true }); },
        onWeaknessImplant(sim, ui, by, els, { attack } = {}) {
            const d = D(sim, ui);
            if (by < 0 || !d.has('passive3WeaknessImplantSpeedPercent')) return;
            sim.setSpeedMod(by, 'dahlia-p3', { pct: d.c('passive3WeaknessImplantSpeedPercent', 30), turns: d.c('passive3SpeedDuration', 2) });
            if (attack && sim.defs[by].element === '화염' && !sim.defs[by].uniqueResource) {
                const m = M(sim, ui);
                const max = sim.defs[by].maxEnergy;
                const cap = max * d.c('passive3FireAllyImplantEnergyCap', 50) / 100;
                const add = Math.min(max * d.c('passive3FireAllyImplantEnergyPercent', 10) / 100, cap - m.fireEnergy[by]);
                if (add > 0) { m.fireEnergy[by] += add; sim.gainEnergy(by, add, { fixed: true }); }
            }
        },
        onTurnStart(sim, ui) { const m = M(sim, ui); m.ready = true; if (m.zone > 0) m.zone--; },
        onAnyAttack(sim, ui, who, opts = {}) {
            const m = M(sim, ui);
            if (!m.ready || who === ui || who !== dancePartner(sim, ui) || opts.src === 'dahlia') return;
            const d = D(sim, ui);
            m.ready = false;
            sim.log('달리아 추가 공격');
            sim.gainEnergy(ui, 2 * (d.c('talentFollowupHits', 5) + d.c('e4FollowupExtraHits', 0)));
            if (++m.count % d.c('passive2FollowupsPerSP', 2) === 0) sim.changeSP(ui, d.c('passive2FollowupSP', 0));
            if (d.has('e6FollowupDancePartnerAdvance')) [ui, who].forEach(j => sim.advance(j, d.c('e6FollowupDancePartnerAdvance', 20)));
            sim.onAttack(ui, { followup: true, src: 'dahlia' });
        },
        status(sim, ui) { const p = dancePartner(sim, ui); const z = M(sim, ui).zone; return [p >= 0 ? `춤 파트너: ${U(sim, p).name}` : '', z > 0 ? `결계 ${z}턴` : ''].filter(Boolean).join(' · '); },
    },

    // ---------- 사이퍼: [단골손님]이 다른 아군에게 공격받으면 추가 공격 (사이퍼 턴마다 1회), 에너지 5 ----------
    "사이퍼": {
        init(sim, ui) { M(sim, ui).ready = true; },
        onTurnStart(sim, ui) { M(sim, ui).ready = true; },
        onAnyAttack(sim, ui, who, opts = {}) {
            const m = M(sim, ui);
            if (!m.ready || who === ui || opts.src === 'cipher') return;
            m.ready = false;
            sim.log('사이퍼 추가 공격');
            sim.gainEnergy(ui, 5);
            sim.onAttack(ui, { followup: true, src: 'cipher' });
        },
    },

    // ---------- Dr.레이시오: 전투 스킬 시 40% + 적 디버프 1개당 20% 고정 확률로 추가 공격 (에너지 5, E4 +15), 필살기 [바보의 지혜] 2회 ----------
    "Dr.레이시오": {
        init(sim, ui) { M(sim, ui).wiseman = 0; },
        afterAction(sim, ui, key) {
            if (key !== 'skill') return;
            const d = D(sim, ui);
            const debuffs = sim.state.enemyDebuff ? sim.state.enemyDebuff.list.length : 0;
            const p = (d.c('talentFollowupChance', 40) + d.c('talentFollowupChancePerDebuff', 20) * debuffs) / 100;
            if (p >= 1 || sim.rand() < p) ratioFollowup(sim, ui);
        },
        afterUlt(sim, ui) { const d = D(sim, ui); M(sim, ui).wiseman = d.c('ultimateWisemanCharges', 2) + d.c('e6WisemanExtraCharges', 0); },
        onAnyAttack(sim, ui, who, opts = {}) {
            const m = M(sim, ui);
            if (who === ui || m.wiseman <= 0 || opts.src === 'ratio') return;
            m.wiseman--;
            ratioFollowup(sim, ui);
        },
        status(sim, ui) { const m = M(sim, ui); return m.wiseman > 0 ? `바보의 지혜 ${m.wiseman}회` : ''; },
    },

    // ---------- 애쉬베일: [미끼]가 다른 아군에게 공격받으면 에너지 8(고정) → 충전 1 소모해 추가 공격 (에너지 5), 필살기: 강화 추가 공격 + 충전 3 ----------
    "애쉬베일": {
        init(sim, ui) { Object.assign(M(sim, ui), { charge: 0, bait: false }); },
        battleStart(sim, ui) { const d = D(sim, ui); M(sim, ui).charge = Math.min(d.c('chargeMax', 3), d.c('talentChargeInitial', 2) + (d.useTech ? d.c('techniqueCharge', 0) : 0)); },
        afterAction(sim, ui, key) { if (key === 'skill') M(sim, ui).bait = true; },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.bait = true;
            sim.log('애쉬베일 강화 추가 공격');
            sim.gainEnergy(ui, 5);
            sim.onAttack(ui, { followup: true, src: 'ashveil' });
            m.charge = Math.min(d.c('chargeMax', 3), m.charge + d.c('ultimateCharge', 3));
        },
        onAnyAttack(sim, ui, who, opts = {}) {
            const m = M(sim, ui);
            if (who === ui || !m.bait || opts.src === 'ashveil') return;
            const d = D(sim, ui);
            sim.gainEnergy(ui, d.c('talentBaitHitEnergy', 8), { fixed: true });
            if (m.charge <= 0) return;
            m.charge--;
            sim.log('애쉬베일 추가 공격');
            sim.gainEnergy(ui, 5);
            sim.onAttack(ui, { followup: true, src: 'ashveil' });
        },
        status(sim, ui) { const m = M(sim, ui); return `충전 ${m.charge}${m.bait ? '' : ' · 미끼 없음'}`; },
    },

    // ---------- 개척자·화합 E2: 전투 시작 시 에너지 회복효율 25% (3턴) ----------
    "개척자·화합": {
        battleStart(sim, ui) { const d = D(sim, ui); if (d.has('e2BattleStartEnergyRegen')) sim.setErrMod(ui, 'hmc-e2', { pct: d.c('e2BattleStartEnergyRegen', 25), turns: d.c('e2EnergyRegenDuration', 3) }); },
    },
};

// ---------- 디버프 확률: 기본 확률 × (1 + 1~4번 탭의 효과 명중) — 적 효과 저항은 0으로 계산 ----------
export function debuffChance(sim, ui, basePct) {
    const ehr = (sim.defs[ui].stats && sim.defs[ui].stats['효과 명중']) || 0;
    const p = (basePct / 100) * (1 + ehr / 100);
    return p >= 1 || sim.rand() < p;
}

// ---------- 특성으로 디버프를 거는 캐릭터: (sim, 특성 주인, 행동한 아군, 행동 키, {attack, followup, src}) → 걸었는지 ----------
const isNormalAbility = key => /^(basic|skill|ultimate|enhanced(Basic|Skill|Ultimate)\d*)$/.test(key);
export const TALENT_DEBUFF = {
    // 은랑: 공격 후 피격된 적에게 [결함] 1개
    "은랑": (sim, o, who, key, a) => who === o && a.attack && debuffChance(sim, o, D(sim, o).c('talentBugChance', 100)),
    // 초구: 일반 공격·전투 스킬·필살기 명중 시 [훈작]
    "초구": (sim, o, who, key, a) => who === o && a.attack && !a.followup && isNormalAbility(key) && debuffChance(sim, o, D(sim, o).c('talentScorchChance', 100)),
    // 히실렌스: 아군이 공격하면 지속 피해 상태 1가지
    "히실렌스": (sim, o, who, key, a) => a.attack && debuffChance(sim, o, D(sim, o).c('talentDotChance', 100)),
    // 삼포: 공격 후 65% 기본 확률로 풍화
    "삼포": (sim, o, who, key, a) => who === o && a.attack && debuffChance(sim, o, D(sim, o).c('talentWindShearChance', 65)),
    // 아글라이아: 의상공이 있을 때 아글라이아가 공격하면 [틈새를 메우는 실]
    "아글라이아": (sim, o, who, key, a) => who === o && a.attack && !a.followup && sim.hasCountdown('servant'),
    // 천야·블레이드: 결계(무한한 분노) 중 아군이 공격하면 [전신살화]
    "천야·블레이드": (sim, o, who, key, a) => a.attack && !!M(sim, o).fury,
    // 카프카: 특성 추가 공격이 감전
    "카프카": (sim, o, who, key, a) => who === o && a.followup && a.src === 'kafka' && debuffChance(sim, o, D(sim, o).c('talentShockChance', 100)),
};

// ---------- 개별 규칙 도우미 ----------
function mozeFollowup(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    sim.log('맥택 추가 공격');
    if (m.spReady && d.has('passive1FollowupSP')) { m.spReady = false; sim.changeSP(ui, d.c('passive1FollowupSP', 1)); }
    sim.onAttack(ui, { followup: true, src: 'moze' });
}

const YANQING_HITS = { basic: 3, skill: 4, ultimate: 2 };
function yanqingCR(sim, ui, key) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    let cr = d.critRate;
    if (m.sync > 0) cr += pickTier(d, [20, 20, 21]);
    if (key === 'ultimate' || m.ultBuff > 0) cr += 60;
    return cr;
}
function yanqingCrit(sim, ui, key) {
    const d = D(sim, ui);
    if (!d.has('passive3CritSpeedPercent')) return;
    let hit = true;
    if (d.critRate !== null) {
        const p = Math.min(1, yanqingCR(sim, ui, key) / 100);
        const chance = 1 - Math.pow(1 - p, YANQING_HITS[key] || 1);
        hit = p >= 1 || sim.rand() < chance;
    }
    if (!hit) return;
    sim.setSpeedMod(ui, 'yanqing-p3', { pct: d.c('passive3CritSpeedPercent', 10), turns: d.c('passive3SpeedDuration', 2) });
    sim.log('연경 치명타 → 속도 10%');
}
const pickTier = (d, arr) => arr[tierIdx(d)];

function addInterest(sim, ui, n) {
    if (!n) return;
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.interest += n;
    if (!m.state && m.interest >= d.c('talentInterestThreshold', 10)) { m.state = true; sim.log('길가메시 [흥이 오르는군!]'); }
    updateInterestSpeed(sim, ui);
}
function updateInterestSpeed(sim, ui) {
    const d = D(sim, ui);
    sim.setSpeedMod(ui, 'gil-interest', { pct: M(sim, ui).interest * d.c('interestSpeedPercentPerPoint', 10) });
}

function setYangming(sim, ui, turns) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.yangming = Math.max(0, turns);
    if (!d.has('e1YangmingTeamSpeedPercent')) return;
    sim.defs.forEach((_, j) => {
        if (m.yangming > 0) sim.setSpeedMod(j, 'huohuo-e1', { pct: d.c('e1YangmingTeamSpeedPercent', 12) });
        else sim.clearSpeedMod(j, 'huohuo-e1');
    });
}

function bowEnergy(sim, ui) {
    const d = D(sim, ui);
    if (M(sim, ui).bow > 0) sim.gainEnergy(ui, d.c('passive3BowstringAllyActionEnergy', 0));
}
function yukongTurnEnd(sim, ui) {
    const m = M(sim, ui);
    if (m.skipDec) { m.skipDec = false; return; }
    if (m.bow > 0) m.bow--;
}

function burdenCount(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (!m.burden) return;
    m.acts++;
    if (m.acts >= d.c('burdenActionsPerSP', 2)) {
        m.acts = 0;
        m.restores++;
        sim.changeSP(ui, d.c('burdenSPRestore', 1));
        sim.gainEnergy(ui, d.c('passive3BurdenSPRestoreEnergy', 0));
        if (m.restores >= d.c('burdenSPRestoreMaxTriggers', 2)) m.burden = false;
    }
}

function sparkleE1(sim, ui) {
    const d = D(sim, ui);
    if (d.has('e1SpeedPercent')) sim.setSpeedMod(ui, 'sparkle-e1', { pct: d.c('e1SpeedPercent', 15), turns: d.c('e1SpeedDuration', 2) });
}

function setYaoZone(sim, ui, turns) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.zone = Math.max(0, turns);
    if (!d.has('e2ZoneTeamSpeed')) return;
    sim.defs.forEach((_, j) => {
        if (m.zone > 0) sim.setSpeedMod(j, 'yao-e2', { pct: d.c('e2ZoneTeamSpeed', 12) });
        else sim.clearSpeedMod(j, 'yao-e2');
    });
}

function astaE4(sim, ui) {
    const d = D(sim, ui);
    if (!d.has('e4EnergyRegenBonus')) return;
    if (M(sim, ui).charge >= d.c('e4EnergyRegenChargeRequired', 2)) sim.setErrMod(ui, 'asta-e4', { pct: d.c('e4EnergyRegenBonus', 15) });
    else sim.clearErrMod(ui, 'asta-e4');
}
function addBet(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.bet = Math.min(d.c('blindBetMax', 10), m.bet + (n || 0));
    while (m.bet >= d.c('blindBetThreshold', 7)) {
        m.bet -= d.c('blindBetCost', 7);
        const hits = d.c('talentFollowupHits', 7) + d.c('e4FollowupExtraHits', 0);
        sim.log('어벤츄린 추가 공격');
        sim.gainEnergy(ui, hits);   // 바운스 1회당 에너지 1
        sim.onAttack(ui, { followup: true, src: 'aventurine' });
        // 행적: 특성 추가 공격 후 모든 아군에게 [견고한 칩] (3턴)
        if (d.has('passive3AfterFollowupShield')) aventurineShield(sim, ui, d.c('passive3ShieldDuration', 3));
    }
}
function aventurineShield(sim, ui, turns) {
    const m = M(sim, ui);
    sim.defs.forEach((_, j) => {
        m.wager[j] = Math.max(m.wager[j], turns);
        m.fresh[j] = !!U(sim, j).inTurn;   // 그 아군의 턴 중에 받았으면 이번 턴 끝에는 줄지 않음
    });
}
// 아낙사: 주 목표가 맞는 횟수 (일반 공격 1, 전투 스킬 5회 바운스 — 맞지 않은 적 우선이라 적이 여럿이면 주 목표는 나눠서)
function anaxaHitsOnTarget(sim, ui, key) {
    if (key !== 'skill') return 1;
    const hits = D(sim, ui).c('skillHitCount', 5);
    const n = Math.max(1, sim.enemyCount);
    return n === 1 ? hits : 1 + Math.floor(Math.max(0, hits - n) / n);
}
function anaxaImplant(sim, ui, hits, attack) {
    const d = D(sim, ui);
    const added = [];
    for (let k = 0; k < hits; k++) {
        const missing = ALL_ELEMENTS.filter(e => !sim.hasWeakness(e) && !added.includes(e));
        if (!missing.length) break;
        const el = missing[Math.floor(sim.rand() * missing.length)];
        added.push(el);
        sim.state.implants[el] = d.c('talentWeaknessDuration', 3);
    }
    if (added.length) {
        sim.log(`아낙사 약점 부여: ${added.join('·')}`);
        sim.hookAll('onWeaknessImplant', ui, added, { attack });
    }
}
function dancePartner(sim, ui) {
    if (sim.initiator !== ui && sim.defs[sim.initiator] && !sim.state.units[sim.initiator].departed) return sim.initiator;
    let best = -1, be = -1;
    sim.defs.forEach((d, j) => { if (j !== ui && (d.breakEffect || 0) > be) { be = d.breakEffect || 0; best = j; } });
    return best;
}
function wiltElements(sim, ui) {
    const p = dancePartner(sim, ui);
    return [...new Set([sim.defs[ui].element, p >= 0 ? sim.defs[p].element : null].filter(Boolean))];
}
function ratioFollowup(sim, ui) {
    const d = D(sim, ui);
    sim.log('Dr.레이시오 추가 공격');
    sim.gainEnergy(ui, 5 + d.c('e4TalentExtraEnergy', 0));
    sim.onAttack(ui, { followup: true, src: 'ratio' });
}
