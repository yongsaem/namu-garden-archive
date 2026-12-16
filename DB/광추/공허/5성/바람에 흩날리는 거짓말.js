export const 바람에흩날리는거짓말 = {
        name: "바람에 흩날리는 거짓말", rarity: "5성", path: "공허",
        baseStats: { hp: 952, atk: 582, def: 529 },
        skill: { name: "기만", desc: "장착한 캐릭터의 속도가 18%/21%/24%/27%/30% 증가한다. 장착한 캐릭터가 공격을 발동하면 120%의 기본 확률로 각 단일 적을 [망연] 상태에 빠트리며, [망연] 상태의 적은 방어력이 16%/18%/20%/22%/24% 감소한다, 지속 시간: 2턴. 장착한 캐릭터의 속도가 170 이상일 경우 120%의 기본 확률로 각 단일 적을 [도난] 상태에 빠트리며, [도난] 상태의 적은 방어력이 8%/9%/10%/11%/12% 감소한다, 지속 시간: 2턴. [망연] 또는 [도난]이 중복 부여될 경우, 가장 최근에 부여된 것만 적용된다" }
};

바람에흩날리는거짓말.autoBuffs = {
    "속도": [18, 21, 24, 27, 30]
};

바람에흩날리는거짓말.combat = ["debuffName:망연", "debuffTrigger:attack", "debuffChance:120", "debuffTargets:allEnemies", "debuffDefDown:16|18|20|22|24", "debuffDuration:2", "debuff2Name:도난", "debuff2CondSpdAtLeast:170", "debuff2Chance:120", "debuff2DefDown:8|9|10|11|12", "debuff2Duration:2", "debuffLatestOnly:true"];