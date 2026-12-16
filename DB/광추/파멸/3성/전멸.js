export const 전멸 = {
        name: "전멸", rarity: "3성", path: "파멸",
        baseStats: { hp: 846, atk: 370, def: 198 },
        skill: { name: "군단", desc: "장착한 캐릭터의 현재 HP 백분율이 80% 미만일 경우 캐릭터의 치명타 확률이 12%/15%/18%/21%/24% 증가한다" }
};

전멸.combat = ["condSelfHpBelow:80", "condCritRate:12|15|18|21|24"];