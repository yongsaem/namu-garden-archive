export const 부러진용골 = {
    name: "부러진 용골",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 효과 저항이 10% 증가한다. 장착한 캐릭터의 효과 저항이 30% 이상일 경우 모든 아군의 치명타 피해가 10% 증가한다"
};

부러진용골.set2Buffs = {
    "효과 저항": 10
};

부러진용골.combat = ["condEffectResAtLeast:30", "teamCritDmg:10"];