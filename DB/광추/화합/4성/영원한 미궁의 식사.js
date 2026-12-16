export const 영원한미궁의식사 = {
        name: "영원한 미궁의 식사", rarity: "4성", path: "화합",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "맛있는 냄새", desc: "장착한 캐릭터의 공격력이 16%/20%/24%/28%/32% 증가한다. 장착한 캐릭터가 전투 스킬 발동 후 공격력이 8%/10%/12%/14%/16% 증가한다, 해당 효과 최대 중첩수: 3스택" }
};

영원한미궁의식사.autoBuffs = {
    "공격력": [16, 20, 24, 28, 32]
};

영원한미궁의식사.combat = ["skillAtkPct:8|10|12|14|16", "skillAtkMaxStacks:3"];