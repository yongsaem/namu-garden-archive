export const 꿈같은유희속별을밝히는연극인 = {
    name: "꿈같은 유희 속 별을 밝히는 연극인",
    type: "tunnel",
    effect2pc: "속도 6% 증가",
    effect4pc: "장착한 캐릭터가 다른 단일 아군에게 전투 스킬 또는 필살기 발동 시, 스킬 목표의 환락도가 16% 증가한다, 지속 시간: 3턴, 장착한 캐릭터가 보유한 [훌륭한 솜씨에는 보상을]이 10pt 이상일 시 추가로 모든 아군의 치명타 피해를 12% 증가시킨다, 지속 시간: 3턴"
};

꿈같은유희속별을밝히는연극인.set2Buffs = {
    "속도": 6
};
꿈같은유희속별을밝히는연극인.set4Buffs = {
};

꿈같은유희속별을밝히는연극인.combat = ["4pc.skillOrUltOnOtherSingleAllyElation:16", "4pc.buffDuration:3", "4pc.condResourceName:훌륭한 솜씨에는 보상을", "4pc.condResourceAtLeast:10", "4pc.condTeamCritDmg:12", "4pc.condDuration:3"];