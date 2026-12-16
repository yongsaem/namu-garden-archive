export const 야경속에서 = {
        name: "야경 속에서", rarity: "5성", path: "수렵",
        baseStats: { hp: 1058, atk: 582, def: 463 },
        skill: { name: "꽃과 나비", desc: "장착한 캐릭터의 치명타 확률이 18%/21%/24%/27%/30% 증가한다. 장착한 캐릭터의 전투 중 속도가 100보다 높을 경우, 10pt 초과할 때마다 일반 공격 및 전투 스킬이 가하는 피해가 6%/7%/8%/9%/10% 증가하고, 필살기의 치명타 피해가 12%/14%/16%/18%/20% 증가한다. 최대 중첩수: 6스택" }
};

야경속에서.autoBuffs = {
    "치명타 확률": [18, 21, 24, 27, 30]
};

야경속에서.combat = ["spdThreshold:100", "spdStep:10", "perStepBasicSkillDmgBonus:6|7|8|9|10", "perStepUltCritDmg:12|14|16|18|20", "maxSteps:6"];