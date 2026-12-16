export const 우주봉인정거장 = {
    name: "우주 봉인 정거장",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 공격력이 12% 증가한다. 장착한 캐릭터의 속도가 120 이상일 경우 공격력이 추가로 12% 증가한다."
};

우주봉인정거장.set2Buffs = {
    "공격력": 12
};

우주봉인정거장.dynamicBuffs = {
    "공격력": (장착캐릭터) => {
        const 속도 = 장착캐릭터.finalStats["속도"];
        return 속도 >= 120 ? 12 : 0;
    }
};

우주봉인정거장.combat = [];