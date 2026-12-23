export const 아스트라야오 =
{
        name: "아스트라 야오", rarity: "5성", element: "양자", path: "화합", image: "images/아스트라 야오.webp",
        baseStats: { hp: 1242, atk: 660, def: 461, spd: 99, maxEnergy: 240 },
        statNodes: { "공격력%": 18, "속도": 5, "양자피해증가%": 22.4 },
        energy: ["basic:20", "skill:30", "enhancedBasic:30", "enhancedBasic2:10", "ultimate:5"],
        combat: ["basicSP:+1", "skillSP:-1", "enhancedBasicSP:+1", "enhancedBasic2SP:+1", "techniqueAutoSkill:1", "techniqueSkillSP:0", "skillBuffDuration:3", "skillBuffTickOnSelfTurnStart:true", "skillEnhancesBasic:enhancedBasic", "skillAtkBuffPercent:24|26.4|26.4", "skillAtkBuffFlat:300|330|330", "ultimateZoneDuration:4", "zoneTickOnSelfTurnStart:true", "ultimateZoneDmgTaken:32|32|35.2", "ultimateZoneBasicAdditionalDmg:40|40|44", "talentSyncopationPerAttack:1", "talentSyncopationMax:10", "talentSyncopationBasicDmg:5|5.5|5.5", "talentSyncopationDuration:3", "zeroConnectPartner:엘렌", "zeroConnectAutoEnhancedBasic:1", "zeroConnectPartnerBasic:1", "zeroConnectPartnerJawBonus:1", "zeroConnectPartnerEnhancedBasic:1", "zeroConnectNoSP:true", "zeroConnectSoloUltEnergy:40", "passive2EnhancedBasicEnergy:10", "passive3AllyBasicSyncopation:1", "e1Passive2EnhancedBasicEnergy:20", "e6UltEnergyFixed:240", "e6UltEnergyEveryUlts:4", "e6BattleStartSyncopation:10"],
        skills: {
            technique: { name: "서곡 유람", desc: "비술 사용 후 다음 전투 시작 시 자동으로 전투 스킬을 1회 발동하며, 이번 발동은 전투 스킬 포인트를 소모하지 않는다" },
            basic: { name: "사뿐한 스텝, 춤추는 음표", desc: "지정된 단일 적에게 아스트라 야오 공격력의 (100/100/110)%만큼 양자 속성 피해를 가한다" },
            enhancedBasic: { name: "드높은 노랫소리, 쏟아지는 카덴차", desc: "모든 적에게 아스트라 야오 공격력의 (160/160/176)%만큼 양자 속성 피해를 가한다" },
            enhancedBasic2: { name: "함께 하는 춤, 춤추는 음표", desc: "지정된 단일 적에게 아스트라 야오 공격력의 (180/180/198)%만큼 양자 속성 피해를 가하고, 인접한 목표에게 아스트라 야오 공격력의 (90/90/99)%만큼 양자 속성 피해를 가한다" },
            skill: { name: "널 위해 빛나는 무지갯빛", desc: "모든 아군의 공격력을 아스트라 야오 공격력의 (24/26.4/26.4)%+(300/330/330)pt만큼 증가시키고, 동시에 아스트라 야오의 일반 공격이 [드높은 노랫소리, 쏟아지는 카덴차]로 강화된다, 지속 시간: 3턴, 자신의 턴이 시작될 때마다 지속 턴 수가 1 감소한다" },
            ultimate: { name: "별밤의 앙코르", desc: "모든 적에게 아스트라 야오 공격력의 (320/320/352)%만큼 양자 속성 피해를 가하고 결계를 펼친다, 지속 시간: 4턴, 자신의 턴이 시작될 때마다 결계 지속 턴 수가 1 감소한다. 결계가 지속되는 동안 모든 적이 받는 피해가 (32/32/35.2)% 증가하며, 아군 캐릭터가 일반 공격을 발동해 적을 공격한 후 아스트라 야오는 이번 일반 공격이 명중한 목표에게 아스트라 야오 공격력의 (40/40/44)%만큼 양자 속성 추가 피해를 1회 가한다" },
            talent: { name: "은하의 소식을 연주하며", desc: "아군이 적 공격 시, 아스트라 야오는 [당김음]을 1개 획득한다. [당김음] 1개당 모든 아군의 일반 공격이 가하는 피해가 (5/5.5/5.5)% 증가하고, 해당 효과는 3턴 지속되며, 자신의 턴이 시작될 때마다 지속 턴 수가 1 감소한다. [당김음]은 최대 10개 획득할 수 있다" },
            enhancedTalent: { name: "제로 커넥트", desc: "파티에 엘렌 포함 시: 아스트라 야오가 필살기 발동 후 엘렌의 제어류 디버프 상태를 해제하고, 이후 [제로 커넥트]를 발동해 자동으로 [드높은 노랫소리, 쏟아지는 카덴차]를 1회 발동하며, 즉시 엘렌의 [이빨 전지법]을 발동하고 엘렌이 추가로 [턱 힘]을 1pt 획득하게 한다. 이번 [이빨 전지법]의 공격이 종료되면, 엘렌의 [빙해 잠영식]을 1회 발동한다. 엘렌이 필살기 발동 후 아스트라 야오의 제어류 디버프 상태를 해제하고, 이후 [제로 커넥트]를 발동해 자동으로 [빙해 잠영식]을 1회 발동하며, 즉시 아스트라 야오의 [함께 하는 춤, 춤추는 음표]를 발동하고, 이후 아스트라 야오가 필살기를 발동할 수 있는 보너스 턴을 1개 획득하게 한다. 파티에 엘렌 미포함 시: 아스트라 야오가 필살기 발동 후 추가로 에너지를 40pt 회복한다. [제로 커넥트]는 엘렌과 아스트라 야오가 함께 발동하는 특수 연계 효과로, 두 캐릭터가 같은 전장에 있고 정상적으로 행동할 수 있을 때만 발동한다. [제로 커넥트]로 발동한 공격은 주목표 선택 시 [이빨 자국] 상태에 빠진 적을 우선 선택한다. [제로 커넥트]로 발동한 일반 공격은 전투 스킬 포인트를 회복하지 않으며, 그중 [빙해 잠영식]은 [턱 힘]을 소모하지 않는다" }
        },
        passives: {
            passive1: { name: "환상 스케일", desc: "치명타 확률이 50% 증가한다. 아스트라 야오의 공격력이 2000 초과 시 초과한 공격력 200pt당 자신의 치명타 피해가 20% 증가하며, 최대 200% 증가한다" },
            passive2: { name: "황금빛 악장", desc: "[드높은 노랫소리, 쏟아지는 카덴차] 발동 시 추가로 에너지를 10pt 회복한다" },
            passive3: { name: "밤을 잊은 순회공연", desc: "아군이 일반 공격 발동 시 아스트라 야오는 추가로 [당김음]을 1개 획득하며, [당김음] 보유 시 모든 아군이 가하는 피해가 40% 증가한다" }
        },
        eidolons: {
            e1: { name: "별들을 춤추게 하는 비트", desc: "결계가 지속되는 동안 아군 캐릭터가 일반 공격 피해를 가하는 공격을 발동한 후, 명중한 목표 중 현재 HP가 가장 높은 목표에게 추가로 이번 공격 총 피해량의 24%만큼 확정 피해를 1회 가한다. 행적 [황금빛 악장]의 에너지 회복 효과가 20pt로 증가한다" },
            e2: { name: "그녀의 눈동자에 내려앉은 석양", desc: "전투 스킬이 모든 아군의 공격력을 추가로 아스트라 야오 공격력의 12%만큼 증가시킨다. [당김음]마다 추가로 모든 아군의 치명타 피해를 4% 증가시킨다(최대 40%)" },
            e3: { name: "쉿~ 바람에게는 비밀", desc: "전투 스킬 레벨+2, 최대 Lv.15. 특성 레벨+2, 최대 Lv.15" },
            e4: { name: "양면이 살짝 그을린 혼자만의 일상", desc: "[드높은 노랫소리, 쏟아지는 카덴차]의 피해 배율이 기존 배율의 60%만큼 증가하고, 필살기의 피해 배율이 기존 배율의 100%만큼 증가한다" },
            e5: { name: "영혼을 새기는 레코드 바늘", desc: "필살기 레벨+2, 최대 Lv.15. 일반 공격 레벨+1, 최대 Lv.10" },
            e6: { name: "무대에 조명이 켜질 때까지", desc: "결계가 지속되는 동안 모든 아군의 모든 속성 저항 관통이 20% 증가한다. 아스트라 야오가 필살기를 발동한 후 에너지를 고정으로 240pt 회복하고, 필살기를 4회 발동할 때마다 해당 효과를 다시 발동할 수 있다. 전투 시작 시 아스트라 야오는 [당김음]을 10개 획득한다" }
        }
    };
