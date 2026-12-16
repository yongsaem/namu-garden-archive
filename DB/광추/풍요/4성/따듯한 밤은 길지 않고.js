export const 따듯한밤은길지않고 = {
        name: "따듯한 밤은 길지 않고", rarity: "4성", path: "풍요",
        baseStats: { hp: 1058, atk: 370, def: 396 },
        skill: { name: "작은 등불", desc: "장착한 캐릭터의 HP 최대치가 16%/20%/24%/28%/32% 증가하고, 일반 공격 혹은 전투 스킬 발동 후 HP를 각자 HP 최대치 2%/2.5%/3%/3.5%/4% 만큼 회복시킨다" }
};

따듯한밤은길지않고.autoBuffs = {
    "HP": [16, 20, 24, 28, 32]
};

따듯한밤은길지않고.combat = ["trigger:basic|skill", "triggerTeamHealMaxHp:2|2.5|3|3.5|4"];