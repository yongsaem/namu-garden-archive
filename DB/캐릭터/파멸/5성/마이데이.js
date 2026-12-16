export const 마이데이 = 
{
        name: "마이데이", rarity: "5성", element: "허수", path: "파멸", image: "images/마이데이.webp",
        baseStats: { hp: 1552, atk: 427, def: 194, spd: 95, maxEnergy: 160 },
        statNodes: { "체력%": 18, "속도": 5, "치명타피해%": 37.3 },
        energy: ["basic:20", "skill:30", "enhancedSkill1:30", "enhancedSkill2:10", "ultimate:5"],
        combat: ["basicSP:+1", "skillSP:0", "enhancedSkill1SP:0", "enhancedSkill2SP:0", "techniqueTauntDuration:1", "techniqueCharge:50", "skillCurrentHPCost:50%", "skillHPFloor:1", "enhancedSkill1CurrentHPCost:35%", "enhancedSkill1Auto:true", "enhancedSkill2ChargeCost:150", "enhancedSkill2Auto:true", "enhancedSkill2NoChargeGain:true", "ultimateCharge:20", "ultimateTauntDuration:2", "ultimateMarkTarget:latest", "talentChargePerHPLossPercent:1", "chargeMax:200", "bloodFeudThreshold:100", "bloodFeudChargeCost:100", "bloodFeudSelfAdvance:100%", "bloodFeudDefZero:true", "bloodFeudTurnStartAuto:enhancedSkill1", "bloodFeudBonusTurnThreshold:150", "bloodFeudBonusTurn:1", "bloodFeudBonusTurnAuto:enhancedSkill2", "bloodFeudFatalSave:true", "bloodFeudFatalResetCharge:true", "passive1FatalNoExit:3PerBattle", "passive2BloodFeudControlImmune:true", "passive3HPThreshold:4000", "e2HealToCharge:40%", "e2ChargeCapPerAction:40", "e6BattleStartBloodFeud:true", "e6EnhancedSkill2ChargeRequired:100"],
        skills: {
            technique: { name: "부러진 창의 감옥", desc: "비술을 사용하면 일정 구역 내의 적을 끌어당기고 10초 동안 현기증 상태에 빠트린다. 현기증 상태인 적은 아군을 선공할 수 없다. 현기증 상태에 빠진 적을 선공해 전투 진입 시, 모든 적에게 마이데이 HP 최대치의 80%만큼 허수 속성 피해를 가하고, 목표를 도발 상태에 빠트린다, 지속 시간: 1턴. 자신은 특성 충전을 50pt 누적한다" },
            basic: { name: "여정을 답파하는 맹세", desc: "지정된 단일 적에게 마이데이 HP 최대치의 (50/55/55)%만큼 허수 속성 피해를 가한다" },
            skill: { name: "후회 없는 수많은 죽음", desc: "마이데이 현재 HP의 50%만큼 HP를 소모해 지정된 단일 적에게 마이데이 HP 최대치의 (90/99/99)%만큼 허수 속성 피해를 가하고, 인접한 목표에게 마이데이 HP 최대치의 (50/55/55)%만큼 허수 속성 피해를 가한다. 현재 HP가 부족하면 전투 스킬 발동 시 마이데이의 현재 HP가 1pt까지 감소한다" },
            enhancedSkill1: { name: "왕을 죽여 왕이 된 자", desc: "마이데이 현재 HP의 35%만큼 HP를 소모해 단일 적에게 마이데이 HP 최대치의 (110/121/121)%만큼 허수 속성 피해를 가하고, 인접한 목표에게 마이데이 HP 최대치의 (66/73/73)%만큼 허수 속성 피해를 가한다. 현재 HP가 부족하면 전투 스킬 발동 시 마이데이의 현재 HP가 1pt까지 감소한다. 해당 스킬은 자동으로 발동된다" },
            enhancedSkill2: { name: "신을 죽여 신이 된 자", desc: "충전을 150pt 소모해 단일 적에게 마이데이 HP 최대치의 (280/308/308)%만큼 허수 속성 피해를 가하고 인접한 목표에게 마이데이 HP 최대치의 (168/185/185)%만큼 허수 속성 피해를 가한다. 해당 스킬은 자동으로 발동된다. 이 스킬을 발동하는 동안 충전이 누적되지 않는다" },
            ultimate: { name: "세상을 불태우는 왕좌", desc: "마이데이 HP 최대치의 (20/20/21)%만큼 HP를 회복하고, 특성 충전을 20pt 누적한다. 지정된 단일 적에게 마이데이 HP 최대치의 (160/160/173)%만큼 허수 속성 피해를 가하고, 동시에 인접한 목표에게 마이데이 HP 최대치의 (100/100/108)%만큼 허수 속성 피해를 가하며, 목표 및 인접한 목표를 도발 상태에 빠트린다, 지속 시간: 2턴. 다음번 [신을 죽여 신이 된 자]는 지정된 단일 적을 우선 공격하며, 해당 효과는 가장 최근의 목표에게만 적용된다" },
            talent: { name: "피에는 피로", desc: "HP를 1% 잃을 때마다 충전을 1pt 누적하고, 최대 200pt까지 누적할 수 있다. 충전이 100에 도달하면 충전을 100pt 소모해 [피의 원한] 상태에 진입하며, 마이데이 HP 최대치의 (25/25/27)%만큼 HP를 회복하고 행동 게이지가 100% 증가한다. [피의 원한] 상태에서는 HP 최대치가 현재 HP 최대치의 50%만큼 증가하고 방어력이 0으로 유지된다. 자신의 턴이 시작되면 [왕을 죽여 왕이 된 자]가 자동으로 발동된다. [피의 원한] 상태 동안 충전이 150pt에 도달하면 마이데이가 즉시 보너스 턴을 1개 획득하며, [신을 죽여 신이 된 자]가 자동으로 발동된다. [피의 원한] 상태 동안 마이데이가 치명적인 공격을 받을 시 전투 불능 상태에 빠지지 않는 대신 충전이 초기화되고 [피의 원한] 상태가 해제되며, 자신 HP 최대치의 50%만큼 HP를 회복한다" }
        },
        passives: {
            passive1: { name: "물과 흙", desc: "[피의 원한] 상태에서 마이데이가 치명적인 공격을 받을 시 [피의 원한] 상태가 해제되지 않는다. 해당 효과는 단일 전투 중 3회 발동할 수 있다" },
            passive2: { name: "30인 참주", desc: "[피의 원한] 상태에서 마이데이가 제어류 디버프 상태에 면역된다" },
            passive3: { name: "혈조의 의복", desc: "전투 시작 시 마이데이의 HP 최대치가 4000pt보다 높으면 100pt 초과할 때마다 자신의 치명타 확률이 1.2% 증가하고, 마이데이가 적으로부터 받은 피해로 인한 충전 비율이 2.5% 증가하며, 치유를 받을 시의 회복량이 0.75% 증가한다. 초과한 HP는 최대 4000pt까지 계산된다" }
        },
        eidolons: {
            e1: { name: "한풍이 조각한 불굴의 의지", desc: "[신을 죽여 신이 된 자]가 주목표에게 가하는 피해 배율이 30% 증가하고, 모든 적에게 주목표 피해 배율만큼 허수 속성 피해를 가하는 것으로 변경된다" },
            e2: { name: "유해의 울부짖음을 목격한 분쟁", desc: "[피의 원한] 상태 동안, 마이데이가 가하는 피해는 적의 방어력을 15% 무시하며, 치유를 받으면 치유량의 40%가 충전으로 전환된다. 누적 전환되는 충전은 40pt를 초과하지 않는다. 임의 유닛 행동 후 누적 가능한 충전이 초기화된다" },
            e3: { name: "불변의 연회를 비추는 영광", desc: "전투 스킬 레벨+2, 최대 Lv.15. 일반 공격 레벨+1, 최대 Lv.10" },
            e4: { name: "침묵하는 사자를 깨우는 호각", desc: "[피의 원한] 상태 동안 치명타 피해가 30% 증가하며, 적의 공격을 받으면 자신의 HP 최대치의 10%만큼 HP를 회복한다" },
            e5: { name: "육체의 화염을 조각하는 병기", desc: "필살기 레벨+2, 최대 Lv.15. 특성 레벨+2, 최대 Lv.15" },
            e6: { name: "침적된 혈산을 오르는 과거", desc: "전투 진입 시 즉시 [피의 원한] 상태에 진입하고, [신을 죽여 신이 된 자]에 필요한 충전치가 100pt로 감소한다" }
        }
    };
