export const 영원의땅앰포리어스 = {
    name: "영원의 땅 앰포리어스",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 치명타 확률이 8% 증가한다. 장착한 캐릭터의 기억 정령이 필드에 있을 시 모든 아군의 속도가 8% 증가하며, 해당 효과는 중첩할 수 없다"
};

영원의땅앰포리어스.set2Buffs = {
    "치명타 확률": 8
};

영원의땅앰포리어스.combat = ["condMemoOnField:true", "teamSpdPct:8", "teamBuffStack:false"];