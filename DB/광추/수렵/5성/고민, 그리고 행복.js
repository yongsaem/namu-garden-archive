export const 고민그리고행복 = {
        name: "고민, 그리고 행복", rarity: "5성", path: "수렵",
        baseStats: { hp: 1058, atk: 582, def: 463 },
        skill: { name: "한 번에 하나씩", desc: "장착한 캐릭터의 치명타 확률이 18%/21%/24%/27%/30% 증가하고, 추가 공격으로 가하는 피해가 30%/35%/40%/45%/50% 증가한다. 장착한 캐릭터가 추가 공격을 발동하면 목표가 [온순] 상태에 빠진다. 해당 효과 최대 중첩수: 2스택. 아군이 [온순] 상태의 적을 명중하면 [온순] 스택마다 가하는 치명타 피해가 12%/14%/16%/18%/20% 증가한다" }
};

고민그리고행복.autoBuffs = {
    "치명타 확률": [18, 21, 24, 27, 30]
};

고민그리고행복.combat = ["followupDmgBonus:30|35|40|45|50", "debuffName:온순", "debuffTrigger:followup", "debuffMaxStacks:2", "debuffTeamCritDmgPerStack:12|14|16|18|20"];