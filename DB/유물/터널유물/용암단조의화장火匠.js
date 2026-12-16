export const 용암단조의화장 = {
    name: "용암 단조의 화장(火匠)",
    type: "tunnel",
    effect2pc: "화염 속성 피해 10% 증가",
    effect4pc: "장착한 캐릭터의 전투 스킬이 가하는 피해가 12% 증가하고, 필살기 발동 후 다음번 공격이 가하는 화염 속성 피해가 12% 증가한다."
};

용암단조의화장.set2Buffs = {
    "화염 속성 피해 증가": 10
};
용암단조의화장.set4Buffs = {
};

용암단조의화장.combat = ["4pc.skillDmgBonus:12", "4pc.ultNextAttackFireDmgBonus:12"];