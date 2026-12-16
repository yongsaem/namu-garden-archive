export const 화살촉 = {
        name: "화살촉", rarity: "3성", path: "수렵",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "위기", desc: "전투 시작 시 장착한 캐릭터의 치명타 확률이 12%/15%/18%/21%/24% 증가한다. 지속 시간: 3턴" }
};

화살촉.combat = ["battleStartCritRate:12|15|18|21|24", "battleStartDuration:3"];