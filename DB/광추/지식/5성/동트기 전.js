export const 동트기전 = {
        name: "동트기 전", rarity: "5성", path: "지식",
        baseStats: { hp: 1058, atk: 582, def: 463 },
        skill: { name: "긴 밤", desc: "장착한 캐릭터의 치명타 피해가 36%/42%/48%/54%/60% 증가하며, 장착한 캐릭터의 전투 스킬과 필살기로 가하는 피해가 18%/21%/24%/27%/30% 증가한다. 장착한 캐릭터는 전투 스킬 혹은 필살기 발동 후 [몽신] 효과를 획득한다. 추가 공격 발동 시 [몽신]을 소모해 추가 공격으로 가하는 피해가 48%/56%/64%/72%/80% 증가한다" }
};

동트기전.autoBuffs = {
    "치명타 피해": [36, 42, 48, 54, 60]
};

동트기전.combat = ["skillDmgBonus:18|21|24|27|30", "ultDmgBonus:18|21|24|27|30", "buffName:몽신", "buffTrigger:skill|ultimate", "buffConsumeOn:followup", "buffFollowupDmgBonus:48|56|64|72|80"];