export const 해질무렵시작되는춤 = {
        name: "해 질 무렵 시작되는 춤", rarity: "5성", path: "파멸",
        baseStats: { hp: 1058, atk: 582, def: 463 },
        skill: { name: "심취", desc: "장착한 캐릭터가 피격될 확률이 대폭 증가하고, 치명타 피해가 36%/42%/48%/54%/60% 증가한다. 장착한 캐릭터가 필살기를 발동하면 [화염의 춤]을 1스택 획득한다, 지속 시간: 2턴, 최대 중첩수: 2스택. [화염의 춤] 스택마다 장착한 캐릭터의 추가 공격으로 가하는 피해가 36%/42%/48%/54%/60% 증가한다" }
};

해질무렵시작되는춤.autoBuffs = {
    "치명타 피해": [36, 42, 48, 54, 60]
};

해질무렵시작되는춤.combat = ["aggroUp:true", "stackName:화염의 춤", "stackTrigger:ultimate", "stackDuration:2", "stackMax:2", "stackFollowupDmgBonus:36|42|48|54|60"];