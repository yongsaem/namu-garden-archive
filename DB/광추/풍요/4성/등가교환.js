export const 등가교환 = {
        name: "등가교환", rarity: "4성", path: "풍요",
        baseStats: { hp: 952, atk: 423, def: 396 },
        skill: { name: "편안함", desc: "장착한 캐릭터의 턴 시작 시 랜덤으로 현재 에너지 백분율이 50% 미만인 다른 아군의 에너지를 8/10/12/14/16pt 회복한다" }
};

등가교환.combat = ["turnStartAllyEnergy:8|10|12|14|16", "turnStartTarget:randomOtherAllyEnergyBelow50"];