export const 가상공간을누비는메신저 = {
    name: "가상공간을 누비는 메신저",
    type: "tunnel",
    effect2pc: "속도 6% 증가",
    effect4pc: "장착한 캐릭터가 아군에게 필살기 발동 시 모든 아군의 속도가 12% 증가한다. 지속 시간: 1턴. 해당 효과는 중첩되지 않는다"
};

가상공간을누비는메신저.set2Buffs = {
    "속도": 6
};
가상공간을누비는메신저.set4Buffs = {
};

가상공간을누비는메신저.combat = ["4pc.ultOnAllyTeamSpdPct:12", "4pc.buffDuration:1", "4pc.teamBuffStack:false"];