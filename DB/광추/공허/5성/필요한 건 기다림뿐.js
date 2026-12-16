export const 필요한건기다림뿐 = {
        name: "필요한 건 기다림뿐", rarity: "5성", path: "공허",
        baseStats: { hp: 1058, atk: 582, def: 463 },
        skill: { name: "거미줄", desc: "장착한 캐릭터가 가하는 피해가 24%/28%/32%/36%/40% 증가한다. 장착한 캐릭터가 공격을 발동할 때마다 속도가 4.8%/5.6%/6.4%/7.2%/8% 증가한다. 최대 중첩수: 3스택장착한 캐릭터가 적 명중 시, 해당 목표가 [흐름] 상태가 아니면 해당 목표는 100%의 기본 확률로 [흐름] 상태에 빠진다. [흐름] 상태는 감전과 동일한 상태로 간주한다. [흐름] 상태에서 적은 턴이 시작될 때마다 장착한 캐릭터 공격력의 60%/70%/80%/90%/100%만큼 번개 속성 지속 피해를 받는다. 지속 시간: 1턴" }
};

필요한건기다림뿐.combat = ["dmgBonus:24|28|32|36|40", "attackSpdPct:4.8|5.6|6.4|7.2|8", "attackSpdMaxStacks:3", "debuffName:흐름", "debuffTrigger:hit", "debuffChance:100", "debuffCountsAs:감전", "debuffDotAtk:60|70|80|90|100", "debuffDuration:1"];