export const 연옥을불사른새로운몸 = {
        name: "연옥을 불사른 새로운 몸", rarity: "5성", path: "공허",
        baseStats: { hp: 1376, atk: 423, def: 463 },
        skill: { name: "단련", desc: "장착한 캐릭터의 HP 최대치가 30%/37.5%/45%/52.5%/60% 증가하고, 장착한 캐릭터의 턴 시작 시 에너지를 고정으로 20pt 회복하며, 해당 효과는 웨이브마다 1회 발동한다. 장착한 캐릭터가 전투 스킬을 발동하여 공격 후, 목표를 2턴 동안 [연옥] 상태에 빠트린다. [연옥] 상태의 목표는 받는 치명타 피해가 30%/37.5%/45%/52.5%/60% 증가하고, 장착한 캐릭터에게 받는 치명타 피해가 추가로 30%/37.5%/45%/52.5%/60% 증가한다" }
};

연옥을불사른새로운몸.autoBuffs = {
    "HP": [30, 37.5, 45, 52.5, 60]
};

연옥을불사른새로운몸.combat = ["turnStartEnergy:20", "turnStartEnergyFixed:true", "turnStartEnergyPerWave:1", "debuffName:연옥", "debuffTrigger:skillAttack", "debuffDuration:2", "debuffCritDmgTaken:30|37.5|45|52.5|60", "debuffCritDmgTakenFromSelf:30|37.5|45|52.5|60"];