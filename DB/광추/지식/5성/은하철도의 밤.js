export const 은하철도의밤 = {
        name: "은하철도의 밤", rarity: "5성", path: "지식",
        baseStats: { hp: 1164, atk: 582, def: 396 },
        skill: { name: "유성군", desc: "필드에 적이 1기 있을 때마다 장착한 캐릭터의 공격력이 9%/10.5%/12%/13.5%/15% 증가한다. 해당 효과 최대 중첩수: 5스택. 적의 약점이 격파될 시 장착한 캐릭터가 가하는 피해가 30%/35%/40%/45%/50% 증가한다. 지속 시간: 1턴" }
};

은하철도의밤.combat = ["atkPctPerEnemy:9|10.5|12|13.5|15", "atkPctPerEnemyMax:5", "weaknessBreakDmgBonus:30|35|40|45|50", "weaknessBreakDuration:1"];