export const 비밀맹세 = {
        name: "비밀 맹세", rarity: "4성", path: "파멸",
        baseStats: { hp: 1058, atk: 476, def: 264 },
        skill: { name: "젖 먹던 힘까지", desc: "장착한 캐릭터가 가하는 피해가 20%/25%/30%/35%/40% 증가하며, 동시에 현재 HP 백분율이 장착한 캐릭터 자신의 HP 백분율 이상인 적에게 가하는 피해가 추가로 20%/25%/30%/35%/40% 증가한다" }
};

비밀맹세.combat = ["dmgBonus:20|25|30|35|40", "condTargetHpPctGteSelf:true", "condDmgBonus:20|25|30|35|40"];