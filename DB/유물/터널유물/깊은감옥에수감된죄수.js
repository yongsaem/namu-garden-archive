export const 깊은감옥에수감된죄수 = {
    name: "깊은 감옥에 수감된 죄수",
    type: "tunnel",
    effect2pc: "공격력 12% 증가",
    effect4pc: "장착한 캐릭터가 적에게 피해를 가할 시 적이 받는 지속 피해 효과 1개마다 대상의 방어력을 6% 무시한다. 지속 피해 효과는 최대 3개까지 계산한다"
};

깊은감옥에수감된죄수.set2Buffs = {
    "공격력": 12
};
깊은감옥에수감된죄수.set4Buffs = {
};

깊은감옥에수감된죄수.combat = ["4pc.defIgnorePerTargetDot:6", "4pc.defIgnoreMaxDot:3"];