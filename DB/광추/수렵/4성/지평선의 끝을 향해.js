export const 지평선의끝을향해 = {
        name: "지평선의 끝을 향해", rarity: "4성", path: "수렵",
        baseStats: { hp: 846, atk: 476, def: 396 },
        skill: { name: "초월", desc: "장착한 캐릭터의 공격력이 12%/15%/18%/21%/24% 증가한다. 장착한 캐릭터가 추가 공격 발동 후 장착한 캐릭터의 치명타 피해가 3%/3.5%/4%/4.5%/5% 증가한다, 지속 시간: 2턴, 해당 효과 최대 중첩수: 10스택" }
};

지평선의끝을향해.autoBuffs = {
    "공격력": [12, 15, 18, 21, 24]
};

지평선의끝을향해.combat = ["followupCritDmg:3|3.5|4|4.5|5", "followupDuration:2", "followupMaxStacks:10"];