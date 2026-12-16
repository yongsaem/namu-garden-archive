export const 나의탄생 = {
        name: "「나」의 탄생", rarity: "4성", path: "지식",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "그림 속 소녀", desc: "장착한 캐릭터의 추가 공격으로 가하는 피해가 24%/30%/36%/42%/48% 증가한다. 해당 적의 현재 HP 백분율이 50% 이하일 경우, 추가 공격으로 가하는 피해가 추가로 24%/30%/36%/42%/48% 증가한다" }
};

나의탄생.combat = ["followupDmgBonus:24|30|36|42|48", "condTargetHpAtMost:50", "condFollowupDmgBonus:24|30|36|42|48"];