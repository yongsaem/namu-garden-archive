export const 천지를재창조한구세주 = {
    name: "천지를 재창조한 구세주",
    type: "tunnel",
    effect2pc: "치명타 확률 8% 증가",
    effect4pc: "장착한 캐릭터가 일반 공격 또는 전투 스킬 발동 후, 장착한 캐릭터의 기억 정령이 필드에 있으면 장착한 캐릭터와 해당 캐릭터의 기억 정령의 HP 최대치가 24% 증가하고, 모든 아군이 가하는 피해가 15% 증가하며, 장착한 캐릭터가 다음 일반 공격 또는 전투 스킬을 발동한 후까지 지속된다"
};

천지를재창조한구세주.set2Buffs = {
    "치명타 확률": 8
};
천지를재창조한구세주.set4Buffs = {
};

천지를재창조한구세주.combat = ["4pc.trigger:basicOrSkill", "4pc.condMemoOnField:true", "4pc.selfMemoHpPct:24", "4pc.teamDmgBonus:15", "4pc.buffRemoveOn:nextBasicOrSkillEnd"];