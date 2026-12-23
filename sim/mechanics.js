// ==========================================
// ★ 캐릭터별 강화 상태/자원 규칙
// - 조건을 만족하면 일반 공격/전투 스킬 버튼이 강화 버전으로 자동 전환된다
// - 수치는 가능한 한 DB combat 값(d.c('키'))에서 읽는다
// - 보스는 행동하지 않는 기준이라 피격/처치/격파로 얻는 자원은 계산하지 않는다
//
// 훅 목록 (sim = ActionSim, ui = 유닛 인덱스)
//  init, battleStart, onTurnStart, onTurnEnd, afterTurnEnd(lastKey), onAllyTurnStart(who)
//  resolve(slot) → { key, locked, reason, choices, forced }, resolveUlt() → { key, locked, reason }
//  beforeAction(key), afterAction(key), afterUlt(key), endsTurn(key) → false면 턴 유지
//  onAllyAction(who, key), onAllyUlt(who), onSPChange(delta, who), onCountdown(id)
//  altSP() / payAltSP(need) : 전투 스킬 포인트 대체 자원, status() → 카드에 표시할 글
// ==========================================

import { ascVal } from './ascension.js?v=20261221c';

const D = (sim, ui) => sim.defs[ui];
const U = (sim, ui) => sim.state.units[ui];
const M = (sim, ui) => sim.state.units[ui].m;
const locked = reason => ({ locked: true, reason });

// 대상 아군(슬롯 번호) → 유닛 인덱스. 없으면 자신을 제외한 첫 아군
function targetUnit(sim, ui) {
    const d = D(sim, ui);
    let t = d.target !== null ? sim.unitIndexBySlot(d.target) : -1;
    if (t < 0 || t === ui) t = sim.defs.findIndex((_, i) => i !== ui);
    return t;
}

// 후크 연소: 적의 보이지 않는 턴 번호로 남은 턴 계산
function hookBurnLeft(sim, ui) {
    const m = M(sim, ui);
    if (!m.burnUntil) return 0;
    sim.settleEnemy(0);
    const en = sim.state.enemies[0];
    return Math.max(0, m.burnUntil - ((en && en.turnNo) || 0));
}
function hookBurn(sim, ui, turns) {
    sim.settleEnemy(0);
    const en = sim.state.enemies[0];
    M(sim, ui).burnUntil = ((en && en.turnNo) || 0) + turns;
}
function hookTalentEnergy(sim, ui, key) {
    const d = D(sim, ui);
    if (d.targetType(key) === 'none' || hookBurnLeft(sim, ui) <= 0) return;
    sim.gainEnergy(ui, d.c('talentExtraEnergy', 5), { fixed: true });
}

// ==========================================
// 아스트라 야오 · 엘렌 (젠레스 존 제로 콜라보) — [제로 커넥트] 연계
//  · 제로 커넥트 공격은 턴을 쓰지 않는 자동 공격: 에너지·강인성·공격 판정만 (전투 스킬 포인트 회복 없음)
// ==========================================
const ZC_ASTRA = '아스트라 야오', ZC_ELLEN = '엘렌';
const zcFind = (sim, name) => sim.defs.findIndex((d, j) => d.name === name && !U(sim, j).departed);
// 턴을 쓰지 않는 자동 공격 (제로 커넥트)
function zcFreeAttack(sim, who, key, label) {
    const d = D(sim, who);
    const en = d.energyTable[key];
    if (en) sim.gainEnergy(who, en.pctOfMax ? d.maxEnergy * en.n / 100 : en.n, { fixed: en.pctOfMax });
    sim.log(`제로 커넥트: ${U(sim, who).name} ${label}`);
    sim.onAttack(who, { key, zero: true });
    sim.resolveDebuffs(who, key);
}
// 아스트라 야오 [드높은 노랫소리, 쏟아지는 카덴차]: 행적 [황금빛 악장] 에너지 10 (E1 20)
function astraCadenzaEnergy(sim, ui) {
    const d = D(sim, ui);
    const n = d.has('e1Passive2EnhancedBasicEnergy') ? d.c('e1Passive2EnhancedBasicEnergy', 20) : d.c('passive2EnhancedBasicEnergy', 0);
    if (n) sim.gainEnergy(ui, n);
}
// 엘렌 [턱 힘] 획득 (최대 6). 가득 찬 뒤 더 얻으면 행적 [잠수 상태]: 행동 게이지 10% (엘렌 턴마다 최대 2회)
function ellenGainJaw(sim, ui, n, why = '') {
    const d = D(sim, ui);
    const m = M(sim, ui);
    const max = d.c('jawMax', 6);
    for (let k = 0; k < n; k++) {
        if (m.jaw < max) { m.jaw++; continue; }
        if (d.has('passive2OverflowJawAdvance') && m.overflowAdv < d.c('passive2OverflowAdvanceLimitPerTurn', 2)) {
            m.overflowAdv++;
            sim.advance(ui, d.c('passive2OverflowJawAdvance', 10));
            sim.log(`엘렌 [잠수 상태]: 턱 힘 초과${why ? ` (${why})` : ''} → 행동 게이지 ${d.c('passive2OverflowJawAdvance', 10)}%`);
        }
    }
}
// [샤크부] 추가 공격: 엘렌 에너지 5, 행적 [식사 에티켓] 턱 힘 1, E2 턱 힘 1 추가
function ellenSharkboo(sim, ui, why = '') {
    const d = D(sim, ui);
    sim.log(`샤크부 추가 공격${why ? ` (${why})` : ''}`);
    const en = d.energyTable.talent;
    if (en) sim.gainEnergy(ui, en.n);
    ellenGainJaw(sim, ui, d.c('passive3SharkbooAttackJaw', 0) + d.c('e2SharkbooAttackExtraJaw', 0), '샤크부');
    sim.onAttack(ui, { followup: true, src: 'sharkboo' });
}
// [빙해 잠영식] 뒤처리: E2 샤크부 즉시 추가 공격
function ellenAfterDive(sim, ui) {
    if (D(sim, ui).has('e2EnhancedBasicSharkbooFollowup')) ellenSharkboo(sim, ui, 'E2');
}
// E6 [광연의 시간]: 엘렌 턴 종료 또는 제로 커넥트 종료 후 1스택 소모 → 엘렌 보너스 턴 + 턱 힘 6
function ellenFeast(sim, ui, why) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (!d.has('e6UltFeastStack') || m.feast <= 0) return;
    m.feast--;
    sim.addBonusTurn(ui, 'feast');
    ellenGainJaw(sim, ui, d.c('e6FeastJaw', 6), 'E6');
    sim.log(`엘렌 E6 [광연의 시간] (${why}) → 보너스 턴 + 턱 힘 ${d.c('e6FeastJaw', 6)}`);
}
// 아스트라 야오 필살기 → 제로 커넥트: 카덴차 → 엘렌 [이빨 전지법](턱 힘 1 추가) → 엘렌 [빙해 잠영식](턱 힘 소모 없음)
function zeroConnectFromAstra(sim, astra, ellen) {
    zcFreeAttack(sim, astra, 'enhancedBasic', '드높은 노랫소리, 쏟아지는 카덴차');
    astraCadenzaEnergy(sim, astra);
    const de = D(sim, ellen);
    ellenGainJaw(sim, ellen, D(sim, astra).c('zeroConnectPartnerJawBonus', 1), '제로 커넥트');
    zcFreeAttack(sim, ellen, 'basic', '이빨 전지법');
    zcFreeAttack(sim, ellen, 'enhancedBasic', '빙해 잠영식');
    ellenAfterDive(sim, ellen);
    sim.gainEnergy(ellen, de.c('zeroConnectEnergy', 0));
    ellenFeast(sim, ellen, '제로 커넥트 종료');
}
// 엘렌 필살기 → 제로 커넥트: [빙해 잠영식](턱 힘 소모 없음) → 아스트라 [함께 하는 춤] → 아스트라 보너스 턴(필살기 가능)
function zeroConnectFromEllen(sim, ellen, astra) {
    const de = D(sim, ellen);
    zcFreeAttack(sim, ellen, 'enhancedBasic', '빙해 잠영식');
    ellenAfterDive(sim, ellen);
    zcFreeAttack(sim, astra, 'enhancedBasic2', '함께 하는 춤, 춤추는 음표');
    sim.addBonusTurn(astra, 'zero');
    sim.log('제로 커넥트: 아스트라 야오 보너스 턴 (필살기 가능)');
    sim.gainEnergy(ellen, de.c('zeroConnectEnergy', 0));
    ellenFeast(sim, ellen, '제로 커넥트 종료');
}

export const MECHANICS = {
    // ---------- 반디: 필살기 → 완전연소 (카운트다운 속도 70) ----------
    "반디": {
        handles: ["skillNextActionAdvance"],   // 공통 규칙(generic.js)에서 다시 처리하지 않도록
        resolve(sim, ui, slot) {
            if (!M(sim, ui).combustion) return { key: slot };
            return { key: slot === 'basic' ? 'enhancedBasic' : 'enhancedSkill' };
        },
        resolveUlt(sim, ui) {
            return M(sim, ui).combustion ? locked('완전연소 중에는 필살기 불가') : { key: 'ultimate' };
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            M(sim, ui).combustion = true;
            sim.setSpeedMod(ui, 'combustion', { flat: d.c('combustionSpeedFlat', 60) });
            sim.advance(ui, d.c('ultimateSelfAdvance', 100));
            sim.addCountdown(ui, 'firefly-countdown', '완전연소 카운트다운', d.c('combustionCountdownSpeed', 70));
        },
        onCountdown(sim, ui) {
            M(sim, ui).combustion = false;
            sim.clearSpeedMod(ui, 'combustion');
        },
        // 일반 전투 스킬: 다음 행동 게이지 25% 증가
        afterTurnEnd(sim, ui, last) {
            if (last === 'skill') sim.advance(ui, D(sim, ui).c('skillNextActionAdvance', 25));
        },
        status(sim, ui) { return M(sim, ui).combustion ? '🔥 완전연소' : ''; },
    },

    // ---------- 블레이드: 전투 스킬 → 지옥변 3턴 (스킬 후 턴 유지) ----------
    "블레이드": {
        resolve(sim, ui, slot) {
            const m = M(sim, ui);
            if (m.hell > 0) return slot === 'basic' ? { key: 'enhancedBasic' } : { key: 'skill', ...locked('지옥변 중에는 전투 스킬 불가') };
            return { key: slot };
        },
        afterAction(sim, ui, key) {
            if (key === 'skill') M(sim, ui).hell = D(sim, ui).c('skillHellscapeDuration', 3);
        },
        endsTurn(sim, ui, key) { return key !== 'skill'; },
        onTurnEnd(sim, ui) { const m = M(sim, ui); if (m.hell > 0) m.hell--; },
        status(sim, ui) { const m = M(sim, ui); return m.hell > 0 ? `지옥변 ${m.hell}턴` : ''; },
    },

    // ---------- 부트힐: 전투 스킬 → 목숨 건 대치 2턴 (자신의 턴 시작 시 감소, 스킬 후 턴 유지) ----------
    "부트힐": {
        resolve(sim, ui, slot) {
            if (M(sim, ui).standoff > 0) return slot === 'basic' ? { key: 'enhancedBasic' } : { key: 'skill', ...locked('대치 중에는 전투 스킬 불가') };
            return { key: slot };
        },
        init(sim, ui) { Object.assign(M(sim, ui), { standoff: 0, pocket: 0 }); },
        battleStart(sim, ui) { const d = D(sim, ui); M(sim, ui).pocket = Math.min(d.c('pocketTrickshotMax', 3), d.c('e1BattleStartPocketTrickshot', 0)); },
        afterAction(sim, ui, key) {
            if (key === 'skill') M(sim, ui).standoff = D(sim, ui).c('skillStandoffDuration', 2);
        },
        // 대치 대상(적1)이 약점 격파되면 [포켓 어드벤티지] 1스택 + 대치 해제 (행적: 에너지 10, E2: SP 1 — 턴당 1회)
        onWeaknessBreak(sim, ui, breaker, e) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (!(m.standoff > 0) || e !== 0) return;
            m.pocket = Math.min(d.c('pocketTrickshotMax', 3), m.pocket + d.c('standoffEndPocketTrickshot', 1));
            m.standoff = 0;
            sim.log(`부트힐: [포켓 어드벤티지] ${m.pocket}스택 · 대치 해제`);
            if (d.has('passive3StandoffPocketEnergy')) sim.gainEnergy(ui, d.c('passive3StandoffPocketEnergy', 10));
            const turn = U(sim, ui).counts.turns;
            if (d.has('e2StandoffPocketSP') && m.e2Turn !== turn) { m.e2Turn = turn; sim.changeSP(ui, d.c('e2StandoffPocketSP', 1)); }
        },
        // 스택마다 강화 일반 공격 강인성 감소 50%
        breakEfficiency(sim, ui, attacker, key) { return (attacker === ui && key === 'enhancedBasic') ? M(sim, ui).pocket * 50 || undefined : undefined; },
        // 필살기: 대상 행동 게이지 40% 감소
        afterUlt(sim, ui) { sim.delayEnemy(0, D(sim, ui).c('ultimateActionDelay', 40)); },
        endsTurn(sim, ui, key) { return key !== 'skill'; },
        onTurnStart(sim, ui) { const m = M(sim, ui); if (m.standoff > 0) m.standoff--; },
        status(sim, ui) { const m = M(sim, ui); return [m.standoff > 0 ? `목숨 건 대치 ${m.standoff}턴` : '', m.pocket ? `포켓 어드벤티지 ${m.pocket}` : ''].filter(Boolean).join(' · '); },
    },

    // ---------- 망귀인: 전투 스킬 → 작열 상태 3턴, 일반 공격 강화 ----------
    "망귀인": {
        resolve(sim, ui, slot) {
            return (slot === 'basic' && M(sim, ui).ember > 0) ? { key: 'enhancedBasic' } : { key: slot };
        },
        afterAction(sim, ui, key) {
            if (key === 'skill') M(sim, ui).ember = D(sim, ui).c('skillEmberStateDuration', 3);
        },
        onTurnEnd(sim, ui) { const m = M(sim, ui); if (m.ember > 0) m.ember--; },
        status(sim, ui) { const m = M(sim, ui); return m.ember > 0 ? `작열 ${m.ember}턴` : ''; },
    },

    // ---------- 경류: [삭망] 2스택 → 전백 (행동 게이지 100%, 강화 전투 스킬만) ----------
    "경류": {
        init(sim, ui) { Object.assign(M(sim, ui), { syzygy: 0, trans: false }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech) addSyzygy(sim, ui, d.c('techniqueSyzygy', 1));
        },
        resolve(sim, ui, slot) {
            if (!M(sim, ui).trans) return { key: slot };
            return slot === 'skill' ? { key: 'enhancedSkill' } : { key: 'basic', ...locked('전백 중에는 강화 전투 스킬만 사용') };
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') addSyzygy(sim, ui, d.c('skillSyzygy', 1));
            if (key === 'enhancedSkill') {
                m.syzygy = Math.max(0, m.syzygy - d.c('enhancedSkillSyzygyCost', 1));
                if (m.syzygy === 0) m.trans = false;
            }
        },
        afterUlt(sim, ui) { addSyzygy(sim, ui, D(sim, ui).c('ultimateSyzygy', 1)); },
        status(sim, ui) { const m = M(sim, ui); return `삭망 ${m.syzygy}${m.trans ? ' · 전백' : ''}`; },
    },

    // ---------- 청작: 경옥패 4장 같은 문양 → 꿀조합 (패는 시드 고정 랜덤) ----------
    "청작": {
        init(sim, ui) { M(sim, ui).tiles = [0, 0, 0]; M(sim, ui).hidden = false; },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech) drawTiles(sim, ui, d.c('techniqueBattleStartTiles', 2));
        },
        onAllyTurnStart(sim, ui) { drawTiles(sim, ui, D(sim, ui).c('talentAllyTurnStartDraw', 1)); },
        onTurnStart(sim, ui) {
            const m = M(sim, ui);
            if (m.tiles.some(n => n >= 4)) { m.tiles = [0, 0, 0]; m.hidden = true; }
        },
        resolve(sim, ui, slot) {
            if (!M(sim, ui).hidden) return { key: slot };
            return slot === 'basic' ? { key: 'enhancedBasic' } : { key: 'skill', ...locked('꿀조합 중에는 전투 스킬 불가') };
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') {
                drawTiles(sim, ui, d.c('skillDrawTiles', 2));
                // 전투 스킬로 4장 같은 문양이 되면 바로 꿀조합 (턴 유지 중이라 이어서 강화 일반 공격)
                if (m.tiles.some(n => n >= 4)) { m.tiles = [0, 0, 0]; m.hidden = true; }
            }
            if (key === 'basic') discardTile(m, d.c('basicConsumeTiles', 1));
            if (key === 'enhancedBasic') {
                m.hidden = false;
                // 행적 [맞불]: 강화 일반 공격 후 속도 10% (1턴)
                if (d.has('passive3EnhancedBasicSpeedPercent')) sim.setSpeedMod(ui, 'qingque-p3', { pct: d.c('passive3EnhancedBasicSpeedPercent', 10), turns: 1 });
            }
        },
        endsTurn(sim, ui, key) { return key !== 'skill'; },
        status(sim, ui) {
            const m = M(sim, ui);
            return m.hidden ? '🀄 꿀조합' : `경옥패 ${m.tiles.map((n, i) => ['만', '통', '삭'][i] + n).join(' ')}`;
        },
    },

    // ---------- 갤러거: 필살기 → 다음 일반 공격 강화 + 행동 게이지 100% ----------
    "갤러거": {
        resolve(sim, ui, slot) { return (slot === 'basic' && M(sim, ui).enh > 0) ? { key: 'enhancedBasic' } : { key: slot }; },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            M(sim, ui).enh = d.c('enhancedBasicCharges', 1);
            sim.advance(ui, d.c('passive2AfterUltimateSelfAdvance', 100));
        },
        afterAction(sim, ui, key) { if (key === 'enhancedBasic') M(sim, ui).enh = 0; },
        status(sim, ui) { return M(sim, ui).enh > 0 ? '다음 일반 공격 강화' : ''; },
    },

    // ---------- 세이버: 필살기 → 다음 일반 공격 강화, 마력 방출 SP
    //  [노심 공명]: 전투 시작 1(+비술 2), 아무 아군 필살기 3, 강화 일반 공격 2, E1 일반 공격·전투 스킬 1
    //  전투 스킬: [노심 공명]×8로 에너지를 가득 채울 수 있으면 전부 소모해 에너지 회복(고정), 아니면 [노심 공명] 3
    //  행적: 초과 에너지 120 저장(E6 200, 공통 규칙), 전투 시작 시 에너지 60% 보장 / E6: 첫 필살기 후 에너지 300(고정), 이후 3회마다 ----------
    "세이버": {
        init(sim, ui) { Object.assign(M(sim, ui), { enh: 0, cr: 0, ults: 0 }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.burst = d.has('passive1ManaBurstSP');   // [마력 방출]: 전투 진입 시 획득
            m.cr = d.c('talentBattleStartCoreResonance', 1) + (d.useTech ? d.c('techniqueCoreResonance', 0) : 0);
            if (d.has('passive2BattleStartEnergyFloor')) sim.setEnergyFloor(ui, d.c('passive2BattleStartEnergyFloor', 60));
        },
        resolve(sim, ui, slot) { return (slot === 'basic' && M(sim, ui).enh > 0) ? { key: 'enhancedBasic' } : { key: slot }; },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.enh = 1;
            m.cr += d.c('talentAllyUltimateCoreResonance', 3);
            m.ults++;
            const every = d.c('e6EnergyUltimateInterval', 3);
            if (d.has('e6FirstUltimateEnergy') && (m.ults - 1) % every === 0) {
                sim.gainEnergy(ui, d.c('e6FirstUltimateEnergy', 300), { fixed: true });
                sim.log('세이버 E6: 에너지 300');
            }
        },
        onAllyUlt(sim, ui) { M(sim, ui).cr += D(sim, ui).c('talentAllyUltimateCoreResonance', 3); },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'enhancedBasic') {
                m.enh = 0;
                m.cr += d.c('enhancedBasicCoreResonance', 2);
                if (d.has('passive1ManaBurstSP')) m.burst = true;   // 강화 일반 공격 시 [마력 방출] 획득
            }
            if ((key === 'basic' || key === 'skill') && d.has('e1BasicSkillCoreResonance')) m.cr += d.c('e1BasicSkillCoreResonance', 1);
            if (key === 'skill') {
                const u = U(sim, ui);
                const per = d.c('coreResonanceEnergy', 8);
                if (m.cr > 0 && m.cr * per >= d.maxEnergy - u.energy) {
                    const n = m.cr;
                    m.cr = 0;
                    sim.gainEnergy(ui, n * per, { fixed: true });
                    sim.log(`세이버: [노심 공명] ${n} 소모 → 에너지 ${n * per}`);
                    // [마력 방출] 소모: SP 1 + 즉시 행동
                    if (m.burst) { m.burst = false; sim.changeSP(ui, d.c('passive1ManaBurstSP', 1)); sim.actNow(ui); sim.log('세이버 [마력 방출]: SP 1 · 즉시 행동'); }
                } else m.cr += d.c('skillCoreResonanceGainOtherwise', 3);
            }
        },
        status(sim, ui) { const m = M(sim, ui); return [`노심 공명 ${m.cr}`, m.enh > 0 ? '다음 일반 공격 강화' : ''].filter(Boolean).join(' · '); },
    },

    // ---------- 후크: 필살기 → 다음 전투 스킬 강화, 행동 게이지 20% ----------
    //  특성: 연소 상태의 적을 공격하면 에너지 5 추가 (고정, 에충 영향 없음 — 위키 Energy 문서)
    //    연소: 비술 3턴 / 전투 스킬·강화 전투 스킬 2턴(E2 +1), 적 턴마다 1 감소 (적은 행동하지 않으므로 보이지 않는 적 턴 기준)
    "후크": {
        handles: ["passive3UltimateExtraEnergy"],   // 공통 규칙(generic.js)에서 다시 처리하지 않도록
        resolve(sim, ui, slot) { return (slot === 'skill' && M(sim, ui).enh > 0) ? { key: 'enhancedSkill' } : { key: slot }; },
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech) hookBurn(sim, ui, d.c('techniqueBurnDuration', 3)); },
        beforeAction(sim, ui, key) { hookTalentEnergy(sim, ui, key); },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            hookTalentEnergy(sim, ui, 'ultimate');   // 필살기도 공격 (에너지 소모 후 회복)
            M(sim, ui).enh = 1;
            sim.gainEnergy(ui, d.c('passive3UltimateExtraEnergy', 5));
            sim.advance(ui, d.c('passive3UltimateSelfAdvance', 20));
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'enhancedSkill') M(sim, ui).enh = 0;
            if (key === 'skill' || key === 'enhancedSkill') hookBurn(sim, ui, d.c('burnDuration', 2) + d.c('e2SkillBurnExtend', 0));
        },
        status(sim, ui) { const m = M(sim, ui); return [m.enh > 0 ? '다음 전투 스킬 강화' : '', hookBurnLeft(sim, ui) > 0 ? `연소 ${hookBurnLeft(sim, ui)}턴` : ''].filter(Boolean).join(' · '); },
    },

    // ---------- 개척자·보존: [불타는 의지] 4스택 → 일반 공격 강화, 필살기 후 1회 무료 ----------
    "개척자·보존": {
        init(sim, ui) { Object.assign(M(sim, ui), { will: 0, free: 0 }); },
        battleStart(sim, ui) { addCapped(sim, ui, 'will', D(sim, ui).c('e4BattleStartWill', 0), D(sim, ui).c('willMax', 8)); },
        resolve(sim, ui, slot) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (slot === 'basic' && (m.free > 0 || m.will >= d.c('enhancedBasicThreshold', 4))) return { key: 'enhancedBasic' };
            return { key: slot };
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            const max = d.c('willMax', 8);
            if (key === 'basic') addCapped(sim, ui, 'will', d.c('basicWill', 1), max);
            if (key === 'skill') addCapped(sim, ui, 'will', d.c('skillWill', 1), max);
            if (key === 'enhancedBasic') {
                if (m.free > 0) m.free = 0;
                else m.will -= d.c('enhancedBasicWillCost', 4);
            }
        },
        afterUlt(sim, ui) { M(sim, ui).free = 1; },
        status(sim, ui) { const m = M(sim, ui); return `불타는 의지 ${m.will}${m.free ? ' · 무료 강화 1회' : ''}`; },
    },

    // ---------- 루카: [투지] 2스택 → 일반 공격 강화 ----------
    "루카": {
        init(sim, ui) { M(sim, ui).spirit = 0; },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            addSpirit(sim, ui, d.c('fightingSpiritBattleStart', 1) + (d.useTech ? d.c('techniqueFightingSpirit', 1) : 0));
        },
        resolve(sim, ui, slot) {
            return (slot === 'basic' && M(sim, ui).spirit >= D(sim, ui).c('enhancedBasicThreshold', 2)) ? { key: 'enhancedBasic' } : { key: slot };
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'basic') addSpirit(sim, ui, d.c('basicFightingSpirit', 1));
            if (key === 'skill') addSpirit(sim, ui, d.c('skillFightingSpirit', 1));
            if (key === 'enhancedBasic') M(sim, ui).spirit -= d.c('enhancedBasicFightingSpiritCost', 2);
        },
        afterUlt(sim, ui) { addSpirit(sim, ui, D(sim, ui).c('ultimateFightingSpirit', 2)); },
        status(sim, ui) { return `투지 ${M(sim, ui).spirit}`; },
    },

    // ---------- 더 헤르타: [영감] 보유 시 전투 스킬 강화 ----------
    "더 헤르타": {
        handles: ["e2EnhancedSkillNextActionAdvance"],   // 공통 규칙(generic.js)에서 다시 처리하지 않도록
        init(sim, ui) { M(sim, ui).insp = 0; },
        battleStart(sim, ui) { addCapped(sim, ui, 'insp', D(sim, ui).c('e2BattleStartInspiration', 0), D(sim, ui).c('inspirationMax', 4)); },
        resolve(sim, ui, slot) { return (slot === 'skill' && M(sim, ui).insp > 0) ? { key: 'enhancedSkill' } : { key: slot }; },
        afterAction(sim, ui, key) {
            if (key === 'enhancedSkill') M(sim, ui).insp -= D(sim, ui).c('enhancedSkillInspirationCost', 1);
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            addCapped(sim, ui, 'insp', d.c('ultimateInspiration', 1) + d.c('e2UltimateExtraInspiration', 0), d.c('inspirationMax', 4));
            sim.actNow(ui);
        },
        afterTurnEnd(sim, ui, last) {
            if (last === 'enhancedSkill') sim.advance(ui, D(sim, ui).c('e2EnhancedSkillNextActionAdvance', 0));
        },
        status(sim, ui) { return `영감 ${M(sim, ui).insp}`; },
    },

    // ---------- Mar.7th·수렵: [사부] 공격 시 충전, 7pt → 즉시 행동 + 강화 일반 공격만 ----------
    "Mar.7th·수렵": {
        needsTarget: true,
        init(sim, ui) { Object.assign(M(sim, ui), { charge: 0, master: null, hunt: false }); },
        resolve(sim, ui, slot) {
            if (!M(sim, ui).hunt) return { key: slot };
            return slot === 'basic' ? { key: 'enhancedBasic' } : { key: 'skill', ...locked('충전 7pt 이상: 강화 일반 공격만 사용') };
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') {
                if (m.master !== null) sim.clearSpeedMod(m.master, 'mar7-master');
                m.master = targetUnit(sim, ui);
                if (m.master >= 0) sim.setSpeedMod(m.master, 'mar7-master', { pct: d.c('skillMasterSpeedPercent', 10) });
                if (d.has('e1MasterOnFieldSpeedPercent')) sim.setSpeedMod(ui, 'mar7-e1', { pct: d.c('e1MasterOnFieldSpeedPercent', 10) });
            }
            if (key === 'basic') addMarCharge(sim, ui, d.c('basicCharge', 1));
            if (key === 'enhancedBasic') {
                m.charge -= d.c('enhancedBasicChargeCost', 7);
                if (m.charge < d.c('talentChargeThreshold', 7)) m.hunt = false;
            }
        },
        onAllyAction(sim, ui, who) { if (M(sim, ui).master === who) addMarCharge(sim, ui, D(sim, ui).c('talentMasterAttackCharge', 1)); },
        onAllyUlt(sim, ui, who) { if (M(sim, ui).master === who) addMarCharge(sim, ui, D(sim, ui).c('talentMasterAttackCharge', 1)); },
        status(sim, ui) {
            const m = M(sim, ui);
            const master = m.master !== null ? sim.state.units[m.master]?.name : '없음';
            return `충전 ${m.charge} · 사부: ${master}${m.hunt ? ' · 강화' : ''}`;
        },
    },

    // ---------- 펄 ----------
    //  [심층 학습] 횟수가 남아 있으면 일반 공격 강화 (대상이 환락이면 1번, 아니면 2번)
    //  전투 스킬: 훌솜보 15, 필살기: 훌솜보 20 + [미학의 저본](대상) 행동 게이지 10/15/30% (파티 환락 1/2/3명 이상)
    //    파티 환락 4명 이상이면 대상 보너스 턴 1개: 시작 시 훌솜보 30 + 웃음 포인트 60, 보너스 턴 종료 시 해제 (E2 2배, 다른 환락 아군도 행동 게이지)
    //  행적: [미학의 저본]인 환락 아군이 필살기를 쓰면 펄 에너지 90 (1회, 전투 시작·펄 필살기 시 재장전)
    //  환락만상 승격: 보너스 턴 종료 시 그 턴에 받은 훌솜보·웃음 포인트 10% 유지 (아하 E2 20%)
    "펄": {
        needsTarget: true,
        init(sim, ui) { Object.assign(M(sim, ui), { study: 0, p3: true, temp: null }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.p3 = true;
            if (d.useTech) m.study = d.c('techniqueStudyCharges', 2);
        },
        resolve(sim, ui, slot) {
            if (slot !== 'basic' || M(sim, ui).study <= 0) return { key: slot };
            const t = targetUnit(sim, ui);
            const elation = t >= 0 && sim.defs[t].path === '환락';
            return { key: elation ? 'enhancedBasic' : 'enhancedBasic2' };
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'enhancedBasic' || key === 'enhancedBasic2') M(sim, ui).study = Math.max(0, M(sim, ui).study - d.c('studyChargeCost', 1));
            if (key === 'skill') sim.gainBanger(ui, d.c('skillBanger', 0), { src: 'pearl-skill' });
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.study = d.c('ultimateStudyCharges', 3);
            m.p3 = true;
            sim.gainBanger(ui, d.c('ultimateBanger', 0), { src: 'pearl-ult' });
            const t = targetUnit(sim, ui);
            if (t < 0 || t === ui) return;
            const n = sim.defs.filter(x => x.isElation).length;
            const pct = n >= 3 ? d.c('ultimateAdvance3', 30) : n === 2 ? d.c('ultimateAdvance2', 15) : n === 1 ? d.c('ultimateAdvance1', 10) : 0;
            if (pct) {
                sim.advance(t, pct);
                if (d.has('e2AdvanceOtherElationAllies')) sim.defs.forEach((x, j) => { if (j !== ui && j !== t && x.isElation) sim.advance(j, pct); });
            }
            if (n >= d.c('ultimateBonusTurnElationCount', 4)) { sim.log(`펄 필살기: ${sim.defs[t].name} 보너스 턴`); sim.addBonusTurn(t, 'pearl'); }
        },
        onAllyTurnStart(sim, ui, who) {
            const u = U(sim, who);
            if (!u.bonusActive || u.bonusSrc !== 'pearl') return;
            const d = D(sim, ui);
            const mul = d.c('e2BonusTurnResourceMultiplier', 1);
            const b = d.c('bonusTurnBanger', 30) * mul, p = d.c('bonusTurnPunchline', 60) * mul;
            M(sim, ui).temp = { who, b, p };
            sim.gainBanger(who, b, { src: 'pearl-bonus' });
            sim.addPunchline(p, who);
        },
        onAnyTurnEnd(sim, ui, who) {
            const m = M(sim, ui);
            if (!m.temp || m.temp.who !== who) return;
            const keep = ascVal(sim, '펄', 'keep');
            const u = U(sim, who);
            u.bangerPts = Math.max(0, u.bangerPts - m.temp.b * (1 - keep));
            sim.state.punchline = Math.max(0, sim.state.punchline - Math.round(m.temp.p * (1 - keep)));
            if (keep) sim.log(`펄 환락만상: 보너스 턴 자원 ${Math.round(keep * 100)}% 유지`);
            m.temp = null;
        },
        onAllyUlt(sim, ui, who) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (!m.p3 || !d.has('passive3EnergyRestore') || who !== targetUnit(sim, ui) || !sim.defs[who].isElation) return;
            m.p3 = false;
            sim.gainEnergy(ui, d.c('passive3EnergyRestore', 90));
        },
        status(sim, ui) {
            const t = targetUnit(sim, ui);
            return `연구 ${M(sim, ui).study}회 · 대상: ${t >= 0 ? sim.state.units[t].name : '없음'}`;
        },
    },

    // ---------- 천야·블레이드: 필살기 → 무한한 분노 (카운트다운 속도 70) ----------
    "천야·블레이드": {
        battleStart(sim, ui) { sim.setEnergyFloor(ui, D(sim, ui).c('passive1EnergyFloor', 75)); },
        resolve(sim, ui, slot) {
            const fury = M(sim, ui).fury;
            if (slot === 'basic') return { key: fury ? 'enhancedBasic' : 'basic' };
            return fury ? { key: 'skill' } : { key: 'skill', ...locked('무한한 분노 중에만 전투 스킬 사용') };
        },
        resolveUlt(sim, ui) { return { key: M(sim, ui).fury ? 'enhancedUltimate' : 'ultimate' }; },
        afterUlt(sim, ui, key) {
            if (key === 'ultimate') {
                M(sim, ui).fury = true;
                sim.addCountdown(ui, 'tianya-countdown', '무한한 분노 카운트다운', D(sim, ui).c('endlessFuryCountdownSpeed', 70));
            }
        },
        onCountdown(sim, ui) {
            M(sim, ui).fury = false;
            sim.setEnergyFloor(ui, D(sim, ui).c('passive1EnergyFloor', 75));
        },
        // 특성: 결계(무한한 분노) 중 아군이 공격할 때마다 [충전] 1 → 9(E2 7) 도달 시 소모, 에너지 25 + 추가 전투 스킬
        onAnyAttack(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (!m.fury || m.inExtra) return;
            const max = d.has('e2ChargeMax') ? d.c('e2ChargeMax', 7) : d.c('chargeConsume', 9);
            m.charge = (m.charge || 0) + d.c('talentChargePerAttack', 1);
            if (m.charge < max) return;
            m.charge -= max;
            sim.gainEnergy(ui, d.c('chargeEnergy', 25));
            // 추가 전투 스킬도 전투 스킬이라 스킬 기본 에너지(30)를 따로 얻음 (Prydwen: 25는 그 위에 추가)
            gainActionEnergy(sim, ui, 'skill');
            sim.log('천야·블레이드 특성: [충전] 소모 → 에너지 25 · 추가 전투 스킬');
            m.inExtra = true;
            sim.applyToughness(ui, 'followup', { stanceKey: 'skill' });
            sim.onAttack(ui, { followup: true, src: 'tianya', key: 'skill' });
            m.inExtra = false;
            // E1: 추가 전투 스킬 후 카운트다운 행동 게이지 15% 감소 (결계가 길어짐)
            const cd = sim.getEntity('tianya-countdown');
            if (cd && d.has('e1ChargeSkillCountdownDelay')) cd.av += (10000 / cd.spd) * d.c('e1ChargeSkillCountdownDelay', 15) / 100;
        },
        status(sim, ui) { const m = M(sim, ui); return m.fury ? `무한한 분노 · 충전 ${m.charge || 0}` : ''; },
    },

    // ---------- 라파: 필살기 → 결인 상태 + 추가 턴, [채색] 소모 ----------
    "라파": {
        resolve(sim, ui, slot) {
            if (!M(sim, ui).seal) return { key: slot };
            return slot === 'basic' ? { key: 'enhancedBasic' } : { key: 'skill', ...locked('결인 중에는 강화 일반 공격만 사용') };
        },
        resolveUlt(sim, ui) { return M(sim, ui).seal ? locked('결인 중에는 필살기 불가') : { key: 'ultimate' }; },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.seal = true;
            m.chroma = d.c('ultimateChroma', 3);
            if (d.has('e4SealformTeamSpeedPercent')) sim.defs.forEach((_, j) => sim.setSpeedMod(j, 'rappa-e4', { pct: d.c('e4SealformTeamSpeedPercent', 12) }));
            sim.addBonusTurn(ui);
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'enhancedBasic' && m.seal) {
                m.chroma -= d.c('enhancedBasicChromaCost', 1);
                if (m.chroma <= 0) {
                    m.seal = false;
                    sim.defs.forEach((_, j) => sim.clearSpeedMod(j, 'rappa-e4'));
                    sim.gainEnergy(ui, d.c('e1SealformEndEnergy', 0));
                }
            }
        },
        status(sim, ui) { const m = M(sim, ui); return m.seal ? `결인 · 채색 ${m.chroma}` : ''; },
    },

    // ---------- 마이데이: HP 소모로 충전 → 100pt 피의 원한 (이후 자동 강화 전투 스킬) ----------
    // 아군 치유는 계산하지 않으므로 HP는 줄어들기만 한다
    "마이데이": {
        init(sim, ui) { Object.assign(M(sim, ui), { hp: 100, charge: 0, feud: false, bonusPending: false }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech) addMydeiCharge(sim, ui, d.c('techniqueCharge', 50));
            if (d.has('e6BattleStartBloodFeud')) enterFeud(sim, ui, false);
        },
        resolve(sim, ui, slot) {
            const m = M(sim, ui);
            if (!m.feud) return { key: slot };
            if (U(sim, ui).bonusActive && m.bonusPending) return slot === 'skill' ? { key: 'enhancedSkill2', forced: true } : { key: 'basic', ...locked('추가 턴: 신을 죽여 신이 된 자 자동 발동') };
            return slot === 'skill' ? { key: 'enhancedSkill1', forced: true } : { key: 'basic', ...locked('피의 원한: 강화 전투 스킬 자동 발동') };
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') loseHP(sim, ui, d.c('skillCurrentHPCost', 50));
            if (key === 'enhancedSkill1') loseHP(sim, ui, d.c('enhancedSkill1CurrentHPCost', 35));
            if (key === 'enhancedSkill2') { m.charge -= d.c('e6EnhancedSkill2ChargeRequired', d.c('enhancedSkill2ChargeCost', 150)); m.bonusPending = false; }
            checkMydeiBonus(sim, ui);
        },
        afterUlt(sim, ui) { addMydeiCharge(sim, ui, D(sim, ui).c('ultimateCharge', 20)); checkMydeiBonus(sim, ui); },
        status(sim, ui) { const m = M(sim, ui); return `충전 ${Math.floor(m.charge)} · HP ${m.hp.toFixed(0)}%${m.feud ? ' · 피의 원한' : ''}`; },
    },

    // ---------- 토오사카 린: [보석 에너지] 15 이상 또는 SP 7 이상 → 전투 스킬 강화 ----------
    "토오사카 린": {
        init(sim, ui) { M(sim, ui).gem = 0; },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            M(sim, ui).gem += d.c('talentBattleStartGemEnergy', 20) + (d.useTech ? d.c('techniqueBattleStartGemEnergy', 10) : 0);
            sim.setSpeedMod(ui, 'rin-p2', { pct: d.c('passive2SpeedPercent', 20), turns: d.c('passive2SpeedDuration', 3) });
        },
        onSPChange(sim, ui, delta) { M(sim, ui).gem += Math.abs(delta) * D(sim, ui).c('talentSPChangeGemEnergy', 1); },
        resolve(sim, ui, slot) {
            const d = D(sim, ui);
            const enhanced = M(sim, ui).gem >= d.c('enhancedSkillThresholdGem', 15) || sim.state.sp >= d.c('enhancedSkillThresholdSP', 7);
            return (slot === 'skill' && enhanced) ? { key: 'enhancedSkill' } : { key: slot };
        },
        beforeAction(sim, ui, key) {
            if (key !== 'enhancedSkill') return;
            const d = D(sim, ui);
            const keep = d.c('enhancedSkillSPConvertAbove', 2);
            const spend = Math.min(d.c('enhancedSkillSPConvertMax', 2), Math.max(0, sim.state.sp - keep));
            if (spend > 0) {
                sim.changeSP(ui, -spend);
                M(sim, ui).gem += spend * d.c('enhancedSkillGemPerSP', 2);
            }
        },
        afterAction(sim, ui, key) {
            if (key !== 'enhancedSkill') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            const per = d.c('enhancedSkillGemCostPerHit', 3);
            const hits = Math.min(d.c('enhancedSkillMaxRepeats', 33), Math.floor(m.gem / per));
            m.gem -= hits * per;
            sim.setSpeedMod(ui, 'rin-p2', { pct: d.c('passive2SpeedPercent', 20), turns: d.c('passive2SpeedDuration', 3) });
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            M(sim, ui).gem += d.has('e6UltimateGemEnergy') ? d.c('e6UltimateGemEnergy', 24) : d.c('passive3UltimateGemEnergy', 12);
        },
        status(sim, ui) { return `보석 에너지 ${M(sim, ui).gem}`; },
    },

    // ---------- 단항·음월: 일반 공격 강화 단계 선택, [비늘]이 SP를 대신 ----------
    "단항·음월": {
        init(sim, ui) { M(sim, ui).squama = 0; },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech) addCapped(sim, ui, 'squama', d.c('techniqueSquama', 1), d.c('squamaMax', 3));
        },
        resolve(sim, ui, slot) {
            if (slot === 'skill') return { key: 'skill', ...locked('강화 단계는 일반 공격에서 선택') };
            return { key: 'basic', choices: ['basic', 'enhancedBasic1', 'enhancedBasic2', 'enhancedBasic3'] };
        },
        altSP(sim, ui) { return M(sim, ui).squama; },
        payAltSP(sim, ui, need) {
            const m = M(sim, ui);
            const use = Math.min(m.squama, need);
            m.squama -= use;
            return use;
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            addCapped(sim, ui, 'squama', d.c('ultimateSquama', 2) + d.c('e2UltimateExtraSquama', 0), d.c('squamaMax', 3));
            if (d.has('e2UltimateSelfAdvance')) sim.advance(ui, d.c('e2UltimateSelfAdvance', 100));
        },
        status(sim, ui) { return `비늘 ${M(sim, ui).squama}`; },
    },

    // ---------- 히메코·노바: 전투 지원 스킬 + 「별의 인도자」 조종 ----------
    // - 아군마다 전투 지원 스킬 사용 횟수(기본 1, 2돌 2)를 갖고, 자신의 턴을 소모해 사용
    // - 히메코·노바가 아닌 아군이 쓰면 그 아군 에너지 +4
    // - 개척 동행 캐릭터가 쓰면 동행 프로토콜(판결/섬멸) + 그 캐릭터에게 추가 턴 (2돌: 동행이 아니어도 추가 턴)
    // - 필살기: 코어 동력 3 획득 후 광선 6회 / 펄스를 직접 누르는 조종 모드 (시간 정지)
    "히메코·노바": {
        assistOwner: true,
        init(sim, ui) {
            Object.assign(M(sim, ui), { uses: {}, signal: 0, protocol: null, verdictUlts: 0, decCharge: 0, freeLeft: 0, core: 0 });
        },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            sim.defs.forEach((_, j) => { m.uses[j] = Math.min(assistCap(d), d.c('talentAllySupportUses', 1)); });
            m.freeLeft = freeAssistLimit(d);
            // 비술: 웨이브 시작 시 전투 스킬 1회 자동 발동
            if (d.useTech && d.c('techniqueWaveStartAutoSkill', 0)) himekoSkill(sim, ui);
        },
        onTurnStart(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (m.signal > 0) {
                const n = d.c('signalTurnStartSupportUse', 1) + d.c('e2SignalTurnStartExtraUse', 0);
                sim.defs.forEach((_, j) => { m.uses[j] = Math.min(assistCap(d), (m.uses[j] || 0) + n); });
                m.signal--;
            }
            // 행적: 턴 시작 시 사용 횟수가 최대치면 에너지 5 회복
            if ((m.uses[ui] || 0) >= assistCap(d)) sim.gainEnergy(ui, d.c('passive1TurnStartFullUsesEnergy', 5));
        },
        afterAction(sim, ui, key) {
            if (key === 'skill') himekoSkill(sim, ui);
            if (key === 'basic' || key === 'skill') decimationHits(sim, ui, hitsOf(sim, ui, key));
        },
        onAllyAction(sim, ui, who, key) {
            decimationHits(sim, ui, hitsOf(sim, who, key));
        },
        onAllyUlt(sim, ui, who) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            decimationHits(sim, ui, hitsOf(sim, who, sim.ultInfo(who).key));
            if (m.protocol !== 'verdict') return;
            m.verdictUlts++;
            const need = 2 - d.c('e1JudgmentUltimatesReduction', 0);
            if (m.verdictUlts >= need) { m.verdictUlts = 0; triggerFreeAssist(sim, ui, '판결'); }
        },
        assistInfo(sim, ui, user) {
            const m = M(sim, ui);
            const uses = m.uses[user] || 0;
            return { available: uses >= 1, uses, cap: assistCap(D(sim, ui)), noCost: user === ui };
        },
        onAssist(sim, ui, user) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            const userUnit = sim.state.units[user];
            // 히메코·노바 본인은 횟수를 소모하지 않음 (행적)
            if (user !== ui) m.uses[user] = Math.max(0, (m.uses[user] || 0) - 1);
            gainActionEnergy(sim, ui, 'supportSkill');
            if (user === ui) { decimationHits(sim, ui, sim.enemyCount); return; }
            sim.gainEnergy(user, d.c('talentAllySupportEnergy', 4));
            const name = sim.defs[user].name;
            const proto = companionProtocol(name);
            if (proto) m.protocol = proto;
            decimationHits(sim, ui, sim.enemyCount);
            // 동행 캐릭터(2돌이면 누구나)에게 추가 턴, 추가 턴 안에서 다시 쓰면 반복되지 않음
            if ((proto || d.has('e2NonCompanionBonusTurn')) && userUnit.bonusSrc !== 'assist') sim.addBonusTurn(user, 'assist');
        },
        onFreeAssist(sim, ui) {
            gainActionEnergy(sim, ui, M(sim, ui).protocol === 'verdict' ? 'enhancedSupportSkill1' : 'enhancedSupportSkill2');
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.freeLeft = freeAssistLimit(d);
            m.core = Math.min(coreMax(d), m.core + d.c('passive3UltimateCorePower', 3));
            sim.openUltMode({ ui, kind: 'starblazer', beamsLeft: d.c('ultimateBeamUses', 6) });
        },
        ultModeActions(sim, ui) {
            const m = M(sim, ui);
            const mode = sim.state.ultMode;
            const d = D(sim, ui);
            return [
                { kind: 'beam', label: `${d.actionName('enhancedUltimate1')} (남은 ${mode.beamsLeft}회)`, ok: mode.beamsLeft > 0 },
                { kind: 'pulse', label: `${d.actionName('enhancedUltimate2')} (코어 동력 ${m.core})`, ok: m.core >= 1 },
            ];
        },
        ultModeAct(sim, ui, kind) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            const mode = sim.state.ultMode;
            if (kind === 'beam') {
                mode.beamsLeft--;
                m.core = Math.min(coreMax(d), m.core + d.c('enhancedUltimate1CorePower', 1) + d.c('e6BeamExtraCorePower', 0));
                gainActionEnergy(sim, ui, 'enhancedUltimate1');
                decimationHits(sim, ui, sim.enemyCount);
                sim.log('초주파 입자 광선');
            } else if (kind === 'pulse') {
                m.core = 0;
                gainActionEnergy(sim, ui, 'enhancedUltimate2');
                decimationHits(sim, ui, sim.enemyCount);
                sim.log('궤도 섬멸 펄스');
            }
            // 광선을 모두 쓰면 자동으로 펄스 → 마지막 일격 → 조종 종료
            if (mode.beamsLeft <= 0) {
                if (m.core > 0) { m.core = 0; gainActionEnergy(sim, ui, 'enhancedUltimate2'); sim.log('궤도 섬멸 펄스 (자동)'); }
                sim.log('마지막 일격');
                sim.closeUltMode();
            }
        },
        status(sim, ui) {
            const m = M(sim, ui);
            const parts = [];
            if (m.signal > 0) parts.push(`항법 수기 신호 ${m.signal}턴`);
            if (m.protocol) parts.push(m.protocol === 'verdict' ? `판결 (아군 궁 ${m.verdictUlts}회)` : `섬멸 (충전 ${m.decCharge})`);
            parts.push(`코어 동력 ${m.core}`);
            parts.push(`추가 지원 남은 ${m.freeLeft}회`);
            return parts.join(' · ');
        },
    },

    // =====================================================================
    // ★ 특수궁(고유 자원) 캐릭터
    // =====================================================================

    // ---------- 아케론: [꿈 조각] 9pt → 필살기 ----------
    // 자신의 전투 스킬 +1, 아군이 스킬로 적에게 디버프를 걸면 +1 (스킬 설명으로 추정), 전투 시작 +5
    "아케론": {
        init(sim, ui) { M(sim, ui).dream = 0; },
        battleStart(sim, ui) { addDream(sim, ui, D(sim, ui).c('passive1BattleStartSlashedDream', 5)); },
        onTurnStart(sim, ui) { addDream(sim, ui, D(sim, ui).c('e2TurnStartSlashedDream', 0)); },
        afterAction(sim, ui, key) {
            if (key === 'skill') addDream(sim, ui, D(sim, ui).c('skillSlashedDream', 1));
        },
        // 임의의 유닛이 스킬 발동 중 적에게 디버프를 걸면 [꿈 조각] 1 (스킬 1회당 최대 1번) — 광추·특성·비술로 건 디버프 포함
        //  자신의 전투 스킬은 skillSlashedDream 으로 이미 1 얻음
        onDebuffApplied(sim, ui, who, key) {
            if (who === ui && key === 'skill') return;
            addDream(sim, ui, 1);
        },
        activateUltimate(sim, ui) { const m = M(sim, ui); m.dream = Math.max(m.dream, D(sim, ui).c('ultCost', 9)); return true; },
        ultReady(sim, ui) { return M(sim, ui).dream >= D(sim, ui).c('ultCost', 9); },
        payUlt(sim, ui) {
            const d = D(sim, ui);
            M(sim, ui).dream = 0;
            // 비술 [피상을 절단한 자아]: 필살기 후 꿈 조각 +1
            if (d.useTech) addDream(sim, ui, d.c('selfBuffAfterUltimateSlashedDream', 1));
        },
        resource(sim, ui) { return { label: '꿈 조각', cur: M(sim, ui).dream, need: D(sim, ui).c('ultCost', 9) }; },
    },

    // ---------- 비소: [비황] 6pt → 필살기 (최대 12), 아군 공격 2회마다 +1, 필살기 6연격 직접 선택 ----------
    "비소": {
        init(sim, ui) { Object.assign(M(sim, ui), { fervor: 0, attacks: 0, fuReady: true, inUlt: false }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            addFervor(sim, ui, d.c('passive1BattleStartFervor', 3) + (d.useTech ? d.c('techniqueBattleStartFervor', 1) : 0));
        },
        onTurnStart(sim, ui) { M(sim, ui).fuReady = true; },
        afterAction(sim, ui, key) {
            // 전투 스킬: 특성 추가 공격 1회 추가 발동
            if (key === 'skill') bisoFollowup(sim, ui, false);
        },
        onAnyAttack(sim, ui, who) {
            const m = M(sim, ui);
            if (who === ui && m.inUlt) return;   // 자신의 필살기 공격은 횟수에 포함하지 않음
            countBisoAttack(sim, ui);
            // 동료가 공격하면 즉시 추가 공격 (턴마다 1회)
            if (who !== ui && m.fuReady) { m.fuReady = false; bisoFollowup(sim, ui, true); }
        },
        activateUltimate(sim, ui) { const m = M(sim, ui); m.fervor = Math.max(m.fervor, D(sim, ui).c('ultCost', 6)); return true; },
        ultReady(sim, ui) { return M(sim, ui).fervor >= D(sim, ui).c('ultCost', 6); },
        payUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.fervor -= d.c('ultCost', 6);
            m.inUlt = true;
            sim.openUltMode({ ui, kind: 'biso', hitsLeft: d.c('ultimateEnhancedHits', 6) });
        },
        ultModeActions(sim, ui) {
            const d = D(sim, ui);
            const mode = sim.state.ultMode;
            return ['enhancedUltimate1', 'enhancedUltimate2'].map((k, i) => ({ kind: k, label: `${d.actionName(k)} (남은 ${mode.hitsLeft}회)`, ok: mode.hitsLeft > 0 }));
        },
        ultModeAct(sim, ui, kind) {
            const mode = sim.state.ultMode;
            mode.hitsLeft--;
            sim.log(D(sim, ui).actionName(kind));
            if (mode.hitsLeft <= 0) {
                sim.log('천지 격쇄 마무리 일격');
                M(sim, ui).inUlt = false;
                sim.closeUltMode();
            }
        },
        resource(sim, ui) { return { label: '비황', cur: M(sim, ui).fervor, need: D(sim, ui).c('ultCost', 6), max: D(sim, ui).c('ultResourceMax', 12) }; },
        status(sim, ui) { const m = M(sim, ui); return `아군 공격 ${m.attacks % 2}/2 · 추가 공격 ${m.fuReady ? '대기' : '사용함'}`; },
    },

    // ---------- 파이논: [불씨] 12pt → 카오스라나 변신 (다른 아군 퇴장, 고정 속도 보너스 턴 8회) ----------
    "파이논": {
        init(sim, ui) { Object.assign(M(sim, ui), { ember: 0, ruin: 0, khaslana: 0, overflow: 0 }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            addEmber(sim, ui, d.has('e6BattleStartEmber') ? d.c('e6BattleStartEmber', 6) : d.c('passive1BattleStartEmber', 1));
            if (d.useTech) M(sim, ui).ruin += d.c('techniqueBattleStartRuin', 2);
        },
        resolve(sim, ui, slot) {
            if (!M(sim, ui).khaslana) return { key: slot };
            if (slot === 'basic') return { key: 'enhancedBasic' };
            return { key: 'enhancedSkill1', choices: ['enhancedSkill1', 'enhancedSkill2'] };
        },
        resolveUlt(sim, ui) { return M(sim, ui).khaslana ? locked('카오스라나는 필살기 불가') : { key: 'ultimate' }; },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') addEmber(sim, ui, d.c('skillEmber', 2));
            if (key === 'enhancedBasic') m.ruin = Math.min(4, m.ruin + d.c('enhancedBasicRuin', 2));
            if (key === 'enhancedSkill1') m.ruin = Math.min(4, m.ruin + sim.enemyCount * d.c('enhancedSkill1RuinPerEnemy', 1));
            if (key === 'enhancedSkill2') {
                if (m.ruin >= 4 && d.has('e2FullRuinBonusTurn')) { sim.addBonusTurn(ui, 'phainon-e2'); sim.log('파이논 E2: 훼멸 4 소모 → 보너스 턴'); }
                m.ruin = 0;
            }
        },
        // 아군이 파이논을 대상으로 스킬/필살기를 쓰면 불씨 +1
        onAllyAction(sim, ui, who, key) { if (targetsUnit(sim, who, ui) && /skill/i.test(key)) addEmber(sim, ui, D(sim, ui).c('talentTargetedBySkillEmber', 1)); },
        onAllyUlt(sim, ui, who) { if (targetsUnit(sim, who, ui)) addEmber(sim, ui, D(sim, ui).c('talentTargetedBySkillEmber', 1)); },
        activateUltimate(sim, ui) { const m = M(sim, ui); if (!m.khaslana) m.ember = Math.max(m.ember, D(sim, ui).c('ultCost', 12)); return true; },
        ultReady(sim, ui) { return !M(sim, ui).khaslana && M(sim, ui).ember >= D(sim, ui).c('ultCost', 12); },
        payUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.overflow = m.ember - d.c('ultCost', 12);
            m.ember = 0;
            m.khaslana = d.c('chaosLanaBonusTurns', 8);
            m.ruin = Math.min(4, m.ruin + d.c('enhancedTalentTransformRuin', 4));
            // 다른 아군 퇴장: 아군 턴 중이었다면 그 턴은 종료
            sim.state.units.forEach((u, j) => {
                if (j === ui) return;
                if (u.inTurn) { u.inTurn = false; u.counts.turns++; u.av = 10000 / u.spd; }
                u.departed = true;
            });
            const ratio = d.has('e1ChaosLanaSpeedPercent') ? d.c('e1ChaosLanaSpeedPercent', 66) : d.c('chaosLanaSpeedPercent', 60);
            sim.setFixedSpeed(ui, d.baseSpd * ratio / 100);
            const u = U(sim, ui);
            if (!u.inTurn) u.av = 0;   // 변신 후 바로 첫 보너스 턴
        },
        onTurnStart(sim, ui) {
            const m = M(sim, ui);
            // 마지막 보너스 턴 시작 시 마지막 일격 후 변신 종료
            if (m.khaslana === 1) {
                sim.log('카오스라나 마지막 일격');
                endKhaslana(sim, ui);
                U(sim, ui).skipTurn = true;
            }
        },
        onTurnEnd(sim, ui) { const m = M(sim, ui); if (m.khaslana > 1) m.khaslana--; },
        resource(sim, ui) {
            const m = M(sim, ui);
            if (m.khaslana) return { label: `카오스라나 보너스 턴 ${m.khaslana}회 · 훼멸 ${m.ruin}`, cur: m.khaslana, need: 8 };
            return { label: '불씨', cur: m.ember, need: D(sim, ui).c('ultCost', 12), max: D(sim, ui).c('ultCost', 12) + D(sim, ui).c('ultOverflowMax', 3) };
        },
    },

    // ---------- 카스토리스: [새로운 꽃술] → 필살기로 죽음의 용 소환 (속도 165, 3턴) ----------
    // 꽃술 획득: ① 아군이 잃은 HP 1당 1 ② 아군이 받은 치유량 100% (행적, 아군마다 꽃술 최대치의 12%까지, 누군가 행동하면 초기화)
    //           ③ 2돌: 소환 후 다음 강화 전투 스킬로 최대치의 30%
    // 죽음의 용이 있는 동안은 ①②가 용의 HP로 전환되어 꽃술이 쌓이지 않음
    // 아군 치유는 직접 계산할 수 없으므로, 치유 담당이 있다고 보고 각 아군 턴 시작 시 HP를 최대치까지 회복시킨다
    "카스토리스": {
        init(sim, ui) { Object.assign(M(sim, ui), { newbud: 0, capMult: 1, healConv: {}, e2Pending: false }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech) {
                summonNetherwing(sim, ui);
                sim.state.units.forEach((o, j) => sim.loseHP(j, o.hp * d.c('techniqueAllyCurrentHPCost', 40) / 100, ui));
            }
        },
        onAllyTurnStart(sim, ui, who) { sim.heal(who, sim.defs[who].maxHp, 'assumed'); },
        onHPLoss(sim, ui, who, lost) {
            if (sim.hasCountdown('netherwing')) return;
            addNewbud(sim, ui, lost);
        },
        onHeal(sim, ui, who, healed) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (sim.hasCountdown('netherwing') || !d.has('passive1HealToNewbud')) return;
            const cap = newbudMax(sim, ui) * d.c('passive1PerAllyCap', 12) / 100;
            const used = m.healConv[who] || 0;
            const conv = Math.min(healed * d.c('passive1HealToNewbud', 100) / 100, Math.max(0, cap - used));
            m.healConv[who] = used + conv;
            addNewbud(sim, ui, conv);
        },
        // 누군가 행동하면 치유 전환 누적치 초기화
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'enhancedSkill' && m.e2Pending) { m.e2Pending = false; addNewbud(sim, ui, newbudMax(sim, ui) * d.c('e2NextEnhancedSkillNewbud', 30) / 100); }
            m.healConv = {};
        },
        onAllyAction(sim, ui) { M(sim, ui).healConv = {}; },
        onAllyUlt(sim, ui) { M(sim, ui).healConv = {}; },
        resolve(sim, ui, slot) {
            return (slot === 'skill' && sim.hasCountdown('netherwing')) ? { key: 'enhancedSkill' } : { key: slot };
        },
        activateUltimate(sim, ui) { const m = M(sim, ui); m.newbud = Math.max(m.newbud, newbudMax(sim, ui)); return true; },
        ultReady(sim, ui) { return M(sim, ui).newbud >= newbudMax(sim, ui); },
        payUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.newbud = 0;
            summonNetherwing(sim, ui);
            if (d.has('e2NextEnhancedSkillNewbud')) m.e2Pending = true;
        },
        onCountdown(sim, ui, id, ent) {
            if (id !== 'netherwing') return;
            M(sim, ui).healConv = {};
            if (ent.turns > 0) { sim.log('죽음의 용: 어둠을 찢는 발톱'); sim.memoSkillUsed(ui, 'memoSkill'); return; }
            // 퇴장: 묘지를 불사르는 어둠의 날개 → 모든 아군 HP 회복 (카스토리스 HP 최대치 6% + 800), 이 치유도 꽃술로 전환
            sim.log('죽음의 용 퇴장: 묘지를 불사르는 어둠의 날개');
            const d = D(sim, ui);
            sim.defs.forEach((_, j) => sim.heal(j, d.maxHp * 0.06 + 800, 'netherwing'));
        },
        resource(sim, ui) {
            const m = M(sim, ui);
            return { label: '새로운 꽃술', cur: Math.floor(m.newbud), need: newbudMax(sim, ui), max: newbudMax(sim, ui) * m.capMult };
        },
        status(sim, ui) {
            const e = sim.getEntity('netherwing');
            return e ? `죽음의 용 남은 ${e.turns}턴` : '';
        },
    },

    // ---------- 키레네: [추억] 24pt → 필살기 1회 (데미우르고스, 과거의 물결), 이후 12pt마다 강화 필살기 ----------
    // 데미우르고스 보너스 턴은 카드에서 직접 고른다: 꽃과 화살의 무곡 / 이 시를 (대상 아군, 황금의 후예면 전용 효과)
    "키레네": {
        needsTarget: true,
        init(sim, ui) { Object.assign(M(sim, ui), { memory: 0, future: {}, memoFuture: {}, ultUsed: false, pastTide: false, heirs: {}, pendingEnergy: {} }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            // 행적: 키레네를 뺀 황금의 후예 또는 「기억」 캐릭터 1/2/3명 → 추억 2/3/6 (값 2|3|6 은 성혼 단계가 아니라 인원별)
            const heirs = String(d.raw('memoSkill2ChrysosHeirs') || '').split('|');
            const n = sim.defs.filter((od, j) => j !== ui && (od.path === '기억' || heirs.includes(od.name))).length;
            const tbl = String(d.raw('passive2BattleStartMemory') || '').split('|').map(Number).filter(x => !isNaN(x));
            const p2 = n > 0 && tbl.length ? tbl[Math.min(n, tbl.length) - 1] : 0;
            addMemory(sim, ui, p2 + d.c('e2BattleStartMemory', 0));
            grantFuture(sim, ui);
        },
        // 행적: 동료의 기억 정령은 소환될 때 [미래]를 얻고, 기억 정령의 [미래]는 소모되지 않음
        onSummonCreated(sim, ui, owner, id) { if (owner !== ui && D(sim, ui).has('passive1MemospriteFutureOnSummon')) M(sim, ui).memoFuture[id] = true; },
        onSummonAction(sim, ui, owner, id) {
            const m = M(sim, ui);
            if (owner === ui || !m.memoFuture[id]) return;
            if (D(sim, ui).raw('passive1MemospriteFutureConsumed') !== false && String(D(sim, ui).raw('passive1MemospriteFutureConsumed')) !== 'false') m.memoFuture[id] = false;
            addMemory(sim, ui, D(sim, ui).c('talentFutureMemory', 1));
        },
        resolve(sim, ui, slot) {
            if (!M(sim, ui).pastTide) return { key: slot };
            return slot === 'basic' ? { key: 'enhancedBasic' } : { key: 'skill', ...locked('과거의 물결: 강화 일반 공격만 사용') };
        },
        resolveUlt(sim, ui) { return { key: M(sim, ui).ultUsed ? 'enhancedUltimate' : 'ultimate' }; },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'basic') addMemory(sim, ui, d.c('basicMemory', 1));
            if (key === 'enhancedBasic') addMemory(sim, ui, d.c('enhancedBasicMemory', 3));
            if (key === 'skill') addMemory(sim, ui, d.c('skillMemory', 3));
            grantFuture(sim, ui);
        },
        onAllyAction(sim, ui, who, key) {
            const m = M(sim, ui);
            if (m.future[who]) { m.future[who] = false; addMemory(sim, ui, D(sim, ui).c('talentFutureMemory', 1)); }
            // 개척자·기억 전용 효과: 강화 일반 공격 후 데미우르고스 보너스 턴 (꽃과 화살의 무곡 자동)
            if (m.heirs['개척자·기억'] && sim.defs[who].name === '개척자·기억' && key === 'enhancedBasic') sim.log('데미우르고스 보너스 턴: 꽃과 화살의 무곡 (개척자·기억 전용)');
        },
        onAnyAttack(sim, ui, who) {
            // 아글라이아·히실렌스 전용 효과: 다음 공격 후 에너지 회복 (1회)
            const m = M(sim, ui);
            const e = m.pendingEnergy[who];
            if (e) { delete m.pendingEnergy[who]; if (typeof e === 'object') sim.gainEnergy(who, e.n, { fixed: !!e.fixed }); else sim.gainEnergy(who, e); }
        },
        ultReady(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            return m.memory >= (m.ultUsed ? d.c('ultCostPastTide', 12) : d.c('ultCost', 24));
        },
        payUlt(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'ultimate') {
                m.memory -= d.c('ultCost', 24);
                m.ultUsed = true;
                m.pastTide = true;
                // 대상 아군 즉시 보너스 턴 + 모든 동료의 필살기 활성화 (고유 자원 캐릭터 포함: 파이논·아케론·비소·카스토리스 등)
                const t = targetUnit(sim, ui);
                if (t >= 0) sim.addBonusTurn(t, 'cyrene');
                sim.defs.forEach((od, j) => { if (j !== ui) sim.activateUltimate(j); });
                sim.log('데미우르고스 소환');
            } else {
                m.memory -= d.c('ultCostPastTide', 12);
                sim.openUltMode({ ui, kind: 'demiurge', title: '데미우르고스 보너스 턴' });
            }
        },
        ultModeActions(sim, ui) {
            const d = D(sim, ui);
            const acts = [{ kind: 'memoSkill', label: d.actionName('memoSkill'), ok: true }];
            sim.defs.forEach((od, j) => {
                // 키레네 자신 = [「진아」에 바치는 시]
                if (j === ui) { if (D(sim, ui).has('memoSkill16StoryThreshold')) acts.push({ kind: `memoSkill2:${j}`, label: `${d.actionName('memoSkill2')} → ${od.name} ★진아`, ok: true }); return; }
                const heir = CYRENE_HEIRS[od.name] ? ' ★전용' : '';
                acts.push({ kind: `memoSkill2:${j}`, label: `${d.actionName('memoSkill2')} → ${od.name}${heir}`, ok: true });
            });
            return acts;
        },
        ultModeAct(sim, ui, kind) {
            if (kind.startsWith('memoSkill2:')) {
                const j = parseInt(kind.split(':')[1]);
                if (j === ui) { M(sim, ui).trueSelf = true; M(sim, ui).heirs['키레네(진아)'] = true; sim.log('데미우르고스: 「진아」에 바치는 시 → 키레네'); }
                else applyCyreneHeir(sim, ui, j);
                sim.memoSkillUsed(ui, 'memoSkill2');
            } else { sim.log('데미우르고스: 꽃과 화살의 무곡'); sim.memoSkillUsed(ui, 'memoSkill'); }
            sim.closeUltMode();
        },
        resource(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            return { label: m.pastTide ? '추억 (과거의 물결)' : '추억', cur: m.memory, need: m.ultUsed ? d.c('ultCostPastTide', 12) : d.c('ultCost', 24), max: d.c('ultOverflowMax', 27) };
        },
        status(sim, ui) {
            const m = M(sim, ui);
            const heirs = Object.keys(m.heirs);
            return heirs.length ? `전용 효과: ${heirs.join(', ')}` : '';
        },
    },

    // ---------- 에이언즈★아하: [원력] 8pt → 필살기 (아하 타임 20% 당기기, 환락만상 3턴) ----------
    "에이언즈★아하": {
        handles: ["passive1SkillSP"],   // 조건부 SP 회복 → 공통 규칙에서 처리하지 않음
        needsTarget: true,
        init(sim, ui) { Object.assign(M(sim, ui), { force: 0, myriad: 0, apostle: null, rearm: true }); },
        battleStart(sim, ui) { addForce(sim, ui, D(sim, ui).c('e1BattleStartForce', 0)); },
        afterElationStart(sim, ui) {
            const d = D(sim, ui);
            // 비술: 전투 시작 시 웃음 포인트 20으로 고정 집계되는 보너스 아하 타임 (소모 없음)
            if (d.useTech) sim.bonusAhaInstant(d.c('techniqueAhaFixedPunchline', 20), false);
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'basic') addForce(sim, ui, d.c('basicAfterForce', 1));
            if (key === 'skill') { addForce(sim, ui, d.c('skillAfterForce', 1)); M(sim, ui).apostle = targetUnit(sim, ui); }
        },
        onElationSkill(sim, ui) { addForce(sim, ui, D(sim, ui).c('elationSkillAfterForce', 1)); },
        onAllyTurnStart(sim, ui, who) {
            const m = M(sim, ui);
            if (m.apostle === who && who !== ui) addForce(sim, ui, D(sim, ui).c('skillApostleTurnStartForce', 1));
            if (who === ui && m.myriad > 0) m.myriad--;
        },
        onPunchline(sim, ui) {
            const m = M(sim, ui);
            if (m.rearm && sim.state.punchline >= D(sim, ui).c('talentPunchlineThreshold', 40)) { m.rearm = false; addForce(sim, ui, D(sim, ui).c('talentThresholdForce', 1)); }
        },
        onTurnEnd(sim, ui) { M(sim, ui).rearm = true; },
        // 환락만상: 아하 타임 종료 시 소모한 쾌감 포인트의 10% 환급
        onAhaInstantEnd(sim, ui, counted, consume) {
            const r = ascVal(sim, '에이언즈★아하', 'refund');
            const n = Math.floor((counted || 0) * r);
            if (consume && n > 0) { sim.log(`환락만상: 쾌감 포인트 ${n} 환급`); sim.addPunchline(n, ui); }
        },
        activateUltimate(sim, ui) { const m = M(sim, ui); m.force = Math.max(m.force, D(sim, ui).c('forceUltimateRequired', 8)); return true; },
        ultReady(sim, ui) { return M(sim, ui).force >= D(sim, ui).c('forceUltimateRequired', 8); },
        payUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.force -= d.c('forceUltimateRequired', 8);
            m.myriad = d.c('ultimateMyriadDuration', 3);
            sim.advanceEntity('aha', d.c('ultimateAdvance', 20));
        },
        resource(sim, ui) { return { label: '원력', cur: M(sim, ui).force, need: D(sim, ui).c('forceUltimateRequired', 8), max: D(sim, ui).c('forceMax', 18) }; },
        status(sim, ui) {
            const m = M(sim, ui);
            const ap = m.apostle !== null ? sim.state.units[m.apostle]?.name : '없음';
            return `사도: ${ap}${m.myriad > 0 ? ` · 환락만상 ${m.myriad}턴` : ''}`;
        },
    },

    // ---------- 은랑 LV.999: 웃음 포인트만큼 [히든 스코어] → 60pt 필살기 (무적 플레이어: 강화 일반 공격 3회) ----------
    "은랑 LV.999": {
        init(sim, ui) { Object.assign(M(sim, ui), { score: 0, invincible: false, charges: 0, chestChance: 100 }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            if (d.useTech) for (let k = 0; k < d.c('techniqueWaveStartChest', 1); k++) openChest(sim, ui, true);
        },
        onPunchline(sim, ui, n) { addScore(sim, ui, n * D(sim, ui).c('hiddenScoreFromPunchline', 1)); },
        // 환락만상 승격: [절묘한 솜씨는 함께 감상을](=승격 중 훌솜보) 획득량의 40% → 히든 스코어
        onBangerGain(sim, ui, who, pts) { if (who === ui) { const r = ascVal(sim, '은랑 LV.999', 'trickToScore'); if (r) addScore(sim, ui, pts * r); } },
        elationSkillKey(sim, ui) { return M(sim, ui).invincible ? 'enhancedelationSkill' : 'elationSkill'; },
        onElationSkill(sim, ui, key) {
            if (key === 'enhancedelationSkill') M(sim, ui).chestChance = 100;
            else addScore(sim, ui, D(sim, ui).c('elationSkillHiddenScore', 15));
        },
        resolve(sim, ui, slot) {
            return (slot === 'basic' && M(sim, ui).invincible) ? { key: 'enhancedBasic' } : { key: slot };
        },
        resolveUlt(sim, ui) { return M(sim, ui).invincible ? locked('무적 플레이어 중에는 필살기 불가') : { key: 'ultimate' }; },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'enhancedBasic') {
                for (let k = 0; k < d.c('enhancedBasicChestMax', 3); k++) openChest(sim, ui, true);
                m.charges -= d.c('enhancedBasicChargeCost', 1);
                if (m.charges <= 0) { m.invincible = false; m.score = 0; }
            }
        },
        // 무적 플레이어 + [훌륭한 솜씨에는 보상을] 보유 시, 아군이 SP 1 소모할 때마다 확률로 보급상자
        onSPChange(sim, ui, delta) {
            const m = M(sim, ui);
            if (!m.invincible || delta >= 0 || U(sim, ui).banger <= 0) return;
            for (let k = 0; k < -delta; k++) openChest(sim, ui, false);
        },
        activateUltimate(sim, ui) { const m = M(sim, ui); m.score = Math.max(m.score, D(sim, ui).c('ultimateHiddenScoreRequired', 60)); return true; },
        ultReady(sim, ui) { const m = M(sim, ui); return !m.invincible && m.score >= D(sim, ui).c('ultimateHiddenScoreRequired', 60); },
        payUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.invincible = true;
            m.charges = d.c('ultimateStateEnhancedBasicCharges', 3);
            m.e2acc = 0;
            swE2(sim, ui, m.score);   // E2: 진입 시 보유한 히든 스코어도 포함
            addScore(sim, ui, d.c('passive3StateEntryHiddenScore', 0));
            sim.advance(ui, d.c('ultimateActionAdvance', 100));
        },
        resource(sim, ui) {
            const m = M(sim, ui);
            return { label: m.invincible ? `히든 스코어 · 무적 플레이어 (강화 ${m.charges}회)` : '히든 스코어', cur: m.score, need: D(sim, ui).c('ultimateHiddenScoreRequired', 60), max: D(sim, ui).c('hiddenScoreMax', 300) };
        },
        status(sim, ui) { const m = M(sim, ui); return m.invincible ? `보급상자 확률 ${m.chestChance.toFixed(1)}%` : ''; },
    },

    // =====================================================================
    // ★ 기억 정령 / 소환체 (행동 서열에 들어가 자동으로 행동)
    // =====================================================================

    // ---------- 개척자·기억 + 미미: 충전 100% → 미미 즉시 행동, 대상 아군 행동 게이지 100% ----------
    "개척자·기억": {
        needsTarget: true,   // 미미 충전 100% 때 「내가! 도와줄게!」를 받을 아군 (게임에서도 직접 고름)
        init(sim, ui) { Object.assign(M(sim, ui), { epic: 0, charge: 0, energyAcc: 0, firstSummon: true }); },
        resolve(sim, ui, slot) {
            const m = M(sim, ui);
            return (slot === 'basic' && m.epic > 0 && sim.hasCountdown('mem')) ? { key: 'enhancedBasic' } : { key: slot };
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'skill') { if (!summonMem(sim, ui)) addMemCharge(sim, ui, d.c('skillMemCharge', 10)); }
            if (key === 'enhancedBasic') { M(sim, ui).epic -= d.c('enhancedBasicEpicCost', 1); addMemCharge(sim, ui, d.c('enhancedBasicMemCharge', 10)); }
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            summonMem(sim, ui);
            addMemCharge(sim, ui, d.c('ultimateMemCharge', 40));
            addCapped(sim, ui, 'epic', d.c('passive4UltimateEpic', 1), d.c('passive4EpicMax', 2));
        },
        // E2: 미미가 아닌 기억 정령이 행동하면 에너지 8 (개척자 턴 시작 시 초기화되는 1회)
        onSummonAction(sim, ui, owner, id) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (id === 'mem' || m.e2Used || !d.has('e2OtherMemospriteActionEnergy')) return;
            m.e2Used = true;
            sim.gainEnergy(ui, d.c('e2OtherMemospriteActionEnergy', 8));
        },
        onTurnStart(sim, ui) { M(sim, ui).e2Used = false; },
        // E4: 에너지 최대치가 0인 아군이 직접 스킬을 쓰면 미미 충전 3%
        onAllyAction(sim, ui, who) { tbmE4(sim, ui, who); },
        onAllyUlt(sim, ui, who) { tbmE4(sim, ui, who); },
        // 아군이 에너지를 10 얻을 때마다 미미 충전 1%
        onEnergyGain(sim, ui, who, amount) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (!sim.hasCountdown('mem')) return;
            m.energyAcc += amount;
            const per = d.c('talentTeamEnergyPerMemCharge', 10);
            while (m.energyAcc >= per) { m.energyAcc -= per; addMemCharge(sim, ui, d.c('talentMemChargePerStep', 1)); }
        },
        onCountdown(sim, ui, id) {
            if (id !== 'mem') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (m.charge >= 100) {
                m.charge = 0;
                const t = sim.targetOf(ui);
                sim.log(`미미: ${d.actionName('memoSkill2')} → ${t >= 0 ? sim.defs[t].name : ''}`);
                gainActionEnergy(sim, ui, 'memoSkill2');
                if (t >= 0) sim.advance(t, d.c('memoSkill2Advance', 100));
            } else {
                sim.log(`미미: ${d.actionName('memoSkill')}`);
                gainActionEnergy(sim, ui, 'memoSkill');
                addMemCharge(sim, ui, d.c('passive2MemoSkillCharge', 5));
                sim.onAttack(ui);
            }
            sim.hookAll('onSummonAction', ui, id);
        },
        status(sim, ui) {
            const m = M(sim, ui);
            return `서사시 ${m.epic} · 미미 ${sim.hasCountdown('mem') ? `충전 ${Math.floor(m.charge)}%` : '없음'}`;
        },
    },

    // ---------- 아글라이아 + 의상공: 의상공 속도 = 아글라이아 속도 35% + 스택당 55 (최대 6), 지고의 자태 중 스택당 아글라이아 속도 +15% ----------
    "아글라이아": {
        init(sim, ui) { Object.assign(M(sim, ui), { supreme: false, stacks: 0, seam: false }); },
        battleStart(sim, ui) { if (D(sim, ui).useTech) summonServant(sim, ui); },
        resolve(sim, ui, slot) {
            if (!M(sim, ui).supreme) return { key: slot };
            return slot === 'basic' ? { key: 'enhancedBasic' } : { key: 'skill', ...locked('지고의 자태 중에는 전투 스킬 불가') };
        },
        afterAction(sim, ui, key) {
            if (key === 'skill' && !sim.hasCountdown('servant')) {
                summonServant(sim, ui);
                sim.actNow(ui);   // 의상공이 없어서 소환했으면 자신이 즉시 행동
            }
            if (key === 'basic' || key === 'enhancedBasic') {
                const d = D(sim, ui);
                const m = M(sim, ui);
                // E1: [틈새를 메우는 실] 상태의 적을 공격하면 에너지 20
                if (m.seam && d.has('e1SeamHitEnergy')) sim.gainEnergy(ui, d.c('e1SeamHitEnergy', 20));
                // E4: 아글라이아가 공격한 후에도 의상공 속도 스택
                if (m.seam && d.has('e4AglaeaAttackGrantsStack') && sim.hasCountdown('servant')) { m.stacks = Math.min(servantMaxStacks(d), m.stacks + 1); updateServantSpeed(sim, ui); }
                if (sim.hasCountdown('servant')) m.seam = true;
            }
        },
        afterUlt(sim, ui) {
            const m = M(sim, ui);
            if (!sim.hasCountdown('servant')) summonServant(sim, ui);
            m.supreme = true;
            sim.addCountdown(ui, 'aglaea-countdown', '지고의 자태 카운트다운', 100);
            updateServantSpeed(sim, ui);
            sim.actNow(ui);
        },
        onSpeedChange(sim, ui, who) { if (who === ui) updateServantSpeed(sim, ui); },
        onCountdown(sim, ui, id) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (id === 'servant') {
                sim.log(`의상공: ${d.actionName('memoSkill')}`);
                gainActionEnergy(sim, ui, 'memoSkill');
                if (m.seam && d.has('e1SeamHitEnergy')) sim.gainEnergy(ui, d.c('e1SeamHitEnergy', 20));   // E1: 의상공이 [틈새] 대상 공격
                if (m.seam) { m.stacks = Math.min(servantMaxStacks(d), m.stacks + 1); updateServantSpeed(sim, ui); }
                sim.onAttack(ui);
                sim.hookAll('onSummonAction', ui, id);
            } else if (id === 'aglaea-countdown') {
                // 카운트다운 턴: 의상공 자멸 → 지고의 자태 해제, 에너지 20
                m.supreme = false;
                sim.removeCountdown('servant');
                m.stacks = Math.min(m.stacks, d.c('passive2KeepSpeedStacks', 1));
                m.seam = false;
                sim.clearSpeedMod(ui, 'supreme');
                sim.gainEnergy(ui, d.c('memoTalent3DisappearEnergy', 20), { fixed: true });   // 에충 영향 없음 (위키 Energy 문서)
                sim.log('의상공 퇴장');
            }
        },
        status(sim, ui) {
            const m = M(sim, ui);
            const e = sim.getEntity('servant');
            return `${m.supreme ? '지고의 자태 · ' : ''}의상공 ${e ? `속도 ${e.spd.toFixed(1)} · 스택 ${m.stacks}` : '없음'}`;
        },
    },

    // ---------- 에버나이트 + 긴 밤: [기억 물질] 16 → 긴 밤 즉시 행동 + 이슬처럼 사라지는 미몽 후 퇴장 ----------
    "에버나이트": {
        init(sim, ui) { Object.assign(M(sim, ui), { memoria: 0, riddle: 0, rearm: true }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            // 행적·비술은 따로 얻는 것 (E2 +2 가 각각 붙음)
            addMemoria(sim, ui, d.c('passive2BattleStartMemoria', 1));
            if (d.useTech) addMemoria(sim, ui, d.c('techniqueMemoria', 1));
            summonLongNight(sim, ui);
        },
        onTurnStart(sim, ui) {
            const m = M(sim, ui);
            sim.clearSpeedMod(ui, 'evernight-dew');   // 퇴장 가속은 다음 턴 시작 시 해제
            if (m.riddle <= 0) m.riddleOn = false;
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') {
                summonLongNight(sim, ui);
                addMemoria(sim, ui, d.c('skillMemoria', 2) + (m.riddleOn ? d.c('skillDarkestRiddleExtraMemoria', 12) : 0));
            }
            evernightP2(sim, ui);   // 행적: 에버나이트가 스킬(일반 공격 포함)을 쓰면
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            summonLongNight(sim, ui);
            m.riddle = d.c('darkestRiddleCharges', 2) + d.c('e2UltimateExtraRiddleCharges', 0);
            m.riddleOn = true;
            evernightP2(sim, ui);
        },
        onHPLoss(sim, ui, who) { if (who === ui) addMemoria(sim, ui, D(sim, ui).c('talentHPLossMemoria', 2)); },
        // 행적: 아군 기억 정령(긴 밤 포함)이 스킬을 쓰면
        onSummonAction(sim, ui) { evernightP2(sim, ui); },
        onCountdown(sim, ui, id) {
            if (id !== 'longnight') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (m.memoria >= d.c('memoriaThreshold', 16)) {
                // 이슬처럼 사라지는 미몽: 기억 물질 전부 소모, 긴 밤 퇴장, 에버나이트 가속
                const used = Math.min(m.memoria, d.c('memoTalent3MemoriaCap', 40));
                sim.log(`긴 밤: ${d.actionName('memoSkill2')} (기억 물질 ${m.memoria})`);
                gainActionEnergy(sim, ui, 'memoSkill2');
                sim.changeSP(ui, d.c('passive1MemoSkill2SP', 1));
                m.memoria = 0;
                m.rearm = true;
                if (m.riddle > 0) m.riddle--;
                sim.removeCountdown('longnight');
                sim.setSpeedMod(ui, 'evernight-dew', { pct: d.c('memoTalent3DisappearSpeedPercent', 10) + used * d.c('memoTalent3PerMemoriaSpeed', 1) });
            } else {
                sim.log(`긴 밤: ${d.actionName('memoSkill')}`);
                gainActionEnergy(sim, ui, 'memoSkill');
                addMemoria(sim, ui, d.c('memoSkillMemoria', 1));
            }
            sim.onAttack(ui);
            sim.hookAll('onSummonAction', ui, id);
        },
        status(sim, ui) {
            const m = M(sim, ui);
            return `기억 물질 ${m.memoria} · 긴 밤 ${sim.hasCountdown('longnight') ? '있음' : '없음'}${m.riddleOn ? ` · 가장 어두운 수수께끼 ${m.riddle}회` : ''}`;
        },
    },

    // ---------- 히아킨 + 이카: 이카는 행동 서열에 없음, 비 온 뒤 맑음 중 히아킨 스킬 후 이카 보너스 턴 ----------
    "히아킨": {
        init(sim, ui) { Object.assign(M(sim, ui), { ika: false, first: true, afterRain: 0 }); },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') {
                summonIka(sim, ui);
                // 이카를 제외한 모든 아군 HP 회복 (히아킨 HP 최대치 8% + 160)
                sim.defs.forEach((_, j) => sim.heal(j, d.maxHp * 0.08 + 160, ui));
                if (m.afterRain > 0) ikaBonusTurn(sim, ui);
            }
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            summonIka(sim, ui);
            M(sim, ui).afterRain = d.c('afterRainDuration', 3);
            ikaBonusTurn(sim, ui);
        },
        onTurnStart(sim, ui) { const m = M(sim, ui); if (m.afterRain > 0) m.afterRain--; },
        // 이카: 아군 HP가 줄어 있으면 임의 턴 시작 시 회복 (히아킨 HP 최대치 2% + 20)
        onAllyTurnStart(sim, ui) {
            const d = D(sim, ui);
            if (!M(sim, ui).ika) return;
            sim.defs.forEach((_, j) => { if (U(sim, j).hp < sim.defs[j].maxHp) sim.heal(j, d.maxHp * 0.02 + 20, ui); });
        },
        status(sim, ui) { const m = M(sim, ui); return `이카 ${m.ika ? '있음' : '없음'}${m.afterRain > 0 ? ` · 비 온 뒤 맑음 ${m.afterRain}턴` : ''}`; },
    },

    // ---------- 로빈·서머레토 + 맑은하늘 세션: 무대 열기 6/12 → 멤버 추가, 3명이면 Fever (로빈 턴 정지, 세션·카운트다운 140) ----------
    "로빈·서머레토": {
        init(sim, ui) { Object.assign(M(sim, ui), { heat: 0, members: 0, fever: false, guest: -1, guestTurns: 0 }); },
        ultWhileDeparted(sim, ui) { return M(sim, ui).fever; },   // Fever 중엔 턴은 오지 않지만 필살기는 사용 가능
        // E6: Fever 중에는 필살기를 2회까지 저장 (에너지를 최대치의 2배까지)
        ultStoreCount(sim, ui) { const d = D(sim, ui); return d.has('e6FeverUltimateStore') && M(sim, ui).fever ? d.c('e6FeverUltimateStore', 2) : undefined; },
        energyOverflow(sim, ui) { const n = sim.hook(ui, 'ultStoreCount') || 1; return n > 1 ? D(sim, ui).maxEnergy * (n - 1) : undefined; },
        departedLabel(sim, ui) { return M(sim, ui).fever ? 'Fever · 로빈 턴 정지 (필살기는 사용 가능)' : ''; },
        battleStart(sim, ui) { const d = D(sim, ui); if (d.useTech) addHeat(sim, ui, d.c('techniqueStageHeat', 6)); },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') {
                if (m.members === 0) {
                    m.members = 1;
                    sim.log('맑은하늘 세션 베시 소환');
                    sim.gainEnergy(ui, d.c('memoTalent2SummonEnergy', 20));
                    checkSession(sim, ui);
                } else addHeat(sim, ui, d.c('skillExistingStageHeat', 6));
            }
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            const t = sim.targetOf(ui);
            if (t >= 0) {
                sim.advance(t, d.c('ultimateAdvance', 100));
                m.guest = t;
                m.guestTurns = d.c('ultimateGuestDuration', 2);
            }
        },
        onAllyTurnStart(sim, ui, who) {
            const m = M(sim, ui);
            if (who === m.guest && m.guestTurns > 0 && --m.guestTurns === 0) m.guest = -1;
        },
        onAnyAttack(sim, ui, who) {
            const m = M(sim, ui);
            addHeat(sim, ui, D(sim, ui).c('talentStageHeatGain', 1));
            if (who === m.guest) addHeat(sim, ui, D(sim, ui).c('guestAttackStageHeat', 2));
        },
        onSpeedChange(sim, ui, who) {
            if (who === ui && sim.hasCountdown('session')) sim.setEntitySpeed('session', sessionSpeed(sim, ui));
        },
        onCountdown(sim, ui, id) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (id === 'session') {
                sim.log(`맑은하늘 세션: ${d.actionName('memoSkill')}`);
                gainActionEnergy(sim, ui, 'memoSkill');
                sim.onAttack(ui);
                sim.hookAll('onSummonAction', ui, id);
            } else if (id === 'fever-countdown') {
                if (d.has('e6FeverEnergy')) sim.gainEnergy(ui, d.c('e6FeverEnergy', 140), { fixed: true });   // E6: 카운트다운 턴 시작 시 에너지 140
                m.heat -= Math.max(Math.ceil(m.heat * d.c('feverCountdownHeatDrain', 50) / 100), d.c('feverCountdownHeatDrainMin', 12));
                sim.log(`Fever 카운트다운: 무대 열기 ${Math.max(0, m.heat)}`);
                if (m.heat <= 0) {
                    m.heat = 0;
                    m.fever = false;
                    m.members = 0;
                    m.e4Bonus = undefined;
                    sim.removeCountdown('session');
                    sim.removeCountdown('fever-countdown');
                    U(sim, ui).departed = false;
                    sim.advance(ui, d.c('memoTalent3DisappearSelfAdvance', 50));
                    sim.log('맑은하늘 세션 퇴장 · Fever 종료');
                }
            }
        },
        status(sim, ui) {
            const m = M(sim, ui);
            return `무대 열기 ${m.heat} · 세션 ${m.members}명${m.fever ? ' · Fever' : ''}${m.guest >= 0 ? ` · 특별 게스트 ${sim.state.units[m.guest].name}` : ''}`;
        },
    },

    // ---------- 단항·등황 + 용령: [전우]가 생기면 용령 소환 (속도 165) ----------
    "단항·등황": {
        init(sim, ui) { M(sim, ui).comrade = -1; },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            // 비술: 전투 시작 시 [전우] 지정 + 전투 스킬 1회 자동 발동(SP 소모 없음)
            if (d.useTech && d.has('techniqueComrade')) setComrade(sim, ui);
        },
        afterAction(sim, ui, key) { if (key === 'skill') setComrade(sim, ui); },
        afterUlt(sim, ui) { const d = D(sim, ui); if (d.has('e2UltimateDragonAdvance')) sim.advanceEntity('dragon', d.c('e2UltimateDragonAdvance', 100)); },
        onAnyAttack(sim, ui, who) {
            const d = D(sim, ui);
            if (who !== M(sim, ui).comrade || !sim.hasCountdown('dragon')) return;
            sim.gainEnergy(ui, d.c('passive2ComradeAttackEnergy', 6));
            sim.advanceEntity('dragon', d.c('passive2ComradeAttackDragonAdvance', 15));
        },
        onCountdown(sim, ui, id) {
            if (id !== 'dragon') return;
            sim.log('용령: 디버프 해제 + 실드');
            sim.hookAll('onSummonAction', ui, id);
        },
        status(sim, ui) { const c = M(sim, ui).comrade; return c >= 0 ? `전우: ${sim.state.units[c].name}` : '전우 없음'; },
    },

    // ---------- 아스트라 야오: 전투 스킬 3턴 동안 일반 공격 → [드높은 노랫소리, 쏟아지는 카덴차] (자신의 턴 시작마다 1 감소) ----------
    //  필살기: 결계 4턴 / 엘렌이 있으면 [제로 커넥트], 없으면 에너지 40 / E6: 필살기 후 에너지 240 (고정, 4회마다 1번)
    "아스트라 야오": {
        init(sim, ui) { Object.assign(M(sim, ui), { buff: 0, zone: 0, ults: 0 }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            // 비술: 전투 시작 시 전투 스킬 자동 1회 (전투 스킬 포인트 소모 없음)
            if (d.useTech && d.has('techniqueAutoSkill')) { M(sim, ui).buff = d.c('skillBuffDuration', 3); sim.log('아스트라 야오 비술: 전투 스킬 자동 발동'); }
        },
        resolve(sim, ui, slot) { return (slot === 'basic' && M(sim, ui).buff > 0) ? { key: 'enhancedBasic' } : { key: slot }; },
        onTurnStart(sim, ui) {
            const m = M(sim, ui);
            if (m.buff > 0) m.buff--;
            if (m.zone > 0) m.zone--;
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key === 'skill') M(sim, ui).buff = d.c('skillBuffDuration', 3);
            if (key === 'enhancedBasic') astraCadenzaEnergy(sim, ui);
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            m.zone = d.c('ultimateZoneDuration', 4);
            m.ults++;
            if (d.has('e6UltEnergyFixed') && (m.ults - 1) % d.c('e6UltEnergyEveryUlts', 4) === 0) {
                sim.gainEnergy(ui, d.c('e6UltEnergyFixed', 240), { fixed: true });
                sim.log(`아스트라 야오 E6: 에너지 ${d.c('e6UltEnergyFixed', 240)} (고정)`);
            }
            const ellen = zcFind(sim, ZC_ELLEN);
            if (ellen >= 0) zeroConnectFromAstra(sim, ui, ellen);
            else sim.gainEnergy(ui, d.c('zeroConnectSoloUltEnergy', 40));
        },
        status(sim, ui) {
            const m = M(sim, ui);
            return [m.buff > 0 ? `카덴차 ${m.buff}턴` : '', m.zone > 0 ? `결계 ${m.zone}턴` : ''].filter(Boolean).join(' · ');
        },
    },

    // ---------- 엘렌: [턱 힘] 3 이상이면 일반 공격 → [빙해 잠영식] (턱 힘 전부 소모), [샤크부] 속도 200 추가 공격 ----------
    //  아군 일반 공격·전투 스킬·필살기 공격마다 턱 힘 1 / 필살기: 아스트라 야오가 있으면 [제로 커넥트]
    "엘렌": {
        init(sim, ui) { Object.assign(M(sim, ui), { jaw: 0, overflowAdv: 0, feast: 0 }); },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            ellenGainJaw(sim, ui, d.c('passive2BattleStartJaw', 0) + (d.useTech ? d.c('techniqueJaw', 0) : 0), '전투 시작');
            sim.addSummon(ui, 'sharkboo', '샤크부', d.c('talentSharkbooSpeed', 200));
        },
        // 턱 힘 3 이상이면 일반 공격이 [빙해 잠영식]으로 강화 (공식 소개: '턱 힘을 쌓아 일반 공격을 강화', 공략: 'Basic ATK becomes Ice Sea Diving')
        resolve(sim, ui, slot) {
            const d = D(sim, ui);
            return (slot === 'basic' && M(sim, ui).jaw >= d.c('enhancedBasicJawRequired', 3)) ? { key: 'enhancedBasic' } : { key: slot };
        },
        onTurnStart(sim, ui) {
            const d = D(sim, ui);
            if (d.has('e1TurnStartJaw')) ellenGainJaw(sim, ui, d.c('e1TurnStartJaw', 4), 'E1');
        },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (key === 'skill') ellenGainJaw(sim, ui, d.c('skillJaw', 1), '전투 스킬');
            if (key === 'enhancedBasic') {
                const used = m.jaw;
                m.jaw = 0;
                sim.log(`엘렌 [빙해 잠영식]: 턱 힘 ${used} 소모`);
                if (d.has('e1FullJawEnhancedBasicAdvance') && used >= d.c('jawMax', 6)) sim.advance(ui, d.c('e1FullJawEnhancedBasicAdvance', 25));
                ellenAfterDive(sim, ui);
            }
        },
        // 특성: 아군 캐릭터가 일반 공격·전투 스킬·필살기로 공격하면 턱 힘 1 ([빙해 잠영식]은 제외, 추가 공격·기억 정령 제외)
        onAnyAttack(sim, ui, who, opts = {}) {
            if (opts.followup || !opts.key) return;
            const k = opts.key;
            if (!/^(basic|enhancedBasic\d*|skill|enhancedSkill\d*|ultimate|enhancedUltimate\d*)$/.test(k)) return;
            if (who === ui && k === 'enhancedBasic') return;
            ellenGainJaw(sim, ui, D(sim, ui).c('talentAllyAttackJaw', 1));
        },
        afterUlt(sim, ui) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (d.has('e6UltFeastStack')) m.feast = Math.min(d.c('e6FeastStackMax', 2), m.feast + d.c('e6UltFeastStack', 1));
            const astra = zcFind(sim, ZC_ASTRA);
            if (astra >= 0) zeroConnectFromEllen(sim, ui, astra);
        },
        onTurnEnd(sim, ui) {
            M(sim, ui).overflowAdv = 0;
            ellenFeast(sim, ui, '엘렌 턴 종료');
        },
        onCountdown(sim, ui, id) { if (id === 'sharkboo') ellenSharkboo(sim, ui); },
        status(sim, ui) {
            const m = M(sim, ui);
            return [`턱 힘 ${m.jaw}/${D(sim, ui).c('jawMax', 6)}`, m.feast > 0 ? `광연의 시간 ${m.feast}` : ''].filter(Boolean).join(' · ');
        },
    },

    // ---------- 토파즈&복순이: 복순이 속도 80, 토파즈의 추가 공격(일반 공격·전투 스킬) 시 행동 게이지 50% ----------
    "토파즈&복순이": {
        init(sim, ui) { Object.assign(M(sim, ui), { windfall: 0, firstNumby: true }); },
        battleStart(sim, ui) { sim.addSummon(ui, 'numby', '복순이', D(sim, ui).c('numbyBaseSpeed', 80)); },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            // 전투 스킬(추가 공격 판정)과 일반 공격(행적: 추가 공격 판정)은 [부채 증명] 적에게 추가 공격 → 복순이 행동 게이지 50%
            if ((key === 'skill' && d.has('skillCountsAsFollowup')) || (key === 'basic' && d.has('passive1BasicCountsAsFollowup'))) sim.advanceEntity('numby', d.c('numbyAdvance', 50));
        },
        afterUlt(sim, ui) { const d = D(sim, ui); M(sim, ui).windfall = d.c('windfallAttacks', 2) + d.c('e6WindfallExtraAttacks', 0); },
        // [횡재] 중에는 아군 일반 공격/전투 스킬/필살기도 복순이 행동 게이지 50% (추가 공격은 아래에서 따로 처리)
        onAnyAttack(sim, ui, who, opts = {}) {
            const d = D(sim, ui);
            const m = M(sim, ui);
            if (who !== ui && !opts.followup && m.windfall > 0) sim.advanceEntity('numby', d.c('windfallAdvance', 50));
        },
        // [부채 증명] 적이 아군 추가 공격을 받으면 복순이 행동 게이지 50% (복순이 자신의 턴 제외, 토파즈 본인 것은 afterAction에서 처리)
        onFollowup(sim, ui, who, src) {
            if (src === 'numby' || who === ui) return;
            sim.advanceEntity('numby', D(sim, ui).c('numbyAdvance', 50));
        },
        onCountdown(sim, ui, id) {
            if (id !== 'numby') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            sim.log('복순이 추가 공격');
            if (m.firstNumby && d.useTech) sim.gainEnergy(ui, d.c('techniqueFirstNumbyAttackEnergy', 60));
            m.firstNumby = false;
            sim.gainEnergy(ui, d.c('e2NumbyAttackEnergy', 0));
            if (m.windfall > 0) { m.windfall--; sim.gainEnergy(ui, d.c('passive3WindfallAttackEnergy', 10)); }
            if (d.has('e4NumbyTurnStartTopazAdvance')) sim.advance(ui, d.c('e4NumbyTurnStartTopazAdvance', 20));
            sim.onAttack(ui, { followup: true, src: 'numby' });
            sim.hookAll('onSummonAction', ui, id);
        },
        status(sim, ui) { const m = M(sim, ui); return m.windfall > 0 ? `횡재 남은 ${m.windfall}회` : ''; },
    },

    // ---------- 경원 + 신군: 속도 60 + 공격 단수 1당 10, 행동 후 3단·속도 60으로 초기화 ----------
    "경원": {
        init(sim, ui) { M(sim, ui).hits = 3; },
        battleStart(sim, ui) {
            const d = D(sim, ui);
            M(sim, ui).hits = d.c('lordBaseHits', 3);
            sim.addSummon(ui, 'lord', '신군', d.c('lordBaseSpeed', 60));
            if (d.useTech) addLordHits(sim, ui, d.c('techniqueLordFirstTurnExtraHits', 3));
        },
        afterAction(sim, ui, key) { if (key === 'skill') addLordHits(sim, ui, D(sim, ui).c('skillLordHits', 2)); },
        afterUlt(sim, ui) { addLordHits(sim, ui, D(sim, ui).c('ultimateLordHits', 3)); },
        onCountdown(sim, ui, id) {
            if (id !== 'lord') return;
            const d = D(sim, ui);
            const m = M(sim, ui);
            sim.log(`신군 추가 공격 ${m.hits}단`);
            sim.gainEnergy(ui, m.hits * d.c('e4LordHitEnergy', 0));
            const hits = m.hits;
            m.hits = d.c('lordBaseHits', 3);
            sim.setEntitySpeed('lord', d.c('lordBaseSpeed', 60));
            sim.onAttack(ui, { followup: true, src: 'lord', stanceHits: hits });   // 강인성: 단수만큼 15씩
            sim.hookAll('onSummonAction', ui, id);
        },
        status(sim, ui) { const e = sim.getEntity('lord'); return `신군 ${M(sim, ui).hits}단${e ? ` · 속도 ${e.spd}` : ''}`; },
    },

    // ---------- 영사 + 부원: 속도 90, 행동 횟수 3 (최대 5), 0이면 퇴장 ----------
    "영사": {
        init(sim, ui) { M(sim, ui).actions = 0; },
        battleStart(sim, ui) { if (D(sim, ui).useTech) summonFuyuan(sim, ui); },
        afterAction(sim, ui, key) {
            const d = D(sim, ui);
            if (key !== 'skill') return;
            // 모든 아군 HP 회복
            sim.defs.forEach((_, j) => sim.heal(j, lingshaHeal(sim, ui, 'skill'), ui));
            if (!sim.hasCountdown('fuyuan')) summonFuyuan(sim, ui);
            else {
                const m = M(sim, ui);
                m.actions = Math.min(d.c('fuyuanMaxActions', 5), m.actions + d.c('skillExistingFuyuanActions', 3));
                sim.getEntity('fuyuan').turns = m.actions;
                sim.advanceEntity('fuyuan', d.c('skillFuyuanAdvance', 20));
            }
        },
        afterUlt(sim, ui) {
            sim.defs.forEach((_, j) => sim.heal(j, lingshaHeal(sim, ui, 'ultimate'), ui));
            sim.advanceEntity('fuyuan', D(sim, ui).c('ultimateFuyuanAdvance', 100));
        },
        onCountdown(sim, ui, id, ent) {
            if (id !== 'fuyuan') return;
            const m = M(sim, ui);
            m.actions = ent.turns;
            sim.log(`부원 추가 공격 (남은 행동 ${m.actions}회)`);
            sim.defs.forEach((_, j) => sim.heal(j, lingshaHeal(sim, ui, 'talent'), ui));
            sim.onAttack(ui, { followup: true, src: 'fuyuan' });
            sim.hookAll('onSummonAction', ui, id);
        },
        status(sim, ui) { return sim.hasCountdown('fuyuan') ? `부원 남은 행동 ${M(sim, ui).actions}회` : '부원 없음'; },
    },
};

// ---------- 공용 도우미 ----------
function addCapped(sim, ui, field, n, max) {
    const m = M(sim, ui);
    m[field] = Math.min(max, (m[field] || 0) + (n || 0));
}

function addSyzygy(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    const max = d.c('syzygyMax', 4) + d.c('e6SyzygyMaxBonus', 0);
    m.syzygy = Math.min(max, m.syzygy + n);
    if (!m.trans && m.syzygy >= d.c('transmigrationThreshold', 2)) {
        m.trans = true;
        const extra = d.has('e6TransmigrationExtraSyzygy') ? d.c('e6TransmigrationExtraSyzygy', 2) : d.c('transmigrationExtraSyzygy', 1);
        m.syzygy = Math.min(max, m.syzygy + extra);
        sim.advance(ui, d.c('transmigrationSelfAdvance', 100));
    }
}

function drawTiles(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    // E2: 패 뽑기를 발동할 때마다 에너지 1
    if (n > 0 && d.has('e2DrawEnergy')) sim.gainEnergy(ui, d.c('e2DrawEnergy', 1));
    const max = d.c('tilesMax', 4);
    for (let k = 0; k < n; k++) {
        const suit = Math.floor(sim.rand() * 3);
        const total = m.tiles.reduce((a, b) => a + b, 0);
        if (total < max) { m.tiles[suit]++; continue; }
        // 가득 차 있으면 가장 적게 가진 다른 문양 1장을 새 패로 교체
        let victim = -1;
        m.tiles.forEach((c, i) => { if (i !== suit && c > 0 && (victim < 0 || c < m.tiles[victim])) victim = i; });
        if (victim >= 0) { m.tiles[victim]--; m.tiles[suit]++; }
    }
}

function discardTile(m, n) {
    for (let k = 0; k < n; k++) {
        let victim = -1;
        m.tiles.forEach((c, i) => { if (c > 0 && (victim < 0 || c < m.tiles[victim])) victim = i; });
        if (victim >= 0) m.tiles[victim]--;
    }
}

function addSpirit(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    const before = m.spirit;
    m.spirit = Math.min(d.c('fightingSpiritMax', 4), m.spirit + n);
    const gained = m.spirit - before;
    if (gained > 0) sim.gainEnergy(ui, gained * d.c('passive2FightingSpiritEnergy', 0));
}

function addMarCharge(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.charge = Math.min(d.c('chargeMax', 10), m.charge + n);
    if (!m.hunt && m.charge >= d.c('talentChargeThreshold', 7)) {
        m.hunt = true;
        sim.actNow(ui);
    }
}

function loseHP(sim, ui, pctOfCurrent) {
    const m = M(sim, ui);
    const loss = m.hp * pctOfCurrent / 100;
    m.hp = Math.max(1, m.hp - loss);
    addMydeiCharge(sim, ui, loss * D(sim, ui).c('talentChargePerHPLossPercent', 1));
}

function addMydeiCharge(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (U(sim, ui).bonusActive && m.bonusPending) return;   // 신을 죽여 신이 된 자 발동 중에는 충전 없음
    m.charge = Math.min(d.c('chargeMax', 200), m.charge + n);
    if (!m.feud && m.charge >= d.c('bloodFeudThreshold', 100)) enterFeud(sim, ui, true);
}

function enterFeud(sim, ui, pay) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.feud = true;
    if (pay) m.charge -= d.c('bloodFeudChargeCost', 100);
    sim.advance(ui, d.c('bloodFeudSelfAdvance', 100));
}

function checkMydeiBonus(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    const need = d.c('e6EnhancedSkill2ChargeRequired', d.c('bloodFeudBonusTurnThreshold', 150));
    if (m.feud && !m.bonusPending && m.charge >= need) {
        m.bonusPending = true;
        sim.addBonusTurn(ui);
    }
}


// ---------- 히메코·노바 도우미 ----------
// 개척 동행 캐릭터: 판결 = 개척자·단항·선데이 계열, 섬멸 = Mar.7th·웰트·히메코 계열(에버나이트 포함)
function companionProtocol(name) {
    if (/^(개척자|단항|선데이)/.test(name)) return 'verdict';
    if (/^(Mar\.7th|웰트|히메코$|에버나이트)/.test(name)) return 'decimation';
    return null;
}
function assistCap(d) { return d.has('e2SupportUseMax') ? d.c('e2SupportUseMax', 2) : 1; }
function freeAssistLimit(d) { return 2 + d.c('e1SpecialLimitBonus', 0); }
function coreMax(d) { return d.has('e6CorePowerMax') ? d.c('e6CorePowerMax', 6) : d.c('corePowerMax', 3); }

function himekoSkill(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    sim.defs.forEach((_, j) => { m.uses[j] = assistCap(d); });
    m.signal = d.c('skillSignalDuration', 3);
}

function gainActionEnergy(sim, ui, action) {
    const d = D(sim, ui);
    const en = d.energyTable[action];
    if (en) sim.gainEnergy(ui, en.pctOfMax ? d.maxEnergy * en.n / 100 : en.n, { fixed: en.pctOfMax });
}

// 행동 하나가 명중하는 적 수: 스킬 설명의 범위(전체/확산/단일)와 설정한 적 수로 계산
function hitsOf(sim, who, key) {
    const type = sim.defs[who].targetType(key);
    const n = sim.enemyCount;
    return type === 'aoe' ? n : type === 'blast' ? Math.min(3, n) : type === 'single' ? 1 : 0;
}

// 섬멸: 아군이 적을 1기 명중할 때마다 충전 1
function decimationHits(sim, ui, hits) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (m.protocol !== 'decimation' || !hits || m.inFreeAssist) return;
    m.decCharge += hits;
    const need = d.c('enhancedSupportSkill2ChargeThreshold', 9) - d.c('e1AnnihilationChargeReduction', 0);
    if (m.decCharge >= need) { m.decCharge = 0; triggerFreeAssist(sim, ui, '섬멸'); }
}

function triggerFreeAssist(sim, ui, why) {
    const m = M(sim, ui);
    if (m.freeLeft <= 0) return;
    m.freeLeft--;
    m.inFreeAssist = true;   // 이번 전투 지원 스킬은 충전을 얻지 않음
    sim.freeAssist(ui, why);
    m.inFreeAssist = false;
}


// ---------- 특수궁 도우미 ----------
function addDream(sim, ui, n) { const m = M(sim, ui); m.dream = Math.min(D(sim, ui).c('ultCost', 9), m.dream + (n || 0)); }

function addFervor(sim, ui, n) { const m = M(sim, ui); m.fervor = Math.min(D(sim, ui).c('ultResourceMax', 12), m.fervor + (n || 0)); }
function countBisoAttack(sim, ui) {
    const m = M(sim, ui);
    m.attacks++;
    if (m.attacks % D(sim, ui).c('talentFervorPerAllyAttacks', 2) === 0) addFervor(sim, ui, 1);
}
function bisoFollowup(sim, ui, fromTalent) {
    const d = D(sim, ui);
    sim.log(`비소 추가 공격${fromTalent ? '' : ' (전투 스킬)'}`);
    countBisoAttack(sim, ui);
    sim.hookAll('onFollowup', ui, 'biso');
    if (d.has('e4FollowupSpeedPercent')) sim.setSpeedMod(ui, 'biso-e4', { pct: d.c('e4FollowupSpeedPercent', 8), turns: d.c('e4SpeedDuration', 2) });
}

// extras.js 에서 파이논 행적 [불씨] 획득에 사용
export function phainonAddEmber(sim, ui, n) { addEmber(sim, ui, n); }
function addEmber(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    const cap = d.has('e6EmberOverflowUnlimited') ? 999 : d.c('ultCost', 12) + d.c('ultOverflowMax', 3);
    m.ember = Math.min(cap, m.ember + (n || 0));
}
// who 의 단일 아군 대상 스킬/필살기가 target 을 향하는지 (카드에서 고른 대상, 없으면 첫 아군)
function targetsUnit(sim, who, target) {
    const d = sim.defs[who];
    if (!d.singleAllySkill && !(d.mech && d.mech.needsTarget)) return false;
    return targetUnit(sim, who) === target;
}
function endKhaslana(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.khaslana = 0;
    sim.clearFixedSpeed(ui);
    sim.state.units.forEach((u, j) => { if (j !== ui) u.departed = false; });
    // 변신 종료: 모든 아군 속도 +15% 1턴, 초과분 기반 불씨 회복
    sim.defs.forEach((_, j) => sim.setSpeedMod(j, 'khaslana-end', { pct: d.c('transformEndTeamSpeedPercent', 15), turns: d.c('transformEndSpeedDuration', 1) }));
    addEmber(sim, ui, d.c('passive1TransformEndEmber', 3) + m.overflow);
    m.overflow = 0;
}

function newbudMax(sim, ui) { return D(sim, ui).c('ultCost', 34000); }
function addNewbud(sim, ui, n) {
    const m = M(sim, ui);
    m.newbud = Math.min(newbudMax(sim, ui) * m.capMult, m.newbud + (n || 0));
}
function summonNetherwing(sim, ui) {
    const d = D(sim, ui);
    sim.addCountdown(ui, 'netherwing', '죽음의 용', d.c('netherwingBaseSpeed', 165), { turns: d.c('netherwingDuration', 3), av: 0 });
    sim.log('죽음의 용 소환');
    // E2: 죽음의 용 소환 후 카스토리스 행동 게이지 100%
    if (d.has('e2SummonSelfAdvance')) sim.advance(ui, d.c('e2SummonSelfAdvance', 100));
}

function addMemory(sim, ui, n) { const m = M(sim, ui); m.memory = Math.min(D(sim, ui).c('ultOverflowMax', 27), m.memory + (n || 0)); }
function grantFuture(sim, ui) {
    const m = M(sim, ui);
    sim.defs.forEach((_, j) => { if (j !== ui) m.future[j] = true; });
    // 필드에 있는 동료의 기억 정령도 [미래]
    if (!m.memoFuture) m.memoFuture = {};
    (sim.state.entities || []).forEach(e => { if (e.owner !== ui && e.owner >= 0 && (e.kind === 'summon' || e.id === 'netherwing')) m.memoFuture[e.id] = true; });
}

// 키레네 [이 시를, 모든 생명에 바치리] 황금의 후예 전용 효과 중 행동 순서·자원에 영향 주는 것
const CYRENE_HEIRS = {
    '개척자·기억': '창세', '아글라이아': '낭만', '트리비': '통로', '마이데이': '분쟁', '카스토리스': '생사',
    '아낙사': '이성', '히아킨': '천공', '사이퍼': '계략', '파이논': '부세', '히실렌스': '바다',
    '케리드라': '율법', '에버나이트': '세월', '단항·등황': '대지',
};
function applyCyreneHeir(sim, ui, j) {
    const m = M(sim, ui);
    const name = sim.defs[j].name;
    sim.log(`데미우르고스: 이 시를 → ${name}`);
    if (!CYRENE_HEIRS[name]) return;
    m.heirs[name] = true;
    const tm = sim.state.units[j].m;
    switch (name) {
        case '아글라이아': m.pendingEnergy[j] = { n: D(sim, ui).c('memoSkill4EnergyRestore', 70), fixed: true }; tm.stacks = servantMaxStacks(sim.defs[j]); updateServantSpeed(sim, j); break;   // [「낭만」에 바치는 시] 에너지 70: 에충 영향 없음 (위키 Energy 문서)
        case '히실렌스': m.pendingEnergy[j] = { n: D(sim, ui).c('memoSkill12EnergyRestore', 60), fixed: true }; break;   // [「바다」에 바치는 시] 에너지 60: 에충 영향 없음 (위키 Energy 문서)
        case '히아킨': {
            // [「천공」에 바치는 시] 에너지: 기억 정령 스킬 Lv.6 = 24, 키레네 E3(기억 정령 스킬 Lv.7) = 26.4 / 에충 영향 없음 (위키 Energy 문서)
            const cd = D(sim, ui);
            const n = cd.has('e3MemoSkill9TargetEnergyRestore') ? cd.c('e3MemoSkill9TargetEnergyRestore', 26.4) : cd.c('memoSkill9TargetEnergyRestore', 24);
            sim.gainEnergy(j, n, { fixed: true });
            break;
        }
        case '아낙사': sim.changeSP(j, 1); sim.actNow(j); break;
        case '파이논': if (sim.defs[j].mech) addEmber(sim, j, 6); break;
        case '카스토리스': tm.capMult = 2; break;
        case '마이데이':
            if (tm.feud) { sim.log('마이데이: 신을 죽여 신이 된 자 (충전 소모 없음)'); U(sim, j).counts.skill++; U(sim, j).counts.enhanced++; }
            else sim.actNow(j);
            break;
        default: break;
    }
}

function addForce(sim, ui, n) { const m = M(sim, ui); m.force = Math.min(D(sim, ui).c('forceMax', 18), m.force + (n || 0)); }

// 히든 스코어 최대치: 기본 300, 환락만상 승격 중 360 (아하 E2 999)
function addScore(sim, ui, n) {
    const m = M(sim, ui);
    const before = m.score;
    m.score = Math.min(Math.max(D(sim, ui).c('hiddenScoreMax', 300), ascVal(sim, '은랑 LV.999', 'scoreMax')), m.score + (n || 0));
    swE2(sim, ui, m.score - before);
}
// E2: 무적 플레이어 상태에서 히든 스코어가 120 늘 때마다 (진입 시 보유량 포함) 보너스 턴 1 + 강화 일반 공격 횟수 1
function swE2(sim, ui, gained) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (!m.invincible || !d.has('e2StateThresholdBonusTurn') || gained <= 0) return;
    const step = d.c('e2StateHiddenScoreThreshold', 120);
    m.e2acc = (m.e2acc || 0) + gained;
    while (m.e2acc >= step) {
        m.e2acc -= step;
        sim.addBonusTurn(ui, 'sw999-e2');
        m.charges += d.c('e2StateThresholdRestoreBasicCharges', 1);
        sim.log('은랑 LV.999 E2: 보너스 턴 · 강화 일반 공격 +1');
    }
}
// 최상급 보급상자: 보상은 시드 고정 랜덤 (없음 / SP 2 / 웃음 포인트 3)
function openChest(sim, ui, guaranteed) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (!guaranteed) {
        if (sim.rand() * 100 >= m.chestChance) return;
        m.chestChance *= d.c('chestProcSuccessMultiplier', 0.2);
    }
    const r = Math.floor(sim.rand() * 3);
    if (r === 1) { sim.log('보급상자: SP +2'); sim.changeSP(ui, d.c('chestRewardSP', 2)); }
    else if (r === 2) { sim.log('보급상자: 웃음 포인트 +3'); sim.addPunchline(d.c('chestRewardPunchline', 3), ui); }
    else sim.log('보급상자: 초초초대검');
}


// ---------- 소환체 도우미 ----------
function summonMem(sim, ui) {
    if (sim.hasCountdown('mem')) return false;
    const d = D(sim, ui);
    const m = M(sim, ui);
    sim.addSummon(ui, 'mem', '미미', d.c('memBaseSpeed', 130));
    addMemCharge(sim, ui, d.c('memoTalent2SummonCharge', 50) + (m.firstSummon ? d.c('passive1FirstSummonCharge', 0) : 0));
    m.firstSummon = false;
    return true;
}
function addMemCharge(sim, ui, n) {
    const m = M(sim, ui);
    if (!sim.hasCountdown('mem')) return;
    const before = m.charge;
    m.charge = Math.min(100, m.charge + (n || 0));
    // 충전 100%: 미미 즉시 행동 (다음 행동은 기억 정령 스킬 2)
    if (before < 100 && m.charge >= 100) sim.advanceEntity('mem', 100);
}

function tbmE4(sim, ui, who) {
    const d = D(sim, ui);
    const od = sim.defs[who];
    if (!d.has('e4ZeroEnergyAllySkillMemCharge') || !(od.maxEnergy <= 0 || od.uniqueResource)) return;
    addMemCharge(sim, ui, d.c('e4ZeroEnergyAllySkillMemCharge', 3));
}

function servantMaxStacks(d) { return d.c('memoTalentSpeedMaxStacks', 6) + d.c('e4SpeedMaxStacksBonus', 0); }
function summonServant(sim, ui) {
    const d = D(sim, ui);
    sim.addSummon(ui, 'servant', '의상공', 1, { immediate: true });   // 소환 시 행동 게이지 100% (즉시 행동)
    updateServantSpeed(sim, ui);
}
function updateServantSpeed(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    // 지고의 자태: 의상공 속도 스택마다 아글라이아 속도 +15%
    if (m.supreme) sim.setSpeedMod(ui, 'supreme', { pct: m.stacks * d.c('supremeStanceSpeedPerStack', 15) });
    const spd = U(sim, ui).spd * d.c('servantSpeedPercent', 35) / 100 + m.stacks * d.c('memoTalentSpeedPerStack', 55);
    sim.setEntitySpeed('servant', spd);
}

function addMemoria(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    // E2: [기억 물질]을 얻을 때마다 2 추가
    if (n > 0) n += d.c('e2MemoriaGainBonus', 0);
    m.memoria += (n || 0);
    // 16 이상: 긴 밤 즉시 행동 (이슬처럼 사라지는 미몽 후 다시 발동 가능)
    if (m.rearm && m.memoria >= d.c('memoriaThreshold', 16) && sim.hasCountdown('longnight')) {
        m.rearm = false;
        sim.advanceEntity('longnight', 100);
    }
}
function summonLongNight(sim, ui) {
    if (sim.hasCountdown('longnight')) return;
    sim.addSummon(ui, 'longnight', '긴 밤', D(sim, ui).c('longNightBaseSpeed', 160), { immediate: true });
    addMemoria(sim, ui, 0);
}
// 행적 [불꽃을 깨우고 빛을 재우리]: 에버나이트 또는 아군 기억 정령(긴 밤 포함)이 스킬을 쓰면 에너지 5, 기억 물질 1
function evernightP2(sim, ui) {
    const d = D(sim, ui);
    sim.gainEnergy(ui, d.c('passive2SkillEnergy', 5));
    addMemoria(sim, ui, d.c('passive2SkillMemoria', 1));
}

function summonIka(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (m.ika) return;
    m.ika = true;
    sim.log('이카 소환');
    sim.gainEnergy(ui, d.c('memoTalent2SummonEnergy', 15) + (m.first ? d.c('memoTalent2FirstSummonExtraEnergy', 30) : 0));
    m.first = false;
}
function ikaBonusTurn(sim, ui) {
    const d = D(sim, ui);
    sim.log(`이카 보너스 턴: ${d.actionName('memoSkill')}`);
    gainActionEnergy(sim, ui, 'memoSkill');
    sim.onAttack(ui);
    sim.hookAll('onSummonAction', ui, 'ika');
}

function addHeat(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (n > 0 && m.beat > 0 && d.has('passive2BeatEnergy')) {
        const id = `${sim.state.current}:${sim.state.current !== null && sim.state.current >= 0 ? U(sim, sim.state.current).counts.turns : -1}:${sim.state.t.toFixed(3)}`;
        if (m.beatTurn !== id) { m.beatTurn = id; m.beat--; sim.gainEnergy(ui, d.c('passive2BeatEnergy', 3), { fixed: true }); }
    }
    m.heat = Math.min(d.c('stageHeatMax', 50) + d.c('e2StageHeatMaxBonus', 0), m.heat + (n || 0));
    checkSession(sim, ui);
}
function checkSession(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    if (m.members === 0 || m.fever) return;
    if (m.heat >= d.c('sessionThirdMemberThreshold', 12)) m.members = 3;
    else if (m.heat >= d.c('sessionSecondMemberThreshold', 6)) m.members = Math.max(m.members, 2);
    if (m.members >= 3) {
        // Fever: 로빈 턴 정지, 세션(로빈 속도 180%)과 카운트다운(140)이 행동 서열에 등장
        m.fever = true;
        m.heat = Math.min(d.c('stageHeatMax', 50) + d.c('e2StageHeatMaxBonus', 0), m.heat + d.c('e4FeverEntryHeat', 0));
        const u = U(sim, ui);
        u.departed = true;   // 로빈 행동 게이지 정지 (진행 중이던 턴은 그대로 끝남)
        sim.addSummon(ui, 'session', '맑은하늘 세션', sessionSpeed(sim, ui));
        sim.addCountdown(ui, 'fever-countdown', 'Fever 카운트다운', d.c('feverCountdownSpeed', 140), { turns: 9999 });
        sim.log('Fever 진입');
        // E6: 이번 전투에서 처음 Fever에 들어가면 에너지 140 (고정)
        if (d.has('e6FeverEnergy') && !m.e6First) { m.e6First = true; sim.gainEnergy(ui, d.c('e6FeverEnergy', 140), { fixed: true }); }
    }
}

// 세션 속도 = 로빈 속도 180% (E4: Fever 진입 시 20% + 무대 열기×0.5% 추가, 진입 시점 기준)
function sessionSpeed(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    let spd = U(sim, ui).spd * d.c('sessionSpeedPercent', 180) / 100;
    if (m.fever && d.eidolon >= 4) {
        if (m.e4Bonus === undefined) m.e4Bonus = 20 + m.heat * 0.5;
        spd *= 1 + m.e4Bonus / 100;
    }
    return spd;
}

function setComrade(sim, ui) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    m.comrade = sim.targetOf(ui);
    if (m.comrade < 0) return;
    if (!sim.hasCountdown('dragon')) sim.addSummon(ui, 'dragon', '용령', d.c('dragonBaseSpeed', 165), { master: m.comrade });
    else sim.getEntity('dragon').master = m.comrade;
}

function addLordHits(sim, ui, n) {
    const d = D(sim, ui);
    const m = M(sim, ui);
    const before = m.hits;
    m.hits = Math.min(10, m.hits + (n || 0));
    sim.setEntitySpeed('lord', d.c('lordBaseSpeed', 60) + (m.hits - d.c('lordBaseHits', 3)) * d.c('lordSpeedPerHit', 10));
}

// 영사 회복량 = 공격력 x% + 고정값 (돌파 E0 / E3 / E5 기준)
const LINGSHA_HEAL = {
    skill:    { pct: [14, 14, 14.8], flat: [420, 420, 467] },     // 전투 스킬: E5에서 강화
    ultimate: { pct: [12, 12.8, 12.8], flat: [360, 401, 401] },   // 필살기: E3에서 강화
    talent:   { pct: [12, 12.8, 12.8], flat: [360, 401, 401] },   // 부원: E3에서 강화
};
function lingshaHeal(sim, ui, kind) {
    const d = D(sim, ui);
    const i = d.eidolon >= 5 ? 2 : d.eidolon >= 3 ? 1 : 0;
    const t = LINGSHA_HEAL[kind];
    return d.atk * t.pct[i] / 100 + t.flat[i];
}

function summonFuyuan(sim, ui) {
    const d = D(sim, ui);
    M(sim, ui).actions = d.c('fuyuanInitialActions', 3);
    sim.addSummon(ui, 'fuyuan', '부원', d.c('fuyuanBaseSpeed', 90), { turns: M(sim, ui).actions });
}
