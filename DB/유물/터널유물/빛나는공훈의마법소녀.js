export const 빛나는공훈의마법소녀 = {
    name: "빛나는 공훈의 마법 소녀",
    type: "tunnel",
    effect2pc: "치명타 피해 16% 증가",
    effect4pc: "장착한 캐릭터와 해당 캐릭터의 기억 정령이 가하는 환락 피해가 목표의 방어력을 10% 무시하고, 아군이 웃음 포인트를 누적 5pt 획득할 때마다 가하는 환락 피해가 추가로 목표의 방어력을 1% 무시한다, 최대 중첩수: 10스택"
};

빛나는공훈의마법소녀.set2Buffs = {
    "치명타 피해": 16
};
빛나는공훈의마법소녀.set4Buffs = {
};

빛나는공훈의마법소녀.combat = ["4pc.elationDmgDefIgnore:10", "4pc.memoShare:true", "4pc.perTeamPunchline5DefIgnore:1", "4pc.perTeamPunchlineMaxStacks:10"];