export const 우주대사업 = {
        name: "우주 대사업", rarity: "4성", path: "지식",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "상호 이익", desc: "장착한 캐릭터의 공격력이 8%/10%/12%/14%/16% 증가한다. 적이 서로 다른 속성의 약점을 1개 보유할 때마다 장착한 캐릭터가 대상에게 가하는 피해가 4%/5%/6%/7%/8% 증가하며, 최대 7개까지 계산한다" }
};

우주대사업.autoBuffs = {
    "공격력": [8, 10, 12, 14, 16]
};

우주대사업.combat = ["dmgBonusPerTargetWeakness:4|5|6|7|8", "maxWeaknessCount:7"];