export const 그림자처럼뒤따르는밤 = {
        name: "그림자처럼 뒤따르는 밤", rarity: "4성", path: "수렵",
        baseStats: { hp: 846, atk: 476, def: 396 },
        skill: { name: "은닉", desc: "장착한 캐릭터의 격파 특수효과가 28%/35%/42%/49%/56% 증가한다. 전투 진입 시 또는 격파 피해를 가한 후 속도가 8%/9%/10%/11%/12% 증가한다, 지속 시간: 2턴, 해당 효과는 턴마다 1회만 발동할 수 있다" }
};

그림자처럼뒤따르는밤.autoBuffs = {
    "격파 특수효과": [28, 35, 42, 49, 56]
};

그림자처럼뒤따르는밤.combat = ["trigger:battleStart|breakDmg", "triggerSpdPct:8|9|10|11|12", "triggerDuration:2", "triggerOncePerTurn:true"];