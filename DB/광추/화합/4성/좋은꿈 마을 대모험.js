export const 좋은꿈마을대모험 = {
        name: "좋은꿈 마을 대모험", rarity: "4성", path: "화합",
        baseStats: { hp: 952, atk: 423, def: 396 },
        skill: { name: "단결", desc: "장착한 캐릭터가 일반 공격, 전투 스킬, 필살기 중 임의 유형의 스킬 발동 후 모든 아군에게 [동심]을 부여한다. [동심]은 아군의 상응하는 유형의 스킬이 가하는 피해를 12%/14%/16%/18%/20% 증가시킬 수 있다. [동심] 효과는 장착한 캐릭터가 가장 최근 사용한 스킬 유형에만 효과가 적용되며, 중첩할 수 없다" }
};

좋은꿈마을대모험.combat = ["buffName:동심", "buffTrigger:basic|skill|ultimate", "buffTargets:allAllies", "buffSameTypeDmgBonus:12|14|16|18|20", "buffLatestTypeOnly:true", "buffStack:false"];