export const 대체할수없는것 = {
        name: "대체할 수 없는 것", rarity: "5성", path: "파멸",
        baseStats: { hp: 1164, atk: 582, def: 396 },
        skill: { name: "가족", desc: "장착한 캐릭터의 공격력이 24%/28%/32%/36%/40% 증가한다. 장착한 캐릭터는 적을 처치하거나 피격된 후 즉시 공격력 8%/9%/10%/11%/12%만큼의 HP를 회복하고, 가하는 피해가 24%/28%/32%/36%/40% 증가하며, 자신의 다음 턴이 끝날 때까지 지속된다. 해당 효과는 중첩될 수 없으며 턴마다 1회만 발동할 수 있다" }
};

대체할수없는것.autoBuffs = {
    "공격력": [24, 28, 32, 36, 40]
};

대체할수없는것.combat = ["trigger:kill|hit", "triggerHealAtkPct:8|9|10|11|12", "triggerDmgBonus:24|28|32|36|40", "triggerDuration:untilSelfNextTurnEnd", "triggerStack:false", "triggerOncePerTurn:true"];