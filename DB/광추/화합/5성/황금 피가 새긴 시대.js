export const 황금피가새긴시대 = {
        name: "황금 피가 새긴 시대", rarity: "5성", path: "화합",
        baseStats: { hp: 952, atk: 635, def: 463 },
        skill: { name: "정복", desc: "장착한 캐릭터의 공격력이 64%/80%/96%/112%/128% 증가한다. 필살기를 발동해 공격하면 전투 스킬 포인트를 1pt 회복하며, 장착한 캐릭터가 단일 아군 캐릭터에게 전투 스킬 발동 후 목표가 가하는 전투 스킬 피해가 54%/67.5%/81%/94.5%/108% 증가한다, 지속 시간: 3턴" }
};

황금피가새긴시대.autoBuffs = {
    "공격력": [64, 80, 96, 112, 128]
};

황금피가새긴시대.combat = ["ultAttackSP:+1", "skillOnSingleAllyTargetSkillDmgBonus:54|67.5|81|94.5|108", "skillOnSingleAllyDuration:3"];