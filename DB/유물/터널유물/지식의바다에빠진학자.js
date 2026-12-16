export const 지식의바다에빠진학자 = {
    name: "지식의 바다에 빠진 학자",
    type: "tunnel",
    effect2pc: "치명타 확률 8% 증가",
    effect4pc: "전투 스킬과 필살기로 가하는 피해가 20% 증가한다. 필살기 발동 후, 다음번 전투 스킬 발동 시 가하는 피해가 추가로 25% 증가한다"
};

지식의바다에빠진학자.set2Buffs = {
    "치명타 확률": 8
};
지식의바다에빠진학자.set4Buffs = {
};

지식의바다에빠진학자.combat = ["4pc.skillUltDmgBonus:20", "4pc.ultNextSkillDmgBonus:25"];