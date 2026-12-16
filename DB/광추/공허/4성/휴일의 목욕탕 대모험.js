export const 휴일의목욕탕대모험 = {
        name: "휴일의 목욕탕 대모험", rarity: "4성", path: "공허",
        baseStats: { hp: 1058, atk: 529, def: 330 },
        skill: { name: "진정해", desc: "장착한 캐릭터가 가하는 피해가 16%/20%/24%/28%/32% 증가한다. 장착한 캐릭터가 공격 후 피격된 목표를 100%의 기본 확률로 취약 상태에 빠트리고 받는 피해를 10%/11.5%/13%/14.5%/16% 증가시킨다, 지속 시간: 2턴. 같은 유형의 효과는 중첩되지 않는다" }
};

휴일의목욕탕대모험.combat = ["dmgBonus:16|20|24|28|32", "debuffName:취약", "debuffTrigger:attack", "debuffChance:100", "debuffDmgTaken:10|11.5|13|14.5|16", "debuffDuration:2", "debuffStack:false"];