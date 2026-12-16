export const 닿을수없는저편 = {
        name: "닿을 수 없는 저편", rarity: "5성", path: "파멸",
        baseStats: { hp: 1270, atk: 582, def: 330 },
        skill: { name: "불능", desc: "장착한 캐릭터의 치명타 확률이 18%/21%/24%/27%/30% 증가하고, HP 최대치가 18%/21%/24%/27%/30% 증가한다. 장착한 캐릭터가 피격되거나 자신의 HP를 소모한 후 가하는 피해가 24%/28%/32%/36%/40% 증가한다. 해당 효과는 장착한 캐릭터가 공격을 발동한 후 해제된다" }
};

닿을수없는저편.autoBuffs = {
    "치명타 확률": [18, 21, 24, 27, 30],
    "HP": [18, 21, 24, 27, 30]
};

닿을수없는저편.combat = ["trigger:hit|hpConsumed", "triggerDmgBonus:24|28|32|36|40", "triggerRemoveOn:attack"];