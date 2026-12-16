export const 섬뜩한밤 = {
        name: "섬뜩한 밤", rarity: "5성", path: "풍요",
        baseStats: { hp: 1164, atk: 476, def: 529 },
        skill: { name: "깊은 심호흡", desc: "장착한 캐릭터의 에너지 회복효율이 12%/14%/16%/18%/20% 증가한다. 아군이 필살기 발동 시, 장착한 캐릭터는 현재 HP 백분율이 가장 낮은 아군의 HP를 대상 HP 최대치의 10%/11%/12%/13%/14%만큼 회복시킨다. 장착한 캐릭터가 아군에게 치유 제공 시, 해당 아군의 공격력이 2.4%/2.8%/3.2%/3.6%/4% 증가한다. 해당 효과 최대 중첩수: 5스택. 지속 시간: 2턴" }
};

섬뜩한밤.autoBuffs = {
    "에너지 회복 효율": [12, 14, 16, 18, 20]
};

섬뜩한밤.combat = ["allyUltHealLowestMaxHp:10|11|12|13|14", "healGiveAtkPct:2.4|2.8|3.2|3.6|4", "healGiveMaxStacks:5", "healGiveDuration:2"];