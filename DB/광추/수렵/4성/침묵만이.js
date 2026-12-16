export const 침묵만이 = {
        name: "침묵만이", rarity: "4성", path: "수렵",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "기록", desc: "장착한 캐릭터의 공격력이 16%/20%/24%/28%/32% 증가한다. 필드 위의 적이 2명 이하일 경우, 장착한 캐릭터의 치명타 확률이 12%/15%/18%/21%/24% 증가한다" }
};

침묵만이.autoBuffs = {
    "공격력": [16, 20, 24, 28, 32]
};

침묵만이.combat = ["condEnemyCountAtMost:2", "condCritRate:12|15|18|21|24"];