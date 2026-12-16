export const 별이밤하늘을밝힐때 = {
        name: "별이 밤하늘을 밝힐 때", rarity: "5성", path: "지식",
        baseStats: { hp: 847, atk: 635, def: 529 },
        skill: { name: "최초의 소원", desc: "장착한 캐릭터가 피해를 가할 시 목표의 방어력을 32%/36%/40%/44%/48% 무시한다. 장착한 캐릭터가 전투 지원 스킬 발동 시 에너지를 6pt 회복하고 [출항]을 획득한다, 지속 시간: 2턴, 최대 중첩수: 3스택. [출항] 스택당 전투 지원 스킬 피해가 20%/25%/30%/35%/40% 증가하며, [출항] 3스택 도달 시 [출항] 스택당 필살기 피해가 20%/25%/30%/35%/40% 증가한다" }
};

별이밤하늘을밝힐때.combat = ["defIgnore:32|36|40|44|48", "supportSkillEnergy:6", "stackName:출항", "stackTrigger:supportSkill", "stackDuration:2", "stackMax:3", "stackSupportSkillDmgBonus:20|25|30|35|40", "fullStackUltDmgBonusPerStack:20|25|30|35|40"];