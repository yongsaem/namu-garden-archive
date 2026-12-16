export const 수비 = {
        name: "수비", rarity: "3성", path: "보존",
        baseStats: { hp: 952, atk: 264, def: 264 },
        skill: { name: "부흥", desc: "장착한 캐릭터가 필살기 발동 시 HP 최대치 18%/21%/24%/27%/30%만큼의 HP를 회복한다" }
};

수비.combat = ["ultHealMaxHp:18|21|24|27|30"];