export const 금단의열매를삼킨이단 = {
    name: "금단의 열매를 삼킨 이단",
    type: "tunnel",
    effect2pc: "치명타 피해 16% 증가",
    effect4pc: "장착한 캐릭터가 일반 공격으로 가하는 피해가 36% 증가한다. 장착한 캐릭터가 일반 공격 발동 시 장착한 캐릭터의 공격력이 20% 증가한다, 지속 시간: 2턴"
};

금단의열매를삼킨이단.set2Buffs = {
    "치명타 피해": 16
};
금단의열매를삼킨이단.set4Buffs = {
};

금단의열매를삼킨이단.combat = ["4pc.basicDmgBonus:36", "4pc.basicAtkPct:20", "4pc.basicAtkDuration:2"];