export const 회전을멈춘살소토 = {
    name: "회전을 멈춘 살소토",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 치명타 확률이 8% 증가한다. 장착한 캐릭터의 치명타 확률이 50% 이상일 경우, 필살기와 추가 공격이 가하는 피해가 15% 증가한다"
};

회전을멈춘살소토.set2Buffs = {
    "치명타 확률": 8
};

회전을멈춘살소토.combat = ["condCritRateAtLeast:50", "ultFollowupDmgBonus:15"];