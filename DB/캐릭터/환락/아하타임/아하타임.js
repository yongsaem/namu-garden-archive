const APPEARANCE = {
    "펄": 104, "효광": 116, "개척자·환락": 120, "스파키": 144, "에바네시아": 146, "어벤츄린웨이브": 156, "은랑LV.999": 999, "에이언즈아하": 0 };
const cleanName = value => String(value ?? "").replace(/[\s★·•・_\-]/g, "");
const isAha = c => ["에이언즈아하", "아하"].includes(cleanName(c?.name));
const isWave = c => ["어벤츄린웨이브", "수어벤", "수벤츄린"].includes(cleanName(c?.name));
const elationMembers = party => party.filter(c => c?.path === "환락");
const findAha = party => party.find(isAha);
const findWave = party => party.find(isWave);
const number = (value, fallback = NaN) => value != null && value !== "" && Number.isFinite(Number(value)) ? Number(value) : fallback;
const combatValue = (character, key) => character?.combat?.find(x =>
    typeof x === "string" && x.startsWith(`${key}:`))?.slice(key.length + 1);
const nonnegative = value => Math.max(0, number(value, 0));

function validateParty(party) {
    if (!Array.isArray(party) || party.length !== 4 || party.some(x => !x || typeof x !== "object")) {
        throw new Error("아하 타임에는 4명으로 구성된 전투용 파티가 필요합니다.");
    }
    return party;
}

function finalSpeed(character) {
    const value = number(character.finalSpeed ?? character.finalSpd);
    if (!(value > 0)) throw new Error(`${character.name}: 1~4번 탭의 최종 속도를 finalSpeed로 전달해야 합니다.`);
    return value;
}

function ahaBaseSpeed(party) {
    const aha = findAha(party);
    if (!aha) return 80;

    // 이미 기본 속도 증가(아하 전용 광추 등)가 합산된 수치를 받는다.
    // 원본 baseStats.spd(94)는 광추가 없는 기본 폴백일 뿐이다.
    const base = number(aha.ahaTimeBaseSpeed ?? aha.effectiveBaseSpeed ?? aha.baseSpd ?? aha.baseSpeed,
        number(aha.baseStats?.spd, 94));

    if (!(base > 0)) throw new Error("아하의 적용 기본 속도가 올바르지 않습니다.");
    return base;
}

function eidolon(character, battle) {
    return number(character?.eidolonLevel ?? character?.eidolon ?? battle?.eidolonLevels?.[character?.name], 0);
}

function myriadActive(party, battle = {}) {
    const aha = findAha(party);
    return !!aha && (battle.ahaMyriadActive === true || battle.elationMyriadActive === true ||
        aha.myriadActive === true || aha.statuses?.includes?.("환락만상") === true);
}

function waveConditions(party, battle = {}) {
    const wave = findWave(party), aha = findAha(party);
    const elations = elationMembers(party);

    const solo = !!wave && wave.path === "환락" && elations.length === 1;
    const ascendedDuo = !!wave && !!aha && wave.path === "환락" &&
        elations.length === 2 && myriadActive(party, battle);
    const ahaE2 = ascendedDuo && eidolon(aha, battle) >= 2;

    return {
        wave, solo, ascendedDuo, ahaE2, speedStackEligible: solo || ascendedDuo,
        teamSpeedPercent: ascendedDuo ? (ahaE2 ? 0.25 : 0.15) : 0
    };
}

function appearanceOrder(character) {
    if (isAha(character)) return 0;

    const value = character.elationOrder ?? combatValue(character, "elationOrder") ?? APPEARANCE[character.name] ?? APPEARANCE[cleanName(character.name)];
    const order = number(value);

    if (!Number.isFinite(order)) throw new Error(`${character.name}: combat에 elationOrder:번호가 필요합니다.`);
    return order;
}

/** 출연번호 오름차순. 에이언즈★아하는 번호 0이더라도 맨 마지막. */
export function getAhaSkillOrder(party) {
    validateParty(party);

    const list = elationMembers(party).map(character => ({
        character, order: appearanceOrder(character)
    }));

    if (new Set(list.map(x => x.order)).size !== list.length) {
        throw new Error("환락 출연번호가 중복되었습니다.");
    }

    list.sort((a, b) => Number(isAha(a.character)) - Number(isAha(b.character)) || a.order - b.order);
    return list.map(x => x.character);
}

/** 80(or 아하의 적용 기본 속도) + 최종속도 상위 20%/10%/5%/2.5% + 수어벤 아하 전용 가속. */
export function calculateAhaSpeed(party, { extraSpeed = 0, battle = {} } = {}) {
    validateParty(party);

    const [s1, s2, s3, s4] = party.map(finalSpeed).sort((a, b) => b - a);
    const extra = number(extraSpeed);

    if (!Number.isFinite(extra)) throw new Error("아하의 추가 속도가 잘못되었습니다.");

    return ahaBaseSpeed(party) + s1 * .2 + s2 * .1 + s3 * .05 + s4 * .025 + extra;
}

/**
 * 5번 탭에서만 생성한다. 반드시 실제 파티가 환락 캐릭터를 포함해야 한다.
 * resolveCombatEvent({event, owner, actor, isPrimary, effects, party, battle, turn, source})
 * - owner: 각 특성/광추/유물 트리거를 검사하는 캐릭터.
 * - actor: 환락 스킬 실제 발동자. isPrimary는 owner === actor.
 * - 이미 ahaTime에서 갱신한 자원은 effects.alreadyAppliedByAhaTime === true.
 */
export function createAhaTime({ getParty, getBattle, resolveCombatEvent = () => {}, tabNumber = 5 } = {}) {
    if (tabNumber !== 5) return null;

    if (typeof getParty !== "function" || typeof getBattle !== "function" ||
        typeof resolveCombatEvent !== "function") {
        throw new Error("getParty, getBattle, resolveCombatEvent에는 함수가 필요합니다.");
    }

    const partyNow = () => validateParty(getParty());
    if (!elationMembers(partyNow()).length) return null;

    let remainingDistance = 10000; // 남은 행동 거리. 속도가 바뀌어도 거리 자체는 유지.
    let waveSpeedStacks = 0;
    let naturalTurns = 0;
    let running = false;

    const event = (name, actor = null, effects = null, turn = null) => {
        const party = partyNow(), battle = getBattle();

        for (const owner of party) {
            resolveCombatEvent({
                event: name, owner, actor, isPrimary: actor === owner,
                effects, party, battle, turn, source: "ahaTime"
            });
        }
    };

    const getTurnInfo = () => {
        const party = partyNow();
        if (!elationMembers(party).length) return null;

        const battle = getBattle();
        const conditions = waveConditions(party, battle);
        const speed = calculateAhaSpeed(party, { extraSpeed: 25 * waveSpeedStacks, battle });

        return {
            speed, baseSpeed: ahaBaseSpeed(party), actionValue: 10000 / speed,
            remainingAV: remainingDistance / speed, ready: remainingDistance <= 1e-8,
            waveSpeedBonus: 25 * waveSpeedStacks, naturalTurns,

            // 이 값은 5번 탭의 전투 버프 계산기가 적용할 정보다.
            // 여기서는 재적용하지 않는다.
            waveTeamSpeedPercent: conditions.teamSpeedPercent,
            skillOrder: getAhaSkillOrder(party).map(c => c.name)
        };
    };

    // 5번 탭의 공통 전투 시계를 진행시킨다. 남은 AV가 0이면 run() 가능.
    const advanceTime = av => {
        if (!getTurnInfo()) return null;

        const elapsed = number(av);
        if (!Number.isFinite(elapsed) || elapsed < 0) {
            throw new Error("AV는 0 이상의 숫자여야 합니다.");
        }

        remainingDistance = Math.max(0, remainingDistance - getTurnInfo().speed * elapsed);
        return getTurnInfo();
    };

    /**
     * '다른 아군의 공격 1회 발동 후' 호출한다.
     * 다단 히트는 1회로 계산한다.
     *
     * 수어벤 기본 특성의 [열의] +1 등 일반 캐릭터 효과는 5번 탭의 combat 엔진 담당.
     *
     * 여기에서는 수어벤의 단독 환락 행적(+25 아하 속도, +2 보상, +1 공유 자원)과
     * 아하 환락만상 승격 추가 효과만 계산해 같은 효과의 이중 적용을 막는다.
     */
    const onAllyAttack = actor => {
        const party = partyNow(), battle = getBattle();
        const { wave, speedStackEligible, ascendedDuo, ahaE2 } = waveConditions(party, battle);
        const actorName = typeof actor === "string" ? actor : actor?.name;

        if (!speedStackEligible || !actorName || !party.some(c => cleanName(c.name) === cleanName(actorName)) ||
            cleanName(actorName) === cleanName(wave.name)) return null;

        waveSpeedStacks++;

        const sharedKey = myriadActive(party, battle) ? "pleasure" : "punchline";
        const bangerKey = myriadActive(party, battle) ? "enhancedBanger" : "banger";
        const extraHeat = ascendedDuo ? (ahaE2 ? 2 : 1) : 0;
        const extraShared = ascendedDuo ? (ahaE2 ? 2 : 1) : 0;

        const effects = {
            ahaSpeed: 25, banger: 2, sharedPoints: 1, extraShared,
            extraHeat, sharedResource: sharedKey, bangerResource: bangerKey,
            alreadyAppliedByAhaTime: true
        };

        // 이 파일이 직접 처리한 효과는 combat 엔진이 다시 적용하면 안 된다.
        const resources = battle.resources ??= {};
        const own = resources[wave.name] ??= {};

        own[bangerKey] = nonnegative(own[bangerKey]) + effects.banger;

        if (ascendedDuo) {
            own.heat = nonnegative(own.heat) + extraHeat;
        }

        battle[sharedKey] = nonnegative(battle[sharedKey]) + effects.sharedPoints + extraShared;

        event("wavePassiveAfterAllyAttack", actor, effects);

        return {
            ...effects,
            speed: getTurnInfo()?.speed,
            remainingAV: getTurnInfo()?.remainingAV
        };
    };

    /** 일반 아하 타임은 AV 준비 상태에서만. 효광 등 보너스 아하 타임은 bonus:true. */
    const run = ({ bonus = false, fixedPunchline = null, consumePunchline = !bonus, source = null } = {}) => {
        if (running) {
            throw new Error("아하 타임 중첩 실행은 전투 이벤트 큐에서 처리해야 합니다.");
        }

        const info = getTurnInfo();
        if (!info) return null;

        if (!bonus && !info.ready) {
            throw new Error("아하의 남은 AV가 0이 되기 전에 일반 아하 타임을 실행할 수 없습니다.");
        }

        const battle = getBattle(), party = partyNow();
        const sharedKey = myriadActive(party, battle) ? "pleasure" : "punchline";
        const actual = nonnegative(battle[sharedKey]);
        const counted = fixedPunchline == null ? actual : number(fixedPunchline);

        if (!Number.isFinite(counted) || counted < 0) {
            throw new Error("집계 웃음/쾌감 포인트가 잘못되었습니다.");
        }

        const consumed = consumePunchline ? actual : 0;

        const turn = {
            bonus, source, speed: info.speed, actionValue: bonus ? 0 : info.actionValue,
            countedPunchline: counted, consumedPunchline: consumed, resource: sharedKey,
            skillOrder: info.skillOrder, waveSpeedBonus: info.waveSpeedBonus
        };

        running = true;

        try {
            event("beforeAhaTime", null, null, turn);

            if (consumePunchline) {
                battle[sharedKey] = Math.max(0, nonnegative(battle[sharedKey]) - consumed);
            }

            event("ahaTimeStart", null, null, turn);

            for (const actor of getAhaSkillOrder(party)) {
                event("beforeElationSkill", actor, null, turn);
                event("elationSkill", actor, null, turn);
                event("afterElationSkill", actor, null, turn);
            }

            // 환락만상 쾌감 포인트 반환(일반 아하 타임에만).
            // 별도 데미지 연산 없음.
            if (myriadActive(party, battle) && consumePunchline && consumed > 0) {
                const refund = consumed * 0.1;

                battle[sharedKey] = Number((nonnegative(battle[sharedKey]) + refund).toFixed(8));

                event("ahaMyriadRefund", null, {
                    resource: sharedKey,
                    amount: refund,
                    alreadyAppliedByAhaTime: true
                }, turn);
            }

            event("ahaTimeEnd", null, null, turn);
            return turn;

        } finally {
            waveSpeedStacks = 0; // 수어벤 아하 전용 속도 효과는 아하 타임 종료 시 해제

            if (!bonus) {
                remainingDistance = 10000;
                naturalTurns++;
            }

            running = false;
        }
    };

    return {
        getTurnInfo,
        advanceTime,
        onAllyAttack,
        run,

        // 파티 속도 버프는 5번 탭에서 별도로,
        // 단 한 번만 finalSpeed에 합산해야 한다.
        getTeamSpeedBonusPercent: () => waveConditions(partyNow(), getBattle()).teamSpeedPercent,

        getTeamSpeedModifier: () => ({
            key: "waveMyriadTeamSpeed",
            mode: "baseSpeedPercent",
            percent: waveConditions(partyNow(), getBattle()).teamSpeedPercent
        })
    };
}
