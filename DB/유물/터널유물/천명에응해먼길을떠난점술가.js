export const 천명에응해먼길을떠난점술가 = {
    name: "천명에 응해 먼 길을 떠난 점술가",
    type: "tunnel",
    effect2pc: "속도 6% 증가",
    effect4pc: "전투 진입 전, 장착한 캐릭터의 속도가 120/160 이상일 시 장착한 캐릭터의 치명타 확률이 10%/18% 증가한다. 장착한 캐릭터가 각 전투에서 처음으로 환락 스킬 발동 시 모든 아군의 환락도가 10% 증가하며, 해당 효과는 중첩되지 않는다"
};

천명에응해먼길을떠난점술가.set2Buffs = {
    "속도": 6
};
천명에응해먼길을떠난점술가.set4Buffs = {
};

천명에응해먼길을떠난점술가.combat = ["4pc.preBattleSpdThresholds:120|160", "4pc.condCritRate:10|18", "4pc.firstElationSkillTeamElation:10", "4pc.teamBuffStack:false"];