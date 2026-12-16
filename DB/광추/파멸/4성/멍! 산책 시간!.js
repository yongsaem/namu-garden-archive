export const 멍산책시간 = {
        name: "멍! 산책 시간!", rarity: "4성", path: "파멸",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "튀어!", desc: "장착한 캐릭터의 공격력이 10%/12.5%/15%/17.5%/20% 증가하고, 연소나 열상 상태의 적에게 가하는 피해가 16%/20%/24%/28%/32% 증가한다. 해당 효과는 지속 피해에도 적용된다" }
};

멍산책시간.autoBuffs = {
    "공격력": [10, 12.5, 15, 17.5, 20]
};

멍산책시간.combat = ["condTargetState:연소|열상", "condDmgBonus:16|20|24|28|32", "condAppliesToDot:true"];