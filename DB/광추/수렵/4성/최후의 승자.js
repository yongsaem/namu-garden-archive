export const 최후의승자 = {
        name: "최후의 승자", rarity: "4성", path: "수렵",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "베팅", desc: "장착한 캐릭터의 공격력이 12%/14%/16%/18%/20% 증가한다. 장착한 캐릭터가 적에게 치명타를 가하면 [행운]을 1스택 획득한다. 최대 중첩수: 4스택. [행운] 스택당 장착한 캐릭터의 치명타 피해가 8%/9%/10%/11%/12% 증가한다. [행운]은 장착한 캐릭터의 턴 종료 시 해제된다" }
};

최후의승자.autoBuffs = {
    "공격력": [12, 14, 16, 18, 20]
};

최후의승자.combat = ["stackName:행운", "stackTrigger:crit", "stackMax:4", "stackCritDmg:8|9|10|11|12", "stackRemoveOn:selfTurnEnd"];