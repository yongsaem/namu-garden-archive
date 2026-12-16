export const 꿈을조작하는시계공 = {
    name: "꿈을 조작하는 시계공",
    type: "tunnel",
    effect2pc: "격파 특수효과 16% 증가",
    effect4pc: "장착한 캐릭터가 아군에게 필살기 발동 시, 모든 아군의 격파 특수효과가 30% 증가한다. 지속 시간: 2턴. 해당 효과는 중첩할 수 없다"
};

꿈을조작하는시계공.set2Buffs = {
    "격파 특수효과": 16
};
꿈을조작하는시계공.set4Buffs = {
};

꿈을조작하는시계공.combat = ["4pc.ultOnAllyTeamBreakEffect:30", "4pc.buffDuration:2", "4pc.teamBuffStack:false"];