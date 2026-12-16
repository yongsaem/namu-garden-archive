export const 과거와미래 = {
        name: "과거와 미래", rarity: "4성", path: "화합",
        baseStats: { hp: 952, atk: 423, def: 396 },
        skill: { name: "옛날 연", desc: "장착한 캐릭터가 전투 스킬 발동 후 다음에 행동하는 다른 아군이 가하는 피해가 16%/20%/24%/28%/32% 증가한다. 지속 시간: 1턴" }
};

과거와미래.combat = ["skillNextAllyDmgBonus:16|20|24|28|32", "skillNextAllyDuration:1"];