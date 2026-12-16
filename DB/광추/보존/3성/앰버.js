export const 앰버 = {
        name: "앰버", rarity: "3성", path: "보존",
        baseStats: { hp: 846, atk: 264, def: 330 },
        skill: { name: "정체", desc: "장착한 캐릭터의 방어력이 16%/20%/24%/28%/32% 증가한다. 장착한 캐릭터의 현재 HP 백분율이 50% 미만일 경우 방어력이 추가로 16%/20%/24%/28%/32% 증가한다" }
};

앰버.autoBuffs = {
    "방어력": [16, 20, 24, 28, 32]
};

앰버.combat = ["condSelfHpBelow:50", "condDefPct:16|20|24|28|32"];