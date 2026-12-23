// ==========================================
// ★ 성혼·행적 중 빠져 있던 효과 (2026-12 점검에서 찾은 것)
// - 행동 순서·에너지·SP·웃음 포인트·훌륭한 솜씨에는 보상을에 영향을 주는 것만
// - 캐릭터 규칙(mechanics/generic)과 공통 규칙 다음에 실행된다 (engine.hook)
// - 수치는 DB combat 키에서 읽고, 없으면 게임 설명의 값
// ==========================================

import { phainonAddEmber } from './mechanics.js?v=20261221c';

const D = (sim, ui) => sim.defs[ui];
const U = (sim, ui) => sim.state.units[ui];
// 이 파일 전용 상태 (캐릭터 규칙의 상태와 섞이지 않게)
const X = (sim, ui) => { const m = sim.state.units[ui].m; return m.__x || (m.__x = {}); };
const alive = sim => sim.defs.map((_, j) => j).filter(j => !U(sim, j).departed);
const hasEnergyBar = (sim, j) => sim.defs[j].maxEnergy > 0 && !sim.defs[j].uniqueResource;
const isAttack = (sim, ui, key) => sim.defs[ui].targetType(key) !== 'none';
// 이번 공격에서 명중한 적 수 (단일 1 / 확산 최대 3 / 전체 = 적 수)
const hitCount = (sim, ui, key) => { const t = sim.defs[ui].targetType(key); const n = sim.enemyCount; return t === 'aoe' ? n : t === 'blast' ? Math.min(3, n) : t === 'single' || t === 'bounce' ? 1 : 0; };
function theHertaHitEnergy(sim, ui, key) {
    const d = D(sim, ui);
    if (!d.has('passive1AfterAttackEnergyPerTarget') || !isAttack(sim, ui, key)) return;
    const n = Math.min(d.c('passive1EnergyTargetCap', 5), hitCount(sim, ui, key));
    if (n > 0) sim.gainEnergy(ui, n * d.c('passive1AfterAttackEnergyPerTarget', 3), { fixed: true });
}
function pearlArmP3(sim, ui) {
    const d = D(sim, ui);
    if (!d.has('passive3EnergyRestore')) return;
    const t = sim.targetOf(ui);
    X(sim, ui).p3Target = (t >= 0 && t !== ui && sim.defs[t].isElation) ? t : -1;
}

// 아군 행동이 '동료에게' 치유·실드·에너지 회복을 주는지 (스킬 설명으로 판단)
//  target: 받는 아군. 단일 대상이면 그 행동의 대상이 target일 때만
function givesToAlly(sim, giver, key, target, kind) {
    if (giver === target) return false;
    const t = sim.defs[giver].descOf(key) || '';
    const sens = t.split(/\.(?!\d)/);
    const re = kind === 'heal' ? /(HP|체력).*회복|회복.*(HP|체력)/ : kind === 'shield' ? /실드/ : /에너지.*회복|에너지를.*(채|회복)/;
    const hit = sens.find(sen => re.test(sen) && /아군|동료/.test(sen) && !/^\s*자신/.test(sen));
    if (!hit) return false;
    if (/모든 아군|모든 동료|자신을 제외한/.test(hit)) return true;
    return sim.targetOf(giver) === target;
}

export const EXTRAS = {
    // 로빈·서머레토 행적: 동료의 치유·실드를 받으면 [비트] 12 (최대 12) — 소모·에너지는 mechanics.js addHeat
    "로빈·서머레토": {
        onAllyAction(sim, ui, who, key) { robinBeat(sim, ui, who, key); },
        onAllyUlt(sim, ui, who) { robinBeat(sim, ui, who, 'ultimate'); },
        onHealGiven(sim, ui, target, amount, src) { if (target === ui && typeof src === 'number' && src >= 0 && src !== ui) setBeat(sim, ui); },
    },

    // 파이논 행적: 동료가 주는 에너지 회복 스킬 효과를 받으면 [불씨] 1
    "파이논": {
        onAllyAction(sim, ui, who, key) { if (D(sim, ui).has('passive2AllyEnergySkillEmber') && givesToAlly(sim, who, key, ui, 'energy')) phainonAddEmber(sim, ui, D(sim, ui).c('passive2AllyEnergySkillEmber', 1)); },
        onAllyUlt(sim, ui, who) { if (D(sim, ui).has('passive2AllyEnergySkillEmber') && givesToAlly(sim, who, 'ultimate', ui, 'energy')) phainonAddEmber(sim, ui, D(sim, ui).c('passive2AllyEnergySkillEmber', 1)); },
    },

    // 개척자·보존: 일반 공격·전투 스킬·필살기 후 모든 아군 실드 (2턴) — 행적: 턴 시작 시 실드가 있으면 에너지 5
    "개척자·보존": {
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech && d.has('techniqueBattleStartSelfShield')) X(sim, ui).shield = d.c('techniqueShieldDuration', 1); },
        afterAction(sim, ui, key) { if (/^(basic|enhancedBasic|skill)$/.test(key)) X(sim, ui).shield = D(sim, ui).c('talentShieldDuration', 2); },
        afterUlt(sim, ui) { X(sim, ui).shield = D(sim, ui).c('talentShieldDuration', 2); },
        onTurnStart(sim, ui) {
            const d = D(sim, ui);
            const x = X(sim, ui);
            if (x.shield > 0 && d.has('passive3TurnStartShieldedEnergy')) sim.gainEnergy(ui, d.c('passive3TurnStartShieldedEnergy', 5));
            if (x.shield > 0) x.shield--;
        },
    },

    // 곽향 행적: [양명]으로 치유할 때마다 에너지 1 (아군 턴 시작·아군 필살기마다)
    "곽향": {
        onAllyTurnStart(sim, ui) { huohuoHeal(sim, ui); },
        onAllyUlt(sim, ui) { huohuoHeal(sim, ui); },
        afterUlt(sim, ui) { huohuoHeal(sim, ui); },
    },

    // 망귀인 E2: 필살기 후 모든 아군 행동 게이지 24%
    "망귀인": {
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            if (d.has('e2UltimateTeamAdvance')) alive(sim).forEach(j => sim.advance(j, d.c('e2UltimateTeamAdvance', 24)));
        },
    },

    // 소상 E6: 전투 진입 후 특성 가속 1스택 (최대 2스택은 공통 규칙에서 처리)
    "소상": {
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (!d.has('e6BattleStartSpeedStacks')) return;
            const g = sim.state.units[ui].m.__g || (sim.state.units[ui].m.__g = {});
            g.sushangStacks = Math.min(d.c('e6SpeedMaxStacks', 2), (g.sushangStacks || 0) + d.c('e6BattleStartSpeedStacks', 1));
            sim.setSpeedMod(ui, 'sushang-talent', { pct: d.c('talentBreakSpeedPercent', 20) * g.sushangStacks, turns: d.c('talentSpeedDuration', 2) });
        },
    },

    // 더 헤르타 E4: 파티의 「지식」 캐릭터 속도 12%
    // 더 헤르타 행적1: 공격 후 명중한 목표 1기당 에너지 3 (고정, 에충 영향 없음), 최대 5기
    "더 헤르타": {
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (!d.has('e4EruditionSpeedPercent')) return;
            sim.defs.forEach((x, j) => { if (x.path === '지식') sim.setSpeedMod(j, 'the-herta-e4', { pct: d.c('e4EruditionSpeedPercent', 12) }); });
        },
        afterAction(sim, ui, key) { theHertaHitEnergy(sim, ui, key); },
        afterUlt(sim, ui, key) { theHertaHitEnergy(sim, ui, key || 'ultimate'); },
    },

    // 길가메시 E1: 전투 스킬 시 에너지 40 (고정) / E4: 에너지 회복효율 20%
    "길가메시": {
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.has('e4ERRBonus')) sim.setErrMod(ui, 'gilgamesh-e4', { pct: d.c('e4ERRBonus', 20) });
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'skill' && d.has('e1SkillEnergyFixed')) sim.gainEnergy(ui, d.c('e1SkillEnergyFixed', 40), { fixed: true });
        },
    },

    // 어공 E2: 아군 1명의 에너지가 최대치가 되면 어공 에너지 5 (아군마다 1회, 어공 필살기 후 초기화)
    "어공": {
        onEnergyGain(sim, ui) { yukongE2(sim, ui); },
        afterUlt(sim, ui) { X(sim, ui).full = {}; yukongE2(sim, ui); },
    },

    // 스파클 행적: 아군이 한 턴에 SP를 3 이상 소모하면 스파클의 다음 전투 스킬은 SP를 소모하지 않음
    "스파클": {
        onSPChange(sim, ui, real) {
            const d = D(sim, ui);
            if (real >= 0 || !d.has('passive2NextSkillFree')) return;
            const x = X(sim, ui);
            const cur = sim.state.current;
            const id = cur === null ? 'none' : `${cur}:${U(sim, cur).counts.turns}`;
            if (x.turnId !== id) { x.turnId = id; x.spent = 0; }
            x.spent += -real;
            if (x.spent >= d.c('passive2AllyTurnSPConsumeThreshold', 3)) x.free = true;
        },
        spOverride(sim, ui, action) { if (action === 'skill' && X(sim, ui).free) return D(sim, ui).c('passive2FreeSkillSP', 0); },
        beforeAction(sim, ui, key) { if (key === 'skill' && X(sim, ui).free) { X(sim, ui).free = false; sim.log('스파클 행적: 이번 전투 스킬 SP 소모 없음'); } },
    },

    // 브로냐 E1: 전투 스킬 시 50% 고정 확률로 SP 1 (발동 후 1턴 재사용 대기)
    "브로냐": {
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key !== 'skill' || !d.has('e1SkillSPRefund')) return;
            const x = X(sim, ui);
            const turn = U(sim, ui).counts.turns;
            if (x.lastTurn !== undefined && turn - x.lastTurn <= d.c('e1SkillSPRefundCooldown', 1)) return;
            if (sim.rand() * 100 < d.c('e1SkillSPRefundChance', 50)) { x.lastTurn = turn; sim.changeSP(ui, d.c('e1SkillSPRefund', 1)); sim.log('브로냐 E1: SP 1 회복'); }
        },
    },

    // 웰트 E2: 특성(감속 상태의 적을 명중) 발동마다 에너지 3
    //  감속: 전투 스킬 명중마다 75% 기본 확률, 필살기 [금고] (감속 포함). 보스가 행동하지 않아 한 번 걸리면 유지
    "웰트": {
        battleStart(sim, ui) {
            const d = D(sim, ui);
            // 비술: 전투 시작 시 [속박] — 행동 게이지 20% 감소 + 속도 10% (1턴)
            if (d.useTech && d.has('techniqueBattleStartImprisonChance')) for (let e = 0; e < Math.max(1, sim.enemyCount); e++) {
                if (!effectHit(sim, ui, d.c('techniqueBattleStartImprisonChance', 100))) continue;
                sim.delayEnemy(e, d.c('techniqueImprisonActionDelay', 20));
                sim.slowEnemy(e, 'welt-imprison', d.c('imprisonSpeedDown', 10), d.c('techniqueImprisonDuration', 1));
            }
        },
        // [무중력] 상태의 적이 공격받으면 행동 게이지 4% 감소 (적마다 적 턴당 8회)
        onAnyAttack(sim, ui, who, opts = {}) {
            const d = D(sim, ui);
            if (!d.has('weightlessHitActionDelay')) return;
            const od = sim.defs[who];
            const key = opts.key || (opts.followup ? 'talent' : 'basic');
            const tt = od.targetType(key);
            const hits = Math.max(1, sim.stanceHits(od, key));
            const cap = parseInt(String(d.raw('weightlessHitLimit') || '8'), 10) || 8;
            sim.state.enemies.forEach((en, e) => {
                if (!en.slows || !en.slows['welt-weightless']) return;
                const n = tt === 'aoe' ? 1 : (e === 0 ? hits : (tt === 'blast' && e <= 2 ? 1 : 0));
                if (!n) return;
                if (en.wlTurn !== en.turnNo) { en.wlTurn = en.turnNo; en.wlCount = 0; }
                const k = Math.min(n, cap - en.wlCount);
                if (k <= 0) return;
                en.wlCount += k;
                sim.delayEnemy(e, k * d.c('weightlessHitActionDelay', 4));
            });
        },
        afterAction(sim, ui, key) { weltHits(sim, ui, key); },
        afterUlt(sim, ui) { weltHits(sim, ui, 'ultimate'); },
    },

    // Mar.7th: 필살기 빙결 (50% + 행적 15%) — E1: 빙결시킨 적 1기마다 에너지 6 / 비술: 전투 시작 시 랜덤 적 1기 빙결
    "Mar.7th": {
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech && d.has('techniqueBattleStartFreezeChance') && sim.state.enemies.length) {
                const e = Math.floor(sim.rand() * sim.state.enemies.length);
                if (effectHit(sim, ui, d.c('techniqueBattleStartFreezeChance', 100))) sim.freezeEnemy(e, ui);
            }
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const chance = d.c('ultimateFreezeChance', 50) + d.c('passive3UltimateFreezeChanceBonus', 0);
            let n = 0;
            for (let e = 0; e < Math.max(1, sim.enemyCount); e++) if (effectHit(sim, ui, chance)) { n++; sim.freezeEnemy(e, ui); }
            if (n && d.has('e1UltimateFreezeEnergy')) { sim.gainEnergy(ui, n * d.c('e1UltimateFreezeEnergy', 6)); sim.log(`Mar.7th E1: 빙결 ${n}기 → 에너지 ${n * d.c('e1UltimateFreezeEnergy', 6)}`); }
        },
    },

    // 게파드: 전투 스킬 65% (E1 +35%) 빙결 — E2: 빙결이 풀린 뒤 속도 20% (1턴)
    "게파드": {
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key !== 'skill') return;
            if (effectHit(sim, ui, d.c('skillFreezeChance', 65) + d.c('e1SkillFreezeChanceBonus', 0))) sim.freezeEnemy(0, ui, { slowAfter: d.c('e2FreezeEndSpeedDown', 0) });
        },
    },

    // 미샤: 필살기 타격마다 30% 빙결 (첫 타격 +80%), 타격 수 = 3 + 아군 SP 소모량 (최대 10)
    "미샤": {
        battleStart(sim, ui) { const d = D(sim, ui); X(sim, ui).hits = d.c('ultimateBaseHits', 3) + (d.useTech ? d.c('techniqueUltimateExtraHits', 0) : 0); },
        onSPChange(sim, ui, real) { if (real < 0) { const x = X(sim, ui); x.hits = Math.min(D(sim, ui).c('ultimateMaxHits', 10), (x.hits || 3) + (-real) * D(sim, ui).c('talentUltimateHitsPerSP', 1)); } },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const x = X(sim, ui);
            if (d.has('e6NextSkillSP')) x.e6 = true;
            const n = Math.max(1, sim.enemyCount);
            const hits = x.hits || d.c('ultimateBaseHits', 3);
            for (let h = 0; h < hits; h++) {
                const e = h === 0 ? 0 : Math.floor(sim.rand() * n);
                const ch = d.c('ultimateFreezeChancePerHit', 30) + (h === 0 ? d.c('passive1FirstHitFreezeChanceBonus', 0) : 0);
                if (effectHit(sim, ui, ch)) sim.freezeEnemy(e, ui);
            }
            x.hits = d.c('ultimateBaseHits', 3);
        },
        // E6: 필살기 후 다음 전투 스킬을 쓰면 SP 1
        afterAction(sim, ui, key) {
            const x = X(sim, ui);
            if (key === 'skill' && x.e6) { x.e6 = false; sim.changeSP(ui, D(sim, ui).c('e6NextSkillSP', 1)); }
        },
    },

    // 경류 비술: 전투 시작 시 모든 적 빙결
    "경류": {
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech && d.has('techniqueFreezeChance')) for (let e = 0; e < sim.state.enemies.length; e++) if (effectHit(sim, ui, d.c('techniqueFreezeChance', 100))) sim.freezeEnemy(e, ui); },
    },

    // 삼포 비술: 선공 전투 진입 시 모든 적 행동 게이지 25% 감소 (고정 확률)
    "삼포": {
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech && d.has('techniqueEnemyActionDelay')) sim.delayEnemy('all', d.c('techniqueEnemyActionDelay', 25)); },
    },

    // 개척자·기억 비술: 시간 정지 상태의 적과 전투 진입 시 모든 적 행동 게이지 50% 감소
    "개척자·기억": {
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech && d.has('techniqueEnemyActionDelay')) sim.delayEnemy('all', d.c('techniqueEnemyActionDelay', 50)); },
    },

    // Dr.레이시오 비술: 전투 진입 시 모든 적 속도 15% (2턴)
    "Dr.레이시오": {
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech && d.has('techniqueSlowPercent') && effectHit(sim, ui, d.c('techniqueSlowChance', 100))) sim.slowEnemy('all', 'ratio-tech', d.c('techniqueSlowPercent', 15), d.c('techniqueSlowDuration', 2)); },
    },

    // 단항: 전투 스킬이 치명타면 속도 12% (E6 +8%), 2턴
    "단항": {
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key !== 'skill' || !d.has('skillSlowPercent')) return;
            const crit = d.critRate === null || d.critRate === undefined ? true : sim.rand() * 100 < d.critRate;
            if (crit && effectHit(sim, ui, d.c('skillCritSlowChance', 100))) sim.slowEnemy(0, 'danheng-skill', d.c('skillSlowPercent', 12) + d.c('e6SkillSlowExtra', 0), d.c('skillSlowDuration', 2));
        },
    },

    // 은랑: 공격 후 피격된 적에게 랜덤 [결함] (공격력·방어력·속도 감소 중 아직 없는 1개, 3턴 + 행적 1턴) — 행동 순서에는 속도 [결함]만 영향
    "은랑": {
        onAnyAttack(sim, ui, who, opts = {}) {
            const d = D(sim, ui);
            if (who !== ui || !d.has('talentBugSpeedDown')) return;
            const key = opts.key || 'basic';
            const targets = d.targetType(key) === 'aoe' ? sim.state.enemies.map((_, e) => e) : [0];
            const turns = d.c('talentBugDuration', 3) + d.c('passive1BugExtraDuration', 0);
            // [결함] 3종은 함께 걸릴 수 있고, 이미 걸린 종류는 풀릴 때까지 다시 고르지 않음 → 없는 종류 중 무작위
            const x = X(sim, ui);
            if (!x.bugs) x.bugs = {};
            targets.forEach(e => {
                if (!effectHit(sim, ui, d.c('talentBugChance', 100))) return;
                const has = k => x.bugs[`${e}:${k}`] !== undefined && x.bugs[`${e}:${k}`] > (sim.state.enemies[e]?.turnNo || 0);
                const pool = ['atk', 'def', 'spd'].filter(k => !has(k));
                if (!pool.length) return;
                const pick = pool[Math.floor(sim.rand() * pool.length)];
                x.bugs[`${e}:${pick}`] = (sim.state.enemies[e]?.turnNo || 0) + turns;   // 적 턴 기준 만료
                if (pick === 'spd') sim.slowEnemy(e, 'sw-bug-spd', d.c('talentBugSpeedDown', 6), turns);
            });
        },
    },

    // 연경 특성: [신검합일] 상태에서 공격 후 60% 확률로 추가 공격 (65% 기본 확률 빙결)
    "연경": {
        onTurnStart(sim, ui) { yanqingE2(sim, ui); },
        afterAction(sim, ui, key) { yanqingE2(sim, ui); yanqingFollow(sim, ui, key); },
        afterUlt(sim, ui) { yanqingFollow(sim, ui, 'ultimate'); },
    },

    // 펄 행적: 아군 턴 시작마다 [훌륭한 솜씨에는 보상을] 5 (펄의 턴 사이 최대 50, 펄 턴 시작 시 초기화)
    // 백로 [생명의 가호]: 비술(전투 시작 모든 아군 2턴)·필살기(없는 아군에게 2턴, 있으면 +1턴), 지닌 아군의 턴마다 1 감소
    //  E1: [생명의 가호]가 끝날 때 대상 HP가 가득이면 에너지 8 (에충 영향 없음 — 위키 백로 문서 Gameplay Notes)
    "백로": {
        battleStart(sim, ui) {
            const d = D(sim, ui);
            const x = X(sim, ui);
            x.inv = {};
            if (d.useTech && d.has('techniqueInvigorationAll')) sim.defs.forEach((_, j) => { x.inv[j] = d.c('techniqueInvigorationDuration', 2); });
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const x = X(sim, ui);
            x.inv = x.inv || {};
            sim.defs.forEach((_, j) => { x.inv[j] = x.inv[j] > 0 ? x.inv[j] + d.c('ultimateInvigorationExtendExisting', 1) : d.c('invigorationDuration', 2); });
        },
        onAnyTurnEnd(sim, ui, who) {
            const x = X(sim, ui);
            if (who === undefined || who < 0 || !x.inv || !(x.inv[who] > 0)) return;
            if (--x.inv[who] > 0) return;
            const d = D(sim, ui);
            if (!d.has('e1InvigorationExpireEnergy')) return;
            const u = sim.state.units[who], md = sim.defs[who];
            const full = u.hp === undefined || u.hp === null || !md.maxHp || u.hp >= md.maxHp - 1e-6;
            if (!full) return;
            sim.gainEnergy(who, d.c('e1InvigorationExpireEnergy', 8), { fixed: true });
            sim.log(`백로 E1: ${md.name} [생명의 가호] 종료 → 에너지 ${d.c('e1InvigorationExpireEnergy', 8)} (고정)`);
        },
    },

    // 펄 행적3: 전투 진입·필살기 후 [미학의 저본]이 환락이면 → 그 아군의 다음 필살기 때 펄 에너지 90 (고정)
    "펄": {
        battleStart(sim, ui) { pearlArmP3(sim, ui); },
        afterUlt(sim, ui) { pearlArmP3(sim, ui); },
        onAllyUlt(sim, ui, who) {
            const x = X(sim, ui);
            if (x.p3Target === undefined || x.p3Target < 0 || who !== x.p3Target) return;
            x.p3Target = -1;
            const n = D(sim, ui).c('passive3EnergyRestore', 90);
            sim.gainEnergy(ui, n, { fixed: true });
            sim.log(`펄 행적: ${sim.defs[who].name} 필살기 → 펄 에너지 ${n} (고정)`);
        },
        onAllyTurnStart(sim, ui, who) {
            const d = D(sim, ui);
            if (!d.has('passive2AllyTurnBanger')) return;
            const x = X(sim, ui);
            if (who === ui) x.p2 = 0;
            const cap = d.c('passive2TurnGainCap', 50);
            const n = Math.min(d.c('passive2AllyTurnBanger', 5), cap - (x.p2 || 0));
            if (n > 0) { x.p2 = (x.p2 || 0) + n; sim.gainBanger(ui, n, { src: 'pearl-p2' }); }
        },
    },

    // 에이언즈★아하 E6: 처음 필살기 후 아하 행동 게이지 100% + 웃음 포인트 100
    "에이언즈★아하": {
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const x = X(sim, ui);
            if (x.e6Done || !d.has('e6FirstUltimatePunchline')) return;
            x.e6Done = true;
            sim.addPunchline(d.c('e6FirstUltimatePunchline', 100), ui);
            if (sim.getEntity('aha')) sim.advanceEntity('aha', d.c('e6FirstUltimateAdvance', 100));
            sim.log('에이언즈★아하 E6: 아하 행동 게이지 100% · 웃음 포인트 100');
        },
    },

    // 토오사카 린 E6: 필살기 시 보너스 턴 1개
    "토오사카 린": {
        afterUlt(sim, ui) { if (D(sim, ui).has('e6UltimateBonusTurn')) { sim.addBonusTurn(ui, 'rin-e6'); sim.log('토오사카 린 E6: 보너스 턴'); } },
    },

    // 키레네 E6: 처음 필살기 시 모든 아군 행동 게이지 100%
    //  [「진아」에 바치는 시]: 키레네 필살기 후 [이야기] 1 → 3 도달 시 데미우르고스 보너스 턴 (꽃과 화살의 무곡 자동)
    //  E6: 그렇게 발동한 꽃과 화살의 무곡 2회째부터 모든 아군 행동 게이지 24%
    "키레네": {
        afterUlt(sim, ui, key) {
            const d = D(sim, ui);
            const x = X(sim, ui);
            if (key === 'ultimate' && !x.e6Done && d.has('e6FirstUltimateTeamAdvance')) {
                x.e6Done = true;
                alive(sim).forEach(j => sim.advance(j, d.c('e6FirstUltimateTeamAdvance', 100)));
                sim.log('키레네 E6: 모든 아군 행동 게이지 100%');
            }
            const m = sim.state.units[ui].m;
            if (!m.trueSelf) return;
            x.story = (x.story || 0) + d.c('memoSkill16StoryGain', 1);
            if (x.story < d.c('memoSkill16StoryThreshold', 3)) return;
            x.story = 0;
            x.tsCount = (x.tsCount || 0) + 1;
            sim.log('데미우르고스 [이야기] 3 → 보너스 턴: 꽃과 화살의 무곡');
            sim.memoSkillUsed(ui, 'memoSkill');
            if (x.tsCount >= 2 && d.has('e6TrueSelfRepeatTeamAdvance')) { alive(sim).forEach(j => sim.advance(j, d.c('e6TrueSelfRepeatTeamAdvance', 24))); sim.log('키레네 E6: 모든 아군 행동 게이지 24%'); }
        },
        status(sim, ui) { return sim.state.units[ui].m.trueSelf ? `이야기 ${X(sim, ui).story || 0}/3` : undefined; },
    },

    // 카스토리스 행적: 현재 HP가 최대치의 50% 이상이면 속도 40% (E2 행동 게이지는 mechanics.js summonNetherwing)
    "카스토리스": {
        battleStart(sim, ui) { castoriceSpeed(sim, ui); },
        onHPLoss(sim, ui, who) { if (who === ui) castoriceSpeed(sim, ui); },
        onHeal(sim, ui, who) { if (who === ui) castoriceSpeed(sim, ui); },
    },
};

function setBeat(sim, ui) {
    const d = D(sim, ui);
    if (!d.has('passive2BeatOnAllyHealShield')) return;
    sim.state.units[ui].m.beat = d.c('passive2BeatOnAllyHealShield', 12);
}
function robinBeat(sim, ui, who, key) {
    const gd = sim.defs[who];
    // 개척자·보존 특성: 일반 공격·전투 스킬·필살기 후 모든 아군 실드
    const tbShield = gd.name === '개척자·보존' && /^(basic|enhancedBasic|skill|ultimate)$/.test(key);
    if (tbShield || givesToAlly(sim, who, key, ui, 'heal') || givesToAlly(sim, who, key, ui, 'shield')) setBeat(sim, ui);
}
function huohuoHeal(sim, ui) {
    const d = D(sim, ui);
    if (!d.has('passive3TalentHealEnergy') || !((sim.state.units[ui].m.yangming || 0) > 0)) return;
    sim.gainEnergy(ui, d.c('passive3TalentHealEnergy', 1));
}

function yanqingFollow(sim, ui, key) {
    const d = D(sim, ui);
    if (!isAttack(sim, ui, key) || !((sim.state.units[ui].m.sync || 0) > 0) || !d.has('talentFollowupChance')) return;
    if (sim.rand() * 100 >= d.c('talentFollowupChance', 60)) return;
    sim.log('연경 특성: 추가 공격');
    sim.gainEnergy(ui, 10);   // 특성 추가 공격 에너지 10 (Prydwen 특성 항목 Energy gain 10)
    sim.applyToughness(ui, 'followup', { stanceKey: 'talent' });
    sim.onAttack(ui, { followup: true, src: 'yanqing' });
    if (effectHit(sim, ui, d.c('talentFreezeChance', 65))) sim.freezeEnemy(0, ui);
}

// 연경 E2: [신검합일] 동안 에너지 회복효율 10% (보스가 공격하지 않아 다음 자기 턴이 끝날 때까지 유지)
function yanqingE2(sim, ui) {
    const d = D(sim, ui);
    if (!d.has('e2SoulsteelERRBonus')) return;
    if ((sim.state.units[ui].m.sync || 0) > 0) sim.setErrMod(ui, 'yanqing-e2', { pct: d.c('e2SoulsteelERRBonus', 10) });
    else sim.clearErrMod(ui, 'yanqing-e2');
}

function yukongE2(sim, ui) {
    const d = D(sim, ui);
    if (!d.has('e2AllyEnergyFullEnergy')) return;
    const x = X(sim, ui);
    if (!x.full) x.full = {};
    if (x.busy) return;   // 어공 자신의 회복이 다시 이 검사를 부르지 않게
    x.busy = true;
    sim.defs.forEach((od, j) => {
        if (x.full[j] || !hasEnergyBar(sim, j) || U(sim, j).energy < od.maxEnergy - 1e-9) return;
        x.full[j] = true;
        sim.gainEnergy(ui, d.c('e2AllyEnergyFullEnergy', 5));
    });
    x.busy = false;
}

// 효과 명중이 적용되는 기본 확률 (generic.js debuffChance 와 같은 계산)
function effectHit(sim, ui, basePct) {
    const ehr = (sim.defs[ui].stats && sim.defs[ui].stats['효과 명중']) || 0;
    const p = (basePct / 100) * (1 + ehr / 100);
    return p >= 1 || sim.rand() < p;
}

// 적이 감속 상태인지 (누가 걸었든 속도 감소가 남아 있으면)
const isSlowed = (sim, e) => { const en = sim.state.enemies[e]; return !!(en && en.slows && Object.keys(en.slows).length); };

function weltHits(sim, ui, key) {
    const d = D(sim, ui);
    if (!isAttack(sim, ui, key) || !sim.state.enemies.length) return;
    const n = Math.max(1, sim.enemyCount);
    const hitList = [];
    if (key === 'skill') { const k = d.c('skillHitCount', 5); for (let h = 0; h < k; h++) hitList.push(h === 0 ? 0 : Math.floor(sim.rand() * n)); }
    else if (key === 'ultimate') for (let e = 0; e < n; e++) hitList.push(e);
    else hitList.push(0);
    let procs = 0;
    hitList.forEach(e => {
        if (isSlowed(sim, e)) procs++;   // 특성: 이미 감속된 적을 명중
        // 전투 스킬: 명중마다 75% 기본 확률로 속도 10% (2턴)
        if (key === 'skill' && effectHit(sim, ui, d.c('skillSlowChance', 75))) sim.slowEnemy(e, 'welt-skill', d.c('skillSlowPercent', 10), d.c('skillSlowDuration', 2));
        // 필살기: [속박] — 행동 게이지 12% 감소 + 속도 10% (1턴)
        if (key === 'ultimate' && effectHit(sim, ui, d.c('ultimateImprisonChance', 100))) {
            sim.delayEnemy(e, d.c('ultimateImprisonActionDelay', 12));
            sim.slowEnemy(e, 'welt-imprison', d.c('imprisonSpeedDown', 10), d.c('ultimateImprisonDuration', 1));
        }
    });
    // 필살기 후 모든 적 [무중력] (속도 5%, 2턴)
    if (key === 'ultimate') sim.slowEnemy('all', 'welt-weightless', d.c('weightlessSpeedDown', 5), d.c('weightlessDuration', 2));
    if (procs && d.has('e2TalentEnergy')) { sim.gainEnergy(ui, procs * d.c('e2TalentEnergy', 3)); sim.log(`웰트 E2: 특성 ${procs}회 → 에너지 ${procs * d.c('e2TalentEnergy', 3)}`); }
}

function castoriceSpeed(sim, ui) {
    const d = D(sim, ui);
    if (!d.has('passive2SelfSpeedPercent')) return;
    const ok = U(sim, ui).hp >= d.maxHp * 0.5 - 1e-9;
    if (ok) sim.setSpeedMod(ui, 'castorice-p2', { pct: d.c('passive2SelfSpeedPercent', 40) });
    else sim.clearSpeedMod(ui, 'castorice-p2');
}
