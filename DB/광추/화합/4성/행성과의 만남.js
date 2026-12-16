export const 행성과의만남 = {
        name: "행성과의 만남", rarity: "4성", path: "화합",
        baseStats: { hp: 1058, atk: 423, def: 330 },
        skill: { name: "출발", desc: "전투 진입 후 아군이 장착한 캐릭터와 동일한 속성의 피해를 가할 시 가하는 피해가 12%/15%/18%/21%/24% 증가한다" }
};

행성과의만남.combat = ["battleStartTeamSameElementDmgBonus:12|15|18|21|24"];