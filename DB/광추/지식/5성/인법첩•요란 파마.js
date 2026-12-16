export const 인법첩요란파마 = {
        name: "인법첩•요란 파마", rarity: "5성", path: "지식",
        baseStats: { hp: 952, atk: 582, def: 529 },
        skill: { name: "제악", desc: "장착한 캐릭터의 격파 특수효과가 60%/70%/80%/90%/100% 증가한다. 전투 진입 시 즉시 에너지를 30/32.5/35/37.5/40pt 회복하며, 장착한 캐릭터가 필살기를 발동하면 [뇌둔]을 획득하고, 일반 공격을 2회 발동하면 장착한 캐릭터의 행동 게이지가 50%/55%/60%/65%/70% 증가하고 [뇌둔]이 해제된다. 장착한 캐릭터가 필살기를 발동하면 [뇌둔]이 초기화된다" }
};

인법첩요란파마.autoBuffs = {
    "격파 특수효과": [60, 70, 80, 90, 100]
};

인법첩요란파마.combat = ["battleStartEnergy:30|32.5|35|37.5|40", "buffName:뇌둔", "buffTrigger:ultimate", "buffBasicCount:2", "buffAdvance:50|55|60|65|70", "buffResetOn:ultimate"];