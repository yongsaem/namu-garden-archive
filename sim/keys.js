// ==========================================
// ★ combat 키 해석 (키 사전)
// - 캐릭터: "e2SkillSP:-1", "passive2BattleStartAdvance:25%", "talentX:30|33|33%"
//   · 값의 | 구분 = 0돌/3돌/5돌 스킬 레벨 기준 (a|b|c)
// - 광추: "key:a|b|c|d|e" = 중첩 1~5
// - 유물: "2pc.key:값", "4pc.key:값" (차원장신구는 접두어 없음 = 2세트)
// ==========================================

// 첫 글자만 소문자로 (SPMaxBonus 처럼 대문자 약어로 시작하면 그대로 둔다)
const lowerFirst = s => (!s || (s.length > 1 && s[1] === s[1].toUpperCase() && /[A-Z]/.test(s[1]))) ? s : s[0].toLowerCase() + s.slice(1);

// "key:value" → { key, value }
export function splitEntry(entry) {
    const i = entry.indexOf(':');
    if (i < 0) return { key: entry, value: '' };
    return { key: entry.slice(0, i), value: entry.slice(i + 1) };
}

// 성혼 → 스킬 레벨 단계 (0돌~2돌: 0, 3~4돌: 1, 5돌~: 2)
export function eidolonTier(eidolon) {
    return eidolon >= 5 ? 2 : eidolon >= 3 ? 1 : 0;
}

// "30|33|33%" 에서 idx번째 값을 숫자로. % 표시는 isPct로 알려준다
export function pickValue(value, idx = 0) {
    const str = String(value);
    const parts = str.split('|');
    const raw = parts[Math.min(idx, parts.length - 1)];
    const isPct = str.includes('%');
    const n = parseFloat(raw.replace('%', '').replace('+', ''));
    return { n: Number.isFinite(n) ? n : null, isPct, raw };
}

// 캐릭터 combat 키의 출처 접두어 해석
//  e1~e6 → 성혼 조건, passive1~4 → 행적(80레벨 고정이라 항상 적용), technique → 비술 사용 시
export function decodeCharacterKey(key) {
    let m = key.match(/^e([1-6])(.+)$/);
    if (m) return { gate: 'eidolon', need: +m[1], body: lowerFirst(m[2]) };
    m = key.match(/^passive([1-4])(.+)$/);
    if (m) return { gate: 'trace', need: +m[1], body: lowerFirst(m[2]) };
    m = key.match(/^technique(.+)$/);
    if (m) return { gate: 'technique', need: 0, body: lowerFirst(m[1]) };
    return { gate: 'base', need: 0, body: key };
}

// ★ 표준 효과 사전: 출처 접두어를 뗀 키 → 엔진이 쓰는 표준 효과
//   op 목록
//   - startAdvance     : 전투 시작 시 자신의 행동 게이지 n% 증가
//   - startEnergy      : 전투 시작 시 자신의 에너지 n 회복 (에너지 회복효율 적용)
//   - startEnergyFloor : 전투 시작 시 에너지가 최대치의 n% 미만이면 n%로
//   - startSP          : 전투 시작 시 전투 스킬 포인트 n 회복
//   - startTeamEnergy  : 전투 시작 시 모든 아군 에너지 n 회복
//   - spMax            : 전투 스킬 포인트 최대치 n 증가
//   - actionSP         : 해당 행동의 SP 변화량 (action 필드에 행동 이름)
export const KEY_RULES = [
    { re: /^(battleStart|waveStart)?(Self)?Advance$/i, gates: ['trace', 'technique', 'eidolon'], op: 'startAdvance' },
    { re: /^battleStartSelfAdvance$|^selfAdvance$/, gates: ['technique'], op: 'startAdvance' },
    { re: /^(battleStart|waveStart)Energy$/, gates: ['trace', 'technique', 'eidolon', 'base'], op: 'startEnergy' },
    { re: /^energy$/, gates: ['technique'], op: 'startEnergy' },
    { re: /^battleStartEnergyFloor$/, gates: ['trace', 'eidolon', 'base'], op: 'startEnergyFloor' },
    { re: /^battleStartSP$/, gates: ['technique', 'trace', 'eidolon', 'base'], op: 'startSP' },
    { re: /^battleStartTeamEnergy$/, gates: ['technique', 'trace', 'eidolon', 'base'], op: 'startTeamEnergy' },
    { re: /^SPMaxBonus$/, gates: ['trace', 'eidolon', 'base'], op: 'spMax' },
];

// talentBattleStartEnergy 처럼 base 키 안에 talent 접두어가 붙은 경우도 처리
function stripSkillPrefix(body) {
    const m = body.match(/^talent(.+)$/);
    return m ? lowerFirst(m[1]) : body;
}

// 캐릭터의 행동 목록 (energy 배열에 있는 이름) 중 SP 키로 쓰일 수 있는 것
export function actionSPKey(body, actions) {
    const m = body.match(/^(.+)SP$/);
    if (!m) return null;
    const act = m[1];
    return actions.includes(act) ? act : null;
}

// 캐릭터 한 명의 combat 배열 → 표준 효과 목록 + 처리 못 한 키 목록
export function parseCharacterCombat(combat, actions, { eidolon = 0, useTech = true } = {}) {
    const tier = eidolonTier(eidolon);
    const effects = [];
    const unhandled = [];
    for (const entry of combat || []) {
        const { key, value } = splitEntry(entry);
        const d = decodeCharacterKey(key);
        if (d.gate === 'eidolon' && eidolon < d.need) continue;
        if (d.gate === 'technique' && !useTech) continue;

        // 행동별 SP (basicSP, skillSP, enhancedBasic2SP, e6EnhancedBasicSP ...)
        const spAct = (d.gate === 'base' || d.gate === 'eidolon') ? actionSPKey(d.body, actions) : null;
        if (spAct) {
            const v = pickValue(value, tier);
            if (v.n !== null) effects.push({ op: 'actionSP', action: spAct, n: v.n, gate: d.gate, need: d.need, src: entry });
            continue;
        }

        const body = d.gate === 'base' ? stripSkillPrefix(d.body) : d.body;
        const gateForRule = d.gate === 'base' && body !== d.body ? 'base' : d.gate;
        const rule = KEY_RULES.find(r => r.re.test(body) && r.gates.includes(gateForRule));
        if (!rule) { unhandled.push(entry); continue; }
        const v = pickValue(value, tier);
        if (v.n === null) { unhandled.push(entry); continue; }
        effects.push({ op: rule.op, n: v.n, isPct: v.isPct, gate: d.gate, need: d.need, src: entry });
    }
    return { effects, unhandled };
}
