export const 불타는그림자 = {
        name: "불타는 그림자", rarity: "3성", path: "기억",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "미화", desc: "장착한 캐릭터가 처음으로 기억 정령 소환 시 전투 스킬 포인트를 1pt 회복하고 자신의 에너지를 12/14/16/18/20pt 회복한다" }
};

불타는그림자.combat = ["firstMemoSummonSP:+1", "firstMemoSummonEnergy:12|14|16|18|20"];