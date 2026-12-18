import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'fs';
import { analyze } from '../tools/edb/fem.js'; import { sectionFromDims } from '../js/section.js'; import * as T from '../js/tcvn.js'; import * as D from '../js/design.js'; import { buildMesh } from '../js/mesh.js'; import { readEtabsXml, readTables, localAxes } from '../js/etabs-xml.js'; import { checkLC, bendL, phiC } from '../js/tcvn-lc.js'; const { topology } = D;
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) <= e * Math.max(1e-9, Math.abs(b)), `${a} ≠ ${b}`);
const S0 = sectionFromDims('I', { h: 600, bf: 400, tf: 16, tw: 12 }), E = 200, G = 77;
// mô hình nhỏ: danh sách nút, thanh [i, j, loads, relI, relJ, kind]
function mk(joints, fr) {
  const J = joints.map(([x, y, z, fix], i) => ({ id: i, label: String(i + 1), story: 1, x, y, z, fix: fix || null }));
  return { materials: [{ name: 'S', E, G, w: 7.7e-8, fy: 235, fu: 400 }], sections: [{ name: 'H', shape: 'I', mat: 1, h: 600, bf: 400, tf: 16, tw: 12, A: S0.A, J: S0.J, I33: S0.Ix, I22: S0.Iy, As2: 0, As3: 0 }], patterns: [{ name: 'P', selfWt: 0 }], stories: [], joints: J,
    frames: fr.map(([i, j, loads = [], relI = 0, relJ = 0, kind = 'beam'], k) => { const a = J[i - 1], b = J[j - 1], d = [b.x - a.x, b.y - a.y, b.z - a.z], L = Math.hypot(...d), x = d.map(v => v / L); let y = Math.abs(x[2]) > 0.99 ? [1, 0, 0] : [-x[2] * x[0], -x[2] * x[1], 1 - x[2] ** 2]; const n = Math.hypot(...y); y = y.map(v => v / n); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return { name: k + 1, label: 'B' + k, storyName: 'T', i, j, kind, L, sec: 1, np0: 0, npL: 0, relI, relJ, P: [a.x, a.y, a.z], ax: [x, y, z], loads }; }) };
}
const fix = [1, 1, 1, 1, 1, 1], q = 0.02, L = 10000, udl = [{ pat: 1, dir: 6, a: 0, b: L, p: q, q }], I = S0.Ix;
test('dầm ngàm hai đầu, tải đều', () => { const r = analyze(mk([[0, 0, 0, fix], [L, 0, 0, fix]], [[1, 2, udl]])), s = r.frames[0].cases[0], n = r.frames[0].x.length; near(s[5], -q * L * L / 12); near(s[6 * (n - 1) / 2 + 5], q * L * L / 24); near(Math.max(...r.deflection(0, 0).map(p => -p.u[2])), q * L ** 4 / (384 * E * I), 2e-3); });
test('dầm khớp hai đầu (giải phóng M)', () => { const r = analyze(mk([[0, 0, 0, fix], [L, 0, 0, fix]], [[1, 2, udl, 3, 3]])), s = r.frames[0].cases[0], n = r.frames[0].x.length; assert.ok(Math.abs(s[5]) < 1e-6); near(s[6 * (n - 1) / 2 + 5], q * L * L / 8); near(Math.max(...r.deflection(0, 0).map(p => -p.u[2])), 5 * q * L ** 4 / (384 * E * I), 2e-3); });
test('công xôn, tải tam giác; tự chia thanh tại nút giữa', () => { const m = mk([[0, 0, 0, fix], [L, 0, 0], [L / 2, 0, 0], [L / 2, 0, -3000]], [[1, 2, [{ pat: 1, dir: 6, a: 0, b: L, p: 0, q }]], [3, 4]]), r = analyze(m); near(r.frames[0].cases[0][5], -q * L * L / 3); assert.equal(r.elOf[0].length, 2); near(-r.disp(1, 0)[2], 11 * q * L ** 4 / (120 * E * I), 2e-3); });
test('φ khớp Bảng D.1', () => { for (const [l, a, b, c] of [[1, .968, .948, .901], [2, .877, .826, .744], [4, .475, .453, .402]]) ['a', 'b', 'c'].forEach((k, i) => near(T.phi(l, k), [a, b, c][i], 1.2e-3)); });
test('φe: trị số bảng, đơn điệu, không vượt φ', () => { near(T.phiE(2, 1, 1), .536); near(T.phiE(3.5, 6.5, 1), .145); near(T.phiE(5.5, 20, 1), .051); T.PE.forEach((r, i) => r.forEach((v, j) => { if (j) assert.ok(v < r[j - 1]); if (i) assert.ok(v < T.PE[i - 1][j]); })); let p = 1; for (let m = 0; m < 40; m += .05) { const v = T.phiE(3, m, T.phi(3, 'b')); assert.ok(v <= p + 1e-12); p = v; } });
test('φe ngoài bảng D.3 không lớn hơn mép bảng', () => { assert.ok(T.phiE(12, 1, 1) < T.phiE(9, 1, 1)); assert.ok(T.phiE(8, 15, 1) < T.phiE(8, 6.5, 1)); });
test('η loại 8 dùng Af = bản bụng, Aw = hai cánh', () => { const p = { fyd: 213.6, fyf: 213.6, fv: 124, gc: 1, lx: 6000, ly: 4000, Lb: 4000, ltb: 'braced', a: 0 }, Q = { N: 8e5, Mx: 1e8, My: 3e7, Vx: 0, Vy: 0 }, { v } = T.checkPoint(S0, Q, { Mx108: 1e8, Mx110: 1e8, My: 3e7 }, p, true); near(v.AfAwY, 568 * 12 / (2 * 6400)); near(v.etay, T.eta(8, v.lby, v.my, v.AfAwY)); });
test('μ cột: ngàm–tự do = 2; ngàm–dầm rất cứng → 1', () => { const c = (n) => Math.sqrt((n + .56) / (n + .14)); near(c(0), 2); const m = mk([[0, 0, 0, fix], [0, 0, 5000], [8000, 0, 5000], [8000, 0, 0, fix]], [[1, 2, [], 0, 0, 'column'], [2, 3], [4, 3, [], 0, 0, 'column']]), t = topology(m, analyze(m)); near(t[0].mu, c(5000 / 8000), 1e-3); });
test('thép góc L100x6: diện tích, imin; uốn xiên khớp phép tính theo trục chính', () => { const s = sectionFromDims('L', { h: 100, bf: 100, tf: 6, tw: 6 }); near(s.A, 1164); near(s.Ix, s.Iy); near(s.iy, 19.9, .02); near(s.ix, 31.2, .02);
  // uốn quanh trục chính khoẻ: σ = M·c/Iu
  const M = 1e6, Iu = s.Ix + Math.abs(s.Ixy), q = bendL(s, M / Math.SQRT2, M / Math.SQRT2), c = (100 - s.cx + s.cy) / Math.SQRT2; assert.ok(q.sM >= M * c / Iu * .999); });
test('chữ C: trọng tâm, Iy, φb = 0,7φ1', () => { const s = sectionFromDims('C', { h: 200, bf: 75, tf: 10, tw: 6 }); near(s.A, 2 * 750 + 180 * 6); near(s.cx, (1080 * 3 + 1500 * 37.5) / 2580); const f = phiC(s, 3000, 223, 'pure'); near(f.phib, Math.min(1, .7 * f.phi1)); });
test('thép góc nén: (6) với γc và imin', () => { const s = sectionFromDims('L', { h: 100, bf: 100, tf: 6, tw: 6 }), p = { fyd: 223, fv: 129, gc: .75, lx: 3000, ly: 3000, Lb: 3000, ltb: 'pure' }, r = checkLC(s, { N: 5e4, Mx: 0, My: 0, Vx: 0, Vy: 0 }, { Mx108: 0, Mx110: 0, My: 0 }, p), l = 3000 / s.iy * Math.sqrt(223 / T.E0); near(r.checks.find(c => c.id === 'axial').ratio, 5e4 / (T.phi(l, 'b') * s.A * 223 * .75)); assert.ok(!r.checks.some(c => c.id === 'interact')); });
test('hệ trục địa phương ETABS', () => { const c = localAxes([0, 0, 1], -90); near(c[1][1], -1); near(c[2][0], 1); const g = localAxes([1, 0, 0], 0); near(g[1][2], 1); near(g[2][1], -1); });
test('đường cong giữa hai nút: dầm đơn giản tải đều, chỉ 3 mặt cắt', () => { const m = mk([[0, 0, 0], [L, 0, 0]], [[1, 2]]), M = q * L * L / 8, V = q * L / 2, F = { x: Float64Array.from([0, L / 2, L]), s: Float64Array.from([0, -V, 0, 0, 0, 0, 0, 0, 0, 0, 0, M, 0, V, 0, 0, 0, 0]) }; near(-Math.min(...D.bow(m, m.frames[0], F, 0, L, 48).map(p => p[1])), 5 * q * L ** 4 / (384 * E * I), 2e-3); });
test('quy đổi tải: tính toán ↔ tiêu chuẩn', () => { const f = Float64Array.from([1, .9]), x = { load: 'design', gam: [1.1, 1.2] }; near(D.slsFactors(f, x)[1], .75); near(D.ulsFactors(f, x)[1], .9); near(D.ulsFactors(f, { ...x, load: 'char' })[0], 1.1); near(D.slsFactors(Float64Array.from([1.2, -1.3]), { ...x, load: 'combo' })[1], -1); });
// tệp XML ETABS thật đặt trong ref/ (không đưa lên git); không có thì bỏ qua
const dir = new URL('../ref/', import.meta.url), xml = existsSync(dir) ? readdirSync(dir).filter(f => /\.xml$/i.test(f)) : [];
test('tệp XML trong ref/: số liệu giữ nguyên, tổ hợp khớp, mọi thanh thép có kết quả', { skip: !xml.length }, () => { for (const n of xml) { const b = readFileSync(new URL(encodeURIComponent(n), dir)), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), { model: m, res } = readEtabsXml(ab), T0 = readTables(ab); assert.ok(res.audit.worst < 1e-6);
  if (/^kN, m,/i.test(m.units)) for (const r of T0.get('Element Forces - Columns').filter(r => r['Case Type'] === 'Combination').slice(-50)) { const k = m.frames.findIndex(f => f.name === r['Unique Name']), F = res.forces(k, r['Output Case'])[0]; assert.ok([...F.x].some((x, i) => Math.abs(x - r.Station * 1000) < 1e-6 && Math.abs(F.s[6 * i] - r.P) < 1e-9 && Math.abs(F.s[6 * i + 5] - r.M3 * 1000) < 1e-6)); }
  const t = topology(m, buildMesh(m)), c = D.defaultCombos(m, res), x = D.defaultExtra(m, c), g = D.makeGroups(m, t, x), r = D.runDesign(m, t, g, c, res, x); assert.ok(c.some(q => q.use === 'uls')); assert.equal(r.byFrame.size, g.filter(q => q.p.on).reduce((s, q) => s + q.frames.length, 0)); assert.deepEqual(r.missing, []); for (const q of r.byFrame.values()) assert.ok(Number.isFinite(q.ratio) && q.gov); } });
test('XML thiếu bảng hoặc hỏng bị từ chối, nêu rõ lý do', () => { assert.throws(() => readEtabsXml('hello'), /không phải tệp XML/); assert.throws(() => readEtabsXml('<?xml version="1.0"?><NewDataSet>\n<Program_x0020_Control>\n<CurrUnits>kN, m, C</CurrUnits>\n</Program_x0020_Control>\n'), /cắt cụt/); assert.throws(() => readEtabsXml('<?xml version="1.0"?><NewDataSet>\n<Program_x0020_Control>\n<CurrUnits>kN, m, C</CurrUnits>\n</Program_x0020_Control>\n</NewDataSet>'), /thiếu bảng.*Frame Assignments/); });
test('mọi phép kiểm tra đều có trong danh sách trình bày', async () => { const { ORDER } = await import('../js/calc.js'); assert.deepEqual([...ORDER].sort(), Object.keys(T.CHECKS).sort()); });
// ---- đối chiếu theo góp ý rà soát TCVN 5575:2024
const P0 = { fy: 235, fyd: 213.6, fud: 363.6, fyf: 213.6, fv: 124, gc: 1, L0: 6000, lx: 6000, ly: 4000, Lb: 4000, ltb: 'braced', a: 0 }, one = (r, id) => r.checks.find(c => c.id === id)?.ratio, same = (N, Mx, My = 0, V = 0) => [{ N, Mx, My, Vx: V, Vy: 0 }, { Mx108: Mx, Mx110: Mx, Mx4: Mx, My }];
const colF = [1, 1, 1, 1, 1, 1], C = (a, b) => [a, b, [], 0, 0, 'column'];
test('Bảng 32: khung nhiều tầng, nhiều nhịp', () => {
  // 1 nhịp, 3 tầng, nhịp = chiều cao tầng nên n1 = p1 = 1
  const h = 5000, J = [], F = []; for (let i = 0; i < 4; i++) J.push([0, 0, i * h, i ? null : colF], [h, 0, i * h, i ? null : colF]); for (let i = 0; i < 3; i++) F.push(C(2 * i + 1, 2 * i + 3), C(2 * i + 2, 2 * i + 4), [2 * i + 3, 2 * i + 4]);
  const m = mk(J, F), t = topology(m, buildMesh(m)), f3 = (p, n) => (p + .63) * Math.sqrt(n + .28) / Math.sqrt(p * n * (p + .9) + .1 * n); near(t[0].mu, Math.sqrt(.78 / .5)); near(t[3].mu, f3(.5, .5)); near(t[6].mu, f3(.5, 1)); near(f3(.25, .25), 2.06, 5e-3);
  // 1 tầng 2 nhịp: cột giữa n = 2(1 + 1)/3, cột biên n = 1
  const m2 = mk([[0, 0, 0, colF], [h, 0, 0, colF], [2 * h, 0, 0, colF], [0, 0, h], [h, 0, h], [2 * h, 0, h]], [C(1, 4), C(2, 5), C(3, 6), [4, 5], [5, 6]]), q = topology(m2, buildMesh(m2)), g = n => Math.sqrt((n + .56) / (n + .14)); near(q[0].mu, g(1)); near(q[1].mu, g(4 / 3)); });
test('khung hai dốc: xà nối qua đỉnh nóc nên I/L lấy cả nhịp', () => { const m = mk([[0, 0, 0, colF], [10000, 0, 0, colF], [0, 0, 5000], [10000, 0, 5000], [5000, 0, 5500]], [C(1, 3), C(2, 4), [3, 5], [5, 4]]), t = topology(m, buildMesh(m)), n = 5000 / (2 * Math.hypot(5000, 500)); near(t[0].mu, Math.sqrt((n + .56) / (n + .14))); });
test('cánh hộp nén lệch tâm (132)', () => { near(T.lufBox(2, 0, 200, 200), 1.4); near(T.lufBox(2, 5, 200, 200), 1.005); near(T.lufBox(2, 20, 200, 200), 1.5); });
test('công xôn: Bảng F.2', () => { near(T.psiF('cantP', 4), 1.64); near(T.psiF('cantC', 4), 6.52); near(T.psiF('cantP', 50), 6.5); near(T.psiF('cantQ', 16), 5.68); near(T.phiB(S0, 5000, 213.6, 'cantP').alpha, 8 * (5000 * 16 / (584 * 400)) ** 2 * (1 + .5 * 584 * 12 ** 3 / (400 * 16 ** 3))); });
test('một cánh giữ liên tục: cánh tự do chịu nén thì không được miễn', () => { const [q, s] = same(3e5, 4e8), a = T.checkPoint(S0, q, { ...s, freeC: true }, { ...P0, ly: 9000, contY: true }, true), b = T.checkPoint(S0, q, s, { ...P0, ly: 9000, contY: true }, true), c = T.checkPoint(S0, q, s, { ...P0, ly: 9000 }, true); near(one(a, 'outplane'), one(c, 'outplane')); assert.ok(one(b, 'outplane') < one(c, 'outplane')); const d = T.checkPoint(S0, { ...q, N: 0 }, { ...s, freeC: true }, { ...P0, Lb: 9000, ltb: 'pure', contY: true }, true); assert.ok(d.v.phib < 1);
  const h = 584, e = 4e8 / 3e5, w = (2 + 1.54 * S0.It / S0.Iy * (9000 / h) ** 2 / 9.87) / (1 + 4 * ((S0.ix ** 2 + S0.iy ** 2) / h ** 2 + e / h)); near(T.cFlange(S0, 9000, e), w); });
test('một cánh giữ liên tục, nén đúng tâm: cmax = 2 + α/9,87, φ theo λ̄y/√cmax', () => { for (const e of [0, 100, 600, 1333, 5000]) for (const ly of [4000, 9000, 15000]) { const h = 584, r2 = (S0.Ix + S0.Iy) / S0.A, nw = h * h / 4 * (1 + 1.54 * S0.It / S0.Iy * (ly / h) ** 2 / 9.87) / r2, A = 1 - e * e / r2, B = 1 + nw, free = (B - Math.sqrt(B * B - 4 * A * nw)) / (2 * A); assert.ok(T.cFlange(S0, ly, e) >= free * .999, `${ly} ${e}`); } for (const ly of [3000, 9000]) { const v = T.checkPoint(S0, ...same(1e6, 0), { ...P0, ly, contY: true }, true).v; near(v.phiy, T.phi(v.lby / Math.sqrt(v.cd0), 'c')); assert.ok(v.phiy > v.phiy0 && v.phiy < v.phiy0 * v.cd0); } const C = sectionFromDims('C', { h: 200, bf: 75, tf: 10, tw: 6 }), c = checkLC(C, ...same(1e5, 0), { ...P0, contY: true }).v; near(c.phiy, c.phiy0); });
test('mái dốc 30°: cảnh báo hai nửa xà không nối chuỗi; 5° thì không', () => { for (const [z, n] of [[5000 + 5000 * Math.tan(Math.PI / 6), 1], [5400, 0]]) { const m = mk([[0, 0, 0, colF], [10000, 0, 0, colF], [0, 0, 5000], [10000, 0, 5000], [5000, 0, z]], [C(1, 3), C(2, 4), [3, 5], [5, 4]]); m.cases = []; assert.equal(D.modelWarnings(m, { dispRows: 1, has: () => false, forces: () => null, disp: () => null }, [], {}).filter(w => w.t === 'Mái dốc lớn').length, n); } });
test('fy > 440: (4) dùng fud/1,3', () => { const p = { ...P0, fy: 450, fyd: 450 / 1.05, fud: 550 / 1.05 }, r = T.checkPoint(S0, ...same(-1e6, 0), p, true); near(one(r, 'strength'), 1e6 / S0.A / (550 / 1.05 / 1.3)); });
test('8.4.4 b) chỉ miễn khi uốn một phương và b/t ≤ 35', () => { const p = { ...P0, Lb: 500 }; assert.ok(T.checkPoint(S0, ...same(0, 3e8), p, true).v.ltbNA); assert.ok(!T.checkPoint(S0, ...same(0, 3e8, 5e7), p, true).v.ltbNA); assert.ok(!T.checkPoint(sectionFromDims('I', { h: 600, bf: 400, tf: 10, tw: 8 }), ...same(0, 3e8), p, true).v.ltbNA); });
test('ô bản bụng khi chưa khai sườn: lấy cả nhịp, không lấy Ly', () => { const s = sectionFromDims('I', { h: 1200, bf: 300, tf: 14, tw: 7 }); near(T.checkPoint(s, ...same(0, 3e8, 0, 2e5), { ...P0, L0: 20000, ly: 1500 }, true).v.aw, 20000); });
test('uốn hai phương kiểm tra cả khi my < 0,1', () => { const r = T.checkPoint(S0, ...same(2e6, 1e8, 2e6), P0, true); assert.ok(r.v.my < .1 && one(r, 'biaxial') > 0); });
test('mef,y > 20 không miễn (108)', () => { const r = T.checkPoint(S0, ...same(5e4, 5e6, 2e8), P0, true); assert.ok(r.v.mefy > 20 && r.v.mef < 20); assert.ok(one(r, 'inplane') > 0 && one(r, 'ltb') > 0); });
test('ống mỏng: 11.2.2', () => { const p = { ...P0 }, a = T.checkPoint(sectionFromDims('PIPE', { h: 219, bf: 219, tf: 6, tw: 6 }), ...same(3e5, 0), p, true), b = T.checkPoint(sectionFromDims('PIPE', { h: 900, bf: 900, tf: 6, tw: 6 }), ...same(3e5, 0), p, true); assert.equal(one(a, 'wall'), undefined); assert.ok(one(b, 'wall') > 0); });
test('chữ C: uốn–xoắn theo nghiệm đàn hồi của tiết diện một trục đối xứng', () => { const s = sectionFromDims('C', { h: 200, bf: 75, tf: 10, tw: 6 }), lam = 4000 / s.ix, t = checkLC(s, ...same(2e5, 0), { ...P0, lx: 4000, ly: 1000 }).v, b = 72, r2 = (s.Ix + s.Iy) / s.A + (t.alA * b) ** 2, nz = (8 * t.om + .156 * s.It * lam ** 2 / (s.A * b * b)) * b * b / 4 / r2, k = 1 - (t.alA * b) ** 2 / r2; near(t.cmT, (1 + nz - Math.sqrt((1 + nz) ** 2 - 4 * k * nz)) / (2 * k)); const u = checkLC(sectionFromDims('C', { h: 150, bf: 150, tf: 5, tw: 5 }), ...same(1e5, 0), { ...P0, lx: 4000, ly: 4000 }).v; assert.ok(u.phic < Math.min(u.phix, u.phiy)); });
test('dầm chữ C có kiểm tra cục bộ; thép góc không đều ghép đúng cạnh với chiều dày', () => { const s = sectionFromDims('C', { h: 400, bf: 100, tf: 8, tw: 3 }), r = checkLC(s, ...same(0, 3e7), P0); assert.ok(one(r, 'flange') > 0 && one(r, 'webBeam') > 0); const l = checkLC(sectionFromDims('L', { h: 150, bf: 90, tf: 12, tw: 8 }), ...same(1e5, 0), P0).v; near(l.lf, 138 / 8 * Math.sqrt(213.6 / T.E0)); });
test('γm: hậu tố EN là thép nước ngoài', () => { near(D.gradeGm('S355JR', D.matchGrade('S355JR')), 1.1); near(D.gradeGm('S355', D.matchGrade('S355')), 1.05); });
test('công thức Excel khớp số tính, mọi tiết diện và nhánh', async () => {
  const { checkRows, materialRows, geomRows } = await import('../js/calc.js'); let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], seen = new Set(); let n = 0;
  const ev = (f, m) => { const e = f.replace(/\{(\w+)\}/g, (_, k) => { assert.ok(k in m, `thiếu khoá ${k} trong ${f}`); return `(${m[k]})`; }).replace(/\^/g, '**').replace(/<=/g, '<=').replace(/PI\(\)/g, 'Math.PI'); return new Function('SQRT', 'MIN', 'MAX', 'ABS', 'IF', `return ${e}`)(Math.sqrt, Math.min, Math.max, Math.abs, (c, a, b) => c ? a : b); };
  for (let it = 0; it < 12000; it++) {
    const shape = pick(['I', 'I', 'BOX', 'PIPE', 'C', 'L']), h = 150 + rnd() * 1000, tf = 4 + rnd() * 24, tw = 3 + rnd() * 14, s = sectionFromDims(shape, { h, bf: h * (.3 + rnd() * .7), tf: shape === 'PIPE' ? tw : tf, tw }), fy = pick([235, 345, 450]), gm = 1.05, lx = 500 + rnd() * 9000;
    const p = { fy, fu: 550, gm, gc: pick([.75, 1, 1.05]), L0: lx, lx, ly: 300 + rnd() * 9000, Lb: 300 + rnd() * 6000, a: pick([0, 1500]), contY: rnd() < .25, ltb: pick(['braced', 'midP', 'midQ', 'udl', 'pure', 'cantP', 'cantC', 'cantQ']), mu: 1, muNote: '' }; Object.assign(p, { fyd: fy / gm, fud: 550 / gm, fyf: fy / gm, fv: .58 * fy / gm });
    const N = pick([0, -1, 1, 1, 1]) * s.A * p.fyd * rnd() ** 3, Mx = pick([0, 1, 1]) * s.Ix / h * 2 * p.fyd * rnd() ** 2, My = pick([0, 0, 1]) * s.Iy / h * p.fyd * rnd() ** 2, q = { N, Mx, My, Vx: 1e4 * rnd(), Vy: 5e3 * rnd() }, st = { Mx108: Mx, Mx110: Mx * .7, Mx4: Mx, My, freeC: rnd() < .5 };
    const r = 'LC'.includes(shape) ? checkLC(s, q, st, p) : T.checkPoint(s, q, st, p, true);
    for (const c of r.checks) { const R0 = { pr: p, fp: p }, hh = { ...c, v: r.v, s, q, st, fp: p }, m = {}, rows = [...materialRows(R0), ...geomRows(s), ...checkRows(hh, R0)]; seen.add(shape + c.id); assert.ok(c.ratio >= 0);
      for (const w of rows) { if (w.f) { const x = ev(w.f, m); if (!(c.ratio >= 99) && w.v !== undefined) { assert.ok(Math.abs(x - w.v) <= 2e-6 * Math.max(Math.abs(w.v), 1e-3), `${shape} ${c.id} ${w.k}: ${x} ≠ ${w.v}`); n++; } } if (typeof w.v === 'number') m[w.k] = w.v; } assert.ok(rows.at(-1).k === 'ratio'); } }
  assert.ok(n > 1e5); for (const k of ['Ibiaxial', 'IwebBeam', 'BOXbox', 'BOXwebBeam', 'PIPEwall', 'Ctorsion', 'CwebBeam', 'Cinteract', 'Linteract']) assert.ok(seen.has(k), k); });
test('danh sách chọn chứa giá trị mặc định; hệ số tải mặc định theo loại tải', async () => { const { OPT, groupOpt } = await import('../js/help.js'), m = { frames: [], sections: [], materials: [], cases: [['Wind', 0], ['Live', 0], ['Super Dead', 0], ['Dead', 0], ['Dead', 1.1]].map(([type, selfWt]) => ({ type, selfWt })) }, x = D.defaultExtra(m, []), has = (o, v) => o.v.some(q => q[0] === v);
  assert.equal(x.load, 'design'); assert.deepEqual([...x.gam], [2.1, 1.3, 1.2, 1.1, 1.1]); for (const v of x.gam) assert.ok(has(OPT.gam, v)); for (const k in OPT) if (k !== 'gam') assert.ok(has(OPT[k], x[k]), k);
  for (const [cat, lim, defl] of [['column', 180, 300], ['beam', 210, 250], ['brace', 200, 0]]) { const g = { cat, shape: cat === 'brace' ? 'L' : 'I' }; assert.ok(has(groupOpt('lim', g), lim) && has(groupOpt('defl', g), defl) && has(groupOpt('gc', g), cat === 'brace' ? x.gcL : x.gc) && has(groupOpt('gm', g), 1.05) && has(groupOpt('gm', g), 1.1)); } });
test('mỗi ô nhập đều có hướng dẫn, nơi tra và trường hợp áp dụng', async () => { const H = await import('../js/help.js'), ok = (h, k) => { assert.ok(h, 'thiếu hướng dẫn ' + k); assert.ok(h.t && h.d && h.ref && h.cases.length > 1, k); assert.ok(h.cases.every(c => c.length === 2 && c[0] && c[1]), k); assert.ok(!/undefined/.test(H.helpBody(h)), k); };
  for (const [k] of H.P) ok(H.HELP_P[k], k); for (const [k] of [...H.XF, ['gam']]) ok(H.HELP_X[k], k); ok(H.HELP_C, 'tổ hợp'); assert.deepEqual(Object.keys(H.HELP_P).sort(), H.P.map(p => p[0]).sort());
  const X = D.defaultExtra({ frames: [], sections: [], materials: [], cases: [] }, []); for (const [k] of H.XF) assert.ok(k in X, k); });
// ---- liên kết bu lông: đối chiếu với bảng tính Excel đã kiểm (tools/bolt-xlsx)
test('liên kết bu lông: khớp bảng tính Excel ở ba ví dụ', async () => {
  const B = await import('../js/bolt.js'), base = { acc: 'B', dl: 2, grade: 'SS400', gm: 1.05, gc: 1, k14: 0, surf: 3, dyn: false, ang: false, bp: 0, tp: 0, n2: 0, e: 0, m: 2, g: 110, ys: [], sym: false, edge: 'cut', vsel: 'V2', msel: 'M3' };
  const run = (s, F) => B.check(B.steps(s), F);
  near(run({ ...base, type: 'shear', cls: '5.6', d: 16, nv: 1, nc: 2, nr: 1, px: 60, py: 0, a: 40, c: 30, edge: 'roll', st: 6, tout: 6, msel: 'none' }, { P: 45.2, V2: 0.3, V3: 0, M2: 0, M3: 0.1 }).K, 0.594922, 1e-5);
  near(run({ ...base, type: 'slip', cls: '10.9', d: 20, nv: 2, nc: 2, nr: 4, px: 70, py: 80, e: 50, a: 45, c: 40, st: 8, tout: 8, surf: 2, bp: 330, tp: 16, n2: 4 }, { P: -8.5, V2: 96.4, V3: 3.1, M2: 0.9, M3: 41.8 }).K, 0.875842, 1e-5);
  const ep = run({ ...base, type: 'ep', cls: '8.8', d: 24, nv: 1, ys: [560, 470, 330, 210, 90], a: 55, c: 45, st: 14, tout: 14 }, { P: -22.4, V2: 96.5, V3: 0.8, M2: 0.6, M3: -182.3 });
  near(ep.K, 0.469484, 1e-5); near(ep.L.find(q => q.k === 'Nt').v, 182.3 * 560 / (2 * 695600) * 1000, 1e-6);
  // mặt bích ma sát: lực kéo làm giảm khả năng chịu trượt (14.3.6)
  const f = run({ ...base, type: 'epf', cls: '10.9', d: 20, nv: 1, ys: [300, 200], a: 45, c: 40, st: 16, tout: 16 }, { P: 0, V2: 40, V3: 0, M2: 0, M3: 50 }), V = Object.fromEntries(f.L.map(q => [q.k, q.v]));
  near(f.K, Math.max(V.Nt / (728 * 245 / 1000), V.Nv / (728 * 245 * 0.25 / 1.3 / 1000 * 0.8 * (1 - V.Nt / (728 * 245 / 1000)))), 1e-6);
});
test('liên kết bu lông: công thức Excel tính được trong trình duyệt; γb Bảng 44 nội suy; β mối nối dài', async () => {
  const B = await import('../js/bolt.js');
  assert.equal(B.evalF('IF(AND({a}>=2,{b}<>1),MIN(3,{a}^2),0)', { a: 2, b: 0 }), 3);
  const s = { type: 'shear', cls: '8.8', d: 20, acc: 'B', dl: 2, nv: 1, vsel: 'V2', msel: 'none', e: 0, nc: 8, nr: 1, px: 70, py: 0, a: 1.75 * 22, c: 35, edge: 'cut', st: 10, tout: 10, grade: 'SS400', gc: 1, k14: 0, bp: 0 };
  const V = B.steps(s).V; near(V.gb2, 0.9); near(V.beta, 1 - 0.005 * (490 / 20 - 16)); near(V.Nbm, Math.min(V.Nvb, V.Ncb) * V.beta);
  assert.ok(B.FIELDS.every(f => f[5] && f[0] in B.baseSol({ kind: 'bc', geo: { shape: 'I', h: 400, bf: 200, tf: 12, tw: 8, A: 7000 }, mt: 10 }, 'SS400')));
  assert.ok(B.detailing(B.steps({ ...s, px: 40 })).some(q => !q.ok));
});
test('liên kết bu lông trên tệp XML trong ref/: tìm nút, đề xuất đạt cường độ', { skip: !xml.length }, async () => {
  const B = await import('../js/bolt.js');
  for (const n of xml) { const b = readFileSync(new URL(encodeURIComponent(n), dir)), { model: m, res } = readEtabsXml(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), t = topology(m, buildMesh(m)), c = D.defaultCombos(m, res), x = D.defaultExtra(m, c), g = D.makeGroups(m, t, x), F = D.forceGetter(res, x), J = B.findJoints(m, t, g);
    assert.ok(J.length > 0); const ends = new Set(); for (const j of J) for (const e of j.ends) { const key = e.k + e.end; assert.ok(!ends.has(key)); ends.add(key); }
    for (const j of J) { j.sol = B.propose(j, B.jointForces(j, F, c, x.gn), 'SS400'); B.runJoint(j, F, c, x.gn); assert.ok(j.K !== null && j.K <= 1, `${B.jointName(j)}: K = ${j.K}`); } }
});

// ---- chân cột – bu lông neo (Phụ lục L): đối chiếu số tính tay
test('chân cột: (L.5), (L.3), (L.1), (L.9), (L.10), 8.6 khớp tính tay', async () => {
  const A = await import('../js/base.js');
  const s = { anc: 'L', steel: 'S235', d: 30, nt: 2, msel: 'M3', vsel: 'V23', csh: 'I', ch: 300, cb: 200, ctf: 12, ctw: 8, L: 600, B: 400, tp: 30, ab: 60, sb: 280, conc: 'B20', phib: 1, H: 600, ce: 150, load: 's', cyc: 4, l2: false, vtrans: 'fr', grade: 'SS400', gm: null, gc: 1 };
  const B = A.steps(s), g = k => c.L.find(q => q.k === k).v; let c = A.check(B, { P: -200, V2: 50, V3: 0, M2: 0, M3: 150 });
  // cột nén 200 kN, M = 150 kN·m: x từ cân bằng mô men với trục bu lông, P = (Rb·bs·x − N)/n
  const MA = 150 + 200 * 0.24, x = 540 - Math.sqrt(540 ** 2 - 2 * MA * 1e6 / (11.5 * 400)), P = (11.5 * 400 * x / 1e3 - 200) / 2, fba = 0.8 * 225, xiR = 0.8 / (1 + fba / 700);
  near(g('x'), x); near(g('P'), P); near(g('K1'), 1.05 * P * 1e3 / (561 * fba)); near(g('K2'), x / (xiR * 540)); near(g('K3'), 50e3 / (0.25 * (2 * 561 * fba / 4 + 200e3)));
  // 8.6: công xôn c = 150 > x nên q = Rb chỉ trên x; ô bản ba cạnh không chịu tải; γc = 1,2 (mục 9, t ≤ 40)
  const fyd = B.V.fyp / B.V.gm, Mc = 11.5 * x * (150 - x / 2), Mt = 2 * P * 1e3 * 90 / 360;
  near(g('Mc'), Mc); assert.equal(g('Mp'), 0); near(g('Mt'), Mt); near(B.V.gcp, 1.2); near(g('K4'), 6 * Math.max(Mc, Mt) / (900 * fyd * 1.2));
  near(g('F1'), Math.max(0, 1.3 * (50 - 200 * 0.25) / (4 * 0.25)) + 0); near(g('Fs'), 0.75 * P);
  // cột kéo 100 kN, M = 20 kN·m: MA < 0, bản đế tách khỏi móng, P = N/n + M·y1/Σy², không có ma sát
  c = A.check(B, { P: 100, V2: 0, V3: 0, M2: 0, M3: 20 }); near(g('P'), 100 / 4 + 20e3 / (4 * 240)); assert.equal(g('K2'), 0); assert.equal(g('K3'), 0);
  // lực dọc bằng 0, có mô men: MA > 0 nên vẫn có vùng nén (L.5); liên tục quanh N = 0
  const P0 = A.check(B, { P: 0, V2: 0, V3: 0, M2: 0, M3: 100 }).L.find(q => q.k === 'P').v, Pm = A.check(B, { P: -0.01, V2: 0, V3: 0, M2: 0, M3: 100 }).L.find(q => q.k === 'P').v, Pp = A.check(B, { P: 0.01, V2: 0, V3: 0, M2: 0, M3: 100 }).L.find(q => q.k === 'P').v;
  const x0 = 540 - Math.sqrt(540 ** 2 - 2 * 100e6 / (11.5 * 400)); near(P0, 11.5 * 400 * x0 / 2e3); assert.ok(Math.abs(Pm - P0) < 0.01 && Math.abs(Pp - P0) < 0.01);
  // liên tục tại MA = 0 (N kéo, M = N·y1)
  const Pa = A.check(B, { P: 100, V2: 0, V3: 0, M2: 0, M3: 24 - 1e-6 }).L.find(q => q.k === 'P').v, Pb = A.check(B, { P: 100, V2: 0, V3: 0, M2: 0, M3: 24 + 1e-6 }).L.find(q => q.k === 'P').v; assert.ok(Math.abs(Pa - Pb) < 1e-3, `${Pa} ${Pb}`);
  // nén nhỏ, không có lực kéo trong bu lông: q = Nc/[bs(L − 2e0)]
  c = A.check(B, { P: -300, V2: 0, V3: 0, M2: 0, M3: 5 }); assert.equal(g('P'), 0); near(g('K2'), 300e3 / (11.5 * 400 * (600 - 2 * 5e6 / 300e3)));
  // H0 = 25d·m1·m2 với m1 = Rbt(B12,5)/Rbt(B20), m2 = 1 (S235); bu lông lắp sau d ≥ 24: m1 = 1 (L.5.1)
  const h = A.detailing(B).find(q => /Chiều sâu ngàm/.test(q.t)); near(h.lim, 25 * 30 * 0.66 / 0.9); assert.ok(h.ok);
  near(A.detailing(A.steps({ ...s, anc: 'straight' })).find(q => /Chiều sâu ngàm/.test(q.t)).lim, 10 * 30);
  // L.2: công trình có cầu trục không dùng bu lông thẳng lắp sau; đầu côn cần H ≥ 20d
  assert.ok(A.detailing(A.steps({ ...s, anc: 'straight', l2: true })).some(q => q.r === 'L.2' && !q.ok)); assert.ok(A.detailing(A.steps({ ...s, anc: 'cone', H: 600, l2: true })).every(q => q.r !== 'L.2' || q.ok));
  // nội lực ngoài sơ đồ: mô men phương kia, chân khớp có mô men, lực trượt phương kia, chốt chống cắt
  assert.ok(A.check(B, { P: -10, V2: 0, V3: 0, M2: 40, M3: 100 }).out); assert.ok(A.check(A.steps({ ...s, msel: 'none' }), { P: -10, V2: 0, V3: 0, M2: 0, M3: 5 }).out);
  assert.ok(A.check(A.steps({ ...s, vsel: 'V2' }), { P: -100, V2: 10, V3: 8, M2: 0, M3: 50 }).out); assert.ok(A.check(A.steps({ ...s, vtrans: 'key' }), { P: -100, V2: 10, V3: 0, M2: 0, M3: 50 }).out);
  // tải động: mỏi (L.2), χ = 0,4, ζ(30) = 1,3, α = 1
  c = A.check(A.steps({ ...s, load: 'd' }), { P: -200, V2: 0, V3: 0, M2: 0, M3: 150 }); near(g('K5'), 1.8 * 0.4 * 1.3 * g('P') * 1e3 / (561 * fba));
  // R01, G2.1: sức kháng ma sát ≤ 0 khi cột kéo nhưng còn vùng nén: K3 = 99 khi V > 0, 0 khi V = 0
  for (const F of [{ P: 100, M3: 25, V2: 500 }, { P: 200, M3: 200, V2: 50 }, { P: 50.49, M3: 200, V2: 50 }]) { c = A.check(B, { V3: 0, M2: 0, ...F }); assert.ok(g('Q') > 0); assert.equal(g('K3'), 99, JSON.stringify(F)); }
  c = A.check(B, { P: 200, V2: 0, V3: 0, M2: 0, M3: 200 }); assert.equal(g('K3'), 0);
  // G3.1: lực siết khi không có lực kéo vẫn ≥ F1; chốt chống cắt: không có F1
  c = A.check(B, { P: -100, V2: 60, V3: 0, M2: 0, M3: 0 }); assert.equal(g('P'), 0); near(g('Fs'), g('F1')); assert.ok(g('F1') > 0);
  assert.ok(!A.check(A.steps({ ...s, vtrans: 'key' }), { P: -100, V2: 0, V3: 0, M2: 0, M3: 50 }).L.some(q => q.k === 'F1'));
  // R04: mô men xoắn chưa vào sơ đồ
  assert.ok(A.check(B, { P: 0, V2: 0, V3: 0, M2: 0, M3: 0, T: 200 }).out);
  // thép bu lông neo ngoài Bảng C.3: báo lỗi
  assert.throws(() => A.steps({ ...s, steel: 'c88' }));
  for (const [k] of A.BFIELDS) assert.ok(k in A.baseSol({ kind: 'fix', geo: { h: 300, bf: 200 } }, 'SS400'), k);
  // chân khớp chịu nén và cắt: đề xuất đạt; chịu nhổ kèm lực trượt: không có ma sát, phải dùng chốt (chưa kết luận)
  const j = { kind: 'pin', geo: { shape: 'I', h: 300, bf: 150, tf: 10, tw: 6 } }, Fs = [{ P: 80, V2: 0, V3: 0, M2: 0, M3: 0 }, { P: -150, V2: 40, V3: 0, M2: 0, M3: 0 }], sp = A.proposeBase(j, Fs, 'SS400'), q = A.baseGroupK(sp, Fs);
  assert.equal(sp.msel, 'none'); assert.ok(q.K <= 1 && q.ok && !q.out, JSON.stringify(sp));
  const q2 = A.baseGroupK(A.proposeBase(j, [{ P: 80, V2: 30, V3: 0, M2: 0, M3: 0 }], 'SS400'), [{ P: 80, V2: 30, V3: 0, M2: 0, M3: 0 }]); assert.ok(q2.out);
});
test('chân cột trên tệp XML trong ref/: chỉ lấy đầu dưới cột trên gối, đề xuất đạt', { skip: !xml.length }, async () => {
  const B = await import('../js/bolt.js'), A = await import('../js/base.js');
  for (const n of xml) { const b = readFileSync(new URL(encodeURIComponent(n), dir)), { model: m, res } = readEtabsXml(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), t = topology(m, buildMesh(m)), c = D.defaultCombos(m, res), x = D.defaultExtra(m, c), g = D.makeGroups(m, t, x), F = D.forceGetter(res, x), J = A.findBases(m, t, g);
    assert.ok(J.length > 0);
    for (const j of J) { for (const e of j.ends) { const f = m.frames[e.k]; assert.equal(f.kind, 'column'); assert.ok(m.joints[f.i - 1].fix); }
      j.sol = A.proposeBase(j, B.jointForces(j, F, c, x.gn), 'SS400'); A.runBase(j, F, c, x.gn); assert.ok(j.K !== null && j.K <= 1 && j.detOk, `${A.baseName(j)}: K = ${j.K}`); } }
});

// ---- góp ý GEM, COD về liên kết bu lông (18/12/2026)
test('liên kết bu lông: các ca biên theo góp ý GEM, COD', async () => {
  const B = await import('../js/bolt.js'), base = B.baseSol({ kind: 'brace', geo: {} }, 'SS400'), Z = { P: 0, V2: 0, V3: 0, M2: 0, M3: 0 };
  const fr = { type: 'slip', cls: '8.8', d: 20, a: 45, c: 35, st: 10, tout: 10 }, ep = { ...fr, type: 'ep', ys: [300, 210], sym: false, vsel: 'V2', msel: 'M3' };
  const run = (s, F) => { const b = B.steps({ ...base, ...s }); return { b, r: B.check(b, { ...Z, ...F }), det: B.detailing(b).filter(q => !q.ok).map(q => q.t) }; };
  assert.ok(run({ nc: 1, msel: 'M3' }, { M3: 10 }).r.out, 'BL-01 một bu lông chịu mô men');
  const j = { sol: base, ends: [{ k: 0, end: 'I', label: 'A' }, { k: 1, end: 'I', label: 'B' }] };
  B.runJoint(j, (k, c) => k === 0 && c.name === 'A' ? [{ x: [0], s: [20, 0, 0, 0, 0, 0] }] : null, ['A', 'B'].map(name => ({ name, use: 'uls' })));
  assert.deepEqual(B.statusOf(j).slice(0, 2), ['Thiếu nội lực', false]); assert.equal(j.missing, 3);
  assert.ok(run({ ...fr, cls: '5.6' }, { P: 10 }).det.some(t => /Cấp độ bền/.test(t)), 'BL-03, A4 cấp 5.6');
  assert.equal(run({ ...fr, dyn: true, dl: 2 }, { P: 10 }).b.V.gh, 1.7);
  const fep = { ...ep, type: 'epf', sym: true, ys: [300] }, { V } = B.steps({ ...base, ...fep });
  assert.ok(run(fep, { M3: V.Pb * V.m * 300 / 1000, V2: V.Qbh * V.n * 0.0005 }).r.K > 1, 'BL-04 Nt = Pb');
  assert.ok(!run(ep, { M3: 30 }).r.out); assert.ok(run(ep, { M3: -30 }).r.out, 'BL-05 mô men đổi chiều');
  assert.ok(run(ep, { V3: 100, M2: 30 }).r.out, 'BL-05, A5 M2 ngoài phương');
  const m23 = run({ ...ep, sym: true, msel: 'M23', vsel: 'V23' }, { M3: 20, M2: 10 }), m3 = run({ ...ep, sym: true }, { M3: 20 }); assert.ok(!m23.r.out && m23.r.K > m3.r.K);
  assert.throws(() => B.steps({ ...base, bp: 18, tp: 8, n2: 1 }), /An ≤ 0/, 'BL-06');
  assert.ok(run({ ...fr, dl: 0 }, { P: 10 }).det.some(t => /Cấp chính xác B/.test(t)), 'BL-07, B2');
  const l8 = run({ nc: 1, nr: 6, py: 80, d: 20, a: 45, c: 35, fdir: 'y' }, { V2: 200 }).b.V; assert.equal(l8.Lj, 400); near(l8.beta, 1 - 0.005 * (20 - 16));
  // A7: fy > 440 dùng fud/1,3; lực nén cũng kiểm tra
  const s7 = { nc: 2, px: 60, bp: 100, tp: 10, n2: 1 }; near(run({ ...s7, grade: 'S450' }, { P: 10 }).b.V.fdn, 550 / 1.05 / 1.3); assert.ok(run(s7, { P: -100 }).r.L.find(q => q.k === 'K4').v > 0);
  // A1: L75×6, 2 M16, công thức (5): N5 = 756·363,6·0,590/1,3 = 124,8 kN
  const a1 = run({ type: 'shear', cls: '5.6', d: 16, dl: 2, nc: 2, nr: 1, px: 60, a: 40, c: 37.5, st: 6, tout: 6, bp: 144, tp: 6, n2: 1, lb: 75, edge: 'roll' }, { P: 124.8 }).r.L; near(a1.find(q => q.k === 'K5').v, 1, 2e-3);
  // A2: bố trí đối xứng, hàng trong không chồng lên nửa đối xứng
  const lj = { kind: 'bc', geo: { shape: 'I', h: 400, bf: 200, tf: 12, tw: 8 }, mt: 12 }, s2 = B.layout({ ...B.baseSol(lj, 'SS400'), _rows: 4 }, lj);
  assert.ok(Math.min(...s2.ys) * 2 - s2.hf >= 2.5 * 22); assert.ok(B.detailing(B.steps({ ...s2, ys: [429, 347, 277, 207] })).some(q => !q.ok && /đối xứng/.test(q.t)));
  // B3: ma sát cho mép 1,3d; ép mặt cho a = 1,5d khi fy < 540
  assert.equal(run({ ...fr, a: 30, c: 30 }, { P: 10 }).det.length, 0); assert.ok(!run({ nc: 2, px: 60, a: 33, c: 30 }, { P: 10 }).det.some(t => /mép dọc/.test(t)));
  // B4: tiết diện hộp, mọi hàng nằm ngoài cánh
  const bj = { kind: 'cc', geo: { shape: 'BOX', h: 300, bf: 300, tf: 12, tw: 12 } }, sb = B.layout({ ...B.baseSol(bj, 'SS400'), _rows: 2 }, bj); assert.ok(sb.ys.every(y => y > 300));
  // T01: trạm nội lực không nằm tại đầu thanh → thiếu nội lực
  const j1 = { sol: base, ends: [{ k: 0, end: 'I', L: 4000, label: 'A' }] }; B.runJoint(j1, () => [{ x: [1500, 2500], s: [20, 0, 0, 0, 0, 0, 20, 0, 0, 0, 0, 0] }], [{ name: 'A', use: 'uls' }]);
  assert.equal(j1.missing, 1); assert.ok(/trạm/.test(j1.miss[0])); assert.ok(B.atEnd({ x: [400, 2000] }, 'I', 4000)); assert.ok(B.atEnd({ x: [0, 3600] }, 'J', 4000));
  // T02: lực cắt phương không chọn
  assert.ok(run({ ...ep, sym: true }, { M3: 30, V2: 10, V3: 50 }).r.out); assert.ok(!run({ ...ep, sym: true, vsel: 'V23' }, { M3: 30, V2: 10, V3: 50 }).r.out);
  // T03: 7.1.1.3, trục hàng bu lông cách sống ≥ 0,5b và cách mép ≥ 1,2d
  const t3 = { type: 'shear', cls: '5.6', d: 16, dl: 2, nc: 2, nr: 1, px: 60, a: 40, st: 6, tout: 6, bp: 144, tp: 6, n2: 1, lb: 75, edge: 'roll' };
  assert.ok(run({ ...t3, c: 45 }, { P: 50 }).r.out); assert.ok(run({ ...t3, c: 20 }, { P: 50 }).r.out); assert.ok(!run({ ...t3, c: 30 }, { P: 50 }).r.out);
  // BL-08: hình chiếu lớn nhất theo mọi phương; BL-07: phương lực thay đổi lấy s nhỏ nhất
  // R02: một bước của tổ hợp không có trạm tại đầu thanh → thiếu nội lực; có bảng vùng cứng: so đúng mặt vùng cứng
  const j2 = { sol: base, ends: [{ k: 0, end: 'I', L: 4000, o: 0, label: 'A' }] }; B.runJoint(j2, () => [{ tag: 'Max', x: [0, 2000], s: [20, 0, 0, 0, 0, 0, 20, 0, 0, 0, 0, 0] }, { tag: 'Min', x: [1500, 2500], s: [-500, 0, 0, 0, 0, 0, -500, 0, 0, 0, 0, 0] }], [{ name: 'A', use: 'uls' }]);
  assert.equal(j2.missing, 1); assert.notEqual(B.statusOf(j2)[0], 'Đạt');
  assert.ok(!B.atEnd({ x: [599] }, 'I', 4000, 0)); assert.ok(B.atEnd({ x: [400] }, 'I', 4000, 400)); assert.ok(B.atEnd({ x: [0, 3600] }, 'J', 4000, 400));
  const j3 = { sol: base, ends: [{ k: 0, end: 'I', L: 4000, o: null, label: 'A' }] }; B.runJoint(j3, () => [{ x: [400, 2000], s: [20, 0, 0, 0, 0, 0, 20, 0, 0, 0, 0, 0] }], [{ name: 'A', use: 'uls' }]); assert.ok(j3.res[0].warn.some(t => /chưa xác minh/.test(t)));
  // R03: lực đổi phương: mép c xét như mép dọc lực
  const r3 = run({ nc: 2, nr: 2, px: 60, py: 60, d: 16, a: 40, c: 22, edge: 'roll', fdir: 'xy' }, { P: 10 }); assert.ok(r3.det.some(t => /đổi phương/.test(t))); assert.ok(r3.b.V.gb2 < 1);
  // T03: hàng > 4 bu lông ngoài Bảng 6; R04: xoắn đầu thanh
  assert.ok(run({ ...t3, c: 30, nc: 5 }, { P: 50 }).r.out); assert.ok(run({ ...ep, sym: true }, { M3: 10, T: 5 }).r.out);
  near(run({ nc: 3, px: 60, nr: 6, py: 80, d: 20, a: 45, c: 35 }, { V2: 200 }).b.V.Lj, Math.hypot(120, 400)); assert.equal(run({ nc: 3, px: 70, nr: 2, py: 60, fdir: 'xy' }, { P: 10 }).b.V.s, 60);
});

// ---- R05 (COD): cột vẽ từ trên xuống trong ETABS cho cùng kết quả chân cột và liên kết
test('cột có đầu I ở trên: đổi I/J đồng bộ trạm nội lực, vùng cứng, giải phóng', { skip: !xml.length }, async () => {
  const B = await import('../js/bolt.js'), A = await import('../js/base.js');
  const run = txt => { const b = Buffer.from(txt), { model: m, res } = readEtabsXml(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), t = topology(m, buildMesh(m)), c = D.defaultCombos(m, res), x = D.defaultExtra(m, c), g = D.makeGroups(m, t, x), F = D.forceGetter(res, x);
    const J = [...A.findBases(m, t, g), ...B.findJoints(m, t, g)]; for (const j of J) { const base = j.key.startsWith('fix|') || j.key.startsWith('pin|'); j.sol = base ? A.proposeBase(j, B.jointForces(j, F, c, x.gn), 'SS400') : B.propose(j, B.jointForces(j, F, c, x.gn), 'SS400'); base ? A.runBase(j, F, c, x.gn) : B.runJoint(j, F, c, x.gn); }
    return { m, J }; };
  const src = readFileSync(new URL(encodeURIComponent(xml[0]), dir), 'utf8'), o = run(src), e = o.J[0].ends[0], u = o.m.frames[e.k].name;
  const blk = (tag, f) => s => s.replace(new RegExp(`<${tag}>[\\s\\S]*?</${tag}>`, 'g'), b => new RegExp(`<Unique_x0020_Name>${u}</Unique_x0020_Name>|<UniqueName>${u}</UniqueName>`).test(b) ? f(b) : b);
  let Lm = 0, s2 = blk('Column_x0020_Object_x0020_Connectivity', b => { Lm = +b.match(/<Length>([^<]*)</)[1]; const i = b.match(/<UniquePtI>([^<]*)</)[1], j = b.match(/<UniquePtJ>([^<]*)</)[1]; return b.replace(`<UniquePtI>${i}<`, `<UniquePtI>${j}<`).replace(`<UniquePtJ>${j}<`, `<UniquePtJ>${i}<`); })(src);
  s2 = blk('Element_x0020_Forces_x0020_-_x0020_Columns', b => b.replace(/<Station>([^<]*)</, (_, v) => `<Station>${Lm - +v}<`))(s2);
  s2 = blk('Frame_x0020_Assignments_x0020_-_x0020_End_x0020_Length_x0020_Offsets', b => { const i = b.match(/<Offset_x0020_I>([^<]*)</)?.[1], j = b.match(/<Offset_x0020_J>([^<]*)</)?.[1]; return i === undefined ? b : b.replace(`<Offset_x0020_I>${i}<`, `<Offset_x0020_I>${j}<`).replace(`<Offset_x0020_J>${j}<`, `<Offset_x0020_J>${i}<`); })(s2);
  assert.ok(Lm > 0 && s2 !== src); const f = run(s2); assert.ok(f.m.frames[e.k].flip && !o.m.frames[e.k].flip);
  assert.equal(f.J.length, o.J.length); f.J.forEach((j, i) => { assert.equal(j.key, o.J[i].key); assert.equal(j.missing, o.J[i].missing); near(j.K, o.J[i].K, 1e-9); });
});
