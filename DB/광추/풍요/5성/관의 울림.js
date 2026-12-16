export const 관의울림 = {
        name: "관의 울림", rarity: "5성", path: "풍요",
        baseStats: { hp: 1164, atk: 582, def: 396 },
        skill: { name: "가시", desc: "장착한 캐릭터의 공격력이 24%/28%/32%/36%/40% 증가한다. 장착한 캐릭터가 공격을 발동하면 다른 적 1기를 명중할 때마다 에너지를 3/3.5/4/4.5/5pt 회복한다. 공격할 때마다 해당 방식으로 에너지를 최대 3회 회복한다. 장착한 캐릭터가 필살기를 발동하면 모든 아군의 속도가 12/14/16/18/20pt 증가한다. 지속 시간: 1턴" }
};

관의울림.autoBuffs = {
    "공격력": [24, 28, 32, 36, 40]
};

관의울림.combat = ["perOtherEnemyHitEnergy:3|3.5|4|4.5|5", "perAttackEnergyMaxTimes:3", "ultTeamSpdFlat:12|14|16|18|20", "ultDuration:1"];