export const 은하함락의날 = {
        name: "은하 함락의 날", rarity: "4성", path: "지식",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "공략", desc: "장착한 캐릭터의 공격력이 16%/18%/20%/22%/24% 증가한다. 장착한 캐릭터가 공격 발동 후 피격된 적 2기 이상이 대응하는 약점 속성을 보유하고 있으면 장착한 캐릭터의 치명타 피해가 20%/25%/30%/35%/40% 증가한다, 지속 시간: 2턴" }
};

은하함락의날.autoBuffs = {
    "공격력": [16, 18, 20, 22, 24]
};

은하함락의날.combat = ["condHitWeakEnemiesAtLeast:2", "condCritDmg:20|25|30|35|40", "condDuration:2"];