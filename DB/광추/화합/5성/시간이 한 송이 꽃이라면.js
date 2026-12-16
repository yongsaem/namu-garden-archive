export const 시간이한송이꽃이라면 = {
        name: "시간이 한 송이 꽃이라면", rarity: "5성", path: "화합",
        baseStats: { hp: 1270, atk: 529, def: 396 },
        skill: { name: "희망", desc: "장착한 캐릭터의 치명타 피해가 36%/42%/48%/54%/60% 증가한다. 장착한 캐릭터가 추가 공격 발동 후 추가로 에너지를 12pt 회복하고 [지시]를 획득한다, 지속 시간: 2턴. 장착한 캐릭터가 [지시] 보유 시 모든 아군의 치명타 피해가 48%/60%/72%/84%/96% 증가한다. 전투 진입 시 장착한 캐릭터가 에너지를 21pt 회복하고 [지시]를 획득한다, 지속 시간: 2턴" }
};

시간이한송이꽃이라면.autoBuffs = {
    "치명타 피해": [36, 42, 48, 54, 60]
};

시간이한송이꽃이라면.combat = ["followupEnergy:12", "buffName:지시", "buffTrigger:followup|battleStart", "buffDuration:2", "buffTeamCritDmg:48|60|72|84|96", "battleStartEnergy:21"];