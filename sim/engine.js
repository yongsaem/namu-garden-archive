// ==========================================
// ★ 5번 탭 행동 시뮬레이터 엔진 (화면과 분리된 순수 계산)
// - 행동 값(AV) = 10000 / 속도
// - 보스는 행동하지 않는 기준, 300 AV까지 진행
// - 캐릭터별 강화 상태/자원은 sim/mechanics.js 에서 처리
// ==========================================
import { splitEntry, pickValue, eidolonTier, parseCharacterCombat, decodeCharacterKey } from './keys.js?v=20261221c';
import { GENERIC, UNIVERSAL, TALENT_DEBUFF } from './generic.js?v=20261221c';
import { BASE_AGGRO } from './aggro.js?v=20261221c';
import { TOUGHNESS } from './toughness.js?v=20261221c';
import { buildGear } from './gear.js?v=20261221c';
import { MECHANICS } from './mechanics.js?v=20261221c';
import { EXTRAS } from './extras.js?v=20261221c';

export const AV_LIMIT = 300;
// 진행 라운드: 0라운드만 = 300 AV / 2라운드까지 = 0라 300 + 1라 100 + 2라 100 = 500 AV
export const ROUND_LIMITS = { 0: [300], 2: [300, 400, 500] };
export const START_SP = 3;
export const BASE_SP_MAX = 5;
export const START_ENERGY_RATIO = 0.5;

// 에너지 대신 고유 자원으로 필살기를 쓰는 캐릭터: 전투 시작 50% 에너지를 적용하지 않고, 3단계에서 전용 구현
export const UNIQUE_RESOURCE_CHARACTERS = ['아케론', '비소', '파이논', '키레네', '카스토리스', '에이언즈★아하', '은랑 LV.999'];

// 메커니즘이 없는 캐릭터에게 수동으로 고를 수 있게 남겨 두는 강화 행동
const TURN_ACTION_RE = /^(enhancedBasic\d*|enhancedSkill\d*)$/;

// energy 배열 → { 행동: { n, pctOfMax, missing } }
//  "skill:60%" = 에너지 최대치의 60% 고정 회복, "00" = 아직 미입력(0으로 처리)
//  "e3Skill:62%" = 3돌 이상이면 skill 값을 이것으로 교체
export function parseEnergyTable(energy, eidolon) {
    const table = {};
    const overrides = [];
    for (const entry of energy || []) {
        const { key, value } = splitEntry(entry);
        const em = key.match(/^e([1-6])(.+)$/);
        const parsed = parseEnergyValue(value);
        if (em) { overrides.push({ need: +em[1], action: em[2][0].toLowerCase() + em[2].slice(1), ...parsed }); continue; }
        table[key] = parsed;
    }
    overrides.filter(o => eidolon >= o.need).forEach(o => { table[o.action] = { n: o.n, pctOfMax: o.pctOfMax, missing: o.missing }; });
    return table;
}

function parseEnergyValue(value) {
    const s = String(value).trim();
    if (s === '00') return { n: 0, pctOfMax: false, missing: true };
    const pct = s.endsWith('%');
    const n = parseFloat(s);
    return { n: Number.isFinite(n) ? n : 0, pctOfMax: pct, missing: false };
}

// combat 배열에서 키 하나의 값을 꺼내는 도우미 (성혼 단계 적용)
//  c('skillHellscapeDuration') → 3, 없으면 fallback
function makeCombatReader(combat, eidolon) {
    const map = {};
    for (const entry of combat || []) {
        const { key, value } = splitEntry(entry);
        map[key] = value;
    }
    const tier = eidolonTier(eidolon);
    const c = (key, fallback = null) => {
        if (!(key in map)) return fallback;
        // e1~e6 키는 해당 성혼 이상일 때만
        const d = decodeCharacterKey(key);
        if (d.gate === 'eidolon' && eidolon < d.need) return fallback;
        const v = pickValue(map[key], tier);
        return v.n === null ? fallback : v.n;
    };
    const raw = key => map[key];
    const has = key => key in map && !(decodeCharacterKey(key).gate === 'eidolon' && eidolon < decodeCharacterKey(key).need);
    return { c, raw, has };
}

// 피격 확률 가중치: 캐릭터별 기본 도발 수치(nanoka base_aggro), 표에 없는 캐릭터는 운명의 길 기본값
const AGGRO = { '보존': 150, '파멸': 125, '화합': 100, '공허': 100, '풍요': 100, '수렵': 75, '지식': 75, '기억': 100, '환락': 100 };
function aggroOf(d) { return BASE_AGGRO[d.name] || AGGRO[d.path] || 100; }

// 1~4번 탭 하나 → 시뮬레이터 유닛 정의
// gearData: { lightCone, superimpose, relics: [{ data, pc4 }] } — 광추·유물 DB 항목 (index.html에서 찾아서 넘김)
export function buildUnit(slot, charData, tab, gearData = null) {
    const cfg = tab.simConfig || {};
    const eidolon = parseInt(String(cfg.eidolon || 'E0').replace('E', ''), 10) || 0;
    const useTech = cfg.useTech !== false;
    // 1~4번 탭에서 계산한 스탯: all(스탯 전체)이 있으면 그 값을 우선 사용
    const s0 = tab.summaryStats || {};
    const all = s0.all || {};
    const pickStat = (name, fallback) => (typeof all[name] === 'number' ? all[name] : fallback);
    const stats = {
        ...s0,
        townSpd: pickStat('속도', s0.townSpd),
        err: pickStat('에너지 회복효율', s0.err),
        hp: pickStat('체력', s0.hp),
        atk: pickStat('공격력', s0.atk),
        elation: pickStat('환락도', s0.elation),
        be: pickStat('격파 특수효과', s0.be),
        cr: pickStat('치명타 확률', s0.cr),
    };
    const maxEnergy = charData.baseStats?.maxEnergy ?? stats.maxEnergy ?? 120;
    const energyTable = parseEnergyTable(charData.energy, eidolon);
    const actions = Object.keys(energyTable);

    const { effects, unhandled } = parseCharacterCombat(charData.combat, actions, { eidolon, useTech });

    // 행동별 SP: 기본값 → 성혼 키가 있으면 덮어쓰기
    const spTable = { basic: 1, skill: -1, ultimate: 0 };
    effects.filter(e => e.op === 'actionSP' && e.gate === 'base').forEach(e => { spTable[e.action] = e.n; });
    effects.filter(e => e.op === 'actionSP' && e.gate === 'eidolon').sort((a, b) => a.need - b.need).forEach(e => { spTable[e.action] = e.n; });

    // 고유 메커니즘(mechanics.js) → 없으면 가벼운 개별 규칙(generic.js)
    const mech = MECHANICS[charData.name] || GENERIC[charData.name] || null;
    // 강화 행동을 규칙이 자동으로 바꿔 주는 캐릭터(고유 메커니즘, 또는 resolve가 있는 개별 규칙: 스파키)는 수동 버튼 없음
    const manualActions = (MECHANICS[charData.name] || (mech && mech.resolve)) ? [] : actions.filter(a => TURN_ACTION_RE.test(a));

    // 바운스 전투 스킬: 에너지 표의 값은 '피해 1회당' → 5회(+성혼 추가 횟수)를 곱한다
    const reader0 = makeCombatReader(charData.combat, eidolon);
    if (reader0.has('skillEnergyPerHit') && energyTable.skill && !energyTable.skill.pctOfMax) {
        const hits = 5 + reader0.c('e1SkillExtraHits', 0) + reader0.c('e6SkillExtraHits', 0);
        energyTable.skill = { ...energyTable.skill, n: energyTable.skill.n * hits };
    }
    // combat 키 목록 (출처 접두어를 뗀 이름으로 찾기 위함)
    const combatKeys = (charData.combat || []).map(e => {
        const { key } = splitEntry(e);
        const dk = decodeCharacterKey(key);
        let body = dk.body;
        const t = body.match(/^talent([A-Z].*)$/);
        if (dk.gate === 'base' && t) body = t[1][0].toLowerCase() + t[1].slice(1);
        return { key, body, gate: dk.gate, need: dk.need };
    }).filter(k => !(k.gate === 'eidolon' && eidolon < k.need) && !(k.gate === 'technique' && !useTech));

    const skills = charData.skills || {};
    const actionName = a => skills[a]?.name || ({ basic: '기본 공격', skill: '전투 스킬', ultimate: '필살기' }[a] || a);
    // 스킬 설명으로 공격 범위 추정: 전체 / 확산(인접) / 단일 / 공격 아님
    const targetType = a => {
        const desc = skills[a]?.desc || '';
        if (!/피해를[^.]{0,20}(가한|가하|준다|주고|주며|준|입히|입힌)/.test(desc)) return 'none';
        if (/모든 적/.test(desc)) return 'aoe';
        if (/인접한 목표/.test(desc)) return 'blast';
        return 'single';
    };

    const reader = makeCombatReader(charData.combat, eidolon);
    // 스킬 설명으로 적에게 디버프를 거는지 추정 (아케론 [꿈 조각]용)
    const DEBUFF_RE = /(빠트|빠지게|감소시킨|감소시키|감소한다|약점을 부여|받는 피해(가|를)[^.]*증가|연소|감전|열상|풍화|동결|속박|얽힘|도발|혼란|디버프)/;
    const appliesDebuff = a => {
        const desc = skills[a]?.desc || '';
        // 결계·경계·'~ 상태 동안' 효과는 디버프가 아님 (직접 '빠트린다'고 쓴 문장은 제외), 자신이 받는 피해 감소도 제외
        const zone = /결계|경계/.test(desc);
        return desc.split(/\.(?!\d)|。/).some(sen => {   // 소수점(46.8)은 문장 끝이 아님
            if (!/적/.test(sen) || /아군/.test(sen) || !DEBUFF_RE.test(sen)) return false;
            const explicit = /빠트|빠지게/.test(sen);
            if (!explicit && (zone || /상태에서는|상태 동안|해당 상태|약점 격파 상태/.test(sen))) return false;
            if (!explicit && /받는 피해가[^.]*감소/.test(sen)) return false;
            return true;
        });
    };
    const singleAllySkill = /singleAlly/.test(String(reader.raw('skillTarget') || '')) || /singleAlly/.test(String(reader.raw('ultimateTarget') || ''));
    return {
        slot,
        appliesDebuff,
        singleAllySkill,
        elationOrder: reader.c('elationOrder', 500 + slot),
        name: charData.name,
        path: charData.path,
        element: charData.element,
        eidolon,
        useTech,
        baseSpd: charData.baseStats?.spd || 100,
        townSpd: stats.townSpd || charData.baseStats?.spd || 100,
        maxHp: stats.hp || charData.baseStats?.hp || 1000,
        atk: stats.atk || charData.baseStats?.atk || 500,
        isElation: charData.path === '환락',
        err: stats.err || 100,
        maxEnergy,
        uniqueResource: UNIQUE_RESOURCE_CHARACTERS.includes(charData.name),
        energyTable,
        spTable,
        target: Number.isInteger(cfg.target) ? cfg.target : null,   // 단일 아군 대상(슬롯 번호)
        ultPref: cfg.ultPref || 'auto',   // 필살기 선택 (아젠티)
        manualActions: manualActions.map(a => ({ key: a, label: actionName(a) })),
        actionName,
        targetType,
        effects: effects.filter(e => e.op !== 'actionSP'),
        unhandled,
        mech,
        combatKeys,
        // 광추 효과는 캐릭터와 운명의 길이 같을 때만 (게임 규칙). 유물은 그대로
        gear: gearData ? buildGear(gearData.lightCone && gearData.lightCone.path && gearData.lightCone.path !== charData.path ? { ...gearData, lightCone: null } : gearData) : [],
        gearNames: gearData ? [gearData.lightCone && gearData.lightCone.name, ...(gearData.relics || []).map(r => r.data && r.data.name)].filter(Boolean) : [],
        elation: stats.elation || 0,
        breakEffect: stats.be || 0,
        critRate: Number.isFinite(stats.cr) && stats.cr > 0 ? stats.cr : null,   // 1~4번 탭에서 계산한 치명타 확률(%)
        stats: all,   // 1~4번 탭의 계산 스탯 전체 (효과 명중, 치명타 피해 등 — 필요한 규칙에서 꺼내 씀)
        descOf: a => skills[a]?.desc || '',
        ...makeCombatReader(charData.combat, eidolon),
    };
}

const clone = o => JSON.parse(JSON.stringify(o));

// 시드 고정 난수 (되돌리기 시 같은 결과가 나오도록 상태에 시드를 저장)
function nextRand(state) {
    let t = (state.seed = (state.seed + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export class ActionSim {
    constructor(unitDefs, opts = {}) {
        this.defs = unitDefs;            // buildUnit 결과 (슬롯 순서, 빈 슬롯은 제외)
        this.enemyCount = opts.enemyCount || 1;
        this.roundEnds = ROUND_LIMITS[opts.rounds] || ROUND_LIMITS[0];   // 각 라운드가 끝나는 AV
        this.avLimit = this.roundEnds[this.roundEnds.length - 1];
        // 보스 행동 (0 = 행동하지 않음): 속도, 공격 방식('single' 단일 / 'aoe' 전체)
        this.bossSpd = Math.max(0, Number(opts.bossSpd) || 0);
        this.bossAttack = opts.bossAttack === 'aoe' ? 'aoe' : 'single';
        // 적의 기본 약점 속성 (설정에서 고름) — 브로냐 E4(바람 약점), 아낙사 [질적 공개] 등이 확인
        this.baseWeak = new Set(Array.isArray(opts.weakness) ? opts.weakness : []);
        // 전투를 시작한(필드에서 적을 공격한) 캐릭터 → 달리아 [춤 파트너], 아낙사 비술 약점 속성, 전투 시작 강인성 감소
        //  자리를 직접 주지 않으면 자동: 비술을 체크한 캐릭터 중 공격형 비술(적을 공격하며 전투에 들어감)을 가진 첫 번째 자리,
        //  없으면 첫 번째 자리가 일반 공격으로 시작
        const initIdx = Number.isInteger(opts.initiatorSlot) ? unitDefs.findIndex(d => d.slot === opts.initiatorSlot) : -1;
        const autoIdx = unitDefs.findIndex(d => d.useTech && (TOUGHNESS[d.name]?._technique || d.has('techniqueBattleStartToughness')));
        this.initiator = initIdx >= 0 ? initIdx : autoIdx >= 0 ? autoIdx : 0;
        // 약점 격파: 적 강인성(0 = 격파 계산 안 함, nanoka 몬스터 '인성' 단위)과 강인성 회복 기준 속도
        //  적은 행동하지 않지만, 격파되면 이 속도의 보스가 턴을 맞을 즈음(격파 지연 포함) 강인성이 회복된다
        this.toughMax = Math.max(0, Number(opts.toughness) || 0);
        this.recoverSpd = Math.max(1, Number(opts.recoverSpd) || 350);
        // 전투 지원 스킬을 주는 캐릭터(히메코·노바)가 파티에 있으면 그 인덱스
        this.assistOwner = unitDefs.findIndex(d => d.mech && d.mech.assistOwner);
        this.history = [];
        this.reset();
    }

    // ---- 메커니즘 호출 도우미 ----
    hook(ui, name, ...args) {
        if (ui === null || ui === undefined || ui < 0 || !this.defs[ui]) return undefined;
        const d = this.defs[ui];
        const m = d.mech;
        let r;
        if (m && typeof m[name] === 'function') r = m[name](this, ui, ...args);
        // 모든 캐릭터 공통 규칙 (행적 추가 에너지, 턴 시작 에너지 등)
        const g = UNIVERSAL[name];
        if (typeof g === 'function') { const r2 = g(this, ui, ...args); if (r === undefined) r = r2; }
        // 성혼·행적 보강 (extras.js)
        const x = EXTRAS[d.name] && EXTRAS[d.name][name];
        if (typeof x === 'function') { const r4 = x(this, ui, ...args); if (r === undefined) r = r4; }
        // 광추·유물 효과
        for (const h of d.gear || []) if (typeof h[name] === 'function') { const r3 = h[name](this, ui, ...args); if (r === undefined) r = r3; }
        return r;
    }
    hookAll(name, ...args) {
        this.defs.forEach((_, i) => this.hook(i, name, ...args));
    }
    unitIndexBySlot(slot) { return this.defs.findIndex(d => d.slot === slot); }

    reset() {
        let spMaxBonus = this.defs.flatMap(d => d.effects.filter(e => e.op === 'spMax')).reduce((s, e) => s + e.n, 0);
        // 광추·유물이 올리는 최대치 (눈부신 파키의 세상)
        this.defs.forEach((d, i) => (d.gear || []).forEach(h => { if (typeof h.spMaxBonus === 'function') spMaxBonus += h.spMaxBonus(this, i) || 0; }));
        this.state = {
            t: 0,                         // 지난 행동 값
            sp: START_SP,
            spMax: BASE_SP_MAX + spMaxBonus,
            current: null,                // 지금 턴인 유닛 인덱스
            ended: false,
            seed: 20260101,
            bonus: [],                    // 추가 턴 대기열 (유닛 인덱스)
            implants: {},                 // 아군이 부여한 약점: { 속성: 남은 적 턴 수 }
            enemies: [],                  // 적마다 { tough: 남은 강인성, broken: 격파 상태, next: 보이지 않는 다음 턴 시각 }
            entities: [],                 // 카운트다운 등 고정 속도 개체
            ultMode: null,                // 조종/선택 모드 (히메코·노바 「별의 인도자」, 비소 6연격, 데미우르고스 보너스 턴) { ui, ... }
            ultModeQueue: [],             // 조종 모드가 겹치면 대기
            punchline: 0,                 // 웃음 포인트 (환락)
            log: [],
            autoDone: [],                 // 마지막 조작 이후 저절로 지나간 소환체·아하 턴 (행동 순서 맨 위에 '완료'로 표시)
            units: this.defs.map(d => ({
                slot: d.slot,
                name: d.name,
                spd: d.townSpd,
                energy: d.uniqueResource ? 0 : d.maxEnergy * START_ENERGY_RATIO,
                av: 10000 / d.townSpd,
                inTurn: false,
                pendingAdvance: 0,
                bonusActive: false,
                bonusSrc: '',
                savedAv: null,
                mods: {},                 // 속도 변화 { id: { pct, flat, turns } }
                errMods: {},              // 에너지 회복효율 변화 { id: { pct, turns } }
                gearState: {},            // 광추·유물 효과 상태
                hp: d.maxHp,
                departed: false,          // 퇴장 상태 (파이논 변신 중 다른 아군)
                banger: 0,                // [훌륭한 솜씨에는 보상을] 남은 턴
                bangerPts: 0,             // [훌륭한 솜씨에는 보상을] 보유 포인트 (에바네시아 에너지 변환·행적 전환용)
                m: {},                    // 캐릭터 전용 상태
                lastAction: null,
                counts: { basic: 0, skill: 0, enhanced: 0, ultimate: 0, turns: 0, assist: 0, freeAssist: 0, elation: 0, rounds: [0, 0, 0] },
                spUsed: 0,
                spGained: 0,
            })),
        };
        this.history = [];
        this.defs.forEach((_, i) => this.hook(i, 'init'));
        this.applyBattleStart();
        this.startElation();
        this.advanceToNext();
    }

    rand() { return nextRand(this.state); }
    log(text) { this.state.log.push({ t: +this.state.t.toFixed(1), text }); }

    // ---- 자원 ----
    gainEnergy(ui, amount, { fixed = false } = {}) {
        const u = this.state.units[ui];
        const d = this.defs[ui];
        if (d.maxEnergy <= 0 || d.uniqueResource || !amount) return;
        const errBonus = Object.values(u.errMods || {}).reduce((a, m) => a + (m.pct || 0), 0);
        const add = fixed ? amount : amount * ((d.err + errBonus) / 100);
        const before = u.energy;
        // 초과 에너지 저장 (세이버·천야·블레이드 행적, 에바네시아+아하 E2, 로빈·서머레토 E6 Fever 필살기 2회 저장)
        //  필살기는 비용만큼만 빼므로, 남은 초과분이 '필살기 후 에너지 초기화 → 상응하는 에너지 회복'과 같아진다
        const cap = d.maxEnergy + Math.max(0, this.hook(ui, 'energyOverflow') || 0);
        u.energy = Math.min(Math.max(cap, before), u.energy + add);
        if (u.energy > before) this.hookAll('onEnergyGain', ui, u.energy - before);
    }
    // 필살기 활성화(키레네 첫 필살기 등): 에너지를 '필살기 저장 횟수 × 최대치'까지 채운다.
    //  - 로빈·서머레토 E6 Fever 중엔 2회분(280)까지 차서 바로 2스택
    //  - 기존에 더 많이 쌓여 있으면(초과 저장분) 깎지 않는다
    activateUltimate(ui) {
        const u = this.state.units[ui];
        const d = this.defs[ui];
        if (d.uniqueResource) { this.hook(ui, 'activateUltimate'); return; }   // 고유 자원은 각 캐릭터가 필살기 조건치까지 채움
        if (d.maxEnergy <= 0) return;
        const store = Math.max(1, this.hook(ui, 'ultStoreCount') || 1);
        const before = u.energy;
        u.energy = Math.max(before, d.maxEnergy * store);
        if (u.energy > before) this.hookAll('onEnergyGain', ui, u.energy - before);
    }
    setEnergyFloor(ui, pct) {
        const u = this.state.units[ui];
        const d = this.defs[ui];
        if (d.uniqueResource) return;
        u.energy = Math.max(u.energy, d.maxEnergy * pct / 100);
    }

    changeSP(ui, delta) {
        const s = this.state;
        if (!delta) return 0;
        const before = s.sp;
        s.sp = Math.max(0, Math.min(s.spMax, s.sp + delta));
        const real = s.sp - before;
        if (ui !== null && ui !== undefined) {
            if (real < 0) s.units[ui].spUsed += -real;
            if (real > 0) s.units[ui].spGained += real;
        }
        if (real) this.hookAll('onSPChange', real, ui);
        return real;
    }

    // ---- 행동 게이지 / 속도 ----
    // 자신의 턴 도중에 받은 행동 게이지 증가는 턴이 끝난 뒤 적용 (예: 경류 전백 진입 → 바로 다시 행동)
    advance(ui, pct) {
        const u = this.state.units[ui];
        if (!pct) return;
        if (u.inTurn) { u.pendingAdvance = (u.pendingAdvance || 0) + pct; return; }
        u.av = Math.max(0, u.av - (10000 / u.spd) * (pct / 100));
    }
    // 즉시 행동 = 행동 게이지 100% 증가
    actNow(ui) { this.advance(ui, 100); }

    // 전투 중 속도 = 마을 속도 + 기본 속도 × (% 합) + 고정 수치 합
    recomputeSpeed(ui) {
        const u = this.state.units[ui];
        const d = this.defs[ui];
        if (u.fixedSpd) return;
        let pct = 0, flat = 0;
        Object.values(u.mods).forEach(m => { pct += m.pct || 0; flat += m.flat || 0; });
        const spd = Math.max(1, d.townSpd + d.baseSpd * pct / 100 + flat);
        if (Math.abs(spd - u.spd) > 1e-9) {
            if (!u.inTurn) u.av = u.av * u.spd / spd;
            u.spd = spd;
            if (d.isElation) this.updateAhaSpeed();
            this.hookAll('onSpeedChange', ui);
        }
    }
    // 고정 속도 (파이논 카오스라나 보너스 턴 등): 속도 버프 무시
    setFixedSpeed(ui, spd) {
        const u = this.state.units[ui];
        if (!u.inTurn) u.av = u.av * u.spd / spd;
        u.spd = spd;
        u.fixedSpd = spd;
    }
    clearFixedSpeed(ui) {
        const u = this.state.units[ui];
        if (!u.fixedSpd) return;
        u.fixedSpd = null;
        u.spd = -1;   // 강제로 다시 계산
        const keepAv = u.av;
        this.recomputeSpeed(ui);
        u.av = keepAv;
    }
    setSpeedMod(ui, id, { pct = 0, flat = 0, turns = null } = {}) {
        const u = this.state.units[ui];
        u.mods[id] = { pct, flat, turns, fresh: turns !== null && u.inTurn && this.state.current === ui };
        this.recomputeSpeed(ui);
    }
    // 에너지 회복효율 증가 (광추 중첩 버프, 개척자·화합 E2 등)
    setErrMod(ui, id, { pct = 0, turns = null } = {}) {
        const u = this.state.units[ui];
        u.errMods[id] = { pct, turns, fresh: turns !== null && u.inTurn && this.state.current === ui };
    }
    clearErrMod(ui, id) { delete this.state.units[ui].errMods[id]; }
    clearSpeedMod(ui, id) {
        const u = this.state.units[ui];
        if (u.mods[id]) { delete u.mods[id]; this.recomputeSpeed(ui); }
    }

    // ---- 고정 속도 개체 (카운트다운) ----
    // opts.turns: 정해진 횟수만큼 행동하는 개체 (기억 정령 등), opts.kind: 'aha' 등
    addCountdown(owner, id, label, spd, opts = {}) {
        const s = this.state;
        s.entities = s.entities.filter(e => e.id !== id);
        s.entities.push({ id, owner, label, spd, av: opts.av ?? 10000 / spd, turns: opts.turns ?? 1, kind: opts.kind || 'countdown' });
    }
    getEntity(id) { return this.state.entities.find(e => e.id === id); }
    // 소환체(기억 정령 등): 행동 서열에 들어가 자동으로 행동. master = 이 소환체를 '가진' 아군 (선데이 전투 스킬 대상 판정용)
    addSummon(owner, id, label, spd, { turns = 9999, master = owner, immediate = false } = {}) {
        this.addCountdown(owner, id, label, spd, { turns, kind: 'summon', av: immediate ? 0 : undefined });
        const e = this.getEntity(id);
        e.master = master;
        this.log(`${label} 소환`);
        this.hookAll('onSummonCreated', owner, id);
        return e;
    }
    setEntitySpeed(id, spd) {
        const e = this.getEntity(id);
        if (!e || spd <= 0 || Math.abs(e.spd - spd) < 1e-9) return;
        e.av = e.av * e.spd / spd;
        e.spd = spd;
    }
    // 단일 아군 대상 (카드에서 고른 슬롯, 없으면 자신을 제외한 첫 아군)
    targetOf(ui) {
        const d = this.defs[ui];
        let t = d.target !== null ? this.unitIndexBySlot(d.target) : -1;
        if (t < 0 || t === ui) t = this.defs.findIndex((_, i) => i !== ui);
        return t;
    }
    // 자신도 고를 수 있는 단일 아군 필살기 (ultimateTarget: anyAlly — 개척자·환락)
    canTargetSelf(ui) { return String(this.defs[ui].raw('ultimateTarget') || '') === 'anyAlly'; }
    allyTargetOf(ui) {
        const d = this.defs[ui];
        if (this.canTargetSelf(ui) && d.target !== null && this.unitIndexBySlot(d.target) === ui) return ui;
        return this.targetOf(ui);
    }
    advanceEntity(id, pct) {
        const e = this.getEntity(id);
        if (e) e.av = Math.max(0, e.av - (10000 / e.spd) * pct / 100);
    }
    removeCountdown(id) {
        const e = this.getEntity(id);
        this.state.entities = this.state.entities.filter(x => x.id !== id);
        if (e && e.kind === 'summon') this.hookAll('onSummonGone', e.owner, id);
    }
    hasSummon(owner) { return this.state.entities.some(e => e.kind === 'summon' && e.owner === owner); }
    hasCountdown(id) { return this.state.entities.some(e => e.id === id); }

    // ---- 추가 턴 ----
    // src: 추가 턴을 준 출처 (예: 'assist' = 히메코·노바 전투 지원 스킬)
    addBonusTurn(ui, src = '') { this.state.bonus.push({ ui, src }); }

    applyBattleStart() {
        const s = this.state;
        this.defs.forEach((d, ui) => {
            const u = s.units[ui];
            d.effects.forEach(e => {
                if (e.op === 'startAdvance') {
                    u.av = Math.max(0, u.av - (10000 / u.spd) * (e.n / 100));
                } else if (e.op === 'startEnergy') {
                    // 비술 에너지(정운·스파클·경류·아젠티·로빈 등)는 에너지 회복효율 영향 없음 (붕스 위키 Energy 문서 목록, 정운 비술 문서 Gameplay Notes)
                    this.gainEnergy(ui, e.n, { fixed: e.gate === 'technique' });
                } else if (e.op === 'startEnergyFloor') {
                    this.setEnergyFloor(ui, e.n);
                } else if (e.op === 'startSP') {
                    this.changeSP(ui, e.n);
                } else if (e.op === 'startTeamEnergy') {
                    s.units.forEach((_, j) => this.gainEnergy(j, e.n, { fixed: e.gate === 'technique' }));   // 파이논 비술 25: 에충 영향 없음
                }
            });
            // 비술: 전투 시작 시 전투 스킬 자동 발동 (완·매·케리드라·효광·단항·등황·아스트라 야오, 히메코·노바는 웨이브 시작)
            //  → 전투 스킬을 쓴 것과 같아서 전투 스킬 에너지도 회복 (붕스 위키 완·매 전투 스킬 Gameplay Notes: 자동 발동한 전투 스킬도 에너지를 생성)
            if (d.useTech && (d.has('techniqueAutoSkill') || d.has('techniqueWaveStartAutoSkill'))) {
                const en = d.energyTable.skill;
                if (en) { this.gainEnergy(ui, en.pctOfMax ? d.maxEnergy * en.n / 100 : en.n, { fixed: en.pctOfMax }); this.log(`${d.name} 비술: 전투 스킬 자동 발동 → 에너지 ${en.n}`); }
            }
        });
        if (this.bossSpd > 0) this.addCountdown(-1, 'boss', '보스', this.bossSpd, { turns: 1e9, kind: 'boss' });
        // 망귀인이 있으면 [서조의 불빛]: 강인성 최대치의 40%만큼 추가 강인성 (약점과 관계없이 감소, 소진 시 다시 약점 격파)
        const fugue = this.defs.find(d => d.has('talentEnemyExtraToughness'));
        this.exoMax = fugue ? this.toughMax * fugue.c('talentEnemyExtraToughness', 40) / 100 : 0;
        s.enemies = this.toughMax > 0 ? Array.from({ length: this.enemyCount }, () => ({ tough: this.toughMax, exo: this.exoMax, broken: false, frozen: false, next: this.toughBase(), mark: false, slows: {} })) : [];
        this.hookAll('battleStart');
        this.initiatorToughness();
        // 비술로 전투 시작 시 디버프를 거는 캐릭터 (카프카·서벌·후크·갤러거 …)
        this.defs.forEach((d, i) => {
            if (d.useTech && d.appliesDebuff('technique')) { this.markDebuffBy(i, false, this.debuffTurnsOf(d, 'technique')); this.hookAll('onDebuffApplied', i, 'technique', {}); }
        });
        this.log('전투 시작');
    }

    // 다음 턴 유닛을 찾아 시간을 흘린다
    advanceToNext() {
        const s = this.state;
        s.current = null;
        if (!s.units.length) { s.ended = true; return; }
        for (let guard = 0; guard < 200; guard++) {
            // 1) 추가 턴
            if (s.bonus.length) {
                const { ui, src } = s.bonus.shift();
                const u = s.units[ui];
                u.bonusActive = true;
                u.bonusSrc = src;
                u.savedAv = u.av;
                u.av = 0;
                this.startTurn(ui);
                return;
            }
            // 2) 추가 턴 때문에 잠시 멈춘 원래 턴
            const paused = s.units.findIndex(u => u.inTurn && !u.departed);
            if (paused >= 0) { s.current = paused; return; }

            // 3) 가장 빠른 유닛/개체
            let best = null;
            s.units.forEach((u, i) => { if (!u.departed && (!best || u.av < best.av - 1e-9)) best = { kind: 'unit', i, av: u.av }; });
            s.entities.forEach((e, i) => { if (!best || e.av < best.av - 1e-9) best = { kind: 'entity', i, av: e.av }; });
            if (!best) { s.ended = true; return; }
            const dt = best.av;
            if (s.t + dt > this.avLimit + 1e-9) {
                s.ended = true;
                this.log(`${this.avLimit} AV 도달 — 종료`);
                return;
            }
            s.t += dt;
            s.units.forEach(u => { if (!u.departed) u.av -= dt; });
            s.entities.forEach(e => { e.av -= dt; });

            if (best.kind === 'entity') {
                const ent = s.entities[best.i];
                if (ent.kind !== 'recover') {
                    this.log(`${ent.label} 턴`);
                    (s.autoDone || (s.autoDone = [])).push({ ui: ent.owner, name: ent.label, at: s.t, entity: true, summon: ent.kind === 'summon', boss: ent.kind === 'boss', done: true });
                }
                if (ent.kind === 'boss') {
                    ent.av = 10000 / ent.spd;
                    // 보스가 격파된 상태면 이 턴에 강인성 회복 (빙결이면 턴을 건너뛰고 다음 턴 50% 당김, [다시 핀 매화]면 연장)
                    const en0 = s.enemies[0];
                    if (en0 && en0.broken) {
                        if (en0.frozen) {
                            en0.frozen = false;
                            ent.av = (10000 / ent.spd) * 0.5;
                            this.log('보스 빙결 — 턴을 건너뜀');
                            this.hookAll('onAnyTurnEnd', -1);
                            continue;
                        }
                        let extra = 0;
                        this.defs.forEach((_, j) => { extra += this.hook(j, 'onRecoverAttempt', 0) || 0; });
                        if (extra > 0) {
                            ent.av = (10000 / ent.spd) * extra / 100;
                            this.log(`보스 격파 연장 (행동 지연 ${extra.toFixed(1)}%)`);
                            continue;
                        }
                        this.recoverEnemy({ id: 'recover-0', pseudo: true });
                    }
                    this.runBossTurn();
                } else if (ent.kind === 'recover') {
                    this.recoverEnemy(ent);
                } else if (ent.kind === 'aha') {
                    this.runAhaInstant();
                    if (s.punchline > 0) { ent.av = 10000 / ent.spd; } else s.entities = s.entities.filter(e => e !== ent);
                } else {
                    ent.turns--;
                    if (ent.turns > 0) ent.av = 10000 / ent.spd;
                    else s.entities = s.entities.filter(e => e !== ent);
                    this.hook(ent.owner, 'onCountdown', ent.id, ent);
                    if (ent.turns <= 0 && ent.kind === 'summon') this.hookAll('onSummonGone', ent.owner, ent.id);
                }
                if (s.ultMode) return;   // 개체 턴에서 조종 모드가 열리면 멈춤
                continue;
            }
            s.units[best.i].av = 0;
            this.startTurn(best.i);
            if (s.current === null) continue;   // 턴 시작 시 자동 처리로 턴이 끝난 경우
            return;
        }
    }

    startTurn(ui) {
        const s = this.state;
        const u = s.units[ui];
        u.inTurn = true;
        s.current = ui;
        this.hookAll('onAllyTurnStart', ui);
        this.hook(ui, 'onTurnStart');
        // 턴 시작 시 자동 처리로 행동 없이 끝나는 턴 (파이논 마지막 일격 등)
        if (u.skipTurn) {
            u.skipTurn = false;
            this.endTurn(ui);
            s.current = null;
        }
    }

    endTurn(ui) {
        const s = this.state;
        const u = s.units[ui];
        u.inTurn = false;
        u.counts.turns++;
        u.counts.rounds[this.roundOf(s.t)]++;
        if (u.banger > 0) {
            u.banger--;
            // [훌륭한 솜씨에는 보상을] 종료 → 남아 있던 포인트를 알림 (에바네시아 행적 [지지 않는 꽃])
            if (u.banger === 0) { const pts = u.bangerPts; u.bangerPts = 0; if (pts > 0) this.hookAll('onBangerExpire', ui, pts); }
        }
        // 턴 단위 속도 버프 감소
        Object.entries(u.mods).forEach(([id, m]) => {
            if (m.turns !== null && m.turns !== undefined) {
                if (m.fresh) { m.fresh = false; return; }   // 자기 턴 중에 받은 버프는 그 턴 끝에 줄지 않음
                m.turns--;
                if (m.turns <= 0) delete u.mods[id];
            }
        });
        Object.entries(u.errMods).forEach(([id, m]) => {
            if (m.turns === null || m.turns === undefined) return;
            if (m.fresh) { m.fresh = false; return; }
            if (--m.turns <= 0) delete u.errMods[id];
        });
        this.hook(ui, 'onTurnEnd');
        this.defs.forEach((_, j) => { if (j !== ui) this.hook(j, 'onAllyTurnEnd', ui); });
        this.hookAll('onAnyTurnEnd', ui);
        if (u.bonusActive) {
            u.bonusActive = false;
            u.bonusSrc = '';
            u.av = u.savedAv ?? 10000 / u.spd;
            u.savedAv = null;
        } else {
            u.av = 10000 / u.spd;
        }
        this.recomputeSpeed(ui);
        if (u.pendingAdvance) {
            const pct = u.pendingAdvance;
            u.pendingAdvance = 0;
            this.advance(ui, pct);
        }
        this.hook(ui, 'afterTurnEnd', u.lastAction);
    }

    snapshot() { this.history.push(clone(this.state)); if (this.history.length > 300) this.history.shift(); this.state.autoDone = []; }

    undo() {
        if (!this.history.length) return false;
        this.state = this.history.pop();
        return true;
    }

    // ---- 조회 ----
    // 슬롯('basic' | 'skill')에 지금 들어갈 행동
    slotInfo(ui, slot) {
        const d = this.defs[ui];
        const r = this.hook(ui, 'resolve', slot) || { key: slot };
        const info = { key: r.key || slot, locked: !!r.locked, reason: r.reason || '', choices: null, forced: !!r.forced };
        // 버튼 이름: 캐릭터 규칙이 따로 붙이면 그 이름 (스파키 선물 선택 등)
        const label = k => this.hook(ui, 'actionLabel', k) || d.actionName(k);
        if (r.choices) info.choices = r.choices.map(k => ({ key: k, label: label(k), sp: this.spCost(ui, k), ok: this.canPay(ui, k) }));
        info.label = label(info.key);
        info.sp = this.spCost(ui, info.key);
        return info;
    }

    spCost(ui, action) {
        // 캐릭터 규칙이 SP를 따로 정하는 경우 (길가메시 자동 일반 공격 = SP 0)
        const o = this.hook(ui, 'spOverride', action);
        if (typeof o === 'number') return o;
        const v = this.defs[ui].spTable[action];
        if (typeof v === 'number') return v;
        return /^(basic|enhancedBasic\d*)$/.test(action) ? 1 : (action === 'ultimate' || action === 'enhancedUltimate') ? 0 : -1;
    }

    // 전투 스킬 포인트 대체 자원(단항·음월 비늘 등)까지 포함해 낼 수 있는지
    canPay(ui, action) {
        const cost = this.spCost(ui, action);
        if (cost >= 0) return true;
        const alt = this.hook(ui, 'altSP') || 0;
        return this.state.sp + alt + cost >= 0;
    }

    canAct(ui, slot, choice) {
        const s = this.state;
        if (s.ended || s.ultMode || s.current !== ui || s.units[ui].departed) return false;
        const info = this.slotInfo(ui, slot);
        if (info.locked) return false;
        const key = info.choices ? (choice || info.key) : info.key;
        if (info.choices && !info.choices.some(c => c.key === key)) return false;
        return this.canPay(ui, key);
    }

    ultInfo(ui) {
        const r = this.hook(ui, 'resolveUlt') || { key: 'ultimate' };
        return { key: r.key || 'ultimate', locked: !!r.locked, reason: r.reason || '' };
    }

    canUlt(ui) {
        const s = this.state;
        const d = this.defs[ui];
        if (s.ended || s.ultMode) return false;
        // 퇴장 중엔 필살기 불가 (로빈·서머레토 Fever처럼 턴만 정지된 경우는 예외)
        if (s.units[ui].departed && !(d.mech && d.mech.ultWhileDeparted && d.mech.ultWhileDeparted(this, ui))) return false;
        if (d.mech && typeof d.mech.ultReady === 'function') {
            if (this.ultInfo(ui).locked) return false;
            return !!d.mech.ultReady(this, ui);
        }
        if (d.maxEnergy <= 0 || d.uniqueResource) return false;
        if (this.ultInfo(ui).locked) return false;
        return s.units[ui].energy >= this.ultCost(ui) - 1e-9;
    }

    // 필살기 에너지 소모량: 기본은 최대치, ultimateEnergyCost / enhancedUltimateEnergyCost 가 있으면 그 값 (운리, 아젠티)
    ultCost(ui) {
        const d = this.defs[ui];
        const key = this.ultInfo(ui).key;
        return d.c(`${key}EnergyCost`, d.c('ultimateEnergyCost', d.maxEnergy));
    }

    status(ui) { return this.hook(ui, 'status') || ''; }

    // ---- 행동 ----
    // slot: 'basic' | 'skill' | 'manual'(수동 강화 행동), choice: 고른 행동 키
    act(ui, slot, choice) {
        const d = this.defs[ui];
        let key;
        if (slot === 'manual') {
            if (this.state.ended || this.state.ultMode || this.state.current !== ui) return false;
            key = choice;
            if (!this.canPay(ui, key)) return false;
        } else {
            if (!this.canAct(ui, slot, choice)) return false;
            const info = this.slotInfo(ui, slot);
            key = info.choices ? (choice || info.key) : info.key;
        }
        this.snapshot();
        const s = this.state;
        const u = s.units[ui];

        // SP: 대체 자원 먼저, 부족분은 SP
        let cost = this.spCost(ui, key);
        if (cost < 0) {
            const covered = this.hook(ui, 'payAltSP', -cost) || 0;
            cost += covered;
        }
        this.hook(ui, 'beforeAction', key);
        this.changeSP(ui, cost);

        const en = d.energyTable[key];
        // 행동 에너지: 최대치 비례이거나 DB에 '<행동>EnergyFixed'(예: Mar.7th·수렵 강화 일반 공격)가 있으면 고정 (에충 영향 없음)
        if (en) this.gainEnergy(ui, en.pctOfMax ? d.maxEnergy * en.n / 100 : en.n, { fixed: en.pctOfMax || d.has(`${key}EnergyFixed`) });

        // 강화 버전도 일반 공격/전투 스킬 횟수에 포함하고, 강화 횟수는 따로 센다
        if (/^(basic|enhancedBasic\d*)$/.test(key)) u.counts.basic++;
        else u.counts.skill++;
        if (key !== 'basic' && key !== 'skill') u.counts.enhanced++;
        u.lastAction = key;
        this.log(`${u.name} ${this.hook(ui, 'actionLabel', key) || d.actionName(key)}`);

        this.addPunchline(d.c(`${key}Punchline`, 0), ui);
        // 효광 결계: 아군 일반 공격/전투 스킬 시 웃음 포인트 ('전투 스킬 사용으로 간주하지 않는' 행동은 제외: 스파키 라이브 방송)
        if (this.hasZonePunchline && /^(basic|skill)$/.test(key) && !this.hook(ui, 'notSkillUse', key)) this.addPunchline(this.hasZonePunchline, ui);
        this.applyHPCosts(ui, key);
        this.applySkillAdvance(ui, key);
        this.hook(ui, 'afterAction', key);
        this.defs.forEach((_, j) => { if (j !== ui) this.hook(j, 'onAllyAction', ui, key); });
        if (d.targetType(key) !== 'none') this.onAttack(ui, { key });
        this.resolveDebuffs(ui, key);
        this.hook(ui, 'afterResolve', key);   // 강인성 감소·격파까지 끝난 뒤 (소상 행적 등)

        const endsTurn = this.hook(ui, 'endsTurn', key);
        if (endsTurn !== false) {
            this.endTurn(ui);
            this.advanceToNext();
        }
        return true;
    }

    ult(ui) {
        if (!this.canUlt(ui)) return false;
        this.snapshot();
        const u = this.state.units[ui];
        const d = this.defs[ui];
        const key = this.ultInfo(ui).key;
        if (d.mech && typeof d.mech.ultReady === 'function') {
            this.hook(ui, 'payUlt', key);
        } else {
            u.energy = Math.max(0, u.energy - this.ultCost(ui));
            const en = d.energyTable[key] || d.energyTable.ultimate;
            if (en) this.gainEnergy(ui, en.pctOfMax ? d.maxEnergy * en.n / 100 : en.n, { fixed: en.pctOfMax });
        }
        const sp = d.spTable.ultimate || 0;
        if (sp) this.changeSP(ui, sp);
        u.counts.ultimate++;
        this.log(`${u.name} ${d.actionName(key)}`);
        this.addPunchline(d.c(`${key}Punchline`, 0), ui);
        this.applyHPCosts(ui, key);
        this.hook(ui, 'afterUlt', key);
        if (d.targetType(key) !== 'none') this.onAttack(ui, { key });
        this.resolveDebuffs(ui, key);
        this.defs.forEach((_, j) => { if (j !== ui) this.hook(j, 'onAllyUlt', ui); });
        // 추가 턴이 생겼거나 지금 차례인 아군이 퇴장했으면 다음 차례로
        const cur = this.state.current;
        if ((this.state.bonus.length && cur !== null) || (cur !== null && this.state.units[cur].departed)) {
            this.advanceToNext();
        }
        return true;
    }

    // 적에게 디버프가 걸렸는지 기록 (보스가 행동하지 않는 기준이라 한 번 걸린 디버프는 유지된다고 본다)
    // enemyDebuff.by: 디버프를 건 아군 목록, enemyDebuff.def: 방어력 감소가 걸렸는지
    // 적에게 건 디버프 기록: 보스가 행동하지 않으면 지속 턴이 줄지 않고, 보스 턴이 끝날 때마다 1씩 줄어든다
    markDebuffBy(applier, def, turns = 2) {
        const e = this.state.enemyDebuff || (this.state.enemyDebuff = { by: [], def: false, list: [] });
        if (!e.list) e.list = [];
        e.list.push({ by: applier, def: !!def, turns: Math.max(1, turns || 2) });
        this.refreshEnemyDebuff();
    }
    refreshEnemyDebuff() {
        const e = this.state.enemyDebuff;
        if (!e) return;
        e.list = e.list.filter(x => x.turns > 0);
        e.by = [...new Set(e.list.map(x => x.by))];
        e.def = e.list.some(x => x.def);
    }
    // 스킬 설명에서 디버프 지속 턴 (없으면 2턴)
    debuffTurnsOf(d, key) {
        const m = d.descOf(key).match(/지속\s*시간\s*:?\s*(\d+)\s*턴/);
        return m ? parseInt(m[1], 10) : 2;
    }

    // ---- 보스 턴: 적 턴 시작(지속 피해) → 공격(피격 에너지·반격) → 적 턴 종료(디버프 지속 턴 감소) ----
    runBossTurn() {
        const s = this.state;
        this.hookAll('onEnemyTurnStart');
        const alive = this.defs.map((_, i) => i).filter(i => !s.units[i].departed);
        let targets = [];
        if (alive.length) {
            if (this.bossAttack === 'aoe') targets = alive;
            else {
                // 도발 상태(운리 [받아치기] 등)가 있으면 그 아군, 없으면 운명의 길별 피격 확률 가중치로 1명
                const taunt = alive.find(i => this.hook(i, 'isTaunting'));
                if (taunt !== undefined) targets = [taunt];
                else {
                    // 피격 확률 증가: 자신에게 거는 효과(aggroBonus) + 다른 아군이 거는 효과(aggroBonusFor, Mar.7th 실드 대상 등)
                    const w = alive.map(i => {
                        let bonus = this.hook(i, 'aggroBonus') || 0;
                        this.defs.forEach((_, j) => { bonus += this.hook(j, 'aggroBonusFor', i) || 0; });
                        return aggroOf(this.defs[i]) * (1 + bonus);
                    });
                    let r = this.rand() * w.reduce((a, b) => a + b, 0);
                    let pick = alive[alive.length - 1];
                    for (let k = 0; k < alive.length; k++) { r -= w[k]; if (r <= 0) { pick = alive[k]; break; } }
                    targets = [pick];
                }
            }
        }
        const energy = this.bossAttack === 'aoe' ? 5 : 10;   // 피격 에너지: 단일 10, 전체 5
        targets.forEach(t => {
            this.gainEnergy(t, energy);
            this.log(`보스 → ${s.units[t].name} 공격`);
            this.hookAll('onAllyHit', t, { aoe: this.bossAttack === 'aoe' });
        });
        this.hookAll('onEnemyTurnEnd');
        this.hookAll('onAnyTurnEnd', -1);
        const e = s.enemyDebuff;
        if (e && e.list) { e.list.forEach(x => x.turns--); this.refreshEnemyDebuff(); }
        // 부여한 약점도 적 턴이 지날 때 지속 시간이 줄어든다
        Object.keys(s.implants).forEach(el => { if (--s.implants[el] <= 0) delete s.implants[el]; });
    }

    // ---- 적 약점 ----
    hasWeakness(el) { return this.baseWeak.has(el) || (this.state.implants[el] || 0) > 0; }
    weaknessList() { const set = new Set(this.baseWeak); Object.keys(this.state.implants).forEach(el => set.add(el)); return [...set]; }
    // 아군 by가 약점을 부여 (els: 속성 배열, turns: 적 턴 기준 지속, attack: 공격 중 부여했는지) → onWeaknessImplant (달리아 행적 등)
    implantWeakness(by, els, turns, { attack = false } = {}) {
        const list = (els || []).filter(Boolean);
        if (!list.length) return;
        const s = this.state;
        list.forEach(el => { s.implants[el] = Math.max(s.implants[el] || 0, turns || 2); });
        this.log(`${by >= 0 ? s.units[by].name : ''} 약점 부여: ${list.join('·')}`);
        this.hookAll('onWeaknessImplant', by, list, { attack });
    }

    // ---- 강인성 · 약점 격파 ----
    toughBase() { return 10000 / this.recoverSpd; }
    enemyBroken(e = 0) { const en = this.state.enemies[e]; return !!(en && en.broken); }
    anyEnemyBroken() { return this.state.enemies.some(en => en.broken); }
    // 보이지 않는 적 턴 시각을 지금 이후로 맞춤 (적은 행동하지 않으므로 격파 회복 시점 계산용)
    syncEnemyClock(e) {
        const en = this.state.enemies[e];
        while (en.next <= this.state.t + 1e-9) { this.tickEnemySlows(e); en.next += this.enemyPeriod(e); }
    }
    // ---- 적 감속·행동 지연·빙결 (적은 행동하지 않지만 격파 회복 시점이 밀림) ----
    // 감속은 보이지 않는 적 턴(또는 회복 턴)마다 지속 턴 1 감소
    enemySpeedFactor(e) {
        const en = this.state.enemies[e];
        if (!en) return 1;
        const down = Object.values(en.slows || {}).reduce((a, x) => a + x.pct, 0);
        return Math.max(0.1, 1 - down / 100);
    }
    enemyPeriod(e) { return this.toughBase() / this.enemySpeedFactor(e); }
    // 지금까지 지나간 보이지 않는 적 턴을 반영 (격파 중이면 다음 적 턴 = 회복 턴이라 지나간 턴 없음)
    settleEnemy(e) { if (!this.getEntity(`recover-${e}`)) this.syncEnemyClock(e); }
    tickEnemySlows(e) {
        const en = this.state.enemies[e];
        if (!en) return;
        en.turnNo = (en.turnNo || 0) + 1;   // 보이지 않는 적 턴 번호 (웰트 [무중력] 턴당 횟수 등)
        if (!en.slows) return;
        Object.keys(en.slows).forEach(id => { if (--en.slows[id].turns <= 0) delete en.slows[id]; });
    }
    // 남은 시간을 속도 변화 비율만큼 늘리거나 줄임
    rescaleEnemy(e, before) {
        const s = this.state;
        const en = s.enemies[e];
        const after = this.enemySpeedFactor(e);
        if (Math.abs(after - before) < 1e-12) return;
        const ent = this.getEntity(`recover-${e}`);
        if (ent) { ent.av = ent.av * before / after; en.next = s.t + ent.av; return; }
        this.syncEnemyClock(e);
        en.next = s.t + (en.next - s.t) * before / after;
    }
    // 적 감속 (같은 id는 덮어쓰기). e = 'all' 이면 모든 적
    slowEnemy(e, id, pct, turns = 1) {
        if (!this.state.enemies.length) return;
        if (e === 'all') { this.state.enemies.forEach((_, k) => this.slowEnemy(k, id, pct, turns)); return; }
        const en = this.state.enemies[e];
        if (!en || !pct) return;
        if (!en.slows) en.slows = {};
        this.settleEnemy(e);
        const before = this.enemySpeedFactor(e);
        en.slows[id] = { pct, turns: Math.max(turns, en.slows[id]?.turns || 0) };
        this.rescaleEnemy(e, before);
    }
    // 적 행동 지연 (행동 게이지 pct% 감소)
    delayEnemy(e, pct) {
        const s = this.state;
        if (!s.enemies.length || !pct) return;
        if (e === 'all') { s.enemies.forEach((_, k) => this.delayEnemy(k, pct)); return; }
        const en = s.enemies[e];
        if (!en) return;
        this.settleEnemy(e);
        const add = this.enemyPeriod(e) * pct / 100;
        const boss = e === 0 && this.bossSpd > 0 ? this.getEntity('boss') : null;
        if (boss) { boss.av += (10000 / boss.spd) * pct / 100; return; }
        const ent = this.getEntity(`recover-${e}`);
        if (ent) { ent.av += add; en.next = s.t + ent.av; return; }
        this.syncEnemyClock(e);
        en.next += add;
    }
    // 빙결: 다음 적 턴은 행동(회복) 없이 끝나고, 풀린 뒤 행동 게이지 50%에서 시작 → 다음 턴까지 +0.5턴
    //  slowAfter: 빙결이 풀린 뒤 1턴 감속 (게파드 E2) → 그 반 턴이 감속만큼 길어짐
    freezeEnemy(e, by, { slowAfter = 0 } = {}) {
        const s = this.state;
        if (!s.enemies.length) return;
        if (e === 'all') { s.enemies.forEach((_, k) => this.freezeEnemy(k, by, { slowAfter })); return; }
        const en = s.enemies[e];
        if (!en) return;
        if (en.frozenUntil !== undefined && s.t < en.frozenUntil - 1e-9) return;   // 이미 빙결 중
        const ent = this.getEntity(`recover-${e}`);
        let turnAt;
        if (ent) turnAt = s.t + ent.av;
        else { this.syncEnemyClock(e); turnAt = en.next; }
        en.frozenUntil = turnAt;
        this.delayEnemy(e, 50 / (1 - Math.min(90, slowAfter) / 100));
        this.log(`적${e + 1} 빙결`);
    }
    // 약점 격파 효율: 100% + 아군 효과 (최대 300%)
    breakEfficiency(ui, key) {
        let bonus = 0;
        this.defs.forEach((_, j) => { bonus += this.hook(j, 'breakEfficiency', ui, key) || 0; });
        return Math.min(3, 1 + bonus / 100);
    }
    ignoresWeakness(ui, key, opts = {}) {
        const d = this.defs[ui];
        if (d.has(`${key}IgnoreWeakness`)) return true;
        if (/^(basic|skill)$/.test(key) && d.has('e6BasicSkillIgnoreWeakness')) return true;
        if ((opts.followup || key === 'talent') && d.has('e2FollowupIgnoreWeakness')) return true;
        return !!this.hook(ui, 'ignoreWeakness', key, opts);
    }
    // 스킬 → [강인성 표 키, [단일, 전체, 확산]]
    stanceOf(ui, key, opts = {}) {
        const t = TOUGHNESS[this.defs[ui].name] || {};
        if (key === 'followup') {
            const k = opts.stanceKey || this.hook(ui, 'followupStanceKey', opts);
            if (k && t[k]) return [k, t[k]];
            if (t.talent) return ['talent', t.talent];
            if (t.enhancedTalent) return ['enhancedTalent', t.enhancedTalent];
            return null;
        }
        return t[key] ? [key, t[key]] : null;
    }
    stanceHits(d, key) {
        let h = d.c(`${key}HitCount`, 0) || d.c(`${key}ExtraHits`, 0) || d.c(`${key}Hits`, 0) || (key === 'talent' ? d.c('talentFollowupHits', 0) : 0) || 1;
        if (key === 'talent') h += d.c('e4FollowupExtraHits', 0);
        if (key === 'skill') h += d.c('e1SkillExtraHits', 0) + d.c('e6SkillExtraHits', 0);
        return h;
    }
    applyToughness(ui, key, opts = {}) {
        if (!this.toughMax || !this.state.enemies.length) return;
        const st = this.stanceOf(ui, key, opts);
        if (!st) return;
        const [sk, stance] = st;
        const d = this.defs[ui];
        const weakOK = this.hasWeakness(d.element) || this.ignoresWeakness(ui, sk, opts);
        // 신군처럼 공격마다 타격 횟수가 바뀌는 경우 opts.stanceHits
        this.applyStance(ui, sk, stance, opts.stanceHits || this.stanceHits(d, sk), null, weakOK);
    }
    applyStance(ui, key, [s0, s1, s2], hits = 1, eff = null, weakOK = true) {
        if (!(s0 || s1 || s2)) return;
        const enemies = this.state.enemies;
        const n = enemies.length;
        const red = new Array(n).fill(0);
        if (s1) red.forEach((_, e) => { red[e] += s1; });
        if (s2) { if (n > 1) red[1] += s2; if (n > 2) red[2] += s2; }
        if (s0) {
            const bounce = hits > 1 && n > 1 && this.defs[ui].targetType(key) !== 'single';
            for (let h = 0; h < hits; h++) red[bounce ? Math.floor(this.rand() * n) : 0] += s0;
        }
        const k = eff ?? this.breakEfficiency(ui, key);
        red.forEach((r, e) => {
            const en = enemies[e];
            if (r <= 0) return;
            if (!en.broken) {
                if (!weakOK) return;
                en.tough -= r * k;
                if (en.tough <= 1e-9) this.breakEnemy(e, ui, key);
                return;
            }
            // 격파된 뒤 [서조의 불빛]은 약점과 관계없이 감소 → 소진되면 다시 약점 격파
            if (en.exo > 0) {
                en.exo -= r * k;
                if (en.exo <= 1e-9) this.breakEnemy(e, ui, key, true);
            }
        });
    }
    // 전투 시작: 필드에서 적을 공격해 전투에 들어간 캐릭터의 공격(공격형 비술 포함)
    initiatorToughness() {
        if (!this.toughMax || !this.state.enemies.length) return;
        const i = this.initiator;
        const d = this.defs[i];
        if (!d) return;
        // 라파 비술: 모든 적에게 약점을 무시하는 강인성 감소 (표시값 30 = 90)
        if (d.useTech && d.has('techniqueBattleStartToughness')) {
            const v = d.c('techniqueBattleStartToughness', 0) * 3;
            this.state.enemies.forEach((en, e) => { en.tough -= v; if (en.tough <= 1e-9) this.breakEnemy(e, i, 'technique'); });
            return;
        }
        const t = TOUGHNESS[d.name] || {};
        const stance = (d.useTech && t._technique) || t._attack;
        if (!stance) return;
        if (!this.hasWeakness(d.element) && !(d.useTech && d.has('techniqueIgnoreWeakness'))) return;
        this.applyStance(i, 'technique', stance, 1, 1);
    }
    // 격파 지연(%): 25% + 양자(얽힘) 20%×(1+격파 특수효과) / 허수(속박) 30%×(1+격파 특수효과) + 아군 효과
    breakDelayPct(ui, e) {
        const d = this.defs[ui];
        const be = (d.breakEffect || 0) / 100;
        let delay = 25;
        if (d.element === '양자') delay += 20 * (1 + be);
        if (d.element === '허수') delay += 30 * (1 + be);
        this.defs.forEach((_, j) => { delay += this.hook(j, 'breakDelayBonus', ui, e) || 0; });
        return delay;
    }
    // 격파된 적의 회복 시점 계산 (보스가 행동하면 보스 턴, 아니면 보이지 않는 적 턴)
    //  허수: 다음 턴까지 속도 10% 감소 / 얼음: 빙결 — 다음 턴은 건너뛰고(회복 안 함) 그다음 턴이 50% 당겨짐
    pushRecovery(e, ui) {
        const s = this.state;
        const en = s.enemies[e];
        const el = this.defs[ui].element;
        const delay = this.breakDelayPct(ui, e);
        const boss = e === 0 && this.bossSpd > 0 ? this.getEntity('boss') : null;
        if (boss) {
            boss.av += (10000 / boss.spd) * delay / 100;
            if (el === '허수') boss.av /= 0.9;
            if (el === '얼음') en.frozen = true;
            return;
        }
        const b = this.enemyPeriod(e);
        const ent = this.getEntity(`recover-${e}`);
        let remain;
        if (ent) remain = ent.av + b * delay / 100;   // 이미 격파된 상태에서 다시 격파 ([서조의 불빛])
        else { this.syncEnemyClock(e); remain = en.next - s.t + b * delay / 100; }
        if (el === '허수') remain /= 0.9;
        if (el === '얼음') remain += b * 0.5;
        en.next = s.t + remain;
        if (ent) ent.av = remain;
        else this.addCountdown(-1, `recover-${e}`, `적${e + 1} 강인성 회복`, this.recoverSpd, { av: remain, turns: 1, kind: 'recover' });
    }
    breakEnemy(e, ui, key, exo = false) {
        const s = this.state;
        const en = s.enemies[e];
        if (exo) en.exo = 0;
        else { en.tough = 0; en.broken = true; }
        this.pushRecovery(e, ui);
        this.log(exo ? `${s.units[ui].name} → 적${e + 1} [서조의 불빛] 소진, 다시 약점 격파` : `${s.units[ui].name} → 적${e + 1} 약점 격파`);
        this.hookAll('onWeaknessBreak', ui, e, key);
    }
    recoverEnemy(ent) {
        const s = this.state;
        const e = parseInt(String(ent.id).split('-')[1], 10) || 0;
        const en = s.enemies[e];
        if (!en) { s.entities = s.entities.filter(x => x !== ent); return; }
        const b = this.toughBase();
        // 회복하려는 순간 격파를 연장하는 효과 (완·매 [다시 핀 매화]) — 보스 턴에서 이미 확인했으면 건너뜀
        let extra = 0;
        if (!ent.pseudo) this.defs.forEach((_, j) => { extra += this.hook(j, 'onRecoverAttempt', e) || 0; });
        if (extra > 0) {
            ent.av = b * extra / 100;
            en.next = s.t + ent.av;
            this.log(`적${e + 1} 격파 연장 (행동 지연 ${extra.toFixed(1)}%)`);
            return;
        }
        en.broken = false;
        en.tough = this.toughMax;
        en.exo = this.exoMax;
        en.frozen = false;
        en.mark = false;
        this.tickEnemySlows(e);   // 회복 턴도 적 턴
        en.next = s.t + this.enemyPeriod(e);
        s.entities = s.entities.filter(x => x !== ent);
        this.log(`적${e + 1} 강인성 회복`);
        this.hookAll('onToughnessRecover', e);
    }
    // 스킬(일반 공격·전투 스킬·필살기·추가 공격 등) 1회에 적에게 디버프가 걸렸는지 판정 → onDebuffApplied (아케론 [꿈 조각] 등은 스킬 1회당 1번)
    //  출처: ① 캐릭터 스킬 설명 ② 특성 (은랑 결함, 히실렌스 아군 공격 시, 카프카 추가 공격 …) ③ 장착한 광추
    resolveDebuffs(ui, key, opts = {}) {
        this.applyToughness(ui, key, opts);
        const d = this.defs[ui];
        const attack = opts.followup ? true : d.targetType(key) !== 'none';   // 기억 정령·환락 스킬도 그 스킬 설명으로 판단
        const a = { ...opts, attack };
        let applied = false;
        if (!opts.followup && d.appliesDebuff(key)) {
            applied = true;
            this.markDebuffBy(ui, d.descOf(key).split(/\.(?!\d)/).some(sen => /적/.test(sen) && /방어력/.test(sen) && /(감소|낮)/.test(sen)), this.debuffTurnsOf(d, key));
        }
        this.defs.forEach((od, j) => {
            const rule = TALENT_DEBUFF[od.name];
            if (!rule || this.state.units[j].departed) return;
            if (rule(this, j, ui, key, a)) { applied = true; this.markDebuffBy(j, false, 2); }
        });
        for (const h of d.gear || []) {
            if (typeof h.debuffOnAbility !== 'function') continue;
            const r = h.debuffOnAbility(this, ui, key, a);
            if (r) { applied = true; this.markDebuffBy(ui, r === 'def' || (r && r.def), (r && r.turns) || 2); }
        }
        if (applied) this.hookAll('onDebuffApplied', ui, key, opts);
        return applied;
    }
    // 기억 정령 스킬 사용 (주인 기준) → 디버프 판정 (「무지개가 영원히 하늘에 머물길」 등)
    memoSkillUsed(owner, key = 'memoSkill') { return this.resolveDebuffs(owner, key, { memo: true }); }
    enemyDebuffed() { return !!(this.state.enemyDebuff && this.state.enemyDebuff.by.length); }
    enemyDefReduced() { return !!(this.state.enemyDebuff && this.state.enemyDebuff.def); }

    // 단일 아군 대상 전투 스킬의 행동 게이지 증가: skillAdvance(대상), skillSummonAdvance(대상의 소환물)
    applySkillAdvance(ui, key) {
        const d = this.defs[ui];
        if (key !== 'skill' || !d.singleAllySkill) return;
        const pct = d.c('skillAdvance', 0);
        const spct = d.c('skillSummonAdvance', 0);
        if (!pct && !spct) return;
        const t = this.targetOf(ui);
        if (t < 0) return;
        if (d.has('skillHarmonyTargetAdvance') && String(d.raw('skillHarmonyTargetAdvance')) === 'false' && this.defs[t].path === '화합') return;
        if (pct) this.advance(t, pct);
        if (spct) this.state.entities.filter(e => e.kind === 'summon' && e.master === t).forEach(e => this.advanceEntity(e.id, spct));
    }

    // ---- HP ----
    // 아군 치유는 계산하지 않는다. 카스토리스가 있으면 치유 담당이 있다고 보고 각자 턴 시작 시 HP를 최대치로 회복
    loseHP(ui, amount, src = null) {
        const u = this.state.units[ui];
        if (u.departed || amount <= 0) return 0;
        const lost = Math.min(amount, Math.max(0, u.hp - 1));
        u.hp -= lost;
        if (lost > 0) this.hookAll('onHPLoss', ui, lost, src);
        return lost;
    }
    // 치유: 실제로 회복한 양만큼 onHeal 이벤트 (카스토리스 행적: 치유량 → 새로운 꽃술)
    heal(ui, amount, src = null) {
        const u = this.state.units[ui];
        if (u.departed || amount <= 0) return 0;
        this.hookAll('onHealGiven', ui, amount, src);   // HP가 가득 차 있어도 '치유를 제공'한 것으로 본다 (유물 [단비] 등)
        const healed = Math.min(amount, this.defs[ui].maxHp - u.hp);
        if (healed <= 0) return 0;
        u.hp += healed;
        this.hookAll('onHeal', ui, healed, src);
        return healed;
    }
    // 행동별 HP 소모 키: xxxHPCost(자신 최대 HP %), xxxCurrentHPCost(자신 현재 HP %), xxxAllyCurrentHPCost(모든 아군 현재 HP %)
    applyHPCosts(ui, key) {
        const d = this.defs[ui];
        const u = this.state.units[ui];
        const maxCost = d.c(`${key}HPCost`, 0);
        if (maxCost) this.loseHP(ui, d.maxHp * maxCost / 100, ui);
        const curCost = d.c(`${key}CurrentHPCost`, 0);
        if (curCost) this.loseHP(ui, u.hp * curCost / 100, ui);
        const allyCost = d.c(`${key}AllyCurrentHPCost`, 0);
        if (allyCost) this.state.units.forEach((o, j) => this.loseHP(j, o.hp * allyCost / 100, ui));
    }

    // ---- 공격 이벤트 (비소 등) ----
    // opts.followup: 추가 공격 (토파즈 복순이 등이 반응), opts.src: 공격한 소환체 id
    onAttack(who, opts = {}) {
        const d = this.defs[who];
        this.addPunchline(d.c('talentAfterAttackPunchline', 0), who);
        this.defs.forEach((od, j) => { if (j !== who) this.addPunchline(od.c('talentAllyAttackPunchline', 0), j); });
        this.hookAll('onAnyAttack', who, opts);
        if (opts.followup) {
            this.hookAll('onFollowup', who, opts.src || null);
            this.resolveDebuffs(who, 'followup', opts);
        }
    }

    // ---- 환락: 웃음 포인트와 아하 타임 ----
    // 전투 시작 시 환락 캐릭터 1명당 웃음 포인트 1, 웃음 포인트가 있으면 행동 서열에 아하 등장
    // 아하 속도 = 기본 80(에이언즈★아하가 있으면 그 기본 속도) + 빠른 순 환락 캐릭터 속도/5, /10, /20, /40
    elationUnits() { return this.defs.map((d, i) => i).filter(i => this.defs[i].isElation && !this.state.units[i].departed); }
    startElation() {
        this.elationActive = this.defs.some(d => d.isElation);
        // 효광 결계: 아군 일반 공격/전투 스킬 시 웃음 포인트 (결계 지속은 단순화해 효광이 있으면 항상)
        this.hasZonePunchline = this.defs.reduce((a, d) => a + d.c('zonePunchlineOnBasicSkill', 0), 0);
        if (!this.elationActive) return;
        this.addPunchline(this.elationUnits().length, null);
        this.hookAll('afterElationStart');
    }
    // 「환락」 운명의 길 승격 (환락만상): 0 = 없음, 1 = 아하가 있고 [환락만상] 중, 2 = 아하 E2 (sim/ascension.js)
    ascensionLevel() {
        const a = this.defs.findIndex(d => d.name === '에이언즈★아하');
        if (a < 0 || this.state.units[a].departed) return 0;
        const m = this.state.units[a].m;
        if (!(m && m.myriad > 0)) return 0;
        return this.defs[a].has('e2SilverWolfHiddenScoreMax') ? 2 : 1;
    }
    ahaBaseSpeed() {
        const aha = this.defs.find(d => d.name === '에이언즈★아하');
        return aha ? aha.baseSpd : 80;
    }
    ahaSpeed() {
        const spds = this.elationUnits().map(i => this.state.units[i].spd).sort((a, b) => b - a);
        const div = [5, 10, 20, 40];
        // + 어벤츄린·웨이브 1인 효과: 아하 속도 +25 (아하 타임 종료까지)
        return this.ahaBaseSpeed() + (this.state.ahaFlatSpd || 0) + spds.slice(0, 4).reduce((a, v, k) => a + v / div[k], 0);
    }
    updateAhaSpeed() {
        const e = this.state.entities.find(x => x.kind === 'aha');
        if (!e) return;
        const spd = this.ahaSpeed();
        e.av = e.av * e.spd / spd;
        e.spd = spd;
    }
    addPunchline(n, who) {
        if (!n || !this.elationActive) return;
        const s = this.state;
        s.punchline += n;
        this.hookAll('onPunchline', n, who);
        if (s.punchline > 0 && !s.entities.some(e => e.kind === 'aha')) {
            const spd = this.ahaSpeed();
            this.addCountdown(-1, 'aha', '아하 타임', spd, { kind: 'aha' });
        }
    }
    // 아하 타임: 환락 캐릭터가 출연 번호 순서대로 환락 스킬 발동 → 웃음 포인트 소모 → [훌륭한 솜씨에는 보상을] 2턴 → 환락 캐릭터 수만큼 웃음 포인트
    // fixed: 고정 집계 웃음 포인트(보너스 아하 타임), consume=false면 소모하지 않음
    runAhaInstant({ fixed = null, consume = true, label = '아하 타임' } = {}) {
        const s = this.state;
        const counted = fixed ?? s.punchline;
        const order = this.elationUnits().sort((a, b) => {
            const la = this.defs[a].c('elationOrder', 500) === 0 && this.defs[a].name === '에이언즈★아하' ? 1e9 : this.defs[a].elationOrder;
            const lb = this.defs[b].c('elationOrder', 500) === 0 && this.defs[b].name === '에이언즈★아하' ? 1e9 : this.defs[b].elationOrder;
            return la - lb;
        });
        this.log(`${label} (웃음 포인트 ${counted})`);
        // 환락 스킬을 쓸 수 있는 아군이 없으면 아하가 대신 「웃음 포인트 대폭발」 (행동 순서에는 영향 없음)
        if (!order.length) this.log('아하: 웃음 포인트 대폭발 (환락 스킬을 쓸 수 있는 아군 없음)');
        s.inAha = true;
        order.forEach(i => this.castElationSkill(i, counted));
        s.inAha = false;
        if (consume) { s.punchline = 0; if (s.ahaFlatSpd) s.ahaFlatSpd = 0; }
        // 아하 타임 종료: 참여한 캐릭터가 이번에 집계된 웃음 포인트만큼 [훌륭한 솜씨에는 보상을] 획득 (2턴)
        order.forEach(i => this.gainBanger(i, counted, { src: 'aha' }));
        this.hookAll('onAhaInstantEnd', counted, consume);
        if (consume) this.addPunchline(this.elationUnits().length, null);
    }
    // 환락 스킬 1회 (아하 타임 안에서, 또는 개척자·환락 필살기·에바네시아 E1처럼 단독으로)
    castElationSkill(i, counted = this.state.punchline) {
        const d = this.defs[i];
        const u = this.state.units[i];
        const key = this.hook(i, 'elationSkillKey') || 'elationSkill';
        const en = d.energyTable[key];
        if (en) this.gainEnergy(i, en.pctOfMax ? d.maxEnergy * en.n / 100 : en.n, { fixed: en.pctOfMax });
        u.counts.elation++;
        this.hook(i, 'onElationSkill', key, counted);
        this.resolveDebuffs(i, key, { elation: true });   // 환락 스킬도 '스킬' → 디버프 판정 (효광 [재앙의 속삭임] 등)
        this.defs.forEach((_, j) => { if (j !== i) this.hook(j, 'onAllyElationSkill', i); });
    }
    // [훌륭한 솜씨에는 보상을] 포인트 획득: 지속 2턴(+연장), 획득 알림 → 에바네시아 에너지 변환·[환희의 조망자] 전환
    gainBanger(ui, pts, { src = '', turns = 2 } = {}) {
        const u = this.state.units[ui];
        if (!u) return;
        const dur = turns + Math.max(0, this.hook(ui, 'bangerExtraDuration') || 0);
        u.banger = Math.max(u.banger, dur);
        if (!(pts > 0)) return;
        u.bangerPts += pts;
        this.hookAll('onBangerGain', ui, pts, src);
    }
    // 보너스 아하 타임 (효광 필살기, 에이언즈★아하 비술 등): 시간이 흐르지 않고 즉시
    bonusAhaInstant(fixed, consume) { this.runAhaInstant({ fixed, consume, label: '보너스 아하 타임' }); }

    // ---- 조종/선택 모드 열기 (겹치면 대기) ----
    openUltMode(mode) {
        if (this.state.ultMode) this.state.ultModeQueue.push(mode);
        else this.state.ultMode = mode;
    }
    closeUltMode() {
        this.state.ultMode = this.state.ultModeQueue.shift() || null;
    }

    // ---- 표시용 ----
    departedLabel(ui) {
        const d = this.defs[ui];
        return (d.mech && d.mech.departedLabel && d.mech.departedLabel(this, ui)) || '퇴장 중 (카오스라나 변신) · 행동 게이지 정지';
    }
    resourceInfo(ui) { return this.hook(ui, 'resource') || null; }

    // ---- 전투 지원 스킬 (히메코·노바) ----
    assistInfo(ui) {
        if (this.assistOwner < 0) return null;
        return this.hook(this.assistOwner, 'assistInfo', ui) || null;
    }
    canAssist(ui) {
        const s = this.state;
        if (this.assistOwner < 0 || s.ended || s.ultMode || s.current !== ui) return false;
        const info = this.assistInfo(ui);
        return !!(info && info.available);
    }
    // 자신의 턴을 소모해 전투 지원 스킬 사용
    assist(ui) {
        if (!this.canAssist(ui)) return false;
        this.snapshot();
        const u = this.state.units[ui];
        u.counts.assist++;
        u.lastAction = 'assist';
        this.log(`${u.name} 전투 지원 스킬`);
        this.hook(this.assistOwner, 'onAssist', ui);
        this.endTurn(ui);
        this.advanceToNext();
        return true;
    }
    // 동행 프로토콜 등으로 히메코·노바가 소모 없이 발동하는 전투 지원 스킬 (턴 소모 없음)
    freeAssist(owner, why) {
        const u = this.state.units[owner];
        u.counts.freeAssist++;
        this.log(`${u.name} 추가 전투 지원 스킬 (${why})`);
        this.hook(owner, 'onFreeAssist');
    }

    // ---- 필살기 조종 모드 ----
    ultModeActions() {
        const m = this.state.ultMode;
        if (!m) return [];
        return this.hook(m.ui, 'ultModeActions') || [];
    }
    ultModeAct(kind) {
        const m = this.state.ultMode;
        if (!m) return false;
        const opt = this.ultModeActions().find(a => a.kind === kind);
        if (!opt || !opt.ok) return false;
        this.snapshot();
        this.hook(m.ui, 'ultModeAct', kind);
        if (!this.state.ultMode) {
            if (this.state.bonus.length && this.state.current !== null) this.advanceToNext();
            else if (this.state.current === null && !this.state.ended) this.advanceToNext();
        }
        return true;
    }

    // 앞으로의 턴 순서 미리보기 (지금 속도 그대로 가정, 퇴장한 아군 제외)
    queue(maxItems = 14) {
        const s = this.state;
        const out = [];
        if (!s.units.length) return out;
        let t = s.t;
        // 직전 조작 뒤 저절로 지나간 턴 (예: 전투 시작 직후 긴 밤 즉시 행동) — 개수에는 넣지 않음
        const done = (s.autoDone || []).slice(-6);
        if (s.current !== null && !s.ended) {
            out.push({ ui: s.current, name: s.units[s.current].name, at: t, now: true });
        }
        const avs = s.units.map((u, i) => {
            if (u.departed) return Infinity;
            if (i !== s.current || s.ended) return u.av;
            // 지금 턴인 캐릭터: 턴이 끝나면 행동 값이 초기화되고, 대기 중인 행동 게이지 증가가 적용된다
            const base = u.bonusActive && u.savedAv !== null ? u.savedAv : 10000 / u.spd;
            return Math.max(0, base - (10000 / u.spd) * ((u.pendingAdvance || 0) / 100));
        });
        const ents = s.entities.map(e => ({ ...e }));
        let guard = 0;
        while (out.length < maxItems && guard++ < 200) {
            let best = null;
            avs.forEach((v, i) => { if (v !== Infinity && (!best || v < best.av - 1e-9)) best = { kind: 'unit', i, av: v }; });
            ents.forEach((e, i) => { if (!best || e.av < best.av - 1e-9) best = { kind: 'entity', i, av: e.av }; });
            if (!best) break;
            const dt = best.av;
            t += dt;
            for (let i = 0; i < avs.length; i++) if (avs[i] !== Infinity) avs[i] -= dt;
            ents.forEach(e => { e.av -= dt; });
            if (best.kind === 'entity') {
                const e = ents[best.i];
                out.push({ ui: e.owner, name: e.label, at: t, entity: true, summon: e.kind === 'summon', boss: e.kind === 'boss', recover: e.kind === 'recover' });
                if (e.kind === 'aha' || e.kind === 'boss') e.av = 10000 / e.spd;          // 아하·보스는 계속 반복
                else if (--e.turns > 0) e.av = 10000 / e.spd;
                else ents.splice(best.i, 1);
            } else {
                out.push({ ui: best.i, name: s.units[best.i].name, at: t });
                avs[best.i] = 10000 / s.units[best.i].spd;
            }
        }
        return done.concat(out);
    }

    // t AV가 몇 라운드인지 (경계 AV는 앞 라운드: 300.0 AV 행동 = 0라운드)
    roundOf(t) { const k = this.roundEnds.findIndex(e => t <= e + 1e-9); return k < 0 ? this.roundEnds.length - 1 : k; }
    remainingAV() { return Math.max(0, this.avLimit - this.state.t); }
}
