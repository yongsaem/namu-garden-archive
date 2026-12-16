export const _0호스테이지펑크로드 = {
    name: "0호 스테이지 펑크 로드",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 환락도가 8% 증가한다. 전투 중 환락도가 처음으로 40%/80% 도달 시, 장착한 캐릭터의 치명타 피해가 20%/32% 증가한다"
};

_0호스테이지펑크로드.set2Buffs = {
    "환락도": 8
};

_0호스테이지펑크로드.combat = ["elationThreshold:40|80", "elationThresholdCritDmg:20|32", "thresholdTrigger:firstReachInBattle"];