export const 신의순간의환락 = {
    name: "신의 순간의 환락",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 속도가 6% 증가한다. 장착한 캐릭터의 환락도가 40% 이상일 경우 전투 진입 시 즉시 행동 게이지가 40% 증가한다."
};

신의순간의환락.set2Buffs = {
    "속도": 6
};

신의순간의환락.combat = ["condElationAtLeast:40", "battleStartAdvance:40"];