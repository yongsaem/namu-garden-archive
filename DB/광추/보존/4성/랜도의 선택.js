export const 랜도의선택 = {
        name: "랜도의 선택", rarity: "4성", path: "보존",
        baseStats: { hp: 952, atk: 423, def: 396 },
        skill: { name: "빠른 세월", desc: "장착한 캐릭터가 피격될 확률이 증가하고 받는 피해가 16%/18%/20%/22%/24% 감소한다" }
};

랜도의선택.combat = ["aggroUp:true", "dmgReduction:16|18|20|22|24"];