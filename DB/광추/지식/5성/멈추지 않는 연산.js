export const 멈추지않는연산 = {
        name: "멈추지 않는 연산", rarity: "5성", path: "지식",
        baseStats: { hp: 1058, atk: 529, def: 396 },
        skill: { name: "끝없는 생각", desc: "장착한 캐릭터의 공격력이 8%/9%/10%/11%/12% 증가한다. 공격 발동 후 적을 1기 명중할 때마다 공격력이 추가로 4%/5%/6%/7%/8% 증가하며(최대 중첩수: 5회), 다음 공격 후까지 지속된다. 3기 이상의 적을 명중하면 자신의 속도가 8%/10%/12%/14%/16% 증가한다, 지속 시간: 1턴" }
};

멈추지않는연산.autoBuffs = {
    "공격력": [8, 9, 10, 11, 12]
};

멈추지않는연산.combat = ["perHitEnemyAtkPct:4|5|6|7|8", "perHitEnemyMaxStacks:5", "perHitEnemyDuration:untilNextAttack", "condHitEnemiesAtLeast:3", "condSpdPct:8|10|12|14|16", "condDuration:1"];