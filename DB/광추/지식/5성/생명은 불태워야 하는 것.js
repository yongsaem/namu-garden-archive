export const 생명은불태워야하는것 = {
        name: "생명은 불태워야 하는 것", rarity: "5성", path: "지식",
        baseStats: { hp: 952, atk: 582, def: 529 },
        skill: { name: "정련", desc: "장착한 캐릭터 턴 시작 시 에너지를 10pt 회복한다. 적이 장착한 캐릭터가 부여한 약점을 보유했을 경우 장착한 캐릭터가 대상에게 가하는 피해가 60%/70%/80%/90%/100% 증가한다.적이 장착한 캐릭터의 공격을 받을 시 장착한 캐릭터가 대상의 방어력을 12%/15%/18%/21%/24% 감소시킨다, 지속 시간: 2턴. 같은 유형의 효과는 중첩되지 않는다" }
};

생명은불태워야하는것.combat = ["turnStartEnergy:10", "condTargetHasOwnWeakness:true", "condDmgBonus:60|70|80|90|100", "debuffTrigger:attacked", "debuffDefDown:12|15|18|21|24", "debuffDuration:2", "debuffStack:false"];