export const 천경 = {
        name: "천경", rarity: "3성", path: "파멸",
        baseStats: { hp: 846, atk: 370, def: 198 },
        skill: { name: "파멸", desc: "장착한 캐릭터가 일반 공격과 전투 스킬로 가하는 피해가 20%/25%/30%/35%/40% 증가한다" }
};

천경.combat = ["basicDmgBonus:20|25|30|35|40", "skillDmgBonus:20|25|30|35|40"];