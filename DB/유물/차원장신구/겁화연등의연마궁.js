export const 겁화연등의연마궁 = {
    name: "겁화 연등의 연마궁",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 속도가 6% 증가한다. 장착한 캐릭터가 화염 속성 약점을 보유한 적을 명중하면 격파 특수효과가 40% 증가한다, 지속 시간: 1턴"
};

겁화연등의연마궁.set2Buffs = {
    "속도": 6
};

겁화연등의연마궁.combat = ["condTargetWeakness:화염", "hitBreakEffect:40", "hitDuration:1"];