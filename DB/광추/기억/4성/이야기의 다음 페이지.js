export const 이야기의다음페이지 = {
        name: "이야기의 다음 페이지", rarity: "4성", path: "기억",
        baseStats: { hp: 1058, atk: 370, def: 396 },
        skill: { name: "작성", desc: "장착한 캐릭터의 HP 최대치가 16%/20%/24%/28%/32% 증가한다. 장착한 캐릭터의 기억 정령이 공격하면 장착한 캐릭터와 기억 정령의 치유량이 12%/15%/18%/21%/24% 증가한다, 지속 시간: 1턴" }
};

이야기의다음페이지.autoBuffs = {
    "HP": [16, 20, 24, 28, 32]
};

이야기의다음페이지.combat = ["memoAttackHealBonus:12|15|18|21|24", "memoAttackTargets:selfAndMemo", "memoAttackDuration:1"];