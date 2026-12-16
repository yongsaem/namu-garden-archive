export const 세상을진정시키지마 = {
        name: "세상을 진정시키지 마", rarity: "4성", path: "지식",
        baseStats: { hp: 846, atk: 476, def: 396 },
        skill: { name: "소리의 힘", desc: "장착한 캐릭터가 전투 진입 시 에너지가 즉시 20/23/26/29/32pt 회복하고, 대상의 필살기가 가하는 피해가 32%/40%/48%/56%/64% 증가한다" }
};

세상을진정시키지마.combat = ["battleStartEnergy:20|23|26|29|32", "ultDmgBonus:32|40|48|56|64"];