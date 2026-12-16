export const 어떤에이언즈의몰락 = {
        name: "어떤 에이언즈의 몰락", rarity: "5성", path: "파멸",
        baseStats: { hp: 1058, atk: 529, def: 396 },
        skill: { name: "자충수", desc: "장착한 캐릭터가 공격 발동 시 장착한 캐릭터의 이번 전투에서 공격력이 8%/10%/12%/14%/16% 증가한다. 해당 효과 최대 중첩수: 4스택. 장착한 캐릭터는 적의 약점을 격파한 후 가하는 피해가 12%/15%/18%/21%/24% 증가한다. 지속 시간: 2턴" }
};

어떤에이언즈의몰락.combat = ["attackAtkPct:8|10|12|14|16", "attackAtkMaxStacks:4", "attackAtkDuration:battle", "weaknessBreakDmgBonus:12|15|18|21|24", "weaknessBreakDuration:2"];