export const 합창 = {
        name: "합창", rarity: "3성", path: "화합",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "협력", desc: "전투 진입 후 모든 아군의 공격력이 8%/9%/10%/11%/12% 증가한다. 같은 유형의 스킬 효과는 중복 적용되지 않는다" }
};

합창.combat = ["battleStartTeamAtkPct:8|9|10|11|12", "teamBuffStack:false"];