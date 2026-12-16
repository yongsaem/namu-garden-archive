export const 텐고쿠라이브스트리밍 = {
    name: "텐고쿠@라이브스트리밍",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 치명타 피해가 16% 증가하며, 같은 턴에 전투 스킬 포인트를 3pt 이상 소모 시 추가로 장착한 캐릭터의 치명타 피해가 32% 증가한다, 지속 시간: 3턴"
};

텐고쿠라이브스트리밍.set2Buffs = {
    "치명타 피해": 16
};

텐고쿠라이브스트리밍.combat = ["condSpSpentInTurnAtLeast:3", "condCritDmg:32", "condDuration:3"];