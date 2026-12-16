export const 눈물의흔적 = {
        name: "눈물의 흔적", rarity: "3성", path: "환락",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "애도", desc: "보유한 웃음 포인트가 10pt 이상일 시, 장착한 캐릭터의 치명타 피해가 20%/25%/30%/35%/40% 증가한다" }
};

눈물의흔적.combat = ["condPunchlineAtLeast:10", "condCritDmg:20|25|30|35|40"];