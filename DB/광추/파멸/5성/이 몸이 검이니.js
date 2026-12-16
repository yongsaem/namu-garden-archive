export const 이몸이검이니 = {
        name: "이 몸이 검이니", rarity: "5성", path: "파멸",
        baseStats: { hp: 1164, atk: 582, def: 396 },
        skill: { name: "옥을 쥐고", desc: "장착한 캐릭터의 치명타 피해가 20%/23%/26%/29%/32% 증가한다. 동료가 공격을 받거나 HP를 소모하면 장착한 캐릭터는 [월식]을 1스택 획득한다. 최대 중첩수: 3스택. [월식] 스택당 장착한 캐릭터의 다음번 공격이 가하는 피해가 14%/16.5%/19%/21.5%/24% 증가한다. 3스택까지 중첩 시, 이번 공격은 추가로 목표의 방어력을 12%/14%/16%/18%/20% 무시한다. 해당 효과는 장착한 캐릭터가 공격을 발동하면 해제된다" }
};

이몸이검이니.autoBuffs = {
    "치명타 피해": [20, 23, 26, 29, 32]
};

이몸이검이니.combat = ["stackName:월식", "stackTrigger:allyHit|allyHpConsumed", "stackMax:3", "stackNextAttackDmgBonus:14|16.5|19|21.5|24", "fullStackDefIgnore:12|14|16|18|20", "stackRemoveOn:attack"];