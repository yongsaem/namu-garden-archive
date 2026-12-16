export const 오늘도평화로운하루 = {
        name: "오늘도 평화로운 하루", rarity: "4성", path: "지식",
        baseStats: { hp: 846, atk: 529, def: 330 },
        skill: { name: "폭풍전야", desc: "전투 진입 후 장착한 캐릭터의 에너지 최대치에 따라 장착한 캐릭터가 가하는 피해가 증가한다: 에너지 1pt당 0.2%/0.25%/0.3%/0.35%/0.4% 증가. 최대 160pt까지 계산한다" }
};

오늘도평화로운하루.combat = ["dmgBonusPerMaxEnergy:0.2|0.25|0.3|0.35|0.4", "maxEnergyCap:160"];