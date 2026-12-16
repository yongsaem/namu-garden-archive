export const 땀방울처럼빛나는결심 = {
        name: "땀방울처럼 빛나는 결심", rarity: "4성", path: "공허",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "뒤돌아봄", desc: "장착한 캐릭터는 적 명중 시 만일 해당 목표가 [함락] 상태가 아닐 경우 60%/70%/80%/90%/100%의 기본 확률로 대상을 [함락] 상태에 빠트린다. [함락] 상태의 적은 방어력이 12%/13%/14%/15%/16% 감소한다. 지속 시간: 1턴" }
};

땀방울처럼빛나는결심.combat = ["debuffName:함락", "debuffTrigger:hit", "debuffChance:60|70|80|90|100", "debuffDefDown:12|13|14|15|16", "debuffDuration:1"];