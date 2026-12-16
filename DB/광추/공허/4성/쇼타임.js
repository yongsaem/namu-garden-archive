export const 쇼타임 = {
        name: "쇼타임", rarity: "4성", path: "공허",
        baseStats: { hp: 1058, atk: 476, def: 264 },
        skill: { name: "스스로 찾는 즐거움", desc: "장착한 캐릭터가 적에게 디버프 상태를 부여한 후 [트릭]을 1스택 획득한다. [트릭] 스택당 장착한 캐릭터가 가하는 피해가 6%/7%/8%/9%/10% 증가한다. 최대 중첩수: 3스택, 지속 시간: 1턴. 장착한 캐릭터의 효과 명중이 80% 이상일 시, 공격력이 20%/24%/28%/32%/36% 증가한다" }
};

쇼타임.combat = ["stackName:트릭", "stackTrigger:applyDebuff", "stackDmgBonus:6|7|8|9|10", "stackMax:3", "stackDuration:1", "condEffectHitRateAtLeast:80", "condAtkPct:20|24|28|32|36"];