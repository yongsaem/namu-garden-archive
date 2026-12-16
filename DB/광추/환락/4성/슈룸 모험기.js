export const 슈룸모험기 = {
        name: "슈룸 모험기", rarity: "4성", path: "환락",
        baseStats: { hp: 846, atk: 476, def: 396 },
        skill: { name: "난투", desc: "장착한 캐릭터의 환락도가 12%/14%/16%/18%/20% 증가한다. 장착한 캐릭터가 환락 스킬 발동 시, 모든 적이 받는 환락 피해가 6%/7%/8%/9%/10% 증가한다, 지속 시간: 2턴" }
};

슈룸모험기.autoBuffs = {
    "환락도": [12, 14, 16, 18, 20]
};

슈룸모험기.combat = ["elationSkillAllEnemyElationDmgTaken:6|7|8|9|10", "elationSkillDuration:2"];