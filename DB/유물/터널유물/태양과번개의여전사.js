export const 태양과번개의여전사 = {
    name: "태양과 번개의 여전사",
    type: "tunnel",
    effect2pc: "속도 6% 증가",
    effect4pc: "장착한 캐릭터와 해당 캐릭터의 기억 정령이 장착한 캐릭터와 해당 캐릭터의 기억 정령을 제외한 아군에게 치유를 제공하면 장착한 캐릭터가 [단비]를 획득하며, 턴마다 최대 1회 발동한다, 지속 시간: 2턴. 장착한 캐릭터가 [단비] 보유 시 속도가 6% 증가하고, 모든 아군의 치명타 피해가 15% 증가하며, 해당 효과는 중첩할 수 없다"
};

태양과번개의여전사.set2Buffs = {
    "속도": 6
};
태양과번개의여전사.set4Buffs = {
};

태양과번개의여전사.combat = ["4pc.buffName:단비", "4pc.buffTrigger:healOtherAlly", "4pc.triggerOncePerTurn:true", "4pc.buffDuration:2", "4pc.buffSpdPct:6", "4pc.buffTeamCritDmg:15", "4pc.teamBuffStack:false"];