export const 고행의길에다시오른사제 = {
    name: "고행의 길에 다시 오른 사제",
    type: "tunnel",
    effect2pc: "속도 6% 증가",
    effect4pc: "단일 아군에게 전투 스킬 또는 필살기 발동 시, 스킬 목표의 치명타 피해를 18% 증가시킨다, 지속 시간: 2턴, 해당 효과 최대 중첩수: 2회"
};

고행의길에다시오른사제.set2Buffs = {
    "속도": 6
};
고행의길에다시오른사제.set4Buffs = {
};

고행의길에다시오른사제.combat = ["4pc.skillOrUltOnSingleAllyCritDmg:18", "4pc.buffDuration:2", "4pc.buffMaxStacks:2"];