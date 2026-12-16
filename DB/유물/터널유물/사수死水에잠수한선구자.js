export const 사수에잠수한선구자 = {
    name: "사수(死水)에 잠수한 선구자",
    type: "tunnel",
    effect2pc: "디버프 상태의 영향을 받은 적에게 가하는 피해가 12% 증가한다",
    effect4pc: "치명타 확률이 4% 증가하고 장착한 캐릭터가 2/3개 이상의 디버프 효과에 빠진 적에게 가하는 치명타 피해가 8%/12% 증가한다. 장착한 캐릭터가 적에게 디버프 효과 부여 시 상기 효과가 100% 증가한다, 지속 시간: 1턴"
};

사수에잠수한선구자.set2Buffs = {
};
사수에잠수한선구자.set4Buffs = {
    "치명타 확률": 4
};

사수에잠수한선구자.combat = ["2pc.vsDebuffedDmgBonus:12", "4pc.condTargetDebuffsAtLeast:2|3", "4pc.condCritDmg:8|12", "4pc.debuffApplyBoost:100", "4pc.boostDuration:1"];