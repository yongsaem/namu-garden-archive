export const 또다시저승으로 = {
        name: "또다시 저승으로", rarity: "4성", path: "수렵",
        baseStats: { hp: 846, atk: 529, def: 330 },
        skill: { name: "용솟음", desc: "장착한 캐릭터의 치명타 확률이 12%/15%/18%/21%/24% 증가한다. 치명타 발동 후 16%/20%/24%/28%/32%의 고정 확률로 피격된 적이 보유한 버프 효과를 1개 해제한다. 해당 효과는 턴마다 1회만 발동할 수 있다" }
};

또다시저승으로.autoBuffs = {
    "치명타 확률": [12, 15, 18, 21, 24]
};

또다시저승으로.combat = ["critDispelChance:16|20|24|28|32", "critDispelCount:1", "critDispelOncePerTurn:true"];