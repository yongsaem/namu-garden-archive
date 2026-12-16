export const 강토개척 = {
        name: "강토 개척", rarity: "3성", path: "보존",
        baseStats: { hp: 952, atk: 264, def: 264 },
        skill: { name: "컴퍼니", desc: "장착한 캐릭터는 적의 약점을 격파할 시 자신 HP 최대치 12%/14%/16%/18%/20%만큼의 HP를 회복한다" }
};

강토개척.combat = ["weaknessBreakHealMaxHp:12|14|16|18|20"];