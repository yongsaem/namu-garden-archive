export const 찬란하게빛나는밤 = {
        name: "찬란하게 빛나는 밤", rarity: "5성", path: "화합",
        baseStats: { hp: 952, atk: 635, def: 463 },
        skill: { name: "위로", desc: "아군 캐릭터가 공격할 때마다 장착한 캐릭터가 [노래]를 1스택 획득한다. [노래] 스택마다 장착한 캐릭터의 에너지 회복효율이 3%/3.5%/4%/4.5%/5% 증가한다. 최대 중첩수: 5스택. 장착한 캐릭터가 필살기를 발동하면 [노래]가 해제되고 [카덴차]를 획득한다. [카덴차]는 장착한 캐릭터의 공격력을 48%/60%/72%/84%/96% 증가시키고, 모든 아군이 가하는 피해를 24%/28%/32%/36%/40% 증가시킨다, 지속 시간: 1턴" }
};

찬란하게빛나는밤.combat = ["stackName:노래", "stackTrigger:allyAttack", "stackEnergyRegen:3|3.5|4|4.5|5", "stackMax:5", "buffName:카덴차", "buffTrigger:ultimate", "buffConsumesStacks:true", "buffAtkPct:48|60|72|84|96", "buffTeamDmgBonus:24|28|32|36|40", "buffDuration:1"];