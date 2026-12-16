export const 심연의고리 = {
        name: "심연의 고리", rarity: "3성", path: "공허",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "추궁", desc: "장착한 캐릭터가 감속 상태의 적에게 가하는 피해가 24%/30%/36%/42%/48% 증가한다" }
};

심연의고리.combat = ["condTargetState:감속", "condDmgBonus:24|30|36|42|48"];