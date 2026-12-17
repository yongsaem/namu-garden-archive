// 테스트 공통 도우미 — 저장소 루트에서 `npm test` 또는 `node tests/run.mjs`
import { CharacterDB } from '../DB/캐릭터/index.js';
import { LightConeDB } from '../DB/광추/index.js';
import { RelicDB } from '../DB/유물/index.js';
import { buildUnit, ActionSim } from '../sim/engine.js';

export { buildUnit, ActionSim };
export const CHARS = Object.values(CharacterDB).filter(c => !/아스트라 야오|엘렌/.test(c.name));
export const LCS = Object.values(LightConeDB);
export const RELICS = Object.values(RelicDB);
export const ALL_WEAKNESS = ['물리', '화염', '얼음', '번개', '바람', '양자', '허수'];
export const char = name => {
    const c = CHARS.find(x => x.name === name);
    if (!c) throw new Error(`캐릭터 없음: ${name}`);
    return c;
};

// [['이름', 마을 속도, { e: 'E0', be: 격파 특수효과, target: 대상 자리, tech: true, gear }], ...] → ActionSim
export function makeSim(list, opts = {}) {
    const defs = list.map(([name, spd, ex = {}], i) => buildUnit(i, char(name), {
        simConfig: { eidolon: ex.e || 'E0', useTech: ex.tech !== false, target: ex.target ?? 0 },
        summaryStats: { townSpd: spd, err: 100, be: ex.be || 0, all: ex.stats || undefined },
    }, ex.gear || null));
    return new ActionSim(defs, { weakness: ALL_WEAKNESS, ...opts });
}

// 필살기 우선 → 전투 스킬 → 일반 공격 순으로 자동 진행. 반환: 'ok'(300 AV 끝) / 'steps' / 'stuck:이름'
export function auto(sim, steps = 150) {
    for (let k = 0; k < steps && !sim.state.ended; k++) {
        if (sim.state.ultMode) { const a = sim.ultModeActions().filter(x => x.ok); if (!a.length) return 'ultmode-stuck'; sim.ultModeAct(a[k % a.length].kind); continue; }
        let did = false;
        for (let i = 0; i < sim.defs.length; i++) if (sim.canUlt(i)) { sim.ult(i); did = true; break; }
        if (did) continue;
        const c = sim.state.current;
        if (c === null) return 'no-current';
        const s = sim.slotInfo(c, 'skill');
        const pick = s.choices ? s.choices.find(x => x.ok)?.key : undefined;
        let ok = !s.locked && sim.canAct(c, 'skill', pick) ? sim.act(c, 'skill', pick) : false;
        if (!ok) { const b = sim.slotInfo(c, 'basic'); ok = sim.act(c, 'basic', b.choices ? b.choices.find(x => x.ok)?.key : undefined); }
        if (!ok) { const m = sim.defs[c].manualActions[0]; if (m) ok = sim.act(c, 'manual', m.key); }
        if (!ok) return 'stuck:' + sim.defs[c].name;
    }
    return sim.state.ended ? 'ok' : 'steps';
}

export const logCount = (sim, re) => sim.state.log.filter(x => re.test(x.text)).length;
