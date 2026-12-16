export const 무너진행복 = {
        name: "무너진 행복", rarity: "3성", path: "파멸",
        baseStats: { hp: 846, atk: 370, def: 198 },
        skill: { name: "토벌", desc: "장착한 캐릭터는 현재 HP 백분율이 50%보다 높은 적을 공격할 경우 가하는 피해가 20%/25%/30%/35%/40% 증가한다" }
};

무너진행복.combat = ["condTargetHpAbove:50", "condDmgBonus:20|25|30|35|40"];