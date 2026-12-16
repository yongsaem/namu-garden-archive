export const 계속내리는비 = {
        name: "계속 내리는 비", rarity: "5성", path: "공허",
        baseStats: { hp: 1058, atk: 582, def: 463 },
        skill: { name: "현실 속 신기루", desc: "장착한 캐릭터의 효과 명중이 24%/28%/32%/36%/40% 증가한다. 장착한 캐릭터가 동시에 디버프 효과 3개 이상인 적에게 피해를 가하면 치명타 확률이 12%/14%/16%/18%/20% 증가한다. 장착한 캐릭터가 일반 공격, 전투 스킬, 필살기 발동 후 100%의 기본 확률로 [에테르 코드]를 보유하지 않은 랜덤 피격 목표 1기에 [에테르 코드]를 부여한다. [에테르 코드]를 보유한 목표가 받는 피해가 12%/14%/16%/18%/20% 증가한다. 지속 시간: 1턴" }
};

계속내리는비.autoBuffs = {
    "효과 명중": [24, 28, 32, 36, 40]
};

계속내리는비.combat = ["condTargetDebuffsAtLeast:3", "condCritRate:12|14|16|18|20", "debuffName:에테르 코드", "debuffTrigger:basic|skill|ultimate", "debuffChance:100", "debuffTargets:randomHitWithoutCode", "debuffDmgTaken:12|14|16|18|20", "debuffDuration:1"];