export const 피어나길기다리는꽃 = {
        name: "피어나길 기다리는 꽃", rarity: "4성", path: "화합",
        baseStats: { hp: 952, atk: 423, def: 396 },
        skill: { name: "잃지도, 잊지도 않으리", desc: "장착한 캐릭터의 공격력이 16%/20%/24%/28%/32% 증가한다. 전투 진입 시 운명의 길이 같은 아군 캐릭터가 2명 이상일 경우, 해당 캐릭터들의 치명타 피해가 16%/20%/24%/28%/32% 증가한다. 같은 유형의 스킬 효과는 중복 적용되지 않는다" }
};

피어나길기다리는꽃.autoBuffs = {
    "공격력": [16, 20, 24, 28, 32]
};

피어나길기다리는꽃.combat = ["condSamePathAlliesAtLeast:2", "condSamePathCritDmg:16|20|24|28|32", "teamBuffStack:false"];