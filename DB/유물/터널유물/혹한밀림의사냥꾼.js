export const 혹한밀림의사냥꾼 = {
    name: "혹한 밀림의 사냥꾼",
    type: "tunnel",
    effect2pc: "얼음 속성 피해 10% 증가",
    effect4pc: "장착한 캐릭터는 필살기 발동 시 치명타 피해가 25% 증가한다. 지속 시간: 2턴"
};

혹한밀림의사냥꾼.set2Buffs = {
    "얼음 속성 피해 증가": 10
};
혹한밀림의사냥꾼.set4Buffs = {
};

혹한밀림의사냥꾼.combat = ["4pc.ultCritDmg:25", "4pc.buffDuration:2"];