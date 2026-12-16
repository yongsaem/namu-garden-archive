export const 천체차분기관 = {
    name: "천체 차분기관",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 치명타 피해가 16% 증가한다. 장착한 캐릭터의 치명타 피해가 120% 이상일 경우, 전투 진입 후 장착한 캐릭터의 치명타 확률이 60% 증가한다. 첫 공격 발동 후까지 지속하고 종료된다."
};

천체차분기관.set2Buffs = {
    "치명타 피해": 16
};

천체차분기관.combat = ["condCritDmgAtLeast:120", "battleStartCritRate:60", "buffRemoveOn:firstAttackEnd"];