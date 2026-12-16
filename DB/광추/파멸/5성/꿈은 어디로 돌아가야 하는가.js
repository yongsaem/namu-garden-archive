export const 꿈은어디로돌아가야하는가 = {
        name: "꿈은 어디로 돌아가야 하는가", rarity: "5성", path: "파멸",
        baseStats: { hp: 1164, atk: 476, def: 529 },
        skill: { name: "탈바꿈", desc: "장착한 캐릭터의 격파 특수효과가 60%/70%/80%/90%/100% 증가한다. 장착한 캐릭터가 적에게 격파 피해를 가할 시 적을 [궤멸] 상태에 빠트린다, 지속 시간: 2턴. [궤멸] 상태에서 목표가 장착한 캐릭터로부터 받는 격파 피해가 24%/28%/32%/36%/40% 증가하고 속도가 20% 감소하며, 같은 유형의 효과는 중첩되지 않는다" }
};

꿈은어디로돌아가야하는가.autoBuffs = {
    "격파 특수효과": [60, 70, 80, 90, 100]
};

꿈은어디로돌아가야하는가.combat = ["debuffName:궤멸", "debuffTrigger:breakDmg", "debuffDuration:2", "debuffBreakDmgTaken:24|28|32|36|40", "debuffSpdDown:20", "debuffStack:false"];