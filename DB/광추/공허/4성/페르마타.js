
export const 페르마타 = {
        name: "페르마타", rarity: "4성", path: "공허",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "쉼표", desc: "장착한 캐릭터의 격파 특수효과가 16%/20%/24%/28%/32% 증가하고, 감전이나 풍화 상태의 적에게 가하는 피해가 16%/20%/24%/28%/32% 증가한다. 해당 효과는 지속 피해에도 적용된다" }
};

페르마타.autoBuffs = {
    "격파 특수효과": [16, 20, 24, 28, 32]
};

페르마타.combat = ["condTargetState:감전|풍화", "condDmgBonus:16|20|24|28|32", "condAppliesToDot:true"];