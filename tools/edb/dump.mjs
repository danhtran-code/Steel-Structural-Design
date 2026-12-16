import { readFileSync } from 'fs'; import { readEdb } from './edb.js';
const m = await readEdb(readFileSync(process.argv[2]).buffer);
console.log(m.version, m.stories, m.materials, m.warnings);
for (const s of m.sections) console.log(JSON.stringify(s));
console.log(m.patterns, m.cases.map(c => JSON.stringify(c)), m.combos.map(c => c.name + ' t' + c.type + ': ' + c.items.map(i => i.sf + '*' + (m.cases[i.kase - 1]?.name ?? `?${i.kase},${i.combo}`)).join(' + ')));
console.log(m.joints.filter(j => j.fix).length, m.joints.filter(j => j.fix).map(j => j.fix.join('')).reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {}));
const c = {}; for (const f of m.frames) { const k = [f.kind, m.sections[f.sec - 1].name, f.relI, f.relJ].join('|'); (c[k] ??= []).push(f); } for (const k in c) console.log(k, c[k].length, c[k].slice(0, 3).map(f => `${f.label}/${f.name} L${f.L.toFixed(0)} np${f.np0.toFixed(2)}/${f.npL.toFixed(0)}`).join('; '));
const u = new Set(m.frames.flatMap(f => f.loads.map(l => [m.patterns[l.pat - 1].name, l.dir, (l.p * 1000).toFixed(2), f.kind, (l.p === l.q)].join(' ')))); console.log([...u].sort());
