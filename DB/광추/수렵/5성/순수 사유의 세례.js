export const 순수사유의세례 = {
        name: "순수 사유의 세례", rarity: "5성", path: "수렵",
        baseStats: { hp: 952, atk: 582, def: 529 },
        skill: { name: "사고력 훈련", desc: "장착한 캐릭터의 치명타 피해가 20%/23%/26%/29%/32% 증가한다. 적이 보유한 디버프 효과 1개당 장착한 캐릭터가 해당 적에게 가하는 치명타 피해가 추가로 8%/9%/10%/11%/12% 증가한다, 해당 효과 최대 중첩수: 3스택. 필살기로 적 공격 시 장착한 캐릭터는 [변론] 효과를 획득해 가하는 피해가 36%/42%/48%/54%/60% 증가하고, 추가 공격은 목표의 방어력을 24%/28%/32%/36%/40% 무시한다, 해당 효과 지속 시간: 2턴" }
};

순수사유의세례.autoBuffs = {
    "치명타 피해": [20, 23, 26, 29, 32]
};

순수사유의세례.combat = ["critDmgPerTargetDebuff:8|9|10|11|12", "critDmgPerTargetDebuffMax:3", "buffName:변론", "buffTrigger:ultimateAttack", "buffDuration:2", "buffDmgBonus:36|42|48|54|60", "buffFollowupDefIgnore:24|28|32|36|40"];