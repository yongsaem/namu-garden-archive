export const 그녀가보기로결심했을때 = {
        name: "그녀가 보기로 결심했을 때", rarity: "5성", path: "환락",
        baseStats: { hp: 1058, atk: 529, def: 529 },
        skill: { name: "타개", desc: "장착한 캐릭터의 속도가 18%/21%/24%/27%/30% 증가한다. 장착한 캐릭터가 전투 진입 또는 아군에게 필살기 발동 시, 장착한 캐릭터가 [대길]을 획득한다, 지속 시간: 3턴. 장착한 캐릭터가 [대길] 보유 시, 모든 아군의 치명타 확률이 10%/11%/12%/13%/14% 증가하고, 치명타 피해가 30%/37.5%/45%/52.5%/60% 증가하며, 장착한 캐릭터의 에너지 회복효율이 12%/14%/16%/18%/20% 증가한다. 웨이브가 시작될 때마다 장착한 캐릭터가 고정으로 에너지를 15pt 회복한다" }
};

그녀가보기로결심했을때.autoBuffs = {
    "속도": [18, 21, 24, 27, 30]
};

그녀가보기로결심했을때.combat = ["buffName:대길", "buffTrigger:battleStart|ultimateOnAlly", "buffDuration:3", "buffTeamCritRate:10|11|12|13|14", "buffTeamCritDmg:30|37.5|45|52.5|60", "buffSelfEnergyRegen:12|14|16|18|20", "waveStartEnergy:15", "waveStartEnergyFixed:true"];