export const 땀은많이눈물은적게 = {
        name: "땀은 많이, 눈물은 적게", rarity: "4성", path: "기억",
        baseStats: { hp: 1058, atk: 529, def: 198 },
        skill: { name: "와서 훈련해!", desc: "장착한 캐릭터의 치명타 확률이 12%/14%/16%/18%/20% 증가하며, 장착한 캐릭터의 기억 정령이 필드에 있을 시 장착한 캐릭터와 기억 정령이 가하는 피해가 24%/27%/30%/33%/36% 증가한다" }
};

땀은많이눈물은적게.autoBuffs = {
    "치명타 확률": [12, 14, 16, 18, 20]
};

땀은많이눈물은적게.combat = ["condMemoOnField:true", "condSelfMemoDmgBonus:24|27|30|33|36"];