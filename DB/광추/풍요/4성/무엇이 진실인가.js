export const 무엇이진실인가 = {
        name: "무엇이 진실인가", rarity: "4성", path: "풍요",
        baseStats: { hp: 1058, atk: 423, def: 330 },
        skill: { name: "가설", desc: "장착한 캐릭터의 격파 특수효과가 24%/30%/36%/42%/48% 증가한다. 일반 공격 발동 후, 장착한 캐릭터는 HP 최대치의 2.0%/2.5%/3.0%/3.5%/4.0%+800pt만큼 HP를 회복한다" }
};

무엇이진실인가.autoBuffs = {
    "격파 특수효과": [24, 30, 36, 42, 48]
};

무엇이진실인가.combat = ["basicHealMaxHp:2|2.5|3|3.5|4", "basicHealFlat:800"];