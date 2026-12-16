export const 그윽 = {
        name: "그윽", rarity: "3성", path: "공허",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "타락", desc: "전투 시작 시 장착한 캐릭터의 효과 명중이 20%/25%/30%/35%/40% 증가한다. 지속 시간: 3턴" }
};

그윽.combat = ["battleStartEffectHitRate:20|25|30|35|40", "battleStartDuration:3"];