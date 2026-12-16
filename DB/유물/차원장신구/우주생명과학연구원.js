export const 우주생명과학연구원 = {
    name: "우주 생명과학연구원",
    type: "accessory",
    effect2pc: "전투 진입 시 장착한 캐릭터의 에너지 최대치가 200pt 이상일 경우, 초과한 에너지 최대치 1pt당 장착한 캐릭터가 가하는 피해가 0.2% 증가하며, 최대 32% 증가한다"
};

우주생명과학연구원.combat = ["battleStartCondMaxEnergyAtLeast:200", "dmgBonusPerExcessEnergy:0.2", "dmgBonusPerExcessEnergyMax:32"];