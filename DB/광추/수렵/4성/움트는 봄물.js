export const 움트는봄물 = {
        name: "움트는 봄물", rarity: "4성", path: "수렵",
        baseStats: { hp: 846, atk: 476, def: 396 },
        skill: { name: "남은 추위 몰아내기", desc: "전투 진입 후 장착한 캐릭터의 속도가 8%/9%/10%/11%/12% 증가하고, 가하는 피해가 12%/15%/18%/21%/24% 증가한다. 장착한 캐릭터가 피해를 받은 후 해당 효과는 사라지며 다음 턴이 종료되면 해당 효과는 회복된다" }
};

움트는봄물.combat = ["battleStartSpdPct:8|9|10|11|12", "battleStartDmgBonus:12|15|18|21|24", "removeOn:damaged", "restoreOn:nextTurnEnd"];