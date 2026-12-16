export const 개선가를울리는영웅 = {
    name: "개선가를 울리는 영웅",
    type: "tunnel",
    effect2pc: "공격력 12% 증가",
    effect4pc: "장착한 캐릭터의 기억 정령이 필드에 있을 시 장착한 캐릭터의 속도가 6% 증가하고, 장착한 캐릭터의 기억 정령이 공격 시 장착한 캐릭터와 기억 정령의 치명타 피해가 30% 증가한다, 지속 시간: 2턴"
};

개선가를울리는영웅.set2Buffs = {
    "공격력": 12
};
개선가를울리는영웅.set4Buffs = {
};

개선가를울리는영웅.combat = ["4pc.condMemoOnField:true", "4pc.condSpdPct:6", "4pc.memoAttackCritDmg:30", "4pc.memoAttackTargets:selfAndMemo", "4pc.memoAttackDuration:2"];