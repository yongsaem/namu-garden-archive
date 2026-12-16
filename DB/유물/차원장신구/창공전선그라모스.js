export const 창공전선그라모스 = {
    name: "창공 전선 그라모스",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 공격력이 12% 증가한다. 장착한 캐릭터의 속도가 135/160 이상일 경우, 장착한 캐릭터가 가하는 피해가 12%/18% 증가한다"
};

창공전선그라모스.set2Buffs = {
    "공격력": 12
};

창공전선그라모스.combat = ["condSpdThresholds:135|160", "condDmgBonus:12|18"];