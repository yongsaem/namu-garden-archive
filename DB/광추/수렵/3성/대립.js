export const 대립 = {
        name: "대립", rarity: "3성", path: "수렵",
        baseStats: { hp: 740, atk: 370, def: 264 },
        skill: { name: "연맹", desc: "장착한 캐릭터는 적을 처치한 후 속도가 10%/12%/14%/16%/18% 증가한다. 지속 시간: 2턴" }
};

대립.combat = ["killSpdPct:10|12|14|16|18", "killDuration:2"];