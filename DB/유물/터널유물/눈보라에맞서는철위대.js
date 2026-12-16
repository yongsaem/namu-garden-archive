export const 눈보라에맞서는철위대 = {
    name: "눈보라에 맞서는 철위대",
    type: "tunnel",
    effect2pc: "받는 피해 8% 감소",
    effect4pc: "턴 시작 시 장착한 캐릭터의 현재 HP 백분율이 50% 이하일 경우, 자신 HP 최대치 8%만큼의 HP를 회복하고 에너지를 5pt 회복한다."
};

눈보라에맞서는철위대.set2Buffs = {
};
눈보라에맞서는철위대.set4Buffs = {
};

눈보라에맞서는철위대.combat = ["2pc.dmgReduction:8", "4pc.turnStartCondSelfHpAtMost:50", "4pc.turnStartHealMaxHp:8", "4pc.turnStartEnergy:5"];