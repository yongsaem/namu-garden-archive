export const 바람과구름을가르는용맹함 = {
    name: "바람과 구름을 가르는 용맹함",
    type: "tunnel",
    effect2pc: "공격력 12% 증가",
    effect4pc: "장착한 캐릭터의 치명타 확률이 6% 증가하고, 장착한 캐릭터가 추가 공격 발동 시 필살기가 가하는 피해가 36% 증가한다. 지속 시간: 1턴"
};

바람과구름을가르는용맹함.set2Buffs = {
    "공격력": 12
};
바람과구름을가르는용맹함.set4Buffs = {
    "치명타 확률": 6
};

바람과구름을가르는용맹함.combat = ["4pc.followupUltDmgBonus:36", "4pc.buffDuration:1"];