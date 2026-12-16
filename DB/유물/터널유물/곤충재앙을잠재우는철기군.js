export const 곤충재앙을잠재우는철기군 = {
    name: "곤충 재앙을 잠재우는 철기군",
    type: "tunnel",
    effect2pc: "격파 특수효과 16% 증가",
    effect4pc: "장착한 캐릭터의 격파 특수효과가 150% 이상이면 적에게 가하는 격파 피해가 해당 적의 방어력을 10% 무시한다. 장착한 캐릭터의 격파 특수효과가 250% 이상이면 적에게 가하는 슈퍼 격파 피해가 적의 방어력을 15% 추가로 무시한다"
};

곤충재앙을잠재우는철기군.set2Buffs = {
    "격파 특수효과": 16
};
곤충재앙을잠재우는철기군.set4Buffs = {
};

곤충재앙을잠재우는철기군.combat = ["4pc.breakDefIgnoreCondBreakEffect:150", "4pc.breakDefIgnore:10", "4pc.superBreakDefIgnoreCondBreakEffect:250", "4pc.superBreakDefIgnore:15"];