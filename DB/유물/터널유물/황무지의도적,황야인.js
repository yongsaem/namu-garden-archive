export const 황무지의도적황야인 = {
    name: "황무지의 도적, 황야인",
    type: "tunnel",
    effect2pc: "허수 속성 피해 10% 증가",
    effect4pc: "장착한 캐릭터가 디버프 효과에 빠진 적에게 피해를 가할 시 치명타 확률이 10% 증가한다. 속박 상태에 빠진 적에게 피해를 가할 시 치명타 피해가 20% 증가한다."
};

황무지의도적황야인.set2Buffs = {
    "허수 속성 피해 증가": 10
};
황무지의도적황야인.set4Buffs = {
};

황무지의도적황야인.combat = ["4pc.vsDebuffedCritRate:10", "4pc.vsImprisonedCritDmg:20"];