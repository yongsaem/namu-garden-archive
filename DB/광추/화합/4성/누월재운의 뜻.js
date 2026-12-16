export const 누월재운의뜻 = {
        name: "누월재운의 뜻", rarity: "4성", path: "화합",
        baseStats: { hp: 952, atk: 476, def: 330 },
        skill: { name: "비밀", desc: "전투 시작 시 및 장착한 캐릭터 턴 시작 시 랜덤으로 1개의 효과가 적용된다. 해당 효과 적용 시 이전 효과를 대체하며 이전과 중복되지 않는다. 효과 종류: 모든 아군의 공격력 10%/12.5%/15%/17.5%/20% 증가/모든 아군의 치명타 피해 12%/15%/18%/21%/24% 증가/모든 아군의 에너지 회복효율 6%/7.5%/9%/10.5%/12% 증가. 같은 유형의 효과는 중첩되지 않으며 장착한 캐릭터가 전투 불능 상태에 빠지면 해제된다" }
};

누월재운의뜻.combat = ["trigger:battleStart|selfTurnStart", "randomBuffPool:atk|critDmg|energyRegen", "randomTeamAtkPct:10|12.5|15|17.5|20", "randomTeamCritDmg:12|15|18|21|24", "randomTeamEnergyRegen:6|7.5|9|10.5|12", "randomNoRepeat:true", "teamBuffStack:false", "removeOn:selfDowned"];