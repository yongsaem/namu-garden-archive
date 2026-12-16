export const 영험한열쇠 = {
        name: "영험한 열쇠", rarity: "3성", path: "지식",
        baseStats: { hp: 740, atk: 370, def: 264 },
        skill: { name: "깨달음", desc: "장착한 캐릭터가 전투 스킬 발동 후 추가로 에너지를 8/9/10/11/12pt 회복한다. 해당 효과는 단일 턴 내 중복 발동되지 않는다" }
};

영험한열쇠.combat = ["skillEnergy:8|9|10|11|12", "skillEnergyOncePerTurn:true"];