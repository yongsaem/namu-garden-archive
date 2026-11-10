export const 아하가처음울리는순간 = {
        name: "「아하」가 처음 울리는 순간", rarity: "5성", path: "환락",
        baseStats: { hp: 953, atk: 582, def: 529 },
        skill: { name: "즉흥 순회공연", desc: "장착한 캐릭터의 기본 속도가 12/14/16/18/20pt 증가한다. 다른 단일 아군에게 전투 스킬 발동 시, 웃음 포인트를 10/12/14/16/18pt 획득하고, 해당 효과는 발동 후 1턴 동안 다시 발동할 수 없으며, 이후 모든 아군이 이번 전투에서 피해를 가할 시 적의 방어력을 16%/18%/20%/22%/24% 무시하게 하고, 해당 효과는 중첩할 수 없다" }
};

아하가처음울리는순간.autoBuffs = {
    "기본 속도": [12, 14, 16, 18, 20]
};

아하가처음울리는순간.combat = ["skillTarget:otherSingleAlly", "skillPunchline:10|12|14|16|18", "skillPunchlineCooldown:1selfTurn", "onSkillProcTeamDefIgnore:16|18|20|22|24", "teamDefIgnoreDuration:battle", "teamDefIgnoreStackable:false"];