// Chân cột – bu lông neo theo TCVN 5575:2024: 6.5, 8.6, 15.10, Phụ lục L, Bảng 1, Bảng C.3, Bảng E.2; bê tông theo TCVN 5574:2018.
// Nội lực lấy nguyên tại chân cột trong bảng ETABS. Giải pháp do người dùng nhập; ứng dụng đề xuất sẵn.
// Dòng tính như bolt.js: {k, d, s, t, f, v, u, r, h}; f là công thức Excel với {khoá}.
import { evalF, runJoint, statusOf } from './bolt.js';
import { GRADES, gradeFy } from './tcvn.js';
import { dimsAt } from './section.js';

// Bảng L.1: [tên, H tối thiểu /db, khoảng cách tối thiểu giữa bu lông /db, đến mép móng tối thiểu /db, db nhỏ nhất, db lớn nhất, χ, k động, k tĩnh, lắp sau]
export const ANC = {
  L: ['Chữ L, đặt trước khi đổ bê tông', 25, 6, 4, 12, 48, 0.4, 1.9, 1.3, false],
  plate: ['Có bản neo, không tháo được, đặt trước', 15, 8, 6, 12, 140, 0.4, 1.9, 1.3, false],
  straight: ['Thẳng, lắp sau vào lỗ khoan', 10, 5, 5, 12, 48, 0.6, 2.5, 2.0, true],
  cone: ['Đầu côn, lắp sau vào lỗ khoan', 10, 8, 8, 6, 48, 0.55, 2.3, 1.8, true],
};
// diện tích phần ren Asa (mm²): Bảng C.6; từ M56 theo ISO 898-1 (bước ren 5,5 với M56, 6 với M64, M72)
export const ADIA = { 16: 157, 20: 245, 24: 353, 30: 561, 36: 816, 42: 1120, 48: 1472, 56: 2030, 64: 2676, 72: 3460 };
// Bảng L.2: ζ theo đường kính
const ZETA = d => d <= 12 ? 0.9 : d <= 16 ? 1 : d <= 24 ? 1.1 : d <= 36 ? 1.3 : d <= 48 ? 1.6 : d <= 72 ? 1.8 : d <= 90 ? 2 : d <= 125 ? 2.2 : 2.5;
// Bảng L.3: [số chu kỳ, α]
export const CYC = [['0,05×10⁶', 3.15], ['0,2×10⁶', 2.25], ['0,8×10⁶', 1.57], ['2,0×10⁶', 1.25], ['≥ 5,0×10⁶', 1]];
const S235 = GRADES.find(g => g.name === 'S235'), gr = n => GRADES.find(g => g.name === n);
// thép bu lông neo theo Bảng C.3 và thép tương đương (Chú thích 5.2.2.3); fba = 0,8fy (6.5)
export const ASTEEL = { S235: ['S235 (Bảng C.3)', d => gradeFy(S235, d)], S275: ['S275', d => gradeFy(gr('S275'), d)], S355: ['S355', d => gradeFy(gr('S355'), d)], Q235: ['Q235', d => gradeFy(gr('Q235'), d)], Q345: ['Q345', d => gradeFy(gr('Q345'), d)] };
// TCVN 5574:2018 Bảng 7: Rb, Rbt (MPa). B12,5: Rbt = 0,66 dùng cho m1 (L.10)
export const CONC = { 'B12,5': [7.5, 0.66], B15: [8.5, 0.75], B20: [11.5, 0.9], B25: [14.5, 1.05], B30: [17, 1.15], B35: [19.5, 1.3], B40: [22, 1.4] };
export const K0 = { s: [1.05, 'Tĩnh'], d: [1.35, 'Động'], w: [1.18, 'Công trình cao, tải gió là chính'] };
export const BKINDS = { fix: 'Chân cột ngàm', pin: 'Chân cột khớp' };
const vn = v => String(+(+v).toFixed(3)).replace('.', ','), c5 = v => Math.ceil(v / 5 - 1e-9) * 5, c10 = v => Math.ceil(v / 10 - 1e-9) * 10;
const plateG = s => GRADES.find(q => q.name === s.grade) || GRADES.find(q => q.name === 'SS400');
export const baseText = s => `${2 * s.nt} M${s.d} ${s.steel}, bản đế ${s.L}×${s.B}×${s.tp}${s.vtrans === 'key' ? ', chốt chống cắt' : ''}`;
// nội suy tuyến tính dạng công thức Excel
const interp = (r, X, Y, hi = Y[Y.length - 1]) => { let f = String(hi); for (let i = X.length - 1; i > 0; i--) f = `IF(${r}<=${X[i]},${Y[i - 1]}+(${Y[i]}-${Y[i - 1]})*(${r}-${X[i - 1]})/${+(X[i] - X[i - 1]).toFixed(4)},${f})`; return `IF(${r}<=${X[0]},${Y[0]},${f})`; };
// m1 của (L.10): 1 với bu lông lắp sau đường kính ≥ 24 mm vào móng đã hoàn thành (L.5.1)
export const m1Of = s => ANC[s.anc][9] && s.d >= 24 ? 1 : 0.66 / CONC[s.conc][1];
const geoHW = s => s.msel === 'M2' ? [s.cb, s.ch] : [s.ch, s.cb];

export function steps(s) {
  const L = [], V = {}; let h = '';
  const add = (k, d, sym, u, r, o) => { const v = o.f ? evalF(o.f, V) : o.v; V[k] = v; L.push({ k, d, s: sym, u, r, t: o.t || '', f: o.f || null, v, h }); return v; };
  const st = ASTEEL[s.steel], a = ANC[s.anc], [Rb] = CONC[s.conc], pg = plateG(s), [hc, wc] = geoHW(s);
  if (!st) throw new Error(`Thép bu lông neo "${s.steel}" không thuộc Bảng C.3 hoặc thép tương đương.`);
  if (!(s.L > 2 * s.ab) || !(s.B > 0) || !(s.tp > 0)) throw new Error('Kích thước bản đế không hợp lệ: cần L > 2a, bs > 0, tp > 0.');
  h = 'Bu lông neo';
  add('db', 'Đường kính bu lông (theo ren)', 'db', 'mm', 'Bảng L.1', { v: s.d, t: a[0] });
  add('Abn', 'Diện tích tiết diện bu lông theo ren', 'Asa', 'mm²', s.d <= 48 ? 'Bảng C.6' : 'ISO 898-1', { v: ADIA[s.d] });
  add('fy', 'Giới hạn chảy của thép bu lông', 'fy', 'MPa', 'Bảng C.3', { v: st[1](s.d), t: st[0] });
  add('fba', 'Cường độ chịu kéo tính toán của bu lông neo', 'fba', 'MPa', '6.5, (1)', { f: '0.8*{fy}', t: '0,8·fy' });
  add('nt', 'Số bu lông ở một phía chân đế', 'n', '', 'L.4.7', { v: s.nt });
  add('n', 'Tổng số bu lông', 'ntot', '', '', { f: '2*{nt}', t: 'hai phía' });
  add('k0', 'Hệ số k0', 'k0', '', 'L.4.2', { v: K0[s.load][0], t: K0[s.load][1] });
  add('kst', 'Hệ số ổn định lực siết', 'k', '', 'Bảng L.1', { v: s.load === 'd' ? a[7] : a[8], t: s.load === 'd' ? 'tải động' : 'tải tĩnh' });
  h = 'Bê tông móng và bản đế';
  add('Rb', 'Cường độ chịu nén tính toán của bê tông', 'Rb', 'MPa', 'TCVN 5574:2018', { v: Rb, t: `cấp ${s.conc}` });
  add('phib', 'Hệ số tăng cường độ khi nén cục bộ', 'φb', '', 'TCVN 5574:2018', { v: s.phib, t: '1 ≤ φb ≤ 2,5' });
  add('Rbl', 'Cường độ chịu nén dùng để tính', 'Rb,loc', 'MPa', '', { f: '{phib}*{Rb}', t: 'φb·Rb' });
  add('xiR', 'Giới hạn chiều cao tương đối vùng nén', 'ξR', '', 'TCVN 5574:2018', { f: '0.8/(1+{fba}/(200000*0.0035))', t: '0,8/(1 + εs,el/εb2), εs,el = fba/Es, εb2 = 0,0035' });
  add('Lp', 'Chiều dài bản đế (phương mô men)', 'L', 'mm', '', { v: s.L }); add('B', 'Chiều rộng bản đế', 'bs', 'mm', 'L.4.7', { v: s.B });
  add('ab', 'Từ trục bu lông đến mép bản đế', 'a', 'mm', '', { v: s.ab });
  add('h0', 'Từ mép chịu nén đến trục bu lông chịu kéo', 'h0', 'mm', '', { f: '{Lp}-{ab}', t: 'L − a' });
  add('y1', 'Từ trọng tâm bản đế đến trục bu lông', 'y1', 'mm', '(L.3)', { f: '{Lp}/2-{ab}', t: 'L/2 − a' });
  add('hc', 'Chiều cao tiết diện cột theo phương mô men', 'hc', 'mm', '', { v: hc, t: s.msel === 'M2' ? 'bề rộng cánh (uốn quanh trục yếu)' : 'chiều cao tiết diện' });
  add('wc', 'Bề rộng tiết diện cột vuông góc phương mô men', 'bc', 'mm', '', { v: wc });
  add('c', 'Phần bản đế nhô ra ngoài mặt cột, phương L', 'c', 'mm', '(101)', { f: '({Lp}-{hc})/2', t: '(L − hc)/2' });
  add('cB', 'Phần bản đế nhô ra ngoài mặt cột, phương bs', 'cB', 'mm', '(101)', { f: 'MAX(0,({B}-{wc})/2)', t: '(bs − bc)/2' });
  add('mb', 'Từ trục bu lông đến mặt cột', 'm', 'mm', '', { f: 'MAX(0,{c}-{ab})', t: 'c − a' });
  add('tp', 'Chiều dày bản đế', 'tp', 'mm', '', { v: s.tp });
  add('fyp', 'Giới hạn chảy của thép bản đế', 'fy', 'MPa', 'Phụ lục B', { v: gradeFy(pg, s.tp), t: `${pg.name}, t = ${s.tp} mm` });
  add('gm', 'Hệ số độ tin cậy về vật liệu', 'γm', '', 'Bảng 3', { v: s.gm ?? pg.gm });
  add('fyd', 'Cường độ tính toán của thép bản đế', 'fyd', 'MPa', 'Bảng 2', { f: '{fyp}/{gm}', t: 'fy/γm' });
  add('gc', 'Hệ số điều kiện làm việc của cột', 'γc', '', 'Bảng 1 mục 2, 3', { v: s.gc });
  add('gc9', 'Hệ số điều kiện làm việc của bản đế', 'γc9', '', 'Bảng 1 mục 9', s.load === 's' ? { f: 'IF({fyp}<=390,IF({tp}<=40,1.2,IF({tp}<=60,1.15,IF({tp}<=80,1.1,1))),1)', t: 'fy ≤ 390 MPa, tải tĩnh: 1,20 (t ≤ 40), 1,15 (t ≤ 60), 1,10 (t ≤ 80)' } : { v: 1, t: 'tải không tĩnh: không áp dụng mục 9' });
  add('gcp', 'Hệ số điều kiện làm việc dùng cho bản đế', 'γc', '', 'Bảng 1, Chú thích 3', { f: '{gc}*{gc9}', t: 'γc(cột)·γc9' });
  // ô bản giữa hai cánh và bụng (chữ I: kê ba cạnh; hộp: kê bốn cạnh), Bảng E.2
  if (s.csh === 'I' && s.ctf > 0 && s.ctw > 0 && s.ch > 2 * s.ctf && s.cb > s.ctw) {
    add('d1', 'Cạnh tự do của ô bản kê ba cạnh (giữa hai cánh)', 'd1', 'mm', 'Bảng E.2', { f: `${s.ch}-2*${s.ctf}`, t: 'h − 2tf' });
    add('a1', 'Cạnh vuông góc với cạnh tự do', 'a1', 'mm', 'Bảng E.2', { f: `(${s.cb}-${s.ctw})/2`, t: '(bf − tw)/2' });
    add('al3', 'Hệ số α3', 'α3', '', 'Bảng E.2', { f: interp('{a1}/{d1}', [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.4, 2], [0.06, 0.074, 0.088, 0.097, 0.107, 0.112, 0.12, 0.126, 0.132], 0.133), t: 'theo a1/d1, nội suy tuyến tính; a1/d1 < 0,5: tính như công xôn dài a1 (giả thiết)' });
  } else if (s.csh === 'BOX' && s.ctf > 0 && s.ctw > 0 && s.ch > 2 * s.ctf && s.cb > 2 * s.ctw) {
    add('pa', 'Cạnh ngắn của ô bản kê bốn cạnh (lòng hộp)', 'a', 'mm', 'Bảng E.2', { v: Math.min(s.ch - 2 * s.ctf, s.cb - 2 * s.ctw) });
    add('pb', 'Cạnh dài của ô bản kê bốn cạnh', 'b', 'mm', 'Bảng E.2', { v: Math.max(s.ch - 2 * s.ctf, s.cb - 2 * s.ctw) });
    add('al1', 'Hệ số α1', 'α1', '', 'Bảng E.2', { f: `IF({pb}/{pa}>2,0.125,${interp('{pb}/{pa}', [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2], [0.048, 0.055, 0.063, 0.069, 0.075, 0.081, 0.086, 0.091, 0.094, 0.098, 0.1])})`, t: 'theo b/a, nội suy; b/a > 2: 0,125' });
  }
  return { L, V, s };
}

// F: {P, V2, V3, M2, M3} kN, kN·m tại chân cột (P > 0 là kéo)
export function check(B, F) {
  const { s } = B, V = Object.create(B.V), L = [], warn = []; let out = null;
  const add = (k, d, sym, u, r, o, h) => { const v = o.f ? evalF(o.f, V) : o.v; V[k] = v; L.push({ k, d, s: sym, u, r, t: o.t || '', f: o.f || null, v, h }); return v; };
  const f2 = v => vn(+(+v).toFixed(2)), Mv = s.msel === 'none' ? 0 : Math.abs(s.msel === 'M2' ? F.M2 : F.M3), Mo = s.msel === 'M2' ? Math.abs(F.M3) : s.msel === 'M3' ? Math.abs(F.M2) : Math.max(Math.abs(F.M2), Math.abs(F.M3));
  const Vv = s.vsel === 'V2' ? Math.abs(F.V2) : s.vsel === 'V3' ? Math.abs(F.V3) : Math.hypot(F.V2, F.V3), Vo = s.vsel === 'V2' ? Math.abs(F.V3) : s.vsel === 'V3' ? Math.abs(F.V2) : 0;
  // nội lực ngoài sơ đồ: không kết luận
  if (s.msel === 'none' && Mo > 1) out = `Chân cột khai báo khớp nhưng ETABS có mô men ${f2(Mo)} kN·m: kiểm tra lại gối tựa hoặc chọn phương mô men.`;
  else if (Mo > 1 && Mo > 0.1 * Mv) out = `Mô men ${s.msel === 'M3' ? 'M2' : 'M3'} = ${f2(Mo)} kN·m ngoài phương đang xét: chân đế chịu uốn hai phương chưa được hỗ trợ, kiểm tra riêng.`;
  const To = Math.abs(F.T || 0);
  if (!out && To > 1) out = `Mô men xoắn T = ${f2(To)} kN·m: chưa có sơ đồ truyền xoắn qua chân đế (Phụ lục L không quy định), kiểm tra riêng.`;
  if (!out && Vo > 1 && Vo > 0.1 * Vv) out = `Lực trượt ${s.vsel === 'V2' ? 'V3' : 'V2'} = ${f2(Vo)} kN chưa được xét: chọn √(V2² + V3²).`;
  let h = 'Nội lực tại chân cột';
  add('N', 'Lực dọc (kéo dương)', 'N', 'kN', 'ETABS', { v: F.P, t: 'P' }, h); add('Nc', 'Lực nén (nén dương)', 'Nc', 'kN', '', { f: '-{N}', t: '−N' }, h);
  add('M', 'Mô men', 'M', 'kN·m', 'ETABS', { v: Mv, t: s.msel === 'none' ? 'không xét (chân khớp)' : `|${s.msel}|` }, h);
  add('V', 'Lực trượt', 'V', 'kN', 'ETABS', { v: Vv, t: { V2: '|V2|', V3: '|V3|', V23: '√(V2² + V3²)' }[s.vsel] }, h);
  add('Tq', 'Mô men xoắn (không vào sơ đồ; > 1 kN·m: ngoài phạm vi)', 'T', 'kN·m', 'ETABS', { v: Math.abs(F.T || 0), t: '|T|' }, h);
  h = 'Lực kéo trong bu lông neo và vùng bê tông chịu nén';
  add('Q', 'Mô men của ngoại lực lấy với trục bu lông chịu kéo', 'MA', 'kN·m', 'L.4.7', { f: '{M}+{Nc}*{y1}/1000', t: 'M + Nc·y1; MA > 0: có vùng nén ở mép đối diện' }, h);
  add('disc', 'Biệt thức', 'Δ', 'mm²', '', { f: '{h0}^2-2*{Q}*1000000/({Rbl}*{B})', t: 'h0² − 2MA/(Rb,loc·bs)' }, h);
  add('x', 'Chiều cao vùng bê tông chịu nén', 'x', 'mm', 'L.4.7, TCVN 5574:2018', { f: 'IF({Q}>0,IF({disc}>0,{h0}-SQRT({disc}),{h0}),0)', t: 'Rb,loc·bs·x·(h0 − x/2) = MA' }, h);
  add('T', 'Tổng lực kéo cần ở các bu lông một phía', 'T', 'kN', '(L.5)', { f: 'IF({Q}>0,{Rbl}*{B}*{x}/1000-{Nc},-{Nc}/2+{M}*1000/(2*{y1}))', t: 'MA > 0: Rb,loc·bs·x − N; MA ≤ 0: theo (L.3)' }, h);
  add('P', 'Lực kéo tính toán tác dụng lên một bu lông', 'P', 'kN', '(L.5), (L.3)', { f: 'IF({Q}>0,MAX(0,{T})/{nt},-{Nc}/{n}+{M}*1000/({n}*{y1}))', t: 'MA > 0: (Rb·bs·x − N)/n (L.5); MA ≤ 0, bản đế tách khỏi móng: −N/n + M·y1/Σyi² (L.3)' }, h);
  add('xq', 'Chiều dài vùng nén dưới bản đế, tính từ mép chịu nén', 'xq', 'mm', 'L.4.7', { f: 'IF({Q}>0,IF({T}<=0,MAX(1,{Lp}-2*{M}*1000000/({Nc}*1000)),{x}),0)', t: 'không có lực kéo: L − 2e0, e0 = M/Nc; có lực kéo: x' }, h);
  add('sig', 'Ứng suất nén dưới bản đế (phản lực q)', 'q', 'MPa', 'L.4.7, 8.6.1', { f: 'IF({Q}>0,IF({T}<=0,{Nc}*1000/({B}*{xq}),{Rbl}),0)', t: 'không có lực kéo: Nc/(bs·xq); có lực kéo: Rb,loc; không có vùng nén: 0' }, h);
  h = 'Lực trượt và lực siết';
  add('F0', 'Lực siết trước bu lông', 'F', 'kN', 'L.4.1', { f: `${s.load === 'd' ? 1.1 : 0.75}*{P}`, t: s.load === 'd' ? '1,1P (tải động)' : '0,75P (tải tĩnh)' }, h);
  if (s.vtrans !== 'key') {
    add('F1', 'Lực siết để chịu lực trượt bằng ma sát', 'F1', 'kN', '(L.6)', { f: 'MAX(0,{kst}*({V}-MAX({Nc},0)*0.25)/({n}*0.25))', t: 'k(V − Nμ)/(nμ), μ = 0,25, n tổng số bu lông; chỉ có nghĩa khi K3 ≤ 1' }, h);
    add('Fs', 'Lực siết yêu cầu ghi trên bản vẽ', 'F0', 'kN', 'L.4.8, (L.7)', { f: 'MAX({F1},{F0}+{F1}/{kst})', t: 'max[F1; F + F1/k]' }, h);
  }
  h = 'Kiểm tra'; const K = [];
  const k = (key, d, f, t, r) => K.push(add(key, d, 'K', '', r, { f, t }, h));
  k('K1', 'Bền bu lông neo chịu kéo', '{k0}*{P}*1000/({Abn}*{fba})', 'k0·P/(Asa·fba) ≤ 1', '(L.1)');
  k('K2', 'Bê tông dưới bản đế', 'IF({Q}>0,IF({T}<=0,{sig}/{Rbl},{x}/({xiR}*{h0})),0)', 'không có lực kéo: q/Rb,loc; có lực kéo: x/(ξR·h0)', 'L.4.7, TCVN 5574:2018');
  if (s.vtrans === 'key') { if (Vv > 1e-3 && !out) out = `Lực trượt V = ${f2(Vv)} kN giao cho chốt chống cắt: chưa kiểm tra chốt, chưa kết luận về chịu cắt.`; }
  else { add('Rfr', 'Sức kháng trượt do ma sát', 'μ(n·Asa·fba/4 + N)', 'kN', '(L.9)', { f: 'IF({Q}>0,0.25*({nt}*{Abn}*{fba}/4000+{Nc}),0)', t: 'μ = 0,25; bản đế tách khỏi móng (MA ≤ 0): 0' }, h);
    k('K3', 'Lực trượt chịu bằng ma sát', 'IF({Rfr}>0,{V}/{Rfr},IF({V}>0,99,0))', 'V/[μ(n·Asa·fba/4 + N)] ≤ 1; sức kháng ≤ 0: không có ma sát, K = 99 khi V > 0', '(L.9)'); }
  if (s.load === 'd') { add('chi', 'Hệ số tải trọng', 'χ', '', 'Bảng L.1', { v: ANC[s.anc][6] }, h); add('zeta', 'Hệ số theo đường kính', 'ζ', '', 'Bảng L.2', { v: ZETA(s.d) }, h); add('alf', 'Hệ số theo số chu kỳ', 'α', '', 'Bảng L.3', { v: CYC[s.cyc ?? 4][1], t: CYC[s.cyc ?? 4][0] + ' chu kỳ' }, h);
    k('K5', 'Mỏi của bu lông neo', '1.8*{chi}*{zeta}*{P}*1000/({alf}*{Abn}*{fba})', '1,8χζ·P/(α·Asa·fba) ≤ 1', '(L.2)'); }
  h = 'Bản đế chịu uốn (8.6)';
  add('Mc', 'Mô men công xôn phương L trên dải 1 mm', 'M1', 'N·mm/mm', '(101)', { f: '{sig}*MIN({xq},{c})*({c}-MIN({xq},{c})/2)', t: 'q·xm(c − xm/2), xm = min(xq; c); vùng nén phủ hết công xôn: 0,5q·c²' }, h);
  add('McB', 'Mô men công xôn phương bs trên dải 1 mm', 'M1', 'N·mm/mm', '(101)', { f: 'IF({xq}>{c},0.5*{sig}*{cB}^2,0)', t: '0,5q·cB² khi vùng nén vào tới mặt cột (xq > c), ngược lại 0' }, h);
  const pan = B.V.al3 !== undefined ? 'IF({xq}>{c},IF({a1}/{d1}<0.5,0.5*{sig}*{a1}^2,{al3}*{sig}*{d1}^2),0)' : B.V.al1 !== undefined ? 'IF({xq}>{c},{al1}*{sig}*{pa}^2,0)' : '0';
  add('Mp', s.csh === 'BOX' ? 'Mô men ô bản kê bốn cạnh (lòng hộp)' : 'Mô men ô bản kê ba cạnh (giữa hai cánh)', s.csh === 'BOX' ? 'Ma' : 'M3', 'N·mm/mm', s.csh === 'BOX' ? '(102)' : '(103)', { f: pan, t: (s.csh === 'BOX' ? 'α1·q·a²' : s.csh === 'I' ? 'α3·q·d1²; a1/d1 < 0,5: 0,5q·a1²' : 'không có ô bản') + (s.csh === 'other' ? '' : ' khi xq > c, ngược lại 0') }, h);
  add('beff', 'Bề rộng làm việc phía chịu kéo', 'beff', 'mm', 'Bổ sung', { f: 'MIN({B},2*{nt}*{mb})', t: 'min(bs; 2n·m)' }, h);
  add('Mt', 'Mô men do lực kéo bu lông trên dải 1 mm (bổ sung, ngoài 8.6)', 'Mt', 'N·mm/mm', 'Bổ sung', { f: 'IF({beff}>0,{nt}*{P}*1000*{mb}/{beff},0)', t: 'n·P·m/beff' }, h);
  if (V.P > 1e-3 && !(B.V.mb > 0) && !out) out = 'Bu lông chịu kéo nằm trong phạm vi tiết diện cột: uốn bản đế do lực nhổ chưa được mô hình hoá, kiểm tra riêng.';
  k('K4', 'Bản đế chịu uốn', '6*MAX({Mc},{McB},{Mp},{Mt})/({tp}^2*{fyd}*{gcp})', 'tp ≥ √(6Mmax/(fyd·γc)) ⇔ 6Mmax/(tp²·fyd·γc) ≤ 1', '(100)');
  return { L, K: Math.max(...K), warn, out };
}

export function detailing(B) {
  const { s, V } = B, a = ANC[s.anc], d = s.d, o = [], put = (t, v, op, lim, r, u = 'mm') => o.push({ t, v, lim, op, u, ok: op === '≥' ? v >= lim - 1e-6 : v <= lim + 1e-6, r });
  const m1 = m1Of(s), m2 = V.fba / (0.8 * gradeFy(S235, d)), post = a[9], l2 = s.l2 || s.load === 'w';
  put(`Đường kính bu lông ${a[0].split(',')[0].toLowerCase()}, tối đa`, d, '≤', a[5], 'Bảng L.1'); put('Đường kính bu lông, tối thiểu', d, '≥', a[4], 'Bảng L.1');
  const Hb = s.anc === 'cone' && d < 16 ? 8 : a[1];
  put(`Chiều sâu ngàm H ≥ ${Hb}db·m1·m2 (m1 = ${vn(+m1.toFixed(3))}${post && d >= 24 ? ', lắp sau, d ≥ 24' : ''}, m2 = ${vn(+m2.toFixed(3))})`, s.H, '≥', Hb * d * m1 * m2, 'Bảng L.1, (L.10), L.5.1');
  if (post && l2) { if (s.anc === 'straight') o.push({ t: 'Nhà có cầu trục, nhà cao tầng, công trình cao chịu gió: không dùng bu lông lắp sau vào lỗ khoan', v: 'thẳng', lim: 'không cho phép', op: '', u: '', ok: false, r: 'L.2' }); else put('Bu lông đầu côn lắp bằng rung (nhà có cầu trục, nhà cao tầng): H ≥ 20d', s.H, '≥', 20 * d, 'L.2'); }
  if (s.nt > 1) put('Khoảng cách giữa các bu lông trong một hàng', s.sb, '≥', a[2] * d, 'Bảng L.1');
  put('Khoảng cách giữa hai hàng bu lông', s.L - 2 * s.ab, '≥', a[2] * d, 'Bảng L.1');
  put('Từ trục bu lông đến mép móng', s.ce, '≥', Math.max(a[3] * d, d <= 30 ? 100 : d <= 48 ? 150 : 200), 'Bảng L.1, L.5.3');
  put('Hệ số nén cục bộ φb, tối thiểu', s.phib, '≥', 1, 'TCVN 5574:2018', ''); put('Hệ số nén cục bộ φb, tối đa', s.phib, '≤', 2.5, 'TCVN 5574:2018', '');
  put('Từ trục bu lông đến mép bản đế, tối thiểu 1,5d', s.ab, '≥', 1.5 * d, 'Bảng 43');
  put('Hàng bu lông nằm gọn trong bề rộng bản đế: (n − 1)·s + 2a', (s.nt - 1) * (s.sb || 0) + 2 * s.ab, '≤', s.B, 'Hình học');
  put('Bản đế phủ tiết diện cột theo phương L', s.L, '≥', V.hc, 'Hình học'); put('Bản đế phủ tiết diện cột theo phương bs', s.B, '≥', V.wc, 'Hình học');
  return o;
}

// ---- tìm chân cột: đầu cột nằm trên gối tựa (đầu thấp hơn), không giải phóng mô men đầu thanh thì xét theo khoá xoay của gối
export function findBases(model, topo, groups) {
  const gOf = new Map(), map = new Map(); for (const g of groups) for (const k of g.frames) gOf.set(k, g);
  model.frames.forEach((f, k) => {
    const g = gOf.get(k); if (f.kind !== 'column' || !g || g.why) return;
    const ji = model.joints[f.i - 1], jj = model.joints[f.j - 1], sup = q => q.fix && q.fix.slice(0, 3).some(Boolean);
    const end = sup(ji) && (!sup(jj) || ji.z <= jj.z) ? 'I' : sup(jj) ? 'J' : null; if (!end) return;
    const j = end === 'I' ? ji : jj, rel = end === 'I' ? f.relI : f.relJ, kind = (j.fix[3] || j.fix[4]) && rel !== 3 ? 'fix' : 'pin';
    const d = dimsAt(model, f, end === 'I' ? 0 : f.L), sec = model.sections[f.sec - 1], key = [kind, sec.name, Math.round(d.h)].join('|');
    if (!map.has(key)) map.set(key, { key, kind, cat: g.cat, name: sec.name, geo: { shape: d.shape, h: d.h, bf: d.bf, tf: d.tf, tw: d.tw }, ends: [], on: true, sol: null });
    map.get(key).ends.push({ k, end, n: (end === 'I' ? f.i : f.j) - 1, L: f.L, o: model.hasOffsets ? (end === 'I' ? f.oI : f.oJ) : null, label: `${f.label} (${f.storyName}), nút ${j.label || j.name}${rel ? ', có giải phóng mô men đầu thanh' : ''}` });
  });
  return [...map.values()].sort((a, b) => (a.kind === 'fix' ? 0 : 1) - (b.kind === 'fix' ? 0 : 1) || a.name.localeCompare(b.name));
}
export const baseName = j => `${BKINDS[j.kind]}: ${j.name}`;

// ---- đề xuất: bố trí theo tiết diện cột, chọn phương án nhỏ nhất đạt
export function baseSol(j, grade, gc = 1, gm = null) {
  const fix = j.kind === 'fix', g = j.geo, sh = ['I', 'BOX'].includes(g.shape) ? g.shape : 'other';
  return { anc: 'L', steel: 'S235', d: 24, nt: 2, msel: fix ? 'M3' : 'none', vsel: 'V23', csh: sh, ch: Math.round(g.h), cb: Math.round(g.bf || g.h), ctf: +(g.tf || 0).toFixed(1), ctw: +(g.tw || 0).toFixed(1), L: 0, B: 0, tp: 20, ab: 50, sb: 0, grow: 0, conc: 'B20', phib: 1, H: 0, ce: 0, load: 's', cyc: 4, l2: false, vtrans: 'fr', grade, gm, gc };
}
export function baseLayout(s, j) {
  const o = { ...s }, a = ANC[o.anc], d = o.d, [hc, wc] = geoHW(o), H0 = (o.anc === 'cone' && d < 16 ? 8 : a[1]) * d;
  o.ab = c5(Math.max(40, 2 * d));
  // bu lông ngoài mặt cột, cách mặt cột m ≈ 2db (đủ chỗ đai ốc và đường hàn); grow: nới bản đế khi bê tông không đủ chịu nén
  const c = o.ab + c5(Math.max(50, 2 * d)); o.L = c10(Math.max(hc + 2 * c, a[2] * d + 2 * o.ab)) + (o.grow || 0);
  o.B = c10(Math.max(wc + 100, 2 * o.ab + (o.nt - 1) * a[2] * d)) + (o.grow || 0); o.sb = o.nt > 1 ? Math.floor((o.B - 2 * o.ab) / (o.nt - 1)) : 0;
  const m2 = ASTEEL[o.steel][1](d) / gradeFy(S235, d); o.H = Math.ceil(Math.max(H0 * m1Of(o) * m2, a[9] && (o.l2 || o.load === 'w') ? 20 * d : 0) / 50) * 50;
  o.ce = c10(Math.max(a[3] * d, d <= 30 ? 100 : d <= 48 ? 150 : 200)); return o;
}
export function baseGroupK(s, Fs) { const B = steps(s); let K = 0, out = false; for (const F of Fs) { const r = check(B, F); K = Math.max(K, r.K); out ||= !!r.out; } return { K, ok: detailing(B).every(q => q.ok), out }; }
export function proposeBase(j, Fs, grade, gc = 1, gm = null) {
  // phương mô men: phương có mô men lớn hơn; ưu tiên: ma sát, bản đế ≤ 40 mm, ít bu lông, đường kính nhỏ, bản đế nhỏ.
  // Không phương án nào đạt cả cấu tạo: lấy phương án nhỏ nhất đạt cường độ
  const b = baseSol(j, grade, gc, gm); let last = null, str = null;
  if (j.kind === 'fix') { const m = q => Math.max(...Fs.map(F => Math.abs(F[q])), 0); b.msel = m('M2') > m('M3') ? 'M2' : 'M3'; }
  for (const vtrans of ['fr', 'key']) for (const tmax of [40, 60]) for (const grow of [0, 100, 200, 400]) for (const nt of (j.kind === 'fix' ? [2, 3, 4] : [1, 2])) for (const d of Object.keys(ADIA).map(Number).filter(d => d >= Math.max(20, ANC[b.anc][4]) && d <= ANC[b.anc][5])) for (const tp of [16, 20, 25, 30, 36, 40, 50, 60].filter(t => t <= tmax)) {
    const s = baseLayout({ ...b, d, nt, tp, vtrans, grow }, j); last = s; let q; try { q = baseGroupK(s, Fs); } catch { continue; } if (q.K <= 1 && q.ok && !q.out) return s; if (q.K <= 1 && !str) str = s;
  }
  return str || last;
}
export const runBase = (j, getF, combos, gn = 1) => runJoint(j, getF, combos, gn, { steps, check, detailing });

// ---- ô nhập
const ALL = () => true;
export const BFIELDS = [
  ['anc', 'Dạng bu lông neo', 'sel', Object.entries(ANC).map(([k, v]) => [k, v[0]]), ALL, 'Bảng L.1: chiều sâu ngàm, khoảng cách tối thiểu, χ và k. Bu lông tháo được có bản neo (cột 3 Bảng L.1) chưa có trong ứng dụng.'],
  ['l2', 'Nhà có cầu trục, nhà cao tầng hoặc công trình cao chịu gió là chính', 'sel', [[false, 'Không'], [true, 'Có']], ALL, 'L.2: không dùng bu lông lắp sau vào lỗ khoan, trừ bu lông đầu côn lắp bằng rung với H ≥ 20d. Tải gió là chính (k0 = 1,18) cũng áp dụng hạn chế này.'],
  ['steel', 'Thép bu lông neo', 'sel', Object.entries(ASTEEL).map(([k, v]) => [k, v[0]]), ALL, 'Bảng C.3: S235B theo TCVN 9986-2:2013 hoặc thép tương đương (5.2.2.3). fba = 0,8fy (6.5).'],
  ['d', 'Đường kính bu lông neo', 'sel', Object.keys(ADIA).map(d => [+d, 'M' + d]), ALL, 'Diện tích theo ren Asa: Bảng C.6; từ M56 theo ISO 898-1.'],
  ['nt', 'Số bu lông ở một phía chân đế', 'sel', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], ALL, 'Hai phía bố trí giống nhau; tổng số bu lông là 2n. n là số bu lông chịu kéo trong (L.5) và số bu lông phía chịu nén trong (L.9).'],
  ['msel', 'Mô men lấy từ ETABS', 'sel', [['M3', 'M3 – uốn quanh trục 3 của cột'], ['M2', 'M2 – uốn quanh trục 2 của cột'], ['none', 'Không xét – chân khớp']], ALL, 'Chân ngàm: phương có mô men lớn. Mô men đáng kể ở phương còn lại, hoặc chân khớp mà ETABS có mô men: kết luận "ngoài phạm vi sơ đồ".'],
  ['vsel', 'Lực trượt lấy từ ETABS', 'sel', [['V23', '√(V2² + V3²)'], ['V2', 'V2'], ['V3', 'V3']], ALL, 'Hợp lực hai phương (khuyến nghị). Chọn một phương mà phương kia đáng kể: ngoài phạm vi sơ đồ.'],
  ['vtrans', 'Truyền lực trượt', 'sel', [['fr', 'Ma sát dưới bản đế (L.9)'], ['key', 'Chốt chống cắt – tính riêng']], ALL, 'L.4.10: ma sát do lực dọc và lực siết bu lông, μ = 0,25; chỉ có khi bản đế còn vùng nén. Chốt chống cắt chưa được kiểm tra: nhóm ghi "chưa kết luận".'],
  ['L', 'Chiều dài bản đế theo phương mô men L (mm)', 'num', null, ALL, ''],
  ['B', 'Chiều rộng bản đế bs (mm)', 'num', null, ALL, 'L.4.7.'],
  ['tp', 'Chiều dày bản đế tp (mm)', 'num', null, ALL, '8.6.2: t = √(6Mmax/(fyd·γc)), Mmax lớn nhất của các phần công xôn (101), ô bản kê bốn cạnh (102), ba cạnh (103); hệ số α theo Bảng E.2.'],
  ['ab', 'Từ trục bu lông đến mép bản đế a (mm)', 'num', null, ALL, 'Không nhỏ hơn 1,5d.'],
  ['sb', 'Khoảng cách các bu lông trong một hàng (mm)', 'num', null, s => s.nt > 1, 'Bảng L.1: không nhỏ hơn 6d (chữ L), 8d (bản neo), 5d (thẳng), 8d (đầu côn). L.5.3 cho giảm 2d khi tăng chiều sâu ngàm thêm 5d.'],
  ['csh', 'Dạng tiết diện cột', 'sel', [['I', 'Chữ I, H'], ['BOX', 'Hộp'], ['other', 'Khác (chỉ xét phần công xôn)']], ALL, 'Quyết định ô bản giữa cột: chữ I kê ba cạnh (103), hộp kê bốn cạnh (102).'],
  ['ch', 'Chiều cao tiết diện cột h (mm)', 'num', null, ALL, 'Lấy từ ETABS. Uốn M2: phương mô men theo bề rộng cánh.'],
  ['cb', 'Bề rộng cánh cột bf (mm)', 'num', null, ALL, ''],
  ['ctf', 'Chiều dày cánh cột tf (mm)', 'num', null, s => s.csh !== 'other', ''],
  ['ctw', 'Chiều dày bụng cột tw (mm)', 'num', null, s => s.csh !== 'other', ''],
  ['grade', 'Thép bản đế', 'sel', GRADES.map(g => [g.name, `${g.name} (fy = ${g.fy[0][1]} MPa)`]), ALL, 'fy theo chiều dày bản; γm theo Bảng 3.'],
  ['gm', 'Hệ số độ tin cậy về vật liệu γm của thép bản đế', 'sel', [[null, 'Theo Bảng 3 của mác thép đã chọn'], [1.05, '1,05 – thép TCVN'], [1.1, '1,10 – thép nước ngoài'], [1, '1,00 – công trình tạm C1']], ALL, 'Bảng 3.'],
  ['gc', 'Hệ số điều kiện làm việc γc của cột', 'sel', [[1, '1 – thông thường'], [0.95, '0,95 – cột nhà công cộng, nhà nhiều tầng'], [0.9, '0,9 – cột nhà > 150 m tiết diện I'], [0.87, '0,87 – cột hộp nhà > 150 m'], [1.05, '1,05 – cột nhà công nghiệp một tầng có cầu trục']], ALL, 'Bảng 1 mục 2, 3; Chú thích 3: nhân với γc của bản đế (mục 9: 1,20 / 1,15 / 1,10 khi fy ≤ 390 MPa, tải tĩnh), app tự tính.'],
  ['conc', 'Cấp độ bền bê tông móng', 'sel', Object.keys(CONC).map(k => [k, `${k} (Rb = ${vn(CONC[k][0])} MPa)`]), ALL, 'TCVN 5574:2018. Dùng cho vùng nén (L.4.7) và chiều sâu ngàm (L.10).'],
  ['phib', 'Hệ số nén cục bộ φb', 'num', null, ALL, 'TCVN 5574:2018: φb = 0,8√(Ab,max/Ab,loc), 1 ≤ φb ≤ 2,5. Lấy 1 là thiên về an toàn.'],
  ['H', 'Chiều sâu ngàm bu lông H (mm)', 'num', null, ALL, 'Bảng L.1 với bê tông B12,5 và thép S235C; cấp khác: H0 = H·m1·m2 (L.10); bu lông lắp sau d ≥ 24: m1 = 1 (L.5.1).'],
  ['ce', 'Từ trục bu lông đến mép móng (mm)', 'num', null, ALL, 'Bảng L.1; không nhỏ hơn 100 mm (d ≤ 30), 150 mm (d ≤ 48), 200 mm (d > 48) theo L.5.3.'],
  ['load', 'Tính chất tải trọng', 'sel', Object.entries(K0).map(([k, v]) => [k, `${v[1]} (k0 = ${vn(v[0])})`]), ALL, 'L.4.2, L.4.4: kết cấu xây dựng lấy như tải tĩnh nếu hồ sơ không chỉ dẫn khác. Tải động: kiểm tra mỏi (L.2).'],
  ['cyc', 'Số chu kỳ tải trọng (tải động)', 'sel', CYC.map((q, i) => [i, `${q[0]} (α = ${vn(q[1])})`]), s => s.load === 'd', 'Bảng L.3. Chưa biết: lấy ≥ 5×10⁶ (α = 1), thiên về an toàn.'],
];
export function baseBasis() {
  return [
    'Tiêu chuẩn: TCVN 5575:2024 – 6.5 (fba = 0,8fy), 8.6 (bản đế), 15.10, Phụ lục L (bu lông neo), Bảng 1, Bảng C.3, Bảng E.2; bê tông móng theo TCVN 5574:2018.',
    'Nội lực P, V2, V3, M2, M3 lấy nguyên tại chân cột (đầu cột nằm trên gối tựa) trong bảng kết quả ETABS, với mọi tổ hợp "Chịu lực" và nhân hệ số tầm quan trọng γn; ứng dụng không giải lại mô hình. Gối đàn hồi (lò xo) không được coi là chân cột. Chân cột trên gối có khoá xoay mà đầu thanh không giải phóng cả M2 và M3 được coi là ngàm.',
    'Lực kéo trong bu lông: chọn sơ đồ theo MA = M + Nc·y1 (mô men của ngoại lực lấy với trục bu lông chịu kéo). MA > 0: có vùng bê tông chịu nén ở mép đối diện, x từ cân bằng Rb,loc·bs·x·(h0 − x/2) = MA, P = (Rb·bs·x − N)/n theo (L.5), áp dụng cả khi lực dọc bằng 0 hoặc kéo; MA ≤ 0: bản đế tách khỏi móng, P theo (L.3) với trục quay qua trọng tâm chân đế. Hai sơ đồ liên tục tại MA = 0.',
    'Bê tông: khi bu lông không chịu kéo, ứng suất q = Nc/[bs(L − 2e0)] ≤ Rb,loc; khi bu lông chịu kéo, bê tông vùng nén đạt Rb,loc và kiểm tra x ≤ ξR·h0 với ξR = 0,8/(1 + fba/(Es·0,0035)) như cấu kiện chịu nén lệch tâm (TCVN 5574:2018). Tại ranh giới hai sơ đồ, q đạt Rb,loc nên tỉ số chuyển từ q/Rb,loc = 1 sang x/(ξR·h0).',
    'Bền bu lông: (L.1) Asa ≥ k0·P/fba. Tải động: mỏi theo (L.2) với χ (Bảng L.1), ζ (Bảng L.2), α (Bảng L.3). Lực trượt: (L.9) V ≤ μ(n·Asa·fba/4 + N), μ = 0,25, n là số bu lông phía chịu nén, N là lực dọc của cùng tổ hợp; chỉ áp dụng khi còn vùng nén (MA > 0). Lực siết yêu cầu F0 = F + F1/k (L.7), F theo L.4.1, F1 theo (L.6).',
    'Bản đế theo 8.6.2: tp ≥ √(6Mmax/(fyd·γc)); các phần bản được mô hình hoá: hai dải công xôn ngoài mặt cột theo phương L (toàn bề rộng bs, kể cả góc) và theo phương bs (cạnh cột), một ô giữa cột. Không có dầm đế, sườn: không có ô kê bốn cạnh hay hai cạnh hợp góc nào khác. Ô bản chịu tải một phần vẫn lấy q trên toàn ô (thiên về an toàn); ô hộp lấy Ma (α1 ≥ α2 trong Bảng E.2); Mmax lớn nhất của phần công xôn theo hai phương (101), ô bản giữa cột (chữ I kê ba cạnh (103), hộp kê bốn cạnh (102), α theo Bảng E.2, nội suy tuyến tính; a1/d1 < 0,5 tính như công xôn dài a1), với phản lực q như trên. Bổ sung: uốn do lực kéo bu lông, n·P·m/min(bs; 2n·m). γc = γc(cột)·γc(mục 9) theo Chú thích 3 Bảng 1.',
    'Cấu tạo: chiều sâu ngàm, khoảng cách giữa các bu lông và đến mép móng theo Bảng L.1, (L.10), L.5.1, L.5.3; hạn chế bu lông lắp sau theo L.2; hình học bản đế.',
    'Kết luận "Đạt" chỉ khi mọi K ≤ 1, đạt cấu tạo, đủ nội lực và không có nội lực ngoài sơ đồ. Chưa gồm: uốn hai phương đồng thời, chân cột rỗng có chân đế riêng (L.4, L.8), bu lông tháo được có bản neo, chốt chống cắt, đường hàn và sườn chân cột, kiểm tra móng và giật đứt bê tông. Các trường hợp này được ghi "chưa kết luận" hoặc phải kiểm tra riêng.',
  ];
}

// ---- cấu hình dùng chung cho giao diện và báo cáo (conn-ui.js, report-bolt.js)
export const KIT = {
  key: 'bases', p: 'a', code: 'CC', find: findBases, propose: proposeBase, run: runBase, check, text: baseText, name: baseName, kind: j => BKINDS[j.kind], FIELDS: BFIELDS, basis: baseBasis,
  relay: j => baseLayout(j.sol, j), status: statusOf, layBtn: 'Đặt lại kích thước theo đường kính và dạng bu lông', zero: ['sb', 'ctf', 'ctw'],
  fix(s, k) { if (k === 'load' && s.load === 'w') s.l2 = true; },
  det: 'Cấu tạo (Bảng L.1, L.2, L.5)', doc: 'CHÂN CỘT – BU LÔNG NEO', short: 'Chân cột – bu lông neo', file: 'Chan cot - bu long neo', kindHead: 'Loại chân cột', unit: 'nhóm chân cột',
  none: 'Không tìm thấy chân cột thép nằm trên gối tựa.', head: j => `Bu lông neo ${ANC[j.sol.anc][0].toLowerCase()}. Giải pháp: ${baseText(j.sol)}.`,
};
