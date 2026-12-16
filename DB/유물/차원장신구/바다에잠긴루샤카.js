export const 바다에잠긴루샤카 = {
    name: "바다에 잠긴 루샤카",
    type: "accessory",
    effect2pc: "장착한 캐릭터의 에너지 회복효율이 5% 증가한다. 장착한 캐릭터가 파티 편성의 첫 번째 캐릭터가 아닐 경우, 파티 편성의 첫 번째 캐릭터의 공격력이 12% 증가한다"
};

바다에잠긴루샤카.set2Buffs = {
    "에너지 회복 효율": 5
};

바다에잠긴루샤카.combat = ["condWearerNotFirstSlot:true", "firstSlotAllyAtkPct:12"];