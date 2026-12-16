export const 깊게든단잠 = {
        name: "깊게 든 단잠", rarity: "5성", path: "수렵",
        baseStats: { hp: 1058, atk: 582, def: 463 },
        skill: { name: "좋은꿈", desc: "장착한 캐릭터의 치명타 피해가 30%/35%/40%/45%/50% 증가한다. 장착한 캐릭터의 일반 공격 혹은 전투 스킬 피해가 치명타를 발동하지 않으면 자신의 치명타 확률이 36%/42%/48%/54%/60% 증가한다. 지속 시간: 1턴. 해당 효과는 3턴마다 1회만 발동할 수 있다" }
};

깊게든단잠.autoBuffs = {
    "치명타 피해": [30, 35, 40, 45, 50]
};

깊게든단잠.combat = ["trigger:basicOrSkillNoCrit", "triggerCritRate:36|42|48|54|60", "triggerDuration:1", "triggerCooldown:3"];