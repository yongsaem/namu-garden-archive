export const 바람을쫓을때 = {
        name: "바람을 쫓을 때", rarity: "4성", path: "화합",
        baseStats: { hp: 1058, atk: 476, def: 396 },
        skill: { name: "허둥지둥", desc: "전투 진입 후 모든 아군이 가하는 격파 피해가 16%/18%/20%/22%/24% 증가한다. 같은 유형의 스킬 효과는 중복 적용되지 않는다" }
};

바람을쫓을때.combat = ["battleStartTeamBreakDmgBonus:16|18|20|22|24", "teamBuffStack:false"];