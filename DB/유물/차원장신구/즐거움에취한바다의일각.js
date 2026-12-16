export const 즐거움에취한바다의일각 = {
    name: "즐거움에 취한 바다의 일각",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 공격력이 12% 증가한다. 장착한 캐릭터의 공격력이 2400/3600 이상일 시 가하는 지속 피해가 추가로 12%/24% 증가한다"
};

즐거움에취한바다의일각.set2Buffs = {
    "공격력": 12
};

즐거움에취한바다의일각.combat = ["condAtkThresholds:2400|3600", "condDotDmgBonus:12|24"];