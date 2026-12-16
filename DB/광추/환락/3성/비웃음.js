export const 비웃음 = {
        name: "비웃음", rarity: "3성", path: "환락",
        baseStats: { hp: 740, atk: 370, def: 264 },
        skill: { name: "자유로운 환락", desc: "아하 타임 발동 시 장착한 캐릭터의 환락도가 16%/20%/24%/28%/32% 증가하며, 아하 타임이 종료될 때까지 지속된다" }
};

비웃음.combat = ["ahaTimeElation:16|20|24|28|32", "ahaTimeDuration:untilAhaTimeEnd"];