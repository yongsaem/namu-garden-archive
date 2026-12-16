export const 추억회상 = {
        name: "추억 회상", rarity: "3성", path: "기억",
        baseStats: { hp: 635, atk: 423, def: 264 },
        skill: { name: "잠에 들다", desc: "기억 정령의 턴 시작 시 장착한 캐릭터와 기억 정령이 각각 [회고]를 1스택 획득하며, 스택마다 가하는 피해가 8%/9%/10%/11%/12% 증가한다, 최대 중첩수: 4스택. 기억 정령이 사라질 시 장착한 캐릭터와 기억 정령의 [회고]가 해제된다" }
};

추억회상.combat = ["stackName:회고", "stackTrigger:memoTurnStart", "stackTargets:selfAndMemo", "stackDmgBonus:8|9|10|11|12", "stackMax:4", "stackRemoveOn:memoGone"];