// 캐릭터 전원 × E0/E6 × 비술 사용/미사용, 광추·유물·적 수·보스·약점·강인성 설정을 돌려가며 300 AV까지 진행 → 멈추거나 오류가 나면 실패
import { CHARS, LCS, RELICS, ALL_WEAKNESS, buildUnit, ActionSim, auto } from './helpers.mjs';

export function sweepCharacters({ verbose = false } = {}) {
    let fails = 0, runs = 0;
    const msgs = [];
    const pick = (a, i) => a[i % a.length];
    const tun = RELICS.filter(r => r.type === 'tunnel'), acc = RELICS.filter(r => r.type === 'accessory');
    for (let i = 0; i < CHARS.length; i++) for (const e of ['E0', 'E6']) for (const tech of [true, false]) {
        const party = [CHARS[i], pick(CHARS, i + 17), pick(CHARS, i + 41), pick(CHARS, i + 63)];
        try {
            const defs = party.map((c, k) => {
                const lcs = LCS.filter(l => l.path === c.path);
                return buildUnit(k, c, {
                    simConfig: { eidolon: e, useTech: tech, target: (k + 1) % 4 },
                    summaryStats: { townSpd: 100 + ((i * 7 + k * 13) % 70), err: 100, hp: 5000, atk: 3000, elation: 50, be: 160 },
                }, { lightCone: lcs[(i + k) % lcs.length], superimpose: 1 + (i % 5), relics: [{ data: tun[(i + k) % tun.length], pc4: true }, { data: acc[(i + k) % acc.length], pc4: false }] });
            });
            const sim = new ActionSim(defs, {
                enemyCount: 1 + (i % 5), bossSpd: tech ? 0 : 90 + (i % 60), bossAttack: (i % 2) ? 'aoe' : 'single',
                weakness: (i % 3) ? ALL_WEAKNESS : ['바람'], initiatorSlot: i % 4, toughness: (i % 4) ? 1200 : 180, recoverSpd: 350,
            });
            const r = auto(sim);
            runs++;
            for (let u = 0; u < 5; u++) sim.undo();
            if (r !== 'ok' && r !== 'steps') { fails++; msgs.push(`FAIL ${r} ${party.map(c => c.name).join(',')} ${e} 비술:${tech}`); }
            if (sim.state.t > 300 + 1e-6) { fails++; msgs.push(`300 AV 초과 ${party.map(c => c.name).join(',')}`); }
        } catch (err) {
            fails++;
            msgs.push(`ERR ${party.map(c => c.name).join(',')} ${e} 비술:${tech} ${err.stack.split('\n').slice(0, 3).join(' | ')}`);
        }
    }
    if (verbose || fails) msgs.forEach(m => console.log('   ', m));
    return { name: '캐릭터 전체 스윕', runs, fails };
}
