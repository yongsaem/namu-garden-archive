export const 알찬열매 = {
        name: "알찬 열매", rarity: "3성", path: "풍요",
        baseStats: { hp: 952, atk: 317, def: 198 },
        skill: { name: "감미", desc: "전투 시작 시 즉시 모든 아군의 에너지를 6/7.5/9/10.5/12pt 회복한다" }
};

알찬열매.combat = ["battleStartTeamEnergy:6|7.5|9|10.5|12"];