export const 천개의별이모인도시 = {
    name: "천 개의 별이 모인 도시",
    type: "accessory",
    effect2pc: "장착한 캐릭터가 추가 공격 발동 시, 공격력이 24% 증가한다, 지속 시간: 2턴. 적이 처치될 시, 모든 아군이 이번 전투에서 치명타 피해가 12% 증가하며, 해당 효과는 중첩되지 않는다"
};

천개의별이모인도시.combat = ["followupAtkPct:24", "followupDuration:2", "killTeamCritDmg:12", "killDuration:battle", "teamBuffStack:false"];