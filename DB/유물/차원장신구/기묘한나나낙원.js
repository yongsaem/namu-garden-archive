export const 기묘한나나낙원 = {
    name: "기묘한 나나 낙원",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 치명타 피해가 16% 증가한다. 장착한 캐릭터가 소환한 목표가 있을 시, 치명타 피해가 추가로 32% 증가한다"
};

기묘한나나낙원.set2Buffs = {
    "치명타 피해": 16
};

기묘한나나낙원.combat = ["condSummonOnField:true", "condCritDmg:32"];