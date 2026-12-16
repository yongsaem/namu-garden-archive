export const 별처럼빛나는천재 = {
    name: "별처럼 빛나는 천재",
    type: "tunnel",
    effect2pc: "양자 속성 피해 10% 증가",
    effect4pc: "장착한 캐릭터는 적에게 피해를 줄 때 10%의 방어력을 무시한다. 목표가 양자 속성 약점을 보유할 경우, 추가로 10%의 방어력을 무시한다."
};

별처럼빛나는천재.set2Buffs = {
    "양자 속성 피해 증가": 10
};
별처럼빛나는천재.set4Buffs = {
};

별처럼빛나는천재.combat = ["4pc.defIgnore:10", "4pc.condTargetWeakness:양자", "4pc.condDefIgnore:10"];