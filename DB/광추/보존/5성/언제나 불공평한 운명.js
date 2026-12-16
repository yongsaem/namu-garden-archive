export const 언제나불공평한운명 = {
        name: "언제나 불공평한 운명", rarity: "5성", path: "보존",
        baseStats: { hp: 1058, atk: 423, def: 661 },
        skill: { name: "올인", desc: "장착한 캐릭터의 방어력이 40%/46%/52%/58%/64% 증가한다. 장착한 캐릭터가 아군에게 실드 제공 시, 장착한 캐릭터의 치명타 피해가 40%/46%/52%/58%/64% 증가한다. 지속 시간: 2턴. 장착한 캐릭터가 추가 공격을 발동해 적을 명중하면, 100%/115%/130%/145%/160%의 기본 확률로 피격된 적이 받는 피해가 10%/11.5%/13%/14.5%/16% 증가한다. 지속 시간: 2턴" }
};

언제나불공평한운명.autoBuffs = {
    "방어력": [40, 46, 52, 58, 64]
};

언제나불공평한운명.combat = ["shieldGiveCritDmg:40|46|52|58|64", "shieldGiveDuration:2", "followupDebuffChance:100|115|130|145|160", "followupDebuffDmgTaken:10|11.5|13|14.5|16", "followupDebuffDuration:2"];