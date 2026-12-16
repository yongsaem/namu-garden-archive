export const 추락한별의출항지 = {
    name: "추락한 별의 출항지",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 치명타 확률이 8% 증가한다. 전투 진입 시, 장착한 캐릭터와 다른 동료 1명이 모두 개척 동행 캐릭터일 경우, 장착한 캐릭터의 치명타 피해가 32% 증가한다"
};

추락한별의출항지.set2Buffs = {
    "치명타 확률": 8
};

추락한별의출항지.combat = ["battleStartCondSelfAndAllyTrailblaze:true", "condCritDmg:32"];