import { readFileSync } from 'fs'; import { readEdb } from './edb.js'; import { analyze, comboFactors } from './fem.js';
const m = await readEdb(readFileSync(process.argv[2]).buffer);
console.time('fem'); const r = analyze(m); console.timeEnd('fem');
console.log(r.ndof, r.els.length, r.nodes.length, r.err, r.warnings);
for (const b of r.balance) console.log(b.name, b.load.map(v => v.toFixed(1)).join(' '), '|', b.reac.map(v => v.toFixed(1)).join(' '));
for (let c = 0; c < m.patterns.length; c++) { let best = [0, 0, 0]; r.nodes.forEach((n, i) => r.disp(i, c).slice(0, 3).forEach((v, d) => { if (Math.abs(v) > Math.abs(best[d])) best[d] = v; })); console.log(m.patterns[c].name, best.map(v => v.toFixed(1))); }
