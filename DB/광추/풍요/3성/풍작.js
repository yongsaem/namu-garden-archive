export const 풍작 = {
        name: "풍작", rarity: "3성", path: "풍요",
        baseStats: { hp: 952, atk: 264, def: 264 },
        skill: { name: "번성", desc: "장착한 캐릭터가 전투 스킬과 필살기 발동 시 치유량이 12%/15%/18%/21%/24% 증가한다" }
};

풍작.combat = ["skillUltHealBonus:12|15|18|21|24"];