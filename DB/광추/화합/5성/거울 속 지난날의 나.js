export const 거울속지난날의나 = {
        name: "거울 속 지난날의 나", rarity: "5성", path: "화합",
        baseStats: { hp: 1058, atk: 529, def: 529 },
        skill: { name: "뼈에 사무치는 매화향", desc: "장착한 캐릭터의 격파 특수효과가 60%/70%/80%/90%/100% 증가한다. 장착한 캐릭터는 필살기 발동 후 모든 아군이 가하는 피해를 3턴 동안 24%/28%/32%/36%/40% 증가시키며, 장착한 캐릭터의 격파 특수효과가 150% 이상일 경우 전투 스킬 포인트를 1pt 회복한다.웨이브가 시작될 때마다 모든 아군은 즉시 에너지를 10/12.5/15/17.5/20pt 회복한다. 같은 유형의 스킬 효과는 중복 적용되지 않는다" }
};

거울속지난날의나.autoBuffs = {
    "격파 특수효과": [60, 70, 80, 90, 100]
};

거울속지난날의나.combat = ["ultTeamDmgBonus:24|28|32|36|40", "ultDuration:3", "condBreakEffectAtLeast:150", "condUltSP:+1", "waveStartTeamEnergy:10|12.5|15|17.5|20", "teamBuffStack:false"];