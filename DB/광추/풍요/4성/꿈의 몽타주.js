export const 꿈의몽타주 = {
        name: "꿈의 몽타주", rarity: "4성", path: "풍요",
        baseStats: { hp: 952, atk: 423, def: 396 },
        skill: { name: "아카데믹 편집", desc: "장착한 캐릭터의 속도가 8%/9%/10%/11%/12% 증가하고, 약점 격파 상태의 적을 공격하면 에너지를 3/3.5/4/4.5/5pt 회복하며, 해당 효과는 턴마다 최대 2회 발동한다" }
};

꿈의몽타주.autoBuffs = {
    "속도": [8, 9, 10, 11, 12]
};

꿈의몽타주.combat = ["condTargetState:약점 격파", "condAttackEnergy:3|3.5|4|4.5|5", "condMaxPerTurn:2"];