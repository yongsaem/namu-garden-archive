export const 시위를떠난화살 = {
        name: "시위를 떠난 화살", rarity: "3성", path: "수렵",
        baseStats: { hp: 740, atk: 370, def: 264 },
        skill: { name: "호각", desc: "장착한 캐릭터는 적을 처치한 후 공격력이 24%/30%/36%/42%/48% 증가한다. 지속 시간: 3턴" }
};

시위를떠난화살.combat = ["killAtkPct:24|30|36|42|48", "killDuration:3"];