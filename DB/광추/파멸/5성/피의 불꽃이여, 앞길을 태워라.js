export const 피의불꽃이여앞길을태워라 = {
        name: "피의 불꽃이여, 앞길을 태워라", rarity: "5성", path: "파멸",
        baseStats: { hp: 1375, atk: 476, def: 396 },
        skill: { name: "조망", desc: "장착한 캐릭터의 HP 최대치가 18%/21%/24%/27%/30% 증가하고, 받는 치유량이 20%/25%/30%/35%/40% 증가한다. 전투 스킬 또는 필살기 발동 시 자신의 HP 최대치의 6%/6.5%/7%/7.5%/8%만큼 HP를 소모해 이번 공격으로 가하는 피해를 30%/35%/40%/45%/50% 증가시킨다. 해당 효과로 소모된 HP가 500pt보다 높을 경우 피해가 추가로 30%/35%/40%/45%/50% 증가한다.현재 HP가 부족하면 해당 효과는 장착한 캐릭터의 현재 HP를 최대 1pt까지 감소시킨다" }
};

피의불꽃이여앞길을태워라.autoBuffs = {
    "HP": [18, 21, 24, 27, 30]
};

피의불꽃이여앞길을태워라.combat = ["incomingHealBonus:20|25|30|35|40", "trigger:skill|ultimate", "triggerHpCost:6|6.5|7|7.5|8", "triggerDmgBonus:30|35|40|45|50", "condHpCostAbove:500", "condExtraDmgBonus:30|35|40|45|50", "hpCostFloor:1"];