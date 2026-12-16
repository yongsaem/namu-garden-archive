export const 흘러가는강가를따라 = {
        name: "흘러가는 강가를 따라", rarity: "5성", path: "공허",
        baseStats: { hp: 1058, atk: 635, def: 396 },
        skill: { name: "뱃사공", desc: "장착한 캐릭터의 치명타 피해가 36%/42%/48%/54%/60% 증가한다. 장착한 캐릭터가 적 명중 시 적을 [포영] 상태에 빠트린다. 지속 시간: 1턴. 장착한 캐릭터가 공격할 때마다 적 1기당 1회만 발동한다. 장착한 캐릭터가 [포영] 상태에 빠진 적에게 가하는 피해가 24%/28%/32%/36%/40% 증가하고, 필살기로 가하는 피해가 추가로 24%/28%/32%/36%/40% 증가한다." }
};

흘러가는강가를따라.autoBuffs = {
    "치명타 피해": [36, 42, 48, 54, 60]
};

흘러가는강가를따라.combat = ["debuffName:포영", "debuffTrigger:hit", "debuffDuration:1", "debuffOncePerEnemyPerAttack:true", "condDmgBonus:24|28|32|36|40", "condUltExtraDmgBonus:24|28|32|36|40"];