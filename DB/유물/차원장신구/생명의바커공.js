export const 생명의바커공 = {
    name: "생명의 바커 공",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 에너지 회복효율이 5% 증가한다. 장착한 캐릭터의 속도가 120 이상일 경우 전투 진입 시 즉시 행동 게이지가 40% 증가한다."
};

생명의바커공.set2Buffs = {
    "에너지 회복 효율": 5
};

생명의바커공.combat = ["condSpdAtLeast:120", "battleStartAdvance:40"];