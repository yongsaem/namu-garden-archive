// 광추 전부(1·5중첩) + 유물 세트 전부(2·4세트)를 장착해 진행 → 멈추거나 오류가 나면 실패
import { CHARS, LCS, RELICS, ALL_WEAKNESS, buildUnit, ActionSim } from './helpers.mjs';

export function sweepGear() {
    let fails = 0, runs = 0;
    const run = (gear, path) => {
        const cs = CHARS.filter(c => c.path === path).slice(0, 1).concat(CHARS.slice(0, 3));
        const defs = cs.map((c, k) => buildUnit(k, c, { simConfig: { eidolon: 'E0', target: (k + 1) % 4 }, summaryStats: { townSpd: 130, err: 100 } }, k === 0 ? gear : null));
        const sim = new ActionSim(defs, { enemyCount: 3, toughness: 360, weakness: ALL_WEAKNESS });
        for (let s = 0; s < 80 && !sim.state.ended; s++) {
            if (sim.state.ultMode) { const a = sim.ultModeActions().filter(x => x.ok); sim.ultModeAct(a[0].kind); continue; }
            let u = false;
            for (let i = 0; i < 4; i++) if (sim.canUlt(i)) { sim.ult(i); u = true; break; }
            if (u) continue;
            const c = sim.state.current;
            if (!sim.act(c, 'skill') && !sim.act(c, 'basic')) {
                const b = sim.slotInfo(c, 'basic');
                if (!sim.act(c, 'basic', b.choices?.[0]?.key)) throw new Error('멈춤 ' + sim.defs[c].name);
            }
        }
    };
    for (const lc of LCS) for (const si of [1, 5]) { runs++; try { run({ lightCone: lc, superimpose: si, relics: [] }, lc.path); } catch (e) { fails++; console.log('    광추', lc.name, e.message); } }
    for (const r of RELICS) for (const p of [true, false]) { runs++; try { run({ lightCone: null, relics: [{ data: r, pc4: p }] }, '화합'); } catch (e) { fails++; console.log('    유물', r.name, e.message); } }
    return { name: `광추 ${LCS.length}종 · 유물 ${RELICS.length}세트 스윕`, runs, fails };
}
