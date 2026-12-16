export const 천재들의안부인사 = {
        name: "천재들의 안부 인사", rarity: "4성", path: "기억",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "축하해", desc: "장착한 캐릭터의 공격력이 16%/20%/24%/28%/32% 증가하며, 장착한 캐릭터가 필살기 발동 후 장착한 캐릭터와 기억 정령이 가하는 일반 공격 피해가 20%/25%/30%/35%/40% 증가한다, 지속 시간: 3턴" }
};

천재들의안부인사.autoBuffs = {
    "공격력": [16, 20, 24, 28, 32]
};

천재들의안부인사.combat = ["ultBasicDmgBonus:20|25|30|35|40", "ultTargets:selfAndMemo", "ultDuration:3"];