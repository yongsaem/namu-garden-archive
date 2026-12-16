export const 두더지파가환영해 = {
        name: "두더지파가 환영해", rarity: "4성", path: "파멸",
        baseStats: { hp: 1058, atk: 476, def: 264 },
        skill: { name: "기묘한 모험", desc: "장착한 캐릭터가 일반 공격, 전투 스킬 혹은 필살기를 발동하여 적을 공격하면 각 1스택의 「장난기」를 획득하며 스택마다 장착한 캐릭터의 공격력이 12%/15%/18%/21%/24% 증가한다" }
};

두더지파가환영해.combat = ["stackName:장난기", "stackTrigger:basic|skill|ultimate", "stackPerAttackType:1", "stackMax:3", "stackAtkPct:12|15|18|21|24"];