export const 불의먼곳에서 = {
        name: "불의 먼 곳에서", rarity: "4성", path: "파멸",
        baseStats: { hp: 1058, atk: 476, def: 264 },
        skill: { name: "폭연", desc: "장착한 캐릭터가 단일 공격에서 누적으로 잃은 HP가 최대 HP의 25%를 초과하거나, 자신이 단일 소모한 HP가 최대 HP의 25%를 초과할 시, 즉시 장착한 캐릭터 HP 최대치의 15%만큼 HP를 회복하고, 동시에 장착한 캐릭터가 가하는 피해가 25%/31.25%/37.5%/43.75%/50% 증가한다. 지속 시간: 2턴. 해당 효과는 3턴마다 최대 1회 발동한다" }
};

불의먼곳에서.combat = ["trigger:singleAttackHpLoss|singleHpConsume", "triggerThreshold:25", "triggerHeal:15", "triggerDmgBonus:25|31.25|37.5|43.75|50", "triggerDuration:2", "triggerCooldown:3"];