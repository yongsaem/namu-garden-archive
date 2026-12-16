export const 거짓말의종막 = {
        name: "거짓말의 종막", rarity: "5성", path: "수렵",
        baseStats: { hp: 846, atk: 635, def: 529 },
        skill: { name: "잠식", desc: "장착한 캐릭터의 치명타 확률이 18%/21%/24%/27%/30% 증가한다. 전투 시작 시 또는 장착한 캐릭터가 추가 공격을 누적 4회 발동할 때마다 장착한 캐릭터는 [그림자 포식]을 획득한다, 지속 시간: 3턴. 장착한 캐릭터가 [그림자 포식] 보유 시, 공격력이 40%/50%/60%/70%/80% 증가하고, 모든 적이 받는 피해를 20%/22.5%/25%/27.5%/30% 증가시키며, 같은 유형의 효과는 중첩되지 않는다" }
};

거짓말의종막.autoBuffs = {
    "치명타 확률": [18, 21, 24, 27, 30]
};

거짓말의종막.combat = ["buffName:그림자 포식", "buffTrigger:battleStart|followup4", "buffDuration:3", "buffAtkPct:40|50|60|70|80", "buffAllEnemyDmgTaken:20|22.5|25|27.5|30", "buffStack:false"];