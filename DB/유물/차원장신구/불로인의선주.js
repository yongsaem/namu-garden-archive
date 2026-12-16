export const 불로인의선주 = {
    name: "불로인의 선주",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 HP 최대치가 12% 증가한다. 장착한 캐릭터의 속도가 120 이상일 경우 모든 아군의 공격력이 8% 증가한다."
};

불로인의선주.set2Buffs = {
    "HP": 12
};

불로인의선주.combat = ["condSpdAtLeast:120", "teamAtkPct:8"];