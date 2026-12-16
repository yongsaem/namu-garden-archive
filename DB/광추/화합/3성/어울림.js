export const 어울림 = {
        name: "어울림", rarity: "3성", path: "화합",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "가족", desc: "전투 진입 시, 모든 아군의 속도가 12/14/16/18/20pt 증가한다. 지속 시간: 1턴" }
};

어울림.combat = ["battleStartTeamSpdFlat:12|14|16|18|20", "battleStartDuration:1"];