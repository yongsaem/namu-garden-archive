export const 숨은그림자 = {
        name: "숨은 그림자", rarity: "3성", path: "공허",
        baseStats: { hp: 846, atk: 317, def: 264 },
        skill: { name: "장치", desc: "전투 스킬 발동 후, 장착한 캐릭터의 다음 일반 공격 1회는 적에게 자신 공격력 60%/75%/90%/105%/120%만큼의 추가 피해를 가한다" }
};

숨은그림자.combat = ["skillNextBasicExtraDmgAtk:60|75|90|105|120", "skillNextBasicCount:1"];