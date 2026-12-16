export const 값을매길수없는건희망뿐 = {
        name: "값을 매길 수 없는 건 희망뿐", rarity: "5성", path: "지식",
        baseStats: { hp: 952, atk: 582, def: 529 },
        skill: { name: "약속", desc: "장착한 캐릭터의 치명타 확률이 16%/19%/22%/25%/28% 증가한다. 전투 중 장착한 캐릭터의 치명타 피해가 120% 초과 시 20%를 초과할 때마다 추가 공격으로 가하는 피해가 12%/14%/16%/18%/20% 증가하며, 해당 효과는 4스택 중첩 가능하다. 전투 시작 시 및 장착한 캐릭터가 일반 공격 발동 후, 필살기 또는 추가 공격이 가하는 피해는 목표의 방어력을 20%/24%/28%/32%/36% 무시한다, 지속 시간: 2턴" }
};

값을매길수없는건희망뿐.autoBuffs = {
    "치명타 확률": [16, 19, 22, 25, 28]
};

값을매길수없는건희망뿐.combat = ["critDmgThreshold:120", "critDmgStep:20", "perStepFollowupDmgBonus:12|14|16|18|20", "maxSteps:4", "trigger:battleStart|basic", "triggerUltFollowupDefIgnore:20|24|28|32|36", "triggerDuration:2"];