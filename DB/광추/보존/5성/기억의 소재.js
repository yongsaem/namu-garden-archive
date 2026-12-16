export const 기억의소재 = {
        name: "기억의 소재", rarity: "5성", path: "보존",
        baseStats: { hp: 1058, atk: 423, def: 529 },
        skill: { name: "간직", desc: "장착한 캐릭터의 효과 저항이 8%/10%/12%/14%/16% 증가한다. 장착한 캐릭터는 피격 후 자신이 실드를 보유하지 않았다면 장착한 캐릭터 HP 최대치 16%/20%/24%/28%/32%만큼의 실드를 획득한다. 지속 시간: 2턴. 해당 효과는 3턴마다 1회만 발동할 수 있다. 장착한 캐릭터가 실드를 보유하면 자신이 받는 피해가 12%/15%/18%/21%/24% 감소한다" }
};

기억의소재.autoBuffs = {
    "효과 저항": [8, 10, 12, 14, 16]
};

기억의소재.combat = ["trigger:hitWithoutShield", "triggerShieldMaxHp:16|20|24|28|32", "triggerShieldDuration:2", "triggerCooldown:3", "shieldedDmgReduction:12|15|18|21|24"];