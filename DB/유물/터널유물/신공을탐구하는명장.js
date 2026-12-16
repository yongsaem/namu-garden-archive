export const 신공을탐구하는명장 = {
    name: "신공을 탐구하는 명장",
    type: "tunnel",
    effect2pc: "HP 최대치 12% 증가",
    effect4pc: "장착한 캐릭터가 방어력 감소 상태의 적에게 가하는 치명타 피해가 28% 증가한다. 장착한 캐릭터가 적에게 방어력 감소 상태를 부여하면 모든 아군은 [연소 촉진]을 획득한다, 지속 시간: 2턴, 해당 효과는 중첩되지 않으며, [연소 촉진]을 보유한 아군은 가하는 피해가 15% 증가한다. 해당 효과는 장착한 캐릭터가 공격을 발동하면 다시 발동할 수 있다"
};

신공을탐구하는명장.set2Buffs = {
    "HP": 12
};
신공을탐구하는명장.set4Buffs = {
};

신공을탐구하는명장.combat = ["4pc.condTargetState:방어력 감소", "4pc.condCritDmg:28", "4pc.buffName:연소 촉진", "4pc.buffTrigger:applyDefDown", "4pc.buffTeamDmgBonus:15", "4pc.buffDuration:2", "4pc.teamBuffStack:false", "4pc.buffResetOn:selfAttack"];