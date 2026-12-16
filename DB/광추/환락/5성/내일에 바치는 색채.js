export const 내일에바치는색채 = {
        name: "내일에 바치는 색채", rarity: "5성", path: "환락",
        baseStats: { hp: 1058, atk: 476, def: 595 },
        skill: { name: "휘묵", desc: "장착한 캐릭터의 방어력이 48%/60%/72%/84%/96% 증가한다. 장착한 캐릭터가 모든 아군에게 환락 스킬 발동 시 모든 적이 받는 피해가 3턴 동안 22%/27.5%/33%/38.5%/44% 증가하고, 장착한 캐릭터의 에너지를 고정으로 10pt 회복하며, 모든 아군의 HP를 장착한 캐릭터 방어력의 10%/12.5%/15%/17.5%/20%만큼 회복한다" }
};

내일에바치는색채.autoBuffs = {
    "방어력": [48, 60, 72, 84, 96]
};

내일에바치는색채.combat = ["elationSkillOnAllAllies:true", "elationSkillAllEnemyDmgTaken:22|27.5|33|38.5|44", "elationSkillDuration:3", "elationSkillEnergy:10", "elationSkillEnergyFixed:true", "elationSkillTeamHealDefPct:10|12.5|15|17.5|20"];