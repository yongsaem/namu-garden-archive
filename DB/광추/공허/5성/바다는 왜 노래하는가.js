export const 바다는왜노래하는가 = {
        name: "바다는 왜 노래하는가", rarity: "5성", path: "공허",
        baseStats: { hp: 952, atk: 635, def: 463 },
        skill: { name: "독주", desc: "장착한 캐릭터의 효과 명중이 40%/45%/50%/55%/60% 증가하고, 장착한 캐릭터가 부여한 디버프 효과에 빠진 적이 있을 시 대상을 80%의 기본 확률로 [혼미] 상태에 빠트린다, 지속 시간: 3턴, 같은 유형의 효과는 중첩되지 않는다. [혼미] 상태일 때 장착한 캐릭터가 부여한 디버프 효과 1개당 받는 지속 피해가 5%/6.25%/7.5%/8.75%/10% 증가한다, 해당 효과 최대 중첩수: 6스택, 아군의 공격을 받을 시 공격자의 속도가 10%/12.5%/15%/17.5%/20% 증가한다, 지속 시간: 3턴. 장착한 캐릭터가 전투 불능 상태에 빠질 시 모든 [혼미]를 해제한다" }
};

바다는왜노래하는가.autoBuffs = {
    "효과 명중": [40, 45, 50, 55, 60]
};

바다는왜노래하는가.combat = ["debuffName:혼미", "debuffCondTargetHasOwnDebuff:true", "debuffChance:80", "debuffDuration:3", "debuffStack:false", "debuffDotTakenPerOwnDebuff:5|6.25|7.5|8.75|10", "debuffDotTakenMaxStacks:6", "debuffAttackerSpdPct:10|12.5|15|17.5|20", "debuffAttackerSpdDuration:3", "debuffRemoveOn:selfDowned"];