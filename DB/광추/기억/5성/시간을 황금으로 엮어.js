export const 시간을황금으로엮어 = {
        name: "시간을 황금으로 엮어", rarity: "5성", path: "기억",
        baseStats: { hp: 1058, atk: 635, def: 396 },
        skill: { name: "창설", desc: "장착한 캐릭터의 기본 속도가 12/14/16/18/20 증가한다. 장착한 캐릭터 및 장착한 캐릭터의 기억 정령이 공격 후 장착한 캐릭터는 [비단]을 1스택 획득하며, [비단] 스택마다 장착한 캐릭터 및 장착한 캐릭터의 기억 정령의 치명타 피해가 9%/10.5%/12%/13.5%/15% 증가한다, 최대 중첩수: 6스택. 최대 중첩수에 도달하면 [비단] 스택마다 가하는 일반 공격 피해가 추가로 9%/10.5%/12%/13.5%/15% 증가한다" }
};

시간을황금으로엮어.autoBuffs = {
    "기본 속도": [12, 14, 16, 18, 20]
};

시간을황금으로엮어.combat = ["stackName:비단", "stackTrigger:selfOrMemoAttack", "stackMax:6", "stackSelfMemoCritDmg:9|10.5|12|13.5|15", "fullStackBasicDmgBonusPerStack:9|10.5|12|13.5|15"];