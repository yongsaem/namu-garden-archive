export const 먼길끝의귀로 = {
        name: "먼 길 끝의 귀로", rarity: "5성", path: "공허",
        baseStats: { hp: 952, atk: 476, def: 661 },
        skill: { name: "신생", desc: "장착한 캐릭터의 격파 특수효과가 60%/70%/80%/90%/100% 증가한다. 적의 약점이 격파될 시 100%의 기본 확률로 대상을 [타오름] 상태에 빠트리고 받는 격파 피해를 18%/21%/24%/27%/30% 증가시킨다, 지속 시간: 2턴. 해당 효과는 2스택 중첩 가능하다" }
};

먼길끝의귀로.autoBuffs = {
    "격파 특수효과": [60, 70, 80, 90, 100]
};

먼길끝의귀로.combat = ["debuffName:타오름", "debuffTrigger:weaknessBreak", "debuffChance:100", "debuffBreakDmgTaken:18|21|24|27|30", "debuffDuration:2", "debuffMaxStacks:2"];