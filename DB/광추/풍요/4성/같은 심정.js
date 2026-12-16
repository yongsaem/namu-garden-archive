export const 같은심정 = {
        name: "같은 심정", rarity: "4성", path: "풍요",
        baseStats: { hp: 952, atk: 423, def: 396 },
        skill: { name: "치료와 수리", desc: "장착한 캐릭터의 치유량이 10%/12.5%/15%/17.5%/20% 증가하고, 전투 스킬 발동 시 모든 아군의 에너지가 2/2.5/3/3.5/4pt 회복된다" }
};

같은심정.autoBuffs = {
    "치유량 보너스": [10, 12.5, 15, 17.5, 20]
};

같은심정.combat = ["skillTeamEnergy:2|2.5|3|3.5|4"];