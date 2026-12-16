export const 정복하고사냥하리 = {
        name: "정복하고 사냥하리", rarity: "5성", path: "수렵",
        baseStats: { hp: 952, atk: 635, def: 463 },
        skill: { name: "진섭", desc: "장착한 캐릭터의 치명타 확률이 15%/17.5%/20%/22.5%/25% 증가한다. 장착한 캐릭터가 추가 공격 발동 시 [유광]을 1스택 획득한다, 최대 중첩수: 2스택. [유광] 1스택마다 장착한 캐릭터가 가하는 필살기 피해가 목표의 방어력을 27%/30%/33%/36%/39% 무시한다. 장착한 캐릭터의 턴 종료 시 [유광]이 1스택 해제된다" }
};

정복하고사냥하리.autoBuffs = {
    "치명타 확률": [15, 17.5, 20, 22.5, 25]
};

정복하고사냥하리.combat = ["stackName:유광", "stackTrigger:followup", "stackMax:2", "stackUltDefIgnore:27|30|33|36|39", "stackLossOnSelfTurnEnd:1"];