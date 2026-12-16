export const 오늘의행운 = {
        name: "오늘의 행운", rarity: "4성", path: "환락",
        baseStats: { hp: 952, atk: 529, def: 396 },
        skill: { name: "선택", desc: "장착한 캐릭터의 치명타 확률이 12%/14%/16%/18%/20% 증가한다. 장착한 캐릭터가 환락 스킬 발동 시 환락도가 12%/14%/16%/18%/20% 증가한다, 해당 효과 최대 중첩수: 2회" }
};

오늘의행운.autoBuffs = {
    "치명타 확률": [12, 14, 16, 18, 20]
};

오늘의행운.combat = ["elationSkillElation:12|14|16|18|20", "elationSkillMaxStacks:2"];