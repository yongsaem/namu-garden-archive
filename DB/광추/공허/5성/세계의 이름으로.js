export const 세계의이름으로 = {
        name: "세계의 이름으로", rarity: "5성", path: "공허",
        baseStats: { hp: 1058, atk: 582, def: 463 },
        skill: { name: "전승자", desc: "장착한 캐릭터가 디버프 효과에 빠진 적에게 가하는 피해가 24%/28%/32%/36%/40% 증가한다. 장착한 캐릭터가 전투 스킬 발동 시 장착한 캐릭터의 이번 공격은 효과 명중이 18%/21%/24%/27%/30% 증가하고, 공격력이 24%/28%/32%/36%/40% 증가한다" }
};

세계의이름으로.combat = ["condTargetHasDebuff:true", "condDmgBonus:24|28|32|36|40", "skillEffectHitRate:18|21|24|27|30", "skillAtkPct:24|28|32|36|40", "skillBuffScope:thisAttack"];