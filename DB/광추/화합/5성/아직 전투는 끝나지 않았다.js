export const 아직전투는끝나지않았다 = {
        name: "아직 전투는 끝나지 않았다", rarity: "5성", path: "화합",
        baseStats: { hp: 1164, atk: 529, def: 463 },
        skill: { name: "계승자", desc: "장착한 캐릭터의 에너지 회복효율이 10%/12%/14%/16%/18% 증가하고, 아군에게 필살기 발동 시 전투 스킬 포인트를 1pt 회복한다. 해당 효과는 필살기를 2회 발동할 때마다 1회 발동할 수 있다. 장착한 캐릭터가 전투 스킬 발동 후 다음에 행동하는 다른 아군이 가하는 피해가 30%/35%/40%/45%/50% 증가한다. 지속 시간: 1턴" }
};

아직전투는끝나지않았다.autoBuffs = {
    "에너지 회복 효율": [10, 12, 14, 16, 18]
};

아직전투는끝나지않았다.combat = ["allyUltSP:+1", "allyUltSPEveryNthUlt:2", "skillNextAllyDmgBonus:30|35|40|45|50", "skillNextAllyDuration:1"];