export const 장수를원하는제자 = {
    name: "장수를 원하는 제자",
    type: "tunnel",
    effect2pc: "HP 최대치 12% 증가",
    effect4pc: "장착한 캐릭터가 피격되거나 아군에 의해 HP가 소모되면 치명타 확률이 8% 증가한다. 지속 시간: 2턴. 해당 효과 최대 중첩수: 2스택"
};

장수를원하는제자.set2Buffs = {
    "HP": 12
};
장수를원하는제자.set4Buffs = {
};

장수를원하는제자.combat = ["4pc.hitOrAllyHpCostCritRate:8", "4pc.buffDuration:2", "4pc.buffMaxStacks:2"];