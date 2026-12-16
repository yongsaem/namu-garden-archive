export const 대지로돌아온비행 = {
        name: "대지로 돌아온 비행", rarity: "5성", path: "화합",
        baseStats: { hp: 1164, atk: 476, def: 529 },
        skill: { name: "재출발", desc: "장착한 캐릭터가 단일 아군 캐릭터에게 전투 스킬 또는 필살기를 발동하면 장착한 캐릭터는 에너지를 6/6.5/7/7.5/8pt 회복하고, 스킬 목표는 [신성한 영창]을 1스택 획득한다, 지속 시간: 3턴, 최대 중첩수: 3스택. [신성한 영창] 1스택마다 보유자가 가하는 피해가 15%/17.25%/19.5%/21.75%/24% 증가한다. 장착한 캐릭터가 단일 아군 캐릭터에게 전투 스킬 또는 필살기를 2회 발동할 때마다 전투 스킬 포인트를 1pt 회복한다" }
};

대지로돌아온비행.combat = ["trigger:skillOrUltOnSingleAlly", "triggerEnergy:6|6.5|7|7.5|8", "stackName:신성한 영창", "stackTargets:skillTarget", "stackDuration:3", "stackMax:3", "stackDmgBonus:15|17.25|19.5|21.75|24", "everyTwoTriggersSP:+1"];