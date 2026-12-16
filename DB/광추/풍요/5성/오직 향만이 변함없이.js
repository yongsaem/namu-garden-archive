export const 오직향만이변함없이 = {
        name: "오직 향만이 변함없이", rarity: "5성", path: "풍요",
        baseStats: { hp: 1058, atk: 529, def: 529 },
        skill: { name: "안심", desc: "장착한 캐릭터의 격파 특수효과가 60%/70%/80%/90%/100% 증가한다. 장착한 캐릭터가 필살기를 발동하여 적 공격 후 해당 적을 [망우] 상태에 빠트린다, 지속 시간: 2턴. [망우] 상태의 적은 받는 피해가 10%/12%/14%/16%/18% 증가하고, 장착한 캐릭터의 현재 격파 특수효과가 150% 이상이면 받는 피해 증가 효과가 추가로 8%/10%/12%/14%/16% 증가한다" }
};

오직향만이변함없이.autoBuffs = {
    "격파 특수효과": [60, 70, 80, 90, 100]
};

오직향만이변함없이.combat = ["debuffName:망우", "debuffTrigger:ultimateAttack", "debuffDuration:2", "debuffDmgTaken:10|12|14|16|18", "condBreakEffectAtLeast:150", "condExtraDmgTaken:8|10|12|14|16"];