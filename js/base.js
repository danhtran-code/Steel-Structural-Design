// Chân cột – bu lông neo theo TCVN 5575:2024: 6.5, 15.10, Phụ lục L, Bảng C.3; bê tông theo TCVN 5574:2018.
// Nội lực lấy nguyên tại chân cột trong bảng ETABS. Giải pháp do người dùng nhập; ứng dụng đề xuất sẵn.
// Dòng tính như bolt.js: {k, d, s, t, f, v, u, r, h}; f là công thức Excel với {khoá}.
import { evalF, endForces } from './bolt.js';
import { GRADES, gradeFy } from './tcvn.js';
import { dimsAt } from './section.js';

// Bảng L.1: [tên, H tối thiểu /db, khoảng cách tối thiểu giữa bu lông /db, đến mép móng tối thiểu /db, db nhỏ nhất, db lớn nhất]
export const ANC = {
  L: ['Chữ L, đặt trước khi đổ bê tông', 25, 6, 4, 12, 48],
  plate: ['Có bản neo, không tháo được, đặt trước', 15, 8, 6, 12, 140],
  straight: ['Thẳng, lắp sau vào lỗ khoan', 10, 5, 5, 12, 48],
  cone: ['Đầu côn, lắp sau vào lỗ khoan', 10, 8, 8, 6, 48],
};
// diện tích phần ren Abn (mm²): Bảng C.6; từ M56 theo ISO 898-1 (bước ren 5,5 với M56, 6 với M64, M72)
export const ADIA = { 20: 245, 24: 353, 30: 561, 36: 816, 42: 1120, 48: 1472, 56: 2030, 64: 2676, 72: 3460 };
const S235 = GRADES.find(g => g.name === 'S235');
// thép bu lông neo: [tên, fy theo đường kính]
export const ASTEEL = {
  S235: ['S235 (Bảng C.3)', d => gradeFy(S235, d)], S275: ['S275', d => gradeFy(GRADES.find(g => g.name === 'S275'), d)], S355: ['S355', d => gradeFy(GRADES.find(g => g.name === 'S355'), d)],
  Q235: ['Q235', d => gradeFy(GRADES.find(g => g.name === 'Q235'), d)], Q345: ['Q345', d => gradeFy(GRADES.find(g => g.name === 'Q345'), d)],
  c56: ['Cấp độ bền 5.6 (fyb = 300 MPa)', () => 300], c88: ['Cấp độ bền 8.8 (fyb = 660 MPa)', () => 660],
};
// TCVN 5574:2018 Bảng 7: Rb, Rbt (MPa). B12,5: Rbt = 0,66 dùng cho m1 (L.10)
export const CONC = { B15: [8.5, 0.75], B20: [11.5, 0.9], B25: [14.5, 1.05], B30: [17, 1.15], B35: [19.5, 1.3], B40: [22, 1.4] };
export const K0 = { s: [1.05, 'Tĩnh'], d: [1.35, 'Động'], w: [1.18, 'Công trình cao, tải gió là chính'] };
export const BKINDS = { fix: 'Chân cột ngàm', pin: 'Chân cột khớp' };
const vn = v => String(+(+v).toFixed(3)).replace('.', ','), c5 = v => Math.ceil(v / 5 - 1e-9) * 5, c10 = v => Math.ceil(v / 10 - 1e-9) * 10;
const plateG = s => GRADES.find(q => q.name === s.grade) || GRADES.find(q => q.name === 'SS400');
export const baseText = s => `${2 * s.nt} M${s.d} ${s.steel.replace(/^c(\d)(\d)$/, '$1.$2')}, bản đế ${s.L}×${s.B}×${s.tp}${s.vtrans === 'key' ? ', chốt chống cắt' : ''}`;

export function steps(s) {
  const L = [], V = {}; let h = '';
  const add = (k, d, sym, u, r, o) => { const v = o.f ? evalF(o.f, V) : o.v; V[k] = v; L.push({ k, d, s: sym, u, r, t: o.t || '', f: o.f || null, v, h }); return v; };
  const st = ASTEEL[s.steel], [Rb] = CONC[s.conc], pg = plateG(s);
  h = 'Bu lông neo';
  add('db', 'Đường kính bu lông (theo ren)', 'db', 'mm', 'Bảng L.1', { v: s.d, t: ANC[s.anc][0] });
  add('Abn', 'Diện tích tiết diện bu lông theo ren', 'Asa', 'mm²', s.d <= 48 ? 'Bảng C.6' : 'ISO 898-1', { v: ADIA[s.d] });
  add('fy', 'Giới hạn chảy của thép bu lông', 'fy', 'MPa', 'Bảng C.3', { v: st[1](s.d), t: st[0] });
  add('fba', 'Cường độ chịu kéo tính toán của bu lông neo', 'fba', 'MPa', '6.5, (1)', { f: '0.8*{fy}', t: '0,8·fy' });
  add('nt', 'Số bu lông ở một phía chân đế', 'n', '', 'L.4.7', { v: s.nt });
  add('n', 'Tổng số bu lông', 'ntot', '', '', { f: '2*{nt}', t: 'hai phía' });
  add('k0', 'Hệ số k0', 'k0', '', 'L.4.2', { v: K0[s.load][0], t: K0[s.load][1] });
  h = 'Bê tông móng và bản đế';
  add('Rb', 'Cường độ chịu nén tính toán của bê tông', 'Rb', 'MPa', 'TCVN 5574:2018', { v: Rb, t: `cấp ${s.conc}` });
  add('phib', 'Hệ số tăng cường độ khi nén cục bộ', 'φb', '', 'TCVN 5574:2018', { v: s.phib, t: '1 ≤ φb ≤ 2,5' });
  add('Rbl', 'Cường độ chịu nén dùng để tính', 'Rb,loc', 'MPa', '', { f: '{phib}*{Rb}', t: 'φb·Rb' });
  add('Lp', 'Chiều dài bản đế (phương mô men)', 'L', 'mm', '', { v: s.L }); add('B', 'Chiều rộng bản đế', 'bs', 'mm', 'L.4.7', { v: s.B });
  add('ab', 'Từ trục bu lông đến mép bản đế', 'a', 'mm', '', { v: s.ab });
  add('h0', 'Từ mép chịu nén đến trục bu lông chịu kéo', 'h0', 'mm', '', { f: '{Lp}-{ab}', t: 'L − a' });
  add('y1', 'Từ trọng tâm bản đế đến trục bu lông', 'y1', 'mm', '(L.3)', { f: '{Lp}/2-{ab}', t: 'L/2 − a' });
  add('hc', 'Chiều cao tiết diện cột theo phương mô men', 'hc', 'mm', '', { v: s.hc });
  add('c', 'Phần bản đế nhô ra ngoài mặt cột', 'c', 'mm', '', { f: '({Lp}-{hc})/2', t: '(L − hc)/2' });
  add('mb', 'Từ trục bu lông đến mặt cột', 'm', 'mm', '', { f: 'MAX(0,{c}-{ab})', t: 'c − a' });
  add('tp', 'Chiều dày bản đế', 'tp', 'mm', '', { v: s.tp });
  add('fyp', 'Giới hạn chảy của thép bản đế', 'fy', 'MPa', 'Phụ lục B', { v: gradeFy(pg, s.tp), t: `${pg.name}, t = ${s.tp} mm` });
  add('gm', 'Hệ số độ tin cậy về vật liệu', 'γm', '', 'Bảng 3', { v: s.gm ?? pg.gm });
  add('fyd', 'Cường độ tính toán của thép bản đế', 'fyd', 'MPa', 'Bảng 2', { f: '{fyp}/{gm}', t: 'fy/γm' });
  add('gc', 'Hệ số điều kiện làm việc', 'γc', '', 'Bảng 1', { v: s.gc });
  return { L, V, s };
}

// F: {P, V2, V3, M2, M3} kN, kN·m tại chân cột (P > 0 là kéo)
export function check(B, F) {
  const { s } = B, V = Object.create(B.V), L = [], warn = [];
  const add = (k, d, sym, u, r, o, h) => { const v = o.f ? evalF(o.f, V) : o.v; V[k] = v; L.push({ k, d, s: sym, u, r, t: o.t || '', f: o.f || null, v, h }); return v; };
  const Mv = s.msel === 'none' ? 0 : Math.abs(s.msel === 'M2' ? F.M2 : F.M3), Mo = s.msel === 'M2' ? Math.abs(F.M3) : s.msel === 'M3' ? Math.abs(F.M2) : 0;
  if (Mo > 0.1 * Mv && Mo > 1) warn.push(`Mô men theo phương kia (${vn(+Mo.toFixed(2))} kN·m) không nhỏ: chân đế chịu uốn hai phương chưa được kiểm tra đồng thời.`);
  let h = 'Nội lực tại chân cột';
  add('N', 'Lực dọc (kéo dương)', 'N', 'kN', 'ETABS', { v: F.P, t: 'P' }, h); add('Nc', 'Lực nén (nén dương)', 'Nc', 'kN', '', { f: '-{N}', t: '−N' }, h);
  add('M', 'Mô men', 'M', 'kN·m', 'ETABS', { v: Mv, t: s.msel === 'none' ? 'không xét (chân khớp)' : `|${s.msel}|` }, h);
  add('V', 'Lực trượt', 'V', 'kN', 'ETABS', { v: s.vsel === 'V2' ? Math.abs(F.V2) : s.vsel === 'V3' ? Math.abs(F.V3) : Math.hypot(F.V2, F.V3), t: { V2: '|V2|', V3: '|V3|', V23: '√(V2² + V3²)' }[s.vsel] }, h);
  h = 'Lực kéo trong bu lông neo';
  add('Q', 'Mô men của ngoại lực lấy với trục bu lông chịu kéo', 'MA', 'kN·m', 'L.4.7', { f: '{M}+{Nc}*({h0}-{Lp}/2)/1000', t: 'M + Nc(h0 − L/2)' }, h);
  add('disc', 'Biệt thức', 'Δ', 'mm²', '', { f: '{h0}^2-2*{Q}*1000000/({Rbl}*{B})', t: 'h0² − 2MA/(Rb,loc·bs)' }, h);
  add('x', 'Chiều cao vùng bê tông chịu nén', 'x', 'mm', 'L.4.7, TCVN 5574:2018', { f: 'IF({Nc}>0,IF({disc}>0,{h0}-SQRT({disc}),{h0}),0)', t: 'h0 − √Δ (cân bằng mô men với trục bu lông)' }, h);
  add('P', 'Lực kéo tính toán tác dụng lên một bu lông', 'P', 'kN', '(L.5), (L.3)', { f: 'IF({Nc}>0,MAX(0,({Rbl}*{B}*{x}-{Nc}*1000)/{nt}/1000),-{Nc}/{n}+{M}*1000/({n}*{y1}))', t: 'Nc > 0: (Rb·bs·x − N)/n (L.5); Nc ≤ 0: −N/n + M·y1/Σyi² (L.3)' }, h);
  add('F0', 'Lực siết trước bu lông', 'F', 'kN', 'L.4.1', { f: `${s.load === 'd' ? 1.1 : 0.75}*{P}`, t: s.load === 'd' ? '1,1P (tải động)' : '0,75P (tải tĩnh)' }, h);
  h = 'Kiểm tra'; const K = [];
  const k = (key, d, f, t, r) => K.push(add(key, d, 'K', '', r, { f, t }, h));
  k('K1', 'Bền bu lông neo chịu kéo', '{k0}*{P}*1000/({Abn}*{fba})', 'k0·P/(Asa·fba) ≤ 1', '(L.1)');
  k('K2', 'Ép mặt bê tông dưới bản đế', 'IF({Nc}>0,IF({P}>0,2*{Q}*1000000/({Rbl}*{B}*{h0}^2),{Nc}*1000/({Rbl}*{B}*MAX(1,{Lp}-2*{M}*1000000/({Nc}*1000)))),0)', 'P > 0: 2MA/(Rb,loc·bs·h0²); P = 0: Nc/[Rb,loc·bs·(L − 2e0)]', 'L.4.7, TCVN 5574:2018');
  if (s.vtrans !== 'key') k('K3', 'Lực trượt chịu bằng ma sát', 'IF({nt}*{Abn}*{fba}/4+{Nc}*1000>0,{V}*1000/(0.25*({nt}*{Abn}*{fba}/4+{Nc}*1000)),IF({V}>0,99,0))', 'V/[μ(n·Asa·fba/4 + N)] ≤ 1, μ = 0,25', '(L.9)');
  h = 'Bản đế (kiểm tra bổ sung, không phải công thức của tiêu chuẩn)';
  add('xm', 'Bề rộng vùng ép mặt trên phần nhô ra', 'xc', 'mm', '', { f: 'IF({Nc}>0,MIN(IF({P}>0,{x},{Nc}*1000/({Rbl}*{B})),{c}),0)', t: 'min(x; c)' }, h);
  add('Mc', 'Mô men trên 1 mm bề rộng, phía chịu nén', 'Mc', 'N·mm/mm', '', { f: '{Rbl}*{xm}*({c}-{xm}/2)', t: 'Rb,loc·xc·(c − xc/2)' }, h);
  add('beff', 'Bề rộng làm việc phía chịu kéo', 'beff', 'mm', '', { f: 'MIN({B},2*{nt}*{mb})', t: 'min(bs; 2n·m)' }, h);
  add('Mt', 'Mô men trên 1 mm bề rộng, phía chịu kéo', 'Mt', 'N·mm/mm', '', { f: 'IF({beff}>0,{nt}*{P}*1000*{mb}/{beff},0)', t: 'n·P·m/beff' }, h);
  k('K4', 'Bản đế chịu uốn như công xôn ngàm tại mặt cột', '6*MAX({Mc},{Mt})/({tp}^2*{fyd}*{gc})', '6·max(Mc; Mt)/(tp²·fyd·γc) ≤ 1', 'Bổ sung');
  return { L, K: Math.max(...K), warn };
}

export function detailing(B) {
  const { s, V } = B, a = ANC[s.anc], d = s.d, o = [], put = (t, v, op, lim, r) => o.push({ t, v, lim, op, ok: op === '≥' ? v >= lim - 1e-6 : v <= lim + 1e-6, r });
  const m1 = 0.66 / CONC[s.conc][1], m2 = V.fba / (0.8 * gradeFy(S235, d)), H0 = a[1] * d * m1 * m2;
  put(`Đường kính bu lông ${a[0].split(',')[0].toLowerCase()}`, d, '≤', a[5], 'Bảng L.1'); put('Đường kính bu lông, tối thiểu', d, '≥', a[4], 'Bảng L.1');
  put(`Chiều sâu ngàm H ≥ ${a[1]}db·m1·m2 (m1 = ${vn(+m1.toFixed(3))}, m2 = ${vn(+m2.toFixed(3))})`, s.H, '≥', H0, 'Bảng L.1, (L.10)');
  if (s.nt > 1) put('Khoảng cách giữa các bu lông trong một hàng', s.sb, '≥', a[2] * d, 'Bảng L.1');
  put('Khoảng cách giữa hai hàng bu lông', s.L - 2 * s.ab, '≥', a[2] * d, 'Bảng L.1');
  put('Từ trục bu lông đến mép móng', s.ce, '≥', Math.max(a[3] * d, d <= 30 ? 100 : d <= 48 ? 150 : 200), 'Bảng L.1, L.5.3');
  return o;
}

// ---- tìm chân cột: đầu dưới của cột nằm trên gối tựa
export function findBases(model, topo, groups) {
  const gOf = new Map(), map = new Map(); for (const g of groups) for (const k of g.frames) gOf.set(k, g);
  model.frames.forEach((f, k) => {
    const g = gOf.get(k); if (f.kind !== 'column' || !g || g.why) return; const j = model.joints[f.i - 1]; if (!j.fix || !j.fix.slice(0, 3).some(Boolean)) return;
    const kind = j.fix[3] || j.fix[4] ? 'fix' : 'pin', d = dimsAt(model, f, 0), sec = model.sections[f.sec - 1], key = [kind, sec.name, Math.round(d.h)].join('|');
    if (!map.has(key)) map.set(key, { key, kind, cat: g.cat, name: sec.name, geo: { shape: d.shape, h: d.h, bf: d.bf, tf: d.tf, tw: d.tw }, ends: [], on: true, sol: null });
    map.get(key).ends.push({ k, end: 'I', n: f.i - 1, label: `${f.label} (${f.storyName}), nút ${j.label || j.name}` });
  });
  return [...map.values()].sort((a, b) => (a.kind === 'fix' ? 0 : 1) - (b.kind === 'fix' ? 0 : 1) || a.name.localeCompare(b.name));
}
export const baseName = j => `${BKINDS[j.kind]}: ${j.name}`;

// ---- đề xuất: bố trí theo tiết diện cột, chọn phương án nhỏ nhất đạt
export function baseSol(j, grade, gc = 1) {
  const fix = j.kind === 'fix', g = j.geo;
  return { anc: 'L', steel: 'S235', d: 24, nt: 2, msel: fix ? 'M3' : 'none', vsel: 'V23', hc: Math.round(g.h), L: 0, B: 0, tp: 20, ab: 50, sb: 0, conc: 'B20', phib: 1, H: 0, ce: 0, load: 's', vtrans: 'fr', grade, gm: null, gc };
}
export function baseLayout(s, j) {
  const o = { ...s }, a = ANC[o.anc], d = o.d, g = j.geo, fix = j.kind === 'fix', hc = o.msel === 'M2' ? g.bf : g.h, wc = o.msel === 'M2' ? g.h : g.bf;
  o.hc = Math.round(hc); o.ab = c5(Math.max(40, 2 * d));
  // chân ngàm: bu lông ngoài cánh cột, cách mặt cột m ≈ 2db (đủ chỗ đai ốc và đường hàn); chân khớp: bản đế nhô 50 mm
  const c = fix ? o.ab + c5(Math.max(50, 2 * d)) : 50; o.L = c10(Math.max(hc + 2 * c, a[2] * d + 2 * o.ab));
  o.B = c10(Math.max(wc + 100, 2 * o.ab + (o.nt - 1) * a[2] * d)); o.sb = o.nt > 1 ? Math.floor((o.B - 2 * o.ab) / (o.nt - 1)) : 0;
  const m1 = 0.66 / CONC[o.conc][1], m2 = 0.8 * ASTEEL[o.steel][1](d) / (0.8 * gradeFy(S235, d)); o.H = Math.ceil(a[1] * d * m1 * m2 / 50) * 50;
  o.ce = c10(Math.max(a[3] * d, d <= 30 ? 100 : d <= 48 ? 150 : 200)); return o;
}
export function baseGroupK(s, Fs) { const B = steps(s); let K = 0; for (const F of Fs) K = Math.max(K, check(B, F).K); return { K, ok: detailing(B).every(q => q.ok) }; }
export function proposeBase(j, Fs, grade, gc = 1) {
  // ưu tiên: chịu trượt bằng ma sát, bản đế ≤ 40 mm, ít bu lông, đường kính nhỏ. Không phương án nào đạt cả cấu tạo: lấy phương án nhỏ nhất đạt cường độ
  const b = baseSol(j, grade, gc); let last = null, str = null;
  for (const vtrans of ['fr', 'key']) for (const tmax of [40, 60]) for (const nt of (j.kind === 'fix' ? [2, 3, 4] : [1, 2])) for (const d of Object.keys(ADIA).map(Number).filter(d => d >= ANC[b.anc][4] && d <= ANC[b.anc][5])) for (const tp of [16, 20, 25, 30, 36, 40, 50, 60].filter(t => t <= tmax)) {
    const s = baseLayout({ ...b, d, nt, tp, vtrans }, j); last = s; const q = baseGroupK(s, Fs); if (q.K <= 1 && q.ok) return s; if (q.K <= 1 && !str) str = s;
  }
  return str || last;
}
export function runBase(j, getF, combos, gn = 1) {
  j.res = []; j.K = null; j.err = ''; j.missing = 0; if (!j.sol) return j;
  let B; try { B = steps(j.sol); } catch (e) { j.err = e.message; return j; }
  j.det = detailing(B); j.detOk = j.det.every(q => q.ok); j.B = B;
  for (const e of j.ends) { const L = endForces(getF, e.k, e.end, combos, gn); if (!L.length) { j.missing++; continue; } let w = null; for (const q of L) { const r = check(B, q.F); if (!w || r.K > w.K) w = { ...q, K: r.K, warn: r.warn }; } j.res.push({ e, ...w }); }
  j.res.sort((a, b) => b.K - a.K); j.K = j.res.length ? j.res[0].K : null; return j;
}

// ---- ô nhập
const ALL = () => true;
export const BFIELDS = [
  ['anc', 'Dạng bu lông neo', 'sel', Object.entries(ANC).map(([k, v]) => [k, v[0]]), ALL, 'Bảng L.1: quyết định chiều sâu ngàm, khoảng cách tối thiểu giữa các bu lông và đến mép móng. Cột nhà có cầu trục, nhà cao tầng không dùng bu lông lắp sau, trừ đầu côn lắp bằng rung với H ≥ 20d (L.2).'],
  ['steel', 'Thép bu lông neo', 'sel', Object.entries(ASTEEL).map(([k, v]) => [k, v[0]]), ALL, 'Bảng C.3: S235B theo TCVN 9986-2:2013 hoặc thép tương đương. fba = 0,8fy (6.5).'],
  ['d', 'Đường kính bu lông neo', 'sel', Object.keys(ADIA).map(d => [+d, 'M' + d]), ALL, 'Diện tích theo ren Asa: Bảng C.6; từ M56 theo ISO 898-1.'],
  ['nt', 'Số bu lông ở một phía chân đế', 'sel', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], ALL, 'Hai phía bố trí giống nhau; tổng số bu lông là 2n. n là số bu lông chịu kéo trong (L.5).'],
  ['msel', 'Mô men lấy từ ETABS', 'sel', [['M3', 'M3 – uốn quanh trục khoẻ'], ['M2', 'M2 – uốn quanh trục yếu'], ['none', 'Không xét – chân khớp']], ALL, 'Chân ngàm: mô men quanh trục khoẻ của cột. Chân khớp: không xét; bu lông chỉ chịu lực nhổ.'],
  ['vsel', 'Lực trượt lấy từ ETABS', 'sel', [['V23', '√(V2² + V3²)'], ['V2', 'V2'], ['V3', 'V3']], ALL, 'Hợp lực hai phương là thiên về an toàn.'],
  ['vtrans', 'Truyền lực trượt', 'sel', [['fr', 'Ma sát dưới bản đế (L.9)'], ['key', 'Chốt chống cắt – tính riêng']], ALL, 'L.4.10: lực trượt được chịu bằng ma sát do lực dọc và lực siết bu lông, μ = 0,25. Không đủ thì dùng chốt chống cắt và tính riêng.'],
  ['L', 'Chiều dài bản đế theo phương mô men L (mm)', 'num', null, ALL, ''],
  ['B', 'Chiều rộng bản đế bs (mm)', 'num', null, ALL, 'L.4.7.'],
  ['tp', 'Chiều dày bản đế tp (mm)', 'num', null, ALL, 'Kiểm tra bổ sung theo sơ đồ công xôn ngàm tại mặt cột; TCVN 5575:2024 không có công thức riêng cho bản đế.'],
  ['ab', 'Từ trục bu lông đến mép bản đế a (mm)', 'num', null, ALL, 'Bu lông chịu kéo nằm cách mép chịu kéo của bản đế một khoảng a.'],
  ['sb', 'Khoảng cách các bu lông trong một hàng (mm)', 'num', null, s => s.nt > 1, 'Bảng L.1: không nhỏ hơn 6d (chữ L), 8d (bản neo), 5d (thẳng), 8d (đầu côn). L.5.3 cho giảm 2d khi tăng chiều sâu ngàm thêm 5d.'],
  ['hc', 'Chiều cao tiết diện cột theo phương mô men hc (mm)', 'num', null, ALL, 'Dùng để tính phần bản đế nhô ra ngoài mặt cột.'],
  ['grade', 'Thép bản đế', 'sel', GRADES.map(g => [g.name, `${g.name} (fy = ${g.fy[0][1]} MPa)`]), ALL, 'fy theo chiều dày bản; γm theo Bảng 3.'],
  ['gc', 'Hệ số điều kiện làm việc γc', 'sel', [[1, '1 – thông thường'], [0.95, '0,95'], [0.9, '0,9']], ALL, 'Bảng 1; dùng cho kiểm tra bản đế.'],
  ['conc', 'Cấp độ bền bê tông móng', 'sel', Object.keys(CONC).map(k => [k, `${k} (Rb = ${vn(CONC[k][0])} MPa)`]), ALL, 'TCVN 5574:2018. Dùng cho ép mặt (L.4.7) và chiều sâu ngàm (L.10).'],
  ['phib', 'Hệ số nén cục bộ φb', 'num', null, ALL, 'TCVN 5574:2018: φb = 0,8√(Ab,max/Ab,loc), 1 ≤ φb ≤ 2,5. Lấy 1 là thiên về an toàn.'],
  ['H', 'Chiều sâu ngàm bu lông H (mm)', 'num', null, ALL, 'Bảng L.1 với bê tông B12,5 và thép S235C; cấp khác: H0 = H·m1·m2 (L.10).'],
  ['ce', 'Từ trục bu lông đến mép móng (mm)', 'num', null, ALL, 'Bảng L.1; không nhỏ hơn 100 mm (d ≤ 30), 150 mm (d ≤ 48), 200 mm (d > 48) theo L.5.3.'],
  ['load', 'Tính chất tải trọng', 'sel', Object.entries(K0).map(([k, v]) => [k, `${v[1]} (k0 = ${vn(v[0])})`]), ALL, 'L.4.2. Tải động còn phải kiểm tra mỏi theo (L.2), chưa có trong ứng dụng.'],
];
export function baseBasis() {
  return [
    'Tiêu chuẩn: TCVN 5575:2024 – 6.5 (cường độ bu lông neo fba = 0,8fy), 15.10 (đế cột: lực nén truyền qua tì đầu, bu lông chịu lực kéo lớn nhất do M và N và chịu lực trượt), Phụ lục L (bu lông neo), Bảng C.3; bê tông móng theo TCVN 5574:2018.',
    'Nội lực P, V2, V3, M2, M3 lấy nguyên tại chân cột (đầu dưới của cột nằm trên gối tựa) trong bảng kết quả ETABS, với mọi tổ hợp "Chịu lực" và nhân hệ số tầm quan trọng γn; ứng dụng không giải lại mô hình. Mỗi chân cột trình bày tổ hợp bất lợi nhất.',
    'Lực kéo trong bu lông khi cột chịu nén: (L.5) P = (Rb·bs·x − N)/n, chiều cao vùng nén x lấy theo cân bằng mô men với trục bu lông chịu kéo, khối ứng suất chữ nhật cường độ φb·Rb (như cấu kiện chịu nén lệch tâm của TCVN 5574:2018). Khi cột chịu kéo: (L.3) với trục quay qua trọng tâm chân đế.',
    'Bền bu lông: (L.1) Asa ≥ k0·P/fba. Lực trượt: (L.9) V ≤ μ(n·Asa·fba/4 + N), μ = 0,25, n là số bu lông phía chịu nén, N là lực nén của cùng tổ hợp. Lực siết trước F = 0,75P (tải tĩnh) hoặc 1,1P (tải động) theo L.4.1.',
    'Cấu tạo: chiều sâu ngàm, khoảng cách giữa các bu lông và đến mép móng theo Bảng L.1, (L.10), L.5.3.',
    'Bản đế: TCVN 5575:2024 không có công thức riêng. Ứng dụng kiểm tra bổ sung theo sơ đồ công xôn ngàm tại mặt cột: phía nén chịu ứng suất ép mặt trên vùng nén, phía kéo chịu lực bu lông phân bố trên bề rộng min(bs; 2n·m); tp² ≥ 6M/(fyd·γc). Đây là phép tính gần đúng thiên về an toàn.',
    'Mô men lấy theo một phương. Chưa gồm: uốn hai phương đồng thời, mỏi (L.2), đường hàn chân cột, sườn bản đế, chốt chống cắt, kiểm tra móng và giật đứt bê tông. Các phần này phải kiểm tra riêng.',
  ];
}

// ---- cấu hình dùng chung cho giao diện và báo cáo (conn-ui.js, report-bolt.js)
export const KIT = {
  key: 'bases', p: 'a', code: 'CC', find: findBases, propose: proposeBase, run: runBase, check, text: baseText, name: baseName, kind: j => BKINDS[j.kind], FIELDS: BFIELDS, basis: baseBasis,
  relay: j => baseLayout(j.sol, j), layBtn: 'Đặt lại kích thước theo đường kính và dạng bu lông', zero: ['sb'],
  fix(s, k, j) { if (k === 'msel') s.hc = Math.round(s.msel === 'M2' ? j.geo.bf : j.geo.h); },
  det: 'Cấu tạo (Bảng L.1, L.5)', doc: 'CHÂN CỘT – BU LÔNG NEO', short: 'Chân cột – bu lông neo', file: 'Chan cot - bu long neo', kindHead: 'Loại chân cột', unit: 'nhóm chân cột',
  none: 'Không tìm thấy chân cột thép nằm trên gối tựa.', head: j => `Bu lông neo ${ANC[j.sol.anc][0].toLowerCase()}. Giải pháp: ${baseText(j.sol)}.`,
};
