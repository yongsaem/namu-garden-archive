export const 찰나에결정되는승리 = {
        name: "찰나에 결정되는 승리", rarity: "4성", path: "기억",
        baseStats: { hp: 846, atk: 476, def: 396 },
        skill: { name: "최후의 일격", desc: "장착한 캐릭터의 치명타 피해가 12%/15%/18%/21%/24% 증가하며, 장착한 캐릭터의 기억 정령이 아군에게 스킬 발동 시 모든 아군이 가하는 피해가 8%/10%/12%/14%/16% 증가한다, 지속 시간: 3턴" }
};

찰나에결정되는승리.autoBuffs = {
    "치명타 피해": [12, 15, 18, 21, 24]
};

찰나에결정되는승리.combat = ["memoAllySkillTeamDmgBonus:8|10|12|14|16", "memoAllySkillDuration:3"];