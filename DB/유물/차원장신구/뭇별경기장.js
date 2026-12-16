export const 뭇별경기장 = {
    name: "뭇별 경기장",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 치명타 확률이 8% 증가한다. 장착한 캐릭터의 치명타 확률이 70% 이상일 경우, 일반 공격과 전투 스킬이 가하는 피해가 20% 증가한다"
};

뭇별경기장.set2Buffs = {
    "치명타 확률": 8
};

뭇별경기장.combat = ["condCritRateAtLeast:70", "basicSkillDmgBonus:20"];