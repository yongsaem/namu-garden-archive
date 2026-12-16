export const 맞물린톱니 = {
        name: "맞물린 톱니", rarity: "3성", path: "화합",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "속결", desc: "장착한 캐릭터가 공격 발동 혹은 피격 후 추가로 에너지를 4/5/6/7/8pt 회복한다. 해당 효과는 단일 턴 내 중복 발동되지 않는다" }
};

맞물린톱니.combat = ["trigger:attack|hit", "triggerEnergy:4|5|6|7|8", "triggerOncePerTurn:true"];