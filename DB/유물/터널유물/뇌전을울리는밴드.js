export const 뇌전을울리는밴드 = {
    name: "뇌전을 울리는 밴드",
    type: "tunnel",
    effect2pc: "번개 속성 피해 10% 증가",
    effect4pc: "장착한 캐릭터는 전투 스킬 발동 시 공격력이 20% 증가한다. 지속 시간: 1턴"
};

뇌전을울리는밴드.set2Buffs = {
    "번개 속성 피해 증가": 10
};
뇌전을울리는밴드.set4Buffs = {
};

뇌전을울리는밴드.combat = ["4pc.skillAtkPct:20", "4pc.skillAtkDuration:1"];