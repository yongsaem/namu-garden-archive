// 「환락」 운명의 길 승격 (환락만상)
//  - 파티에 에이언즈★아하가 있고, 아하가 [환락만상] 상태일 때만 켜진다 (1레벨)
//  - 아하가 2돌(E2)이면 같은 효과가 강화된다 (2레벨)
//  - 수치 출처: nanoka 4.7.55 각 캐릭터 skills.xxxx29 「환락만상★…」 level 1 / level 2
//    (아하 E2 문구는 이 스킬들의 2레벨을 가리킨다: series_ref_skill_desc …, 2)
export const ASCENSION = {
    '에이언즈★아하': { refund: [0.1, 0.1] },                                   // 아하 타임 종료 시 소모한 쾌감 포인트의 10% 환급
    '에바네시아': { overflow: [60, 240] },                                    // 초과 에너지 저장
    '은랑 LV.999': { scoreMax: [360, 999], trickToScore: [0.4, 0.4] },        // 히든 스코어 최대치, 절묘한 솜씨 획득량의 40% → 히든 스코어
    '스파키': { giftPer: [10, 10], giftExtra: [1, 1], giftMax: [8, 12] },      // [슈퍼 선물] 보유한 절묘한 솜씨 10pt당 쾌감 포인트 +1 (최대 8 / 12)
    '효광': { energy: [12, 30], pleasure: [10, 10] },                         // 필살기 후 에너지(고정)·쾌감 포인트
    '펄': { keep: [0.1, 0.2] },                                               // 보너스 턴 종료 시 훌솜보·웃음 포인트 유지 비율
    '어벤츄린·웨이브': { teamSpd: [15, 25], heat: [1, 2], pleasure: [1, 2] },  // 환락 동료가 아하뿐일 때: 1인 효과 + 아군 속도·추가 열의·쾌감
    '개척자·환락': { extraElation: [1, 1] },                                  // 필살기가 아하의 환락 스킬 전 자신의 환락 스킬 1회
};

export function ascVal(sim, name, key) {
    const L = sim.ascensionLevel();
    return L ? (ASCENSION[name]?.[key]?.[L - 1] ?? 0) : 0;
}
