export const 팔로우를부탁해 = {
        name: "팔로우를 부탁해!", rarity: "4성", path: "수렵",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "좋아요도 안 하고 가려고?", desc: "장착한 캐릭터의 일반 공격 혹은 전투 스킬이 가하는 피해가 24%/30%/36%/42%/48% 증가하며, 장착한 캐릭터의 현재 에너지가 에너지 최대치일 시, 해당 효과는 추가로 24%/30%/36%/42%/48% 증가한다" }
};

팔로우를부탁해.combat = ["basicDmgBonus:24|30|36|42|48", "skillDmgBonus:24|30|36|42|48", "condFullEnergyExtra:24|30|36|42|48"];