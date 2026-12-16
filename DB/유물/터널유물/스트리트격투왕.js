export const 스트리트격투왕 = {
    name: "스트리트 격투왕",
    type: "tunnel",
    effect2pc: "물리 속성 피해 10% 증가",
    effect4pc: "장착한 캐릭터는 공격 발동 혹은 피격 후 해당 전투에서 공격력이 5% 증가한다. 최대 중첩수: 5스택"
};

스트리트격투왕.set2Buffs = {
    "물리 속성 피해 증가": 10
};
스트리트격투왕.set4Buffs = {
};

스트리트격투왕.combat = ["4pc.attackOrHitAtkPct:5", "4pc.stackMax:5", "4pc.stackDuration:battle"];