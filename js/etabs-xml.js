// Đọc tệp XML do ETABS xuất (File → Export → XML): mô hình + nội lực + chuyển vị.
// Nội lực và chuyển vị lấy nguyên từ bảng kết quả ETABS, không giải lại mô hình.
// Đơn vị trong ứng dụng: kN, mm.
import { sectionFromDims } from './section.js';

export class XmlError extends Error {}
const LEN = { mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8 }, FOR = { n: 1e-3, kn: 1, mn: 1000, kgf: 9.80665e-3, tonf: 9.80665, lb: 4.4482216e-3, kip: 4.4482216 };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const text = s => s.includes('&') ? s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m) : s;
const name = s => s.includes('_x') ? s.replace(/_x([0-9A-F]{4})_/gi, (_, h) => String.fromCharCode(parseInt(h, 16))) : s;
const SKIP = /^(Options|Preferences|Group|Grid|Mass|Assembled|Element Joint Forces|Modal|Joint Design Reactions|Joint Drifts|Functions|Material List)/;

// Tách tệp XML thành các bảng: Map(tên bảng → [dòng])
export function readTables(src) {
  const s = src instanceof ArrayBuffer ? new TextDecoder(src.byteLength > 1 && [0xfffe, 0xfeff].includes(new DataView(src).getUint16(0)) ? (new DataView(src).getUint8(0) === 0xff ? 'utf-16le' : 'utf-16be') : 'utf-8').decode(src) : src;
  if (!/^﻿?\s*</.test(s.slice(0, 200)) || !s.includes('<NewDataSet')) throw new XmlError('Đây không phải tệp XML xuất từ bảng của ETABS.');
  if (!/<\/NewDataSet>\s*$/.test(s.slice(-200))) throw new XmlError('Tệp XML bị cắt cụt (thiếu phần cuối). Hãy xuất lại từ ETABS.');
  const T = new Map(), e = s.indexOf('</xs:schema>'), names = new Map();
  const row = /<([^\s<>\/?!]+)>\s*\n((?:\s*<([^\s<>\/]+)(?:\s[^<>]*)?(?:\/>|>[^<]*<\/\3>)\s*)*)<\/\1>/g, cell = /<([^\s<>\/]+)(?:\s[^<>]*)?>([^<]*)<\//g;
  row.lastIndex = e < 0 ? s.indexOf('<NewDataSet') + 12 : e + 12;
  const nm = k => { let v = names.get(k); if (v === undefined) names.set(k, v = name(k)); return v; };
  for (let m; (m = row.exec(s));) { const t = nm(m[1]); if (SKIP.test(t)) continue; const o = {}; cell.lastIndex = 0; for (let c; (c = cell.exec(m[2]));) o[nm(c[1])] = text(c[2]); let a = T.get(t); if (!a) T.set(t, a = []); a.push(o); }
  if (!T.size) throw new XmlError('Không tìm thấy bảng nào trong tệp XML.');
  return T;
}

const yes = v => /^(yes|true|1)$/i.test(v || '');
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// hệ trục địa phương mặc định của ETABS, xoay góc `ang` (độ) quanh trục 1
export function localAxes(d, ang) {
  const L = Math.hypot(...d), x = d.map(v => v / L), vert = Math.hypot(x[0], x[1]) < 1e-3;
  let y = vert ? [1, 0, 0] : [-x[2] * x[0], -x[2] * x[1], 1 - x[2] ** 2]; const n = Math.hypot(...y); y = y.map(v => v / n); const z = cross(x, y), c = Math.cos(ang * Math.PI / 180), q = Math.sin(ang * Math.PI / 180);
  return [x, y.map((v, i) => v * c + z[i] * q), z.map((v, i) => v * c - y[i] * q)];
}

export function readEtabsXml(src) {
  const T = readTables(src), t = n => T.get(n) || [], warnings = [];
  const pc = t('Program Control')[0], miss = [];
  for (const n of ['Program Control', 'Story Definitions', 'Material Properties - Basic Mechanical Properties', 'Frame Section Property Definitions - Summary', 'Load Pattern Definitions', 'Load Combination Definitions', 'Point Object Connectivity', 'Frame Assignments - Summary']) if (!t(n).length) miss.push(n);
  const FT = { Columns: 'Column', Beams: 'Beam', Braces: 'Brace' };
  for (const [k, v] of Object.entries(FT)) if (t(`${v} Object Connectivity`).length && !t(`Element Forces - ${k}`).length) miss.push(`Element Forces - ${k}`);
  if (!['Column', 'Beam', 'Brace'].some(v => t(`${v} Object Connectivity`).length)) miss.push('Column / Beam / Brace Object Connectivity');
  if (miss.length) throw new XmlError(`Tệp XML thiếu bảng: ${miss.join('; ')}. Trong ETABS: File → Export → XML, chọn tất cả bảng đầu vào và kết quả, tất cả trường hợp tải và tổ hợp, rồi xuất lại.`);
  const [fu, lu] = (pc.CurrUnits || '').toLowerCase().split(',').map(q => q.trim()), kL = LEN[lu], kF = FOR[fu];
  if (!kL || !kF) throw new XmlError(`Không hiểu đơn vị "${pc.CurrUnits}" trong bảng Program Control.`);
  const num = (o, k, d) => { const v = o[k]; if (v === undefined || v === '') { if (d !== undefined) return d; throw new XmlError(`Bảng ETABS thiếu giá trị "${k}" (${o.Name ?? o.UniqueName ?? o['Unique Name'] ?? ''}).`); } const n = +v; if (!Number.isFinite(n)) throw new XmlError(`Giá trị không phải số: ${k} = "${v}".`); return n; };
  const len = (o, k, d) => num(o, k, d) * kL, kS = kF * 1e3 / kL ** 2; // ứng suất → MPa

  const stories = []; { let z = num(t('Tower and Base Story Definitions')[0] || {}, 'BSElev', 0) * kL; for (const s of [...t('Story Definitions')].reverse()) { z += len(s, 'Height'); stories.unshift({ name: s.Name, height: len(s, 'Height'), elev: z }); } }
  // ---- vật liệu
  const st = new Map(t('Material Properties - Steel Data').map(m => [m.Material, m])), ty = new Map(t('Material Properties - General').map(m => [m.Material, m.Type]));
  const materials = t('Material Properties - Basic Mechanical Properties').map(m => { const s = st.get(m.Material); return { name: m.Material, type: ty.get(m.Material) || '', E: num(m, 'E1', 0) * kS / 1e3, fy: s ? num(s, 'Fy') * kS : 0, fu: s ? num(s, 'Fu') * kS : 0 }; });
  const matI = n => materials.findIndex(m => m.name === n) + 1;
  for (const m of materials) if (m.type === 'Steel' && (m.E < 170 || m.E > 230 || m.fy < 150 || m.fy > 1000)) throw new XmlError(`Vật liệu ${m.name}: E = ${m.E.toFixed(1)} GPa, fy = ${m.fy.toFixed(0)} MPa không hợp lý với đơn vị "${pc.CurrUnits}". Đơn vị ghi trong tệp không khớp số liệu; hãy chọn lại đơn vị trong ETABS rồi xuất lại.`);
  // ---- tiết diện
  const dim = new Map(), P = 'Frame Section Property Definitions - ';
  for (const s of t(P + 'Steel I/Wide Flange')) { const o = { shape: 'I', h: len(s, 'Total Depth'), bf: len(s, 'Top Flange Width'), tf: len(s, 'Top Flange Thickness'), tw: len(s, 'Web Thickness') }; if (Math.abs(len(s, 'Bottom Flange Width', o.bf / kL) - o.bf) > .5 || Math.abs(len(s, 'Bottom Flange Thickness', o.tf / kL) - o.tf) > .1) { o.shape = 'OTHER'; o.why = 'hai cánh khác nhau'; } dim.set(s.Name, { ...o, mat: s.Material }); }
  for (const s of t(P + 'Concrete Precast I')) { const o = { h: len(s, 'D1'), bf: len(s, 'B1'), tf: len(s, 'D2'), tw: len(s, 'B3') }, steel = ty.get(s.Material) === 'Steel', sym = Math.abs(len(s, 'B2') - o.bf) < .5 && Math.abs(len(s, 'D6') - o.tf) < .1 && ['D3', 'D4', 'D5'].every(k => len(s, k, 0) < .1); dim.set(s.Name, { ...o, shape: steel ? sym ? 'I' : 'OTHER' : 'CONC', why: 'hai cánh khác nhau hoặc có vát', mat: s.Material }); }
  for (const s of t(P + 'Steel Channel')) dim.set(s.Name, { shape: 'C', h: len(s, 'Total Depth'), bf: len(s, 'Flange Width'), tf: len(s, 'Flange Thickness'), tw: len(s, 'Web Thickness'), mat: s.Material });
  for (const s of t(P + 'Steel Angle')) dim.set(s.Name, { shape: 'L', h: len(s, 'Total Depth'), bf: len(s, 'Total Width'), tf: len(s, 'Horizontal Leg Thickness'), tw: len(s, 'Vertical Leg Thickness'), mat: s.Material });
  for (const s of t(P + 'Steel Tube')) dim.set(s.Name, { shape: 'BOX', h: len(s, 'Total Depth'), bf: len(s, 'Total Width'), tf: len(s, 'Flange Thickness'), tw: len(s, 'Web Thickness'), mat: s.Material });
  for (const s of t(P + 'Steel Pipe')) { const D = s['Outside Diameter'] ?? s.Diameter, w = s['Wall Thickness']; if (D && w) dim.set(s.Name, { shape: 'PIPE', h: +D * kL, bf: +D * kL, tf: +w * kL, tw: +w * kL, mat: s.Material }); }
  const sections = t(P + 'Summary').map(s => { const d = dim.get(s.Name), np = s.Shape === 'Nonprismatic', conc = /^Concrete/i.test(s.Shape || '') || ty.get(d?.mat ?? s.Material) === 'Concrete'; if (np) return { name: s.Name, shape: 'NP', mat: 0, segs: [] };
    const g = d && !conc && d.shape !== 'OTHER' ? sectionFromDims(d.shape, d) : null, o = { name: s.Name, desc: s.Shape, why: d?.why, shape: conc ? 'CONC' : d?.shape || 'OTHER', mat: matI(d?.mat ?? s.Material), h: 0, bf: 0, tf: 0, tw: 0, ...(d && { h: d.h, bf: d.bf, tf: d.tf, tw: d.tw }), A: g?.A || 0, J: g?.J || 0, I33: g?.Ix || 0, I22: g?.Iy || 0, As2: 0, As3: 0 }; return o; });
  const secI = n => sections.findIndex(s => s.name === n) + 1;
  for (const r of t(P + 'Nonprismatic')) { const s = sections[secI(r.Name) - 1], i = secI(r['Start Section']), j = secI(r['End Section']); if (!s || !i || !j) throw new XmlError(`Tiết diện thay đổi ${r.Name}: không tìm thấy tiết diện thành phần.`); s.segs.push({ i, j, len: len(r, 'Length', 1), abs: !/Prop/i.test(r['Length Type'] || 'Prop') }); }
  for (const s of sections) if (s.shape === 'NP' && s.segs.length) { const c = s.segs.flatMap(g => [g.i, g.j]), ms = [...new Set(c.map(i => sections[i - 1].mat))]; s.mat = ms.reduce((a, b) => (materials[b - 1]?.fy ?? 1e9) < (materials[a - 1]?.fy ?? 1e9) ? b : a); const sh = new Set(c.map(i => sections[i - 1].shape)); s.bad = sh.size > 1 || !sh.has('I') && !sh.has('BOX'); s.mixAbs = s.segs.some(g => g.abs) && s.segs.length > 1; }
  // ---- nút, thanh
  const fix = new Map(t('Joint Assignments - Restraints').map(r => [r.UniqueName, ['UX', 'UY', 'UZ', 'RX', 'RY', 'RZ'].map(k => +yes(r[k]))]));
  const joints = t('Point Object Connectivity').map((p, i) => ({ id: i + 1, name: p.UniqueName, label: p.PointBay, storyName: p.Story, x: len(p, 'X'), y: len(p, 'Y'), z: len(p, 'Z'), fix: fix.get(p.UniqueName) || null })), jI = new Map(joints.map(j => [j.name, j.id]));
  const ang = new Map(t('Frame Assignments - Local Axes').map(r => [r.UniqueName, num(r, 'Angle', 0)])), load = new Map(), rel = new Map(), con = new Map();
  for (const n of ['Frame Loads Assignments - Distributed', 'Frame Loads Assignments - Point']) for (const r of t(n)) { if (!load.has(r.UniqueName)) load.set(r.UniqueName, []); load.get(r.UniqueName).push({ pat: r['Load Pattern'], point: / Point$/.test(n) }); }
  for (const [n, R] of T) if (/^Frame Assignments - .*Release/i.test(n)) for (const r of R) { const g = (m, e) => Object.entries(r).some(([k, v]) => new RegExp(`^${m} ?[-_]?${e}(?![a-z])|^${e}.*${m}`, 'i').test(k) && yes(v)); rel.set(r.UniqueName, [+g('M2', 'I') | g('M3', 'I') << 1, +g('M2', 'J') | g('M3', 'J') << 1]); }
  for (const [k, v] of Object.entries(FT)) for (const r of t(`${v} Object Connectivity`)) con.set(r['Unique Name'], { i: r.UniquePtI, j: r.UniquePtJ, kind: v.toLowerCase(), label: r[`${v}Bay`], len: r.Length });
  // vùng cứng đầu thanh (End Length Offsets): ETABS xuất nội lực đầu thanh tại mặt vùng cứng
  const OFF = 'Frame Assignments - End Length Offsets', off = new Map(t(OFF).map(r => [r.UniqueName, [len(r, 'Offset I', 0), len(r, 'Offset J', 0)]]));
  const frames = [], nul = [];
  for (const r of t('Frame Assignments - Summary')) {
    const u = r.UniqueName, c = con.get(u), sec = secI(r['Analysis Section']); if (!sec || !c) { nul.push(r.Label); continue; }
    let i = jI.get(c.i), j = jI.get(c.j); if (!i || !j) throw new XmlError(`Thanh ${r.Label} (${r.Story}): không tìm thấy nút ${c.i} hoặc ${c.j}.`);
    // cột vẽ từ trên xuống: đổi để I ở dưới; giải phóng, vùng cứng và trạm nội lực đổi theo (flip)
    const flip = c.kind === 'column' && joints[i - 1].z > joints[j - 1].z; if (flip) [i, j] = [j, i];
    const a = joints[i - 1], b = joints[j - 1], d = [b.x - a.x, b.y - a.y, b.z - a.z], L = Math.hypot(...d);
    if (c.len !== undefined && Math.abs(+c.len * kL - L) > Math.max(2, L * 1e-3)) throw new XmlError(`Thanh ${r.Label} (${r.Story}): chiều dài trong bảng (${(+c.len * kL).toFixed(0)} mm) không khớp toạ độ nút (${L.toFixed(0)} mm).`);
    let rl = rel.get(u) || [0, 0], of = off.get(u) || [0, 0]; if (flip) { rl = [rl[1], rl[0]]; of = [of[1], of[0]]; }
    frames.push({ name: u, label: r.Label, storyName: r.Story, i, j, flip, oI: of[0], oJ: of[1], kind: c.kind, L, sec, np0: 0, npL: 0, relI: rl[0], relJ: rl[1], P: [a.x, a.y, a.z], ax: localAxes(d, ang.get(u) || 0), loads: load.get(u) || [], stations: 0 });
  }
  if (nul.length) warnings.push(`${nul.length} thanh không có tiết diện hoặc không đủ dữ liệu nên bị bỏ qua: ${nul.slice(0, 6).join(', ')}${nul.length > 6 ? '…' : ''}.`);
  if (!frames.length) throw new XmlError('Tệp XML không có thanh nào có tiết diện.');
  const used = new Set(frames.map(f => f.sec)); for (const i of used) { const s = sections[i - 1]; if (s.mixAbs) warnings.push(`Tiết diện ${s.name}: có đoạn khai báo chiều dài tuyệt đối; ứng dụng chia các đoạn theo tỉ lệ chiều dài.`); }
  if ([...T.keys()].some(n => /Nonprismatic Property Parameters/i.test(n))) warnings.push('Có thanh khai báo tham số riêng cho tiết diện thay đổi; ứng dụng đang coi tiết diện thay đổi trên trọn chiều dài mỗi thanh.');
  // ---- trường hợp tải, tổ hợp
  const patterns = t('Load Pattern Definitions').map(p => ({ name: p.Name, type: p.Type || 'Other', selfWt: num(p, 'Self Weight Multiplier', 0) })), up = s => String(s).toUpperCase();
  const cases = [], cI = new Map(); for (const r of t('Load Case Definitions - Linear Static')) { let i = cI.get(up(r.Name)); if (i === undefined) { i = cases.length; cI.set(up(r.Name), i); cases.push({ name: r.Name, linear: true, parts: [] }); } const p = patterns.find(q => up(q.name) === up(r['Load Name'])); if (p) cases[i].parts.push({ pat: p, sf: num(r, 'Load SF', 1) }); }
  for (const r of t('Load Case Definitions - Summary')) if (!cI.has(up(r.Name)) && !/Modal/i.test(r.Type)) { cI.set(up(r.Name), cases.length); cases.push({ name: r.Name, linear: false, parts: [] }); }
  for (const c of cases) { const p = c.parts[0]?.pat; c.type = p?.type || 'Other'; c.selfWt = Math.max(0, ...c.parts.map(q => q.pat.selfWt * q.sf)); }
  const combos = [], oI = new Map(); for (const r of t('Load Combination Definitions')) { let c = oI.get(up(r.Name)); if (!c) { c = { name: r.Name, type: 'Linear Add', items: [] }; oI.set(up(r.Name), c); combos.push(c); } if (r.Type) c.type = r.Type; if (r['Load Name']) c.items.push({ ref: up(r['Load Name']), sf: num(r, 'SF', 1) }); }
  for (const c of combos) for (const i of c.items) { i.combo = oI.has(i.ref) ? combos.indexOf(oI.get(i.ref)) : -1; i.kase = i.combo < 0 ? cI.get(i.ref) ?? -1 : -1; }
  const model = { version: pc.Version || '', units: pc.CurrUnits, hasOffsets: T.has(OFF), stories, materials, sections, joints, frames, patterns, cases, combos, warnings, tables: T.size };
  return { model, res: readResults(T, model, kL, kF, num) };
}

// tổ hợp tuyến tính → hệ số theo trường hợp tải; null nếu không phải tổ hợp tuyến tính
export function comboFactors(model, idx, depth = 0) {
  const c = model.combos[idx], v = new Float64Array(model.cases.length); if (!/Linear/i.test(c.type) || depth > 6) return null;
  for (const it of c.items) { if (it.combo >= 0) { const s = comboFactors(model, it.combo, depth + 1); if (!s) return null; s.forEach((x, i) => v[i] += x * it.sf); } else if (it.kase >= 0) v[it.kase] += it.sf; else return null; }
  return v;
}

// ---- kết quả ETABS
function readResults(T, model, kL, kF, num) {
  const byF = new Map(model.frames.map((f, k) => [f.name, k])), F = new Map(), up = s => String(s).toUpperCase(), tag = r => [r['Step Type'], r['Step Number'], r['Step Label']].filter(Boolean).join(' '); let rows = 0;
  for (const n of ['Columns', 'Beams', 'Braces']) for (const r of T.get('Element Forces - ' + n) || []) {
    if (/Modal|Eigen|Ritz/i.test(r['Case Type'] || '')) continue; const k = byF.get(r['Unique Name']); if (k === undefined) continue;
    const key = k + '|' + up(r['Output Case']), g = tag(r); let m = F.get(key); if (!m) F.set(key, m = new Map()); let a = m.get(g); if (!a) m.set(g, a = []);
    const st = num(r, 'Station') * kL;
    a.push([model.frames[k].flip ? model.frames[k].L - st : st, num(r, 'P') * kF, num(r, 'V2') * kF, num(r, 'V3') * kF, num(r, 'T') * kF * kL, num(r, 'M2') * kF * kL, num(r, 'M3') * kF * kL]); rows++;
  }
  const sets = new Map(), cs = new Set();
  for (const [key, m] of F) { const i = key.indexOf('|'); cs.add(key.slice(i + 1)); sets.set(key, [...m].map(([g, a]) => { a.sort((p, q) => p[0] - q[0]); const s = new Float64Array(a.length * 6); a.forEach((p, j) => s.set(p.slice(1), j * 6)); return { tag: g, x: Float64Array.from(a, p => p[0]), s }; })); model.frames[+key.slice(0, i)].stations = Math.max(model.frames[+key.slice(0, i)].stations, sets.get(key)[0].x.length); }
  const jn = new Map(model.joints.map((j, i) => [j.name, i])), U = new Map(); let nd = 0;
  for (const r of T.get('Joint Displacements') || []) { if (/Modal|Eigen|Ritz/i.test(r['Case Type'] || '')) continue; const j = jn.get(r['Unique Name']); if (j === undefined) continue; const key = up(r['Output Case']), v = [num(r, 'Ux') * kL, num(r, 'Uy') * kL, num(r, 'Uz') * kL]; let m = U.get(key); if (!m) U.set(key, m = new Map()); if (!m.has(j)) m.set(j, v); else { const o = m.get(j); v.forEach((x, d) => { if (Math.abs(x) > Math.abs(o[d])) o[d] = x; }); } nd++; }
  const names = model.cases.map(c => up(c.name));
  // Σ hệ số × trường hợp tải; null khi ETABS không xuất trường hợp tải cần dùng
  const sum = (k, f) => { let o = null; for (let i = 0; i < f.length; i++) if (f[i]) { const q = sets.get(k + '|' + names[i]); if (!q || !model.cases[i].linear) return null; if (!o) o = { tag: '', x: q[0].x, s: new Float64Array(q[0].s.length) }; if (o.s.length !== q[0].s.length) return null; for (let j = 0; j < o.s.length; j++) o.s[j] += f[i] * q[0].s[j]; } return o ? [o] : null; };
  const disp = (j, f) => { const o = [0, 0, 0]; for (let i = 0; i < f.length; i++) if (f[i]) { const v = U.get(names[i])?.get(j); if (!v || !model.cases[i].linear) return null; for (let d = 0; d < 3; d++) o[d] += f[i] * v[d]; } return o; };
  const res = { name: 'Bảng kết quả ETABS (XML)', rows, dispRows: nd, has: n => cs.has(up(n)), forces: (k, n) => sets.get(k + '|' + up(n)) || null, sum, disp };
  // đối chiếu: tổ hợp ETABS phải bằng tổng các trường hợp tải
  let n = 0, worst = 0, at = ''; model.combos.forEach((c, i) => { if (!res.has(c.name)) return; const f = comboFactors(model, i); if (!f) return; model.frames.forEach((fr, k) => { const a = res.forces(k, c.name)?.[0], b = sum(k, f)?.[0]; if (!a || !b || a.s.length !== b.s.length) return; let m = 1; for (const v of a.s) m = Math.max(m, Math.abs(v)); for (let j = 0; j < a.s.length; j++) { const d = Math.abs(a.s[j] - b.s[j]) / m; n++; if (d > worst) { worst = d; at = `${fr.label} ${fr.storyName}, ${c.name}`; } } }); });
  res.audit = { n, worst, at }; if (worst > 1e-3) model.warnings.push(`Nội lực tổ hợp trong bảng ETABS không bằng tổng các trường hợp tải (lệch ${(worst * 100).toFixed(2).replace('.', ',')} % tại ${at}). Có thể tổ hợp đã bị sửa sau khi chạy phân tích; hãy chạy lại và xuất lại.`);
  const none = model.frames.filter(f => !f.stations); if (none.length) model.warnings.push(`${none.length} thanh không có nội lực trong bảng ETABS: ${none.slice(0, 6).map(f => `${f.label} (${f.storyName})`).join(', ')}${none.length > 6 ? '…' : ''}.`);
  return res;
}
