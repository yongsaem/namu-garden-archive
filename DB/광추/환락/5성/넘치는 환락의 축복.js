export const 넘치는환락의축복 = {
        name: "넘치는 환락의 축복", rarity: "5성", path: "환락",
        baseStats: { hp: 952, atk: 529, def: 463 },
        skill: { name: "오프닝", desc: "장착한 캐릭터의 공격력이 20%/25%/30%/35%/40% 증가한다. 장착한 캐릭터가 단일 아군 캐릭터에게 전투 스킬 또는 필살기를 발동한 후, 목표의 환락도를 12%/15%/18%/21%/24% 증가시킨다, 지속 시간: 2턴" }
};

넘치는환락의축복.autoBuffs = {
    "공격력": [20, 25, 30, 35, 40]
};

넘치는환락의축복.combat = ["skillOrUltOnSingleAllyTargetElation:12|15|18|21|24", "skillOrUltOnSingleAllyDuration:2"];