export const 인사록음률사냥 = {
        name: "인사록•음률 사냥", rarity: "4성", path: "파멸",
        baseStats: { hp: 1058, atk: 476, def: 264 },
        skill: { name: "공연 시작!", desc: "장착한 캐릭터의 HP 최대치가 12%/15%/18%/21%/24% 증가하고, 자신의 HP를 잃거나 회복하면 치명타 피해가 18%/22.5%/27%/31.5%/36% 증가한다, 지속 시간: 2턴, 해당 효과는 턴마다 1회만 발동한다" }
};

인사록음률사냥.autoBuffs = {
    "HP": [12, 15, 18, 21, 24]
};

인사록음률사냥.combat = ["trigger:hpLost|healed", "triggerCritDmg:18|22.5|27|31.5|36", "triggerDuration:2", "triggerOncePerTurn:true"];