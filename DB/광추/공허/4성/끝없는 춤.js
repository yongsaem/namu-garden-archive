export const 끝없는춤 = {
        name: "끝없는 춤", rarity: "4성", path: "공허",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "탐색", desc: "장착한 캐릭터의 치명타 확률이 8%/10%/12%/14%/16% 증가한다. 장착한 캐릭터가 방어력 감소 혹은 감속 상태의 적에게 가하는 치명타 피해가 24%/30%/36%/42%/48% 증가한다" }
};

끝없는춤.autoBuffs = {
    "치명타 확률": [8, 10, 12, 14, 16]
};

끝없는춤.combat = ["condTargetState:방어력 감소|감속", "condCritDmg:24|30|36|42|48"];