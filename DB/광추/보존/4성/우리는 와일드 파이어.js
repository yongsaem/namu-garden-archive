export const 우리는와일드파이어 = {
        name: "우리는 와일드 파이어", rarity: "4성", path: "보존",
        baseStats: { hp: 740, atk: 476, def: 463 },
        skill: { name: "눈물을 글썽이는 사람", desc: "전투 시작 시 모든 아군이 받는 피해가 8%/10%/12%/14%/16% 감소한다. 지속 시간: 5턴. 동시에 즉시 모든 아군이 각자 손실한 HP 30%/35%/40%/45%/50%만큼의 HP를 회복한다" }
};

우리는와일드파이어.combat = ["battleStartTeamDmgReduction:8|10|12|14|16", "battleStartDuration:5", "battleStartTeamHealLostHp:30|35|40|45|50"];