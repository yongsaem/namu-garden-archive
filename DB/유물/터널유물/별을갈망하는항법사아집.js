export const 별을갈망하는항법사아집 = {
    name: "별을 갈망하는 항법사 아집",
    type: "tunnel",
    effect2pc: "공격력 12% 증가",
    effect4pc: "장착한 캐릭터가 전투 진입 시/전투 스킬 발동 시, 전투 스킬과 필살기가 가하는 피해가 18% 증가한다, 최대 중첩수: 3스택, 장착한 캐릭터의 턴 시작 시/필살기 발동 후, 해당 효과를 1스택 해제한다"
};

별을갈망하는항법사아집.set2Buffs = {
    "공격력": 12
};
별을갈망하는항법사아집.set4Buffs = {
};

별을갈망하는항법사아집.combat = ["4pc.stackTrigger:battleStart|skill", "4pc.stackSkillUltDmgBonus:18", "4pc.stackMax:3", "4pc.stackRemoveOn:turnStart|afterUlt", "4pc.stackRemoveCount:1"];