export const 아공간이상사물수용소 = {
    name: "아공간 이상 사물 수용소",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 속도가 6% 증가하고, 장착한 캐릭터의 속도가 145 이상일 시 전투 진입 후 모든 아군의 격파 특수효과가 18% 증가하며, 해당 효과는 중첩되지 않는다."
};

아공간이상사물수용소.set2Buffs = {
    "속도": 6
};

아공간이상사물수용소.combat = ["condSpdAtLeast:145", "battleStartTeamBreakEffect:18", "teamBuffStack:false"];