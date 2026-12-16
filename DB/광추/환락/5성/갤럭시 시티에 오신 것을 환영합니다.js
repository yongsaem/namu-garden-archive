export const 갤럭시시티에오신것을환영합니다 = {
        name: "갤럭시 시티에 오신 것을 환영합니다", rarity: "5성", path: "환락",
        baseStats: { hp: 1164, atk: 476, def: 529 },
        skill: { name: "확실한 승리", desc: "장착한 캐릭터의 속도가 18%/21%/24%/27%/30% 증가하고, 가하는 환락 피해가 목표의 방어력을 20%/24%/28%/32%/36% 무시한다. 장착한 캐릭터가 자신에게 단일 필살기 발동 시, [웃음 포인트]를 20/25/30/35/40pt 획득한다. 해당 효과는 최대 1회 발동하며, 일반 공격을 3회 발동하면 발동 횟수가 초기화된다" }
};

갤럭시시티에오신것을환영합니다.autoBuffs = {
    "속도": [18, 21, 24, 27, 30]
};

갤럭시시티에오신것을환영합니다.combat = ["elationDefIgnore:20|24|28|32|36", "selfSingleUltPunchline:20|25|30|35|40", "selfSingleUltMaxTimes:1", "resetAfterBasicCount:3"];