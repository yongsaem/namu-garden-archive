export const 히메코노바 = 
{
        name: "히메코·노바", rarity: "5성", element: "화염", path: "지식", image: "images/히메코·노바.webp",
        baseStats: { hp: 1125, atk: 757, def: 485, spd: 98, maxEnergy: 150 },
        statNodes: { "공격력%": 28, "치명타확률%": 12, "화염피해증가%": 8 },
        energy: ["basic:20", "skill:30", "ultimate:5", "enhancedUltimate1:00", "enhancedUltimate2:00", "supportSkill:18", "enhancedSupportSkill1:18", "enhancedSupportSkill2:18"],
        combat: ["basicSP:+1", "skillSP:-1", "techniqueMaxPointsBonus:3", "techniqueWaveStartAutoSkill:1", "skillRestoreAllSupportUses:true", "skillSignalDuration:3", "skillSignalTick:selfTurnStart", "signalTurnStartSupportUse:1", "ultimateControlStarGuide:true", "ultimateBeamUses:6", "ultimateAutoPulseOnBeamsExhausted:true", "ultimateFinalHits:3", "ultimateFinalTriggerOnAllLethal:true", "enhancedUltimate1CorePower:1", "corePowerMax:3", "enhancedUltimate2CorePowerCost:1", "talentBattleStartZone:true", "talentAllySupportUses:1", "supportSkillCountsAsHimekoSkill:true", "supportSkillIgnoreWeakness:true", "talentAllySupportEnergy:4", "supportSkillSpecialEffectLimit:2PerBattle", "supportSkillSpecialResetOn:ultimate", "enhancedSupportSkill1Trigger:allyDirectUltimates2", "enhancedSupportSkill1FreeSupport:1", "enhancedSupportSkill2ChargePerHit:1", "enhancedSupportSkill2ChargeThreshold:9", "enhancedSupportSkill2FreeSupport:1", "enhancedSupportSkill2NoCharge:true", "passive1SelfSupportNoCost:true", "passive1TurnStartFullUsesEnergy:5", "passive2CompanionSupportBonusTurn:1", "passive2BonusTurnUltimateOnly:true", "passive3UltimateCorePower:3", "e1SpecialLimitBonus:1", "e1JudgmentUltimatesReduction:1", "e1AnnihilationChargeReduction:3", "e2SupportUseMax:2", "e2SignalTurnStartExtraUse:1", "e2NonCompanionBonusTurn:true", "e6CorePowerMax:6", "e6SupportCorePower:1", "e6BeamExtraCorePower:1"],
        skills: {
            technique: { name: "별의 인도 순항", desc: "히메코·노바가 파티에 있을 시 비술 포인트 최대치가 3pt 증가한다.비술 사용 후 30초 동안 지속되는 [순항] 상태에 진입하며, 직접 비술을 발동하면 비술 포인트를 2pt 소모하고 즉시 일정 범위 내의 모든 적을 공격한다. 전투 진입 후 웨이브가 시작될 때마다 즉시 전투 스킬을 1회 발동한다.일반 적을 공격하면 즉시 처치하며 전투에 진입하지 않는다. 적을 명중하지 않으면 비술 포인트를 소모하지 않는다" },
            basic: { name: "첫 번째 이정표를 밝혀", desc: "단일 적에게 히메코·노바 공격력의 (100/110/110)%만큼 화염 속성 피해를 가한다" },
            skill: { name: "항법의 봉화를 올려", desc: "전투 스킬 발동 후 즉시 모든 전투 지원 스킬 사용 횟수를 회복하고, 히메코·노바는 [항법 수기 신호]를 획득한다, 지속 시간: 3턴, 히메코·노바의 턴이 시작될 때마다 지속 턴 수가 1 감소한다. 히메코·노바가 [항법 수기 신호] 보유 시, 모든 아군이 가하는 피해가 (20/20/22)% 증가하며, 턴이 시작될 때마다 즉시 전투 지원 스킬 사용 횟수를 1회 회복한다" },
            ultimate: { name: "우리 또한 별을 좇는 거인", desc: "즉시 「별의 인도자」를 조종한다. 「별의 인도자」는 적에게 6회 발동할 수 있는 [초주파 입자 광선] 또는 [코어 동력]을 소모하여 발동하는 [궤도 섬멸 펄스]를 보유하며, 지정된 단일 적에게 최대 히메코·노바 공격력의 (762/838.2/838.2)%만큼 화염 속성 피해를 가하고, 다른 목표에게 최대 히메코·노바 공격력의 (252/277.2/277.2)%만큼 화염 속성 피해를 가한다.[초주파 입자 광선] 횟수를 소진하면 자동으로 [궤도 섬멸 펄스]를 발동하며, 이후 마지막 일격을 발동하여 피해를 3회 가하고, 피해당 랜덤 단일 적에게 히메코·노바 공격력의 (80/88/88)%만큼 화염 속성 피해를 가한다.[초주파 입자 광선] 또는 [궤도 섬멸 펄스]를 발동하여 필드 위의 모든 적에게 치명적인 피해를 가하거나 적의 HP를 더 이상 감소시킬 수 없을 시, 즉시 마지막 일격을 발동한다" },
            enhancedUltimate1: { name: "초주파 입자 광선", desc: "모든 적에게 히메코·노바 공격력의 (32/35.2/35.2)%만큼 화염 속성 피해를 가하고, [코어 동력]을 1pt 획득한다. [코어 동력]은 최대 3개까지 획득할 수 있다" },
            enhancedUltimate2: { name: "궤도 섬멸 펄스", desc: "[코어 동력]을 1pt 소모해 모든 적에게 히메코·노바 공격력의 (20/22/22)%만큼 화염 속성 피해를 가한다. 현재 [코어 동력]이 1pt보다 많을 경우, [코어 동력]을 1pt 소모할 때마다 추가로 랜덤 단일 적에게 히메코·노바 공격력의 (30/33/33)%만큼 화염 속성 피해를 1회 가한다" },
            talent: { name: "함께 타오르는 여정을 향해", desc: "히메코·노바가 필드에 있을 시 즉시 경계 [별을 인도하는 시야]를 펼치며, 필드에 「별의 인도자」가 나타나고, 모든 아군 캐릭터가 전투 지원 스킬 사용 횟수를 1회 획득한다. 아군 캐릭터는 전투 지원 스킬을 사용하여 「별의 인도자」를 소환해 적을 공격할 수 있다.전투 지원 스킬을 사용하면 히메코·노바가 전투 스킬을 발동한 것으로 간주하고, 히메코·노바는 모든 속성 저항 관통 (20/20/22)% 증가, 치명타 피해 (80/80/88)% 증가를 획득하며, 공격 시 약점 속성을 무시하고 적의 강인성을 소모할 수 있고, 약점 격파 시 화염 속성의 약점 격파 효과를 발동한다.히메코·노바를 제외한 아군 캐릭터가 전투 지원 스킬 사용 시, 해당 아군 캐릭터의 에너지를 4pt 회복한다" },
            supportSkill: { name: "개척, 너와 함께", desc: "모든 적에게 히메코·노바 공격력의 160%만큼 화염 속성 피해를 가하고, 추가로 피해를 3회 가하며, 피해당 랜덤 단일 적에게 히메코·노바 공격력의 24%만큼 화염 속성 피해를 가한다. 히메코·노바가 사용 시, 모든 적에게 히메코·노바 공격력의 200%만큼 화염 속성 피해를 가하고, 추가로 피해를 4회 가하며, 피해당 랜덤 단일 적에게 히메코·노바 공격력의 32%만큼 화염 속성 피해를 가한다.사용자가 히메코·노바를 제외한 개척 동행 캐릭터일 경우, 사용자에 따라 히메코·노바는 추가로 특수 효과 중 1개를 획득한다.특수 효과로 발동하는 모든 추가 전투 지원 스킬은 단일 전투에서 최대 2회 발동하며, 히메코·노바가 필살기를 발동하면 발동 횟수가 초기화된다" },
            enhancedSupportSkill1: { name: "동행 프로토콜: 판결", desc: "[동행 프로토콜: 판결] 상태에 진입한다. 히메코·노바가 가하는 피해가 100% 증가하고, 가하는 필살기 피해가 추가로 100% 증가한다. 히메코·노바의 동료가 필살기를 직접 2회 발동한 후, 히메코·노바는 즉시 적에게 소모 없는 전투 지원 스킬을 1회 발동한다" },
            enhancedSupportSkill2: { name: "동행 프로토콜: 섬멸", desc: "[동행 프로토콜: 섬멸] 상태에 진입한다. 모든 아군의 치명타 피해가 100% 증가하고, 전투 스킬이 가하는 치명타 피해가 추가로 100% 증가한다. 아군이 적을 1기 명중할 때마다 충전을 1pt 획득하며, 충전이 9pt에 도달하면 모든 충전을 소모해 히메코·노바가 즉시 적에게 소모 없는 전투 지원 스킬을 1회 발동한다. 이번 전투 지원 스킬은 충전을 획득할 수 없다" }
        },
        passives: {
            passive1: { name: "인류는 어디로 향해야 하는가", desc: "히메코·노바가 전투 지원 스킬 사용 시 전투 지원 스킬 사용 횟수를 소모하지 않는다. 턴 시작 시, 현재 전투 지원 스킬 사용 횟수가 현재 사용 횟수 최대치와 같을 경우, 히메코·노바는 추가로 에너지를 5pt 회복한다" },
            passive2: { name: "울려 퍼지는 열차의 맥박", desc: "히메코·노바를 제외한 개척 동행 캐릭터가 전투 지원 스킬 사용 시, 해당 캐릭터는 즉시 필살기를 발동할 수 있는 보너스 턴을 1개 획득하며, 전투 지원 스킬로 획득한 보너스 턴은 해당 행적 효과를 중복으로 발동하지 않는다" },
            passive3: { name: "태고 속 침묵하는 은하 궤도", desc: "필살기 발동 시 즉시 [코어 동력]을 3pt 획득한다. 현재 [코어 동력]이 3pt 이상이고 [궤도 섬멸 펄스]를 발동하여 공격 시, [궤도 섬멸 펄스]가 랜덤 단일 적에게 가하는 피해 배율이 30% 증가한다" }
        },
        eidolons: {
            e1: { name: "우리가 길이라 부르는 것은 곧 개척", desc: "특성이 추가로 전투 지원 스킬 효과를 발동하는 횟수가 추가로 1회 증가한다. [동행 프로토콜: 판결] 상태에서 전투 지원 스킬 발동에 필요한 필살기 발동 횟수가 1회 감소한다. [동행 프로토콜: 섬멸] 상태에서 전투 지원 스킬 발동에 필요한 충전이 3pt 감소한다. 히메코·노바가 전투 지원 스킬 발동 시, 추가로 피해를 가하는 효과 횟수가 1회 증가한다" },
            e2: { name: "깃발은 영원히 내리지 않는 돛", desc: "히메코·노바 전투 지원 스킬의 사용 최대치가 2회로 증가하고, 필살기 및 전투 지원 스킬이 가하는 피해가 기존 피해의 130%가 된다. [항법 수기 신호] 상태에서 턴이 시작될 때마다 즉시 추가로 전투 지원 스킬 사용 횟수를 1회 회복한다. 행적 [울려 퍼지는 열차의 맥박] 효과는 개척 동행이 아닌 캐릭터가 전투 지원 스킬 사용 시에도 보너스 턴을 1개 획득하게 한다" },
            e3: { name: "별의 아이도 뭇별에 대해 사색하고 있어", desc: "필살기 레벨+2, 최대 Lv.15. 일반 공격 레벨+1, 최대 Lv.10" },
            e4: { name: "하늘을 향해 뻗은 모든 손을 잡고", desc: "특성 [함께 타오르는 여정을 향해]로 전투 지원 스킬 사용 시, 모든 속성 저항 관통 증가 효과가 모든 아군에게 적용되며, 히메코·노바가 해당 효과 획득 시 모든 속성 저항 관통이 추가로 10% 증가한다" },
            e5: { name: "우주의 모든 곳을 넘어", desc: "전투 스킬 레벨+2, 최대 Lv.15. 특성 레벨+2, 최대 Lv.15" },
            e6: { name: "명심해, 뭇별에 닿겠다는 맹세를", desc: "히메코·노바의 화염 속성 저항 관통이 20% 증가한다. [코어 동력]의 최대치가 6pt로 증가하며, 아군이 전투 지원 스킬을 사용하거나 발동하면 전투 지원 스킬이 가하는 피해가 75% 증가하고, 히메코·노바는 [코어 동력]을 1pt 획득한다. 필살기 발동 중 [초주파 입자 광선] 공격 발동 시, 추가로 [코어 동력]을 1pt 획득한다. [궤도 섬멸 펄스] 발동 시, 현재 [코어 동력]이 6pt 이상일 경우 추가로 모든 적에게 히메코·노바 공격력의 160%만큼 화염 속성 피해를 1회 가한다" }
        }
    };
