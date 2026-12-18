// Liên kết bu lông theo TCVN 5575:2024: 6.4, 14.2, 14.3, 15.9.6. Không phụ thuộc DOM để kiểm thử được.
// Nội lực lấy nguyên tại đầu thanh trong bảng ETABS. Giải pháp (bu lông, bố trí, bản thép) do người dùng nhập; ứng dụng đề xuất sẵn.
// Mỗi bước tính là một dòng {k, d, s, t, f, v, u, r, h}; f là công thức Excel với {khoá}, được dùng cho cả trình duyệt và tệp Excel.
import { GRADES, gradeFy } from './tcvn.js';
import { dimsAt, sectionFromDims } from './section.js';

// Bảng C.4 và Bảng 5: fub, fvb, ftb (MPa) theo bảng; hệ số fvb/fub, ftb/fub
export const BCLS = { '5.6': [500, 210, 225, 0.42, 0.45], '5.8': [500, 210, 210, 0.41, 0.41], '8.8': [830, 332, 448, 0.40, 0.54], '10.9': [1040, 416, 728, 0.40, 0.70], '12.9': [1220, 427, 854, 0.35, 0.70] };
// Bảng C.6: Ab, Abn (mm²). Bỏ 18, 22, 27: chỉ dùng cho cột đường dây tải điện (Chú thích 2)
export const BDIA = { 16: [201, 157], 20: [314, 245], 24: [452, 353], 30: [706, 561], 36: [1017, 816], 42: [1385, 1120], 48: [1809, 1472] };
// Bảng 45: phương pháp làm sạch, μ, γh (động và δ = 3÷6, tĩnh và δ = 5÷6), γh (động và δ = 1, tĩnh và δ = 1÷4)
export const SURF = [['Phun cát thạch anh hoặc bột kim loại', 0.58, 1.35, 1.12], ['Bằng ngọn lửa hơi đốt', 0.42, 1.35, 1.12], ['Bằng bàn chải sắt', 0.35, 1.35, 1.17], ['Không gia công bề mặt', 0.25, 1.7, 1.3]];
export const TYPES = { shear: 'Chịu cắt (bu lông thường)', slip: 'Ma sát (bu lông cường độ cao)', ep: 'Mặt bích, lực cắt qua thân bu lông', epf: 'Mặt bích, lực cắt truyền bằng ma sát' };
export const KINDS = { brace: 'Thanh giằng – bản mã', bc: 'Dầm, xà – cột (ngàm)', bcp: 'Dầm – gối đỡ (khớp)', bb: 'Nối dầm, xà', cc: 'Nối cột' };
export const K14 = ['Không', 'Có bản đệm hoặc bản ghép một bên (+10 %)', 'Cánh thép góc, chữ C nối qua miếng thép ngắn (+50 %)'];
const VSEL = { V2: 'V2', V3: 'V3', V23: '√(V2² + V3²)' }, MSEL = { M3: 'M3', M2: 'M2', none: 'Không xét' };
export const isEP = t => t === 'ep' || t === 'epf';
export const isFr = t => t === 'slip' || t === 'epf';

// ---- công thức Excel → hàm JS (tập con: + − * / ^, so sánh, IF, MIN, MAX, SQRT, ABS, AND, OR)
const FN = new Map(), LIB = [(c, a, b) => c ? a : b, Math.min, Math.max, Math.sqrt, Math.abs, (...a) => a.every(Boolean), (...a) => a.some(Boolean)];
export function evalF(f, V) {
  let fn = FN.get(f);
  if (!fn) {
    const js = f.replace(/\{(\w+)\}/g, 'V.$1').replace(/<>/g, '!=').replace(/([^<>!=])=(?!=)/g, '$1==').replace(/\^/g, '**').replace(/\b(IF|MIN|MAX|SQRT|ABS|AND|OR)\(/g, '_$1(');
    fn = new Function('V', '_IF', '_MIN', '_MAX', '_SQRT', '_ABS', '_AND', '_OR', `return (${js});`); FN.set(f, fn);
  }
  const v = fn(V, ...LIB); if (typeof v === 'number' && Number.isNaN(v)) throw new Error(`Công thức không tính được: ${f}`); return v;
}

const vn = v => String(+(+v).toFixed(3)).replace('.', ','), c5 = v => Math.ceil(v / 5 - 1e-9) * 5;
export const plateGrade = s => GRADES.find(q => q.name === s.grade) || GRADES.find(q => q.name === 'SS400');
export function solText(s) {
  const b = `M${s.d} cấp ${s.cls}`;
  return isEP(s.type) ? `Mặt bích ${s.ys.length} hàng × ${s.m}${s.sym ? ' (hai phía)' : ''}, ${b}${s.type === 'epf' ? ', ma sát' : ''}` : `${s.type === 'slip' ? 'Ma sát' : 'Chịu cắt'} ${s.nc} × ${s.nr}, ${b}${s.nv > 1 ? ', 2 mặt cắt' : ''}`;
}

// ---- các bước tính không phụ thuộc nội lực
export function steps(s) {
  const ep = isEP(s.type), fr = isFr(s.type), [fub, fvbT, ftbT, kv, kt] = BCLS[s.cls], [Ab, Abn] = BDIA[s.d], gr = plateGrade(s), tmax = Math.max(s.st, s.tout, s.tp || 0);
  const L = [], V = {}; let h = '';
  const add = (k, d, sym, u, r, o) => { const v = o.f ? evalF(o.f, V) : o.v; V[k] = v; L.push({ k, d, s: sym, u, r, t: o.t || '', f: o.f || null, v, h }); return v; };
  h = 'Bu lông và bản thép';
  add('db', 'Đường kính bu lông', 'db', 'mm', 'Bảng C.6', { v: s.d, t: `M${s.d}, cấp độ bền ${s.cls}, cấp chính xác ${s.acc}` });
  add('dl', 'Chênh lệch đường kính lỗ và bu lông', 'δ', 'mm', 'Chú thích 1 Bảng 43', { v: s.dl });
  add('d0', 'Đường kính lỗ', 'd', 'mm', 'Chú thích 1 Bảng 43', { f: '{db}+{dl}', t: 'db + δ' });
  add('Ab', 'Diện tích tiết diện nguyên của bu lông', 'Ab', 'mm²', 'Bảng C.6', { v: Ab });
  add('Abn', 'Diện tích tiết diện phần ren', 'Abn', 'mm²', 'Bảng C.6', { v: Abn });
  add('nv', ep ? 'Số mặt phẳng cắt' : fr ? 'Số mặt ma sát của một bu lông' : 'Số mặt phẳng cắt của một bu lông', fr ? 'nf' : 'nv', '', '(186), (192)', { v: ep ? 1 : s.nv });
  add('st', 'Tổng chiều dày nhỏ nhất của các cấu kiện cùng trượt về một phía', 'Σt', 'mm', '(187)', { v: s.st });
  add('tout', 'Chiều dày cấu kiện bên ngoài mỏng nhất', 't', 'mm', 'Bảng 43', { v: s.tout });
  add('fy', 'Giới hạn chảy của thép bản', 'fy', 'MPa', 'Phụ lục B', { v: fy(gr, tmax), t: `${gr.name}, t ≤ ${vn(tmax)} mm` });
  add('fu', 'Giới hạn bền của thép bản', 'fu', 'MPa', 'Phụ lục B', { v: gr.fu });
  add('gm', 'Hệ số độ tin cậy về vật liệu', 'γm', '', 'Bảng 3', { v: s.gm ?? gr.gm });
  add('gc', 'Hệ số điều kiện làm việc', 'γc', '', 'Bảng 1', { v: s.gc });
  h = 'Cường độ tính toán';
  add('fub', 'Cường độ tiêu chuẩn của thép bu lông', 'fub', 'MPa', 'Bảng C.4', { v: fub });
  add('fvbT', 'fvb theo Bảng C.4', 'fvb,C4', 'MPa', 'Bảng C.4', { v: fvbT }); add('kv', 'Hệ số fvb/fub', '', '', 'Bảng 5', { v: kv });
  add('fvb', 'Cường độ chịu cắt tính toán của bu lông', 'fvb', 'MPa', '6.4, Bảng 5', { f: 'MIN({fvbT},{kv}*{fub})', t: 'min(Bảng C.4; hệ số·fub)' });
  if (ep || fr) { add('ftbT', 'ftb theo Bảng C.4', 'ftb,C4', 'MPa', 'Bảng C.4', { v: ftbT }); add('kt', 'Hệ số ftb/fub', '', '', 'Bảng 5', { v: kt }); add('ftb', 'Cường độ chịu kéo tính toán của bu lông', 'ftb', 'MPa', '6.4, Bảng 5', { f: 'MIN({ftbT},{kt}*{fub})', t: 'min(Bảng C.4; hệ số·fub)' }); }
  add('fyd', 'Cường độ tính toán của thép bản theo giới hạn chảy', 'fyd', 'MPa', 'Bảng 2', { f: '{fy}/{gm}', t: 'fy/γm' });
  add('fud', 'Cường độ tính toán của thép bản theo giới hạn bền', 'fud', 'MPa', 'Bảng 2', { f: '{fu}/{gm}', t: 'fu/γm' });
  add('kc', 'Hệ số cường độ ép mặt', '', '', 'Bảng 5', { v: s.acc === 'A' ? 1.6 : 1.35, t: `cấp chính xác ${s.acc}` });
  add('fcb', 'Cường độ chịu ép mặt tính toán', 'fcb', 'MPa', 'Bảng 5', { f: '{kc}*{fud}', t: `${s.acc === 'A' ? '1,60' : '1,35'}·fud` });
  h = 'Bố trí bu lông';
  let sg = Infinity;
  if (ep) {
    const ys = s.ys.filter(y => y > 0); if (!ys.length) throw new Error('Chưa nhập khoảng cách hàng bu lông');
    ys.forEach((y, i) => add(`y_${i + 1}`, `Khoảng cách từ hàng ${i + 1} đến trục quay`, `y${i + 1}`, 'mm', '15.9.7', { v: y }));
    const yk = ys.map((_, i) => `{y_${i + 1}}`);
    add('m', 'Số bu lông trên một hàng', 'm', '', '', { v: s.m }); add('g', 'Khoảng cách giữa hai bu lông trên một hàng', 'g', 'mm', '', { v: s.g });
    add('nyr', 'Số hàng bu lông phía chịu kéo', 'k', '', '', { v: ys.length }); add('ns', 'Bố trí đối xứng hai phía', '', '', '', { v: s.sym ? 2 : 1, t: s.sym ? 'có: 2' : 'không: 1' });
    add('n', 'Tổng số bu lông', 'n', '', '', { f: '{m}*{nyr}*{ns}', t: 'm·k·(1 hoặc 2)' });
    add('y1', 'Khoảng cách từ hàng xa nhất đến trục quay', 'ymax', 'mm', '', { f: ys.length > 1 ? `MAX(${yk.join(',')})` : yk[0], t: 'max(yi)' });
    add('y2', 'Tổng bình phương khoảng cách các hàng đến trục quay', 'Σyi²', 'mm²', '', { f: yk.map(q => q + '^2').join('+'), t: 'Σyi²' });
    const so = [...ys].sort((a, b) => a - b); for (let i = 1; i < so.length; i++) sg = Math.min(sg, so[i] - so[i - 1]);
  } else {
    add('nc', 'Số cột bu lông dọc trục thanh (phương x)', 'nc', '', '', { v: s.nc }); add('nr', 'Số hàng bu lông vuông góc trục thanh (phương y)', 'nr', '', '', { v: s.nr });
    add('px', 'Khoảng cách giữa các cột', 'px', 'mm', '', { v: s.nc > 1 ? s.px : 0 }); add('py', 'Khoảng cách giữa các hàng', 'py', 'mm', '', { v: s.nr > 1 ? s.py : 0 });
    add('e', 'Độ lệch tâm của lực cắt so với trọng tâm nhóm', 'e', 'mm', '14.2.11', { v: s.e || 0 });
    add('n', 'Tổng số bu lông', 'n', '', '', { f: '{nc}*{nr}', t: 'nc·nr' });
    add('xm', 'Khoảng cách xa nhất theo x', 'xmax', 'mm', '', { f: '{px}*({nc}-1)/2', t: 'px(nc − 1)/2' }); add('ym', 'Khoảng cách xa nhất theo y', 'ymax', 'mm', '', { f: '{py}*({nr}-1)/2', t: 'py(nr − 1)/2' });
    add('r2', 'Tổng bình phương khoảng cách từ các bu lông đến trọng tâm', 'Σr²', 'mm²', '14.2.11', { f: '{nr}*{px}^2*{nc}*({nc}^2-1)/12+{nc}*{py}^2*{nr}*({nr}^2-1)/12', t: 'Σ(xi² + yi²), lưới đều nc × nr' });
    if (s.nc > 1) sg = Math.min(sg, s.px); if (s.nr > 1) sg = Math.min(sg, s.py);
  }
  add('a', 'Khoảng cách từ tâm lỗ đến mép, dọc phương lực', 'a', 'mm', 'Bảng 43', { v: s.a }); add('c', 'Khoảng cách từ tâm lỗ đến mép, vuông góc phương lực', 'c', 'mm', 'Bảng 43', { v: s.c });
  if (sg < Infinity) add('s', 'Khoảng cách nhỏ nhất giữa tâm lỗ theo phương lực', 's', 'mm', 'Bảng 44', { v: sg });
  h = 'Khả năng chịu lực của một bu lông';
  add('gA', 'γb khi nhiều bu lông chịu cắt và ép mặt', '', '', 'Bảng 44, điểm 1', { v: s.acc === 'A' ? 1 : 0.9, t: `cấp chính xác ${s.acc}` });
  add('gb1', 'Hệ số γb (điểm 1)', 'γb1', '', 'Bảng 44', { f: 'IF({n}>1,{gA},1)', t: 'một bu lông: 1' });
  add('gb2', 'Hệ số γb bổ sung khi ép mặt (điểm 2)', 'γb2', '', 'Bảng 44, Chú thích 2', { f: V.fy <= 540 ? `MIN(1,MAX(0.8,0.8+0.4*({a}/{d0}-1.5))${sg < Infinity ? ',MAX(0.8,0.8+0.4*({s}/{d0}-2))' : ''})` : '1', t: '0,8 khi a = 1,5d, s = 2d; 1 khi a ≥ 2d, s ≥ 2,5d; nội suy' });
  add('Nvb', 'Khả năng chịu cắt của một bu lông', 'Nvb', 'kN', '(186)', { f: '{fvb}*{Ab}*{nv}*{gb1}*{gc}/1000', t: 'fvb·Ab·nv·γb·γc' });
  add('Ncb', 'Khả năng chịu ép mặt của một bu lông', 'Ncb', 'kN', '(187)', { f: '{fcb}*{db}*{st}*MIN(1,{gb1}*{gb2})*{gc}/1000', t: 'fcb·db·Σt·γb·γc; γb = γb1·γb2 ≤ 1' });
  if (s.type === 'shear') { add('Lj', 'Chiều dài mối nối dọc phương lực', 'L', 'mm', '14.2.10', { f: '({nc}-1)*{px}', t: '(nc − 1)·px' }); add('beta', 'Hệ số giảm cho mối nối dài', 'β', '', '14.2.10', { f: 'IF({Lj}>16*{db},MAX(0.75,1-0.005*({Lj}/{db}-16)),1)', t: 'L > 16d: 1 − 0,005(L/d − 16) ≥ 0,75' }); }
  add('k14', 'Hệ số tăng số bu lông', 'k', '', '14.2.14', { v: [1, 1.1, 1.5][s.k14 || 0], t: K14[s.k14 || 0] });
  add('Nbm', 'Khả năng chịu lực cắt tính toán của một bu lông', 'Nb,min', 'kN', '14.2.10–14.2.12', { f: s.type === 'shear' ? 'MIN({Nvb},{Ncb})*{beta}/{k14}' : 'MIN({Nvb},{Ncb})/{k14}', t: s.type === 'shear' ? 'min(Nvb; Ncb)·β/k' : 'min(Nvb; Ncb)/k' });
  if (ep || fr) add('Ntb', 'Khả năng chịu kéo của một bu lông', 'Ntb', 'kN', '(188)', { f: '{ftb}*{Abn}*{gc}/1000', t: 'ftb·Abn·γc' });
  if (fr) {
    const q = SURF[s.surf], col2 = s.dyn ? s.dl <= 1 : s.dl <= 4;
    add('mu', 'Hệ số ma sát', 'μ', '', 'Bảng 45', { v: q[1], t: q[0] });
    add('gh', 'Hệ số độ tin cậy của liên kết ma sát', 'γh', '', 'Bảng 45', { v: +(q[col2 ? 3 : 2] * (s.ang ? 0.9 : 1)).toFixed(4), t: `tải ${s.dyn ? 'động' : 'tĩnh'}, δ = ${s.dl} mm${s.ang ? ', siết theo góc quay: × 0,9' : ''}` });
    add('Vbh', 'Lực trượt tính toán của một mặt ma sát', 'Vbh', 'kN', '(191)', { f: '{ftb}*{Abn}*{mu}/{gh}/1000', t: 'fbh·Abn·μ/γh, fbh = ftb' });
    add('gbf', 'Hệ số điều kiện làm việc của liên kết ma sát', 'γb', '', '14.3.4', { f: 'IF({n}<5,0.8,IF({n}<10,0.9,1))', t: 'n < 5: 0,8; n < 10: 0,9; còn lại 1' });
    add('Qbh', 'Khả năng chịu trượt của một bu lông', 'Qbh', 'kN', '(192)', { f: '{Vbh}*{nv}*{gbf}*{gc}/{k14}', t: 'Vbh·nf·γb·γc/k' });
    add('Pb', 'Lực siết của một bu lông', 'Pb', 'kN', '14.3.6', { f: '{ftb}*{Abn}/1000', t: 'fbh·Abn' });
  }
  if (!ep && s.bp > 0 && s.tp > 0) {
    h = 'Tiết diện thực của bản thép';
    add('bp', 'Chiều rộng bản thép chịu lực dọc', 'b', 'mm', '7.1.1.2', { v: s.bp }); add('tp', 'Tổng chiều dày bản thép', 'tp', 'mm', '', { v: s.tp }); add('n2', 'Số lỗ trên một tiết diện ngang', 'n2', '', '7.1.1.2', { v: s.n2 || s.nr });
    add('An', 'Diện tích tiết diện thực', 'An', 'mm²', '7.1.1.2', { f: '{tp}*({bp}-{n2}*{d0})', t: 'tp(b − n2·d)' });
    add('Aef', 'Diện tích dùng để tính bền', 'A', 'mm²', fr ? '14.3.11' : '7.1.1.1', fr && !s.dyn ? { f: 'IF({An}>=0.85*{tp}*{bp},{tp}*{bp},1.18*{An})', t: 'An ≥ 0,85A: A; ngược lại 1,18An' } : { f: '{An}', t: fr ? 'tải động: An' : 'An' });
  }
  return { L, V, s };
}
const fy = (g, t) => gradeFy(g, t);

// ---- nội lực ETABS tại đầu thanh → lực trong bu lông, kiểm tra
// F: {P, V2, V3, M2, M3} kN, kN·m (P > 0 là kéo)
export function check(B, F) {
  const { s } = B, ep = isEP(s.type), fr = isFr(s.type), V = Object.create(B.V), L = [], h = 'Nội lực và lực trong bu lông';
  const add = (k, d, sym, u, r, o, hh = h) => { const v = o.f ? evalF(o.f, V) : o.v; V[k] = v; L.push({ k, d, s: sym, u, r, t: o.t || '', f: o.f || null, v, h: hh }); return v; };
  const Vv = s.vsel === 'V3' ? Math.abs(F.V3) : s.vsel === 'V23' ? Math.hypot(F.V2, F.V3) : Math.abs(F.V2), Mv = s.msel === 'none' ? 0 : Math.abs(s.msel === 'M2' ? F.M2 : F.M3);
  add('N', 'Lực dọc (kéo dương)', 'N', 'kN', 'ETABS', { v: F.P, t: 'P' }); add('V', 'Lực cắt', 'V', 'kN', 'ETABS', { v: Vv, t: VSEL[s.vsel] }); add('M', 'Mô men', 'M', 'kN·m', 'ETABS', { v: Mv, t: MSEL[s.msel] });
  const warn = [];
  if (ep) {
    add('Nt', 'Lực kéo lớn nhất trong một bu lông', 'Nt', 'kN', '15.9.7', { f: '{M}*1000*{y1}/({m}*{y2})+MAX({N},0)/{n}', t: 'M·ymax/(m·Σyi²) + max(N; 0)/n' });
    add('Nv', 'Lực cắt trong một bu lông', 'Nv', 'kN', '14.2.10', { f: '{V}/{n}', t: 'V/n' });
  } else {
    add('Mt', 'Mô men dùng để phân phối', 'Mt', 'kN·m', '14.2.11', { f: '{M}+{V}*{e}/1000', t: 'M + V·e' });
    const one = B.V.r2 <= 0; if (one && V.Mt > 1e-3) warn.push('Nhóm chỉ có một hàng và một cột bu lông, không chịu được mô men.');
    add('Fx', 'Thành phần lực theo x ở bu lông xa nhất', 'Fx', 'kN', '14.2.10, 14.2.11', { f: one ? 'ABS({N})/{n}' : 'ABS({N})/{n}+{Mt}*1000*{ym}/{r2}', t: one ? '|N|/n' : '|N|/n + Mt·ymax/Σr²' });
    add('Fy', 'Thành phần lực theo y ở bu lông xa nhất', 'Fy', 'kN', '14.2.10, 14.2.11', { f: one ? '{V}/{n}' : '{V}/{n}+{Mt}*1000*{xm}/{r2}', t: one ? 'V/n' : 'V/n + Mt·xmax/Σr²' });
    add('Nv', 'Lực cắt trong một bu lông (hợp lực)', 'Nv', 'kN', '14.2.12', { f: 'SQRT({Fx}^2+{Fy}^2)', t: '√(Fx² + Fy²)' });
  }
  const hk = 'Kiểm tra', K = [];
  const k = (key, d, f, t, r) => { K.push(add(key, d, 'K', '', r, { f, t }, hk)); };
  if (s.type === 'shear') k('K1', 'Chịu cắt và ép mặt', '{Nv}/{Nbm}', 'Nv/Nb,min ≤ 1', '14.2.10–14.2.12');
  else if (s.type === 'slip') k('K1', 'Chịu trượt', '{Nv}/{Qbh}', 'Nv/Qbh ≤ 1', '(192), 14.3.5');
  else if (s.type === 'ep') { k('K1', 'Chịu cắt và ép mặt', '{Nv}/{Nbm}', 'Nv/Nb,min ≤ 1', '14.2.10'); k('K2', 'Chịu kéo', '{Nt}/{Ntb}', 'Nt/Ntb ≤ 1', '(188), 14.2.13'); k('K3', 'Đồng thời cắt và kéo', 'SQRT(({Nv}/{Nvb})^2+({Nt}/{Ntb})^2)', '√[(Nv/Nvb)² + (Nt/Ntb)²] ≤ 1', '(190)'); }
  else { k('K2', 'Chịu kéo', '{Nt}/{Ntb}', 'Nt/Ntb ≤ 1', '(188)'); k('K1', 'Chịu trượt khi bu lông chịu kéo', '{Nv}/({Qbh}*MAX(0.001,1-{Nt}/{Pb}))', 'Nv/[Qbh·(1 − Nt/Pb)] ≤ 1', '14.3.6'); }
  if (B.V.Aef > 0) k('K4', 'Bền tiết diện thực của bản thép chịu kéo', 'MAX({N},0)*1000/({Aef}*{fyd}*{gc})', 'max(N; 0)/(A·fyd·γc) ≤ 1', '(4)');
  return { L, K: Math.max(...K), warn };
}

// ---- cấu tạo: Bảng 43, 14.3.7
export function detailing(B) {
  const { s, V } = B, d = V.d0, o = [], kmn = (V.fy < 540 ? 2.5 : 3) * d, kmx = Math.min(8 * d, 12 * V.tout), put = (t, v, op, lim, r = 'Bảng 43') => v !== null && o.push({ t, v, lim, op, ok: op === '≥' ? v >= lim - 1e-6 : v <= lim + 1e-6, r });
  if (isEP(s.type)) { const so = s.ys.filter(y => y > 0).sort((a, b) => a - b), gaps = so.slice(1).map((y, i) => y - so[i]); if (gaps.length) { put('Khoảng cách hai hàng bu lông liền nhau, nhỏ nhất', Math.min(...gaps), '≥', kmn); put('Khoảng cách hai hàng bu lông liền nhau, lớn nhất (hàng ngoài)', Math.max(...gaps), '≤', kmx); } if (s.m > 1) { put('Khoảng cách hai bu lông trên một hàng', s.g, '≥', kmn); put('Khoảng cách hai bu lông trên một hàng, tối đa', s.g, '≤', kmx); } }
  else for (const [n, p, t] of [[s.nc, s.px, 'dọc trục thanh'], [s.nr, s.py, 'vuông góc trục thanh']]) if (n > 1) { put(`Khoảng cách giữa tâm lỗ, ${t}`, p, '≥', kmn); put(`Khoảng cách giữa tâm lỗ, ${t}, tối đa (hàng ngoài)`, p, '≤', kmx); }
  put('Khoảng cách đến mép dọc phương lực', s.a, '≥', (V.fy < 540 ? 2 : 2.5) * d);
  put(`Khoảng cách đến mép vuông góc phương lực (${s.edge === 'roll' ? 'mép cán' : 'mép cắt'})`, s.c, '≥', (s.edge === 'roll' ? 1.2 : 1.5) * d);
  put('Khoảng cách đến mép, tối đa', Math.max(s.a, s.c), '≤', Math.min(4 * d, 8 * V.tout));
  if (isFr(s.type)) put('Tổng chiều dày các bản trong liên kết ma sát', s.st, '≤', 4 * s.d, '14.3.7');
  return o;
}

// ---- nút liên kết tìm từ mô hình: mỗi đầu thanh nối với thanh khác
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function findJoints(model, topo, groups) {
  const fr = model.frames, at = new Map(), gOf = new Map();
  fr.forEach((f, k) => { for (const [x, n] of topo[k].on) { if (!at.has(n)) at.set(n, []); at.get(n).push([k, x]); } });
  for (const g of groups) for (const k of g.frames) gOf.set(k, g);
  const isEnd = ([q, x]) => x < 2 || x > fr[q].L - 2, rel = ([q, x]) => (x < 2 ? fr[q].relI : fr[q].relJ) & 2, map = new Map();
  fr.forEach((f, k) => {
    const g = gOf.get(k); if (!g || g.why) return; const on = topo[k].on;
    for (const end of ['I', 'J']) {
      const n = end === 'I' ? on[0][1] : on[on.length - 1][1], x = end === 'I' ? 0 : f.L, here = (at.get(n) || []).filter(q => q[0] !== k); if (!here.length) continue;
      let kind = null, mate = null;
      if (f.kind === 'brace') { kind = 'brace'; mate = here.find(q => fr[q[0]].kind !== 'brace')?.[0] ?? null; }
      else if (f.kind === 'column') { const c = here.find(q => fr[q[0]].kind === 'column' && isEnd(q) && topo[q[0]].ks === topo[k].ks); if (end === 'J' && c) { kind = 'cc'; mate = c[0]; } else continue; }
      else {
        const col = here.find(q => fr[q[0]].kind === 'column'), bm = here.filter(q => fr[q[0]].kind === 'beam');
        if (rel([k, x])) { kind = 'bcp'; mate = (col || bm[0])?.[0] ?? null; if (mate === null) continue; }
        else if (col) { kind = 'bc'; mate = col[0]; }
        else { const ends = bm.filter(q => isEnd(q) && !rel(q)), mid = bm.find(q => !isEnd(q)); if (ends.length) { if (ends.some(q => q[0] < k)) continue; kind = 'bb'; mate = ends[0][0]; } else if (mid) { kind = 'bc'; mate = mid[0]; } else continue; }
      }
      const d = dimsAt(model, f, x), sec = model.sections[f.sec - 1], geo = { shape: d.shape, h: d.h, bf: d.bf, tf: d.tf, tw: d.tw, A: sectionFromDims(d.shape, d)?.A || d.A };
      let mt = null, mn = '';
      if (mate !== null) { const m = fr[mate], md = dimsAt(model, m, topo[mate].on.find(q => q[1] === n)?.[0] ?? 0); mn = model.sections[m.sec - 1].name; mt = kind === 'bb' || kind === 'cc' ? null : md.shape === 'I' || md.shape === 'C' ? (Math.abs(dot(f.ax[0], m.ax[1])) > 0.7 && kind === 'bc' && m.kind === 'column' ? md.tf : md.tw) : md.shape === 'BOX' || md.shape === 'PIPE' ? md.tw : null; }
      const key = [kind, sec.name, Math.round(geo.h), kind === 'brace' || kind === 'bb' || kind === 'cc' ? '' : mn, kind === 'brace' ? '' : mt ?? ''].join('|');
      if (!map.has(key)) map.set(key, { key, kind, cat: g.cat, name: sec.name, geo, mate: mn, mt, ends: [], on: true, sol: null });
      map.get(key).ends.push({ k, end, n, label: `${f.label} (${f.storyName}), đầu ${end}` });
    }
  });
  const ord = Object.keys(KINDS);
  return [...map.values()].sort((a, b) => ord.indexOf(a.kind) - ord.indexOf(b.kind) || a.name.localeCompare(b.name) || a.geo.h - b.geo.h);
}
export const jointName = j => `${KINDS[j.kind]}: ${j.name}${j.mate && j.kind !== 'brace' && j.kind !== 'bb' && j.kind !== 'cc' ? ` → ${j.mate}` : ''}`;

// ---- đề xuất giải pháp: phương án nhỏ nhất đạt K ≤ 1 và đạt cấu tạo với mọi nội lực của nhóm
export function baseSol(j, grade, gc = 1) {
  const g = j.geo, s = { type: 'shear', cls: '5.6', d: 16, acc: 'B', dl: 2, nv: 1, vsel: 'V2', msel: 'none', e: 0, nc: 2, nr: 1, px: 60, py: 0, m: 2, g: 100, ys: [], sym: true, a: 40, c: 30, edge: 'cut', st: 8, tout: 8, grade, gm: null, gc, k14: 0, surf: 3, dyn: false, ang: false, bp: 0, tp: 0, n2: 0 };
  if (j.kind === 'brace') { const tm = g.shape === 'L' ? Math.min(g.tf, g.tw) : 0; Object.assign(s, { vsel: 'V23', st: tm || 8, tout: tm || 8, edge: g.shape === 'L' ? 'roll' : 'cut', bp: tm ? g.A / tm : 0, tp: tm, n2: 1 }); }
  else if (j.kind === 'bcp') { const t = Math.max(8, Math.ceil(g.tw)); Object.assign(s, { nc: 1, nr: 2, e: 60, st: Math.min(g.tw, t, j.mt ?? t), tout: Math.min(g.tw, t) }); }
  else Object.assign(s, { type: 'ep', cls: '8.8', d: 20, msel: 'M3', vsel: j.kind === 'cc' ? 'V23' : 'V2' });
  return s;
}
export function layout(s, j) {
  const g = j.geo, d0 = s.d + s.dl, o = { ...s };
  if (j.kind === 'brace') Object.assign(o, { px: c5(3 * d0), a: c5(2 * d0), c: c5(o.edge === 'roll' ? 1.2 * d0 : 1.5 * d0) });
  else if (j.kind === 'bcp') { o.py = c5(3 * d0); o.a = c5(2 * d0); o.c = c5(1.5 * d0); }
  else if (isEP(s.type)) {
    // hàng ngoài và hàng trong cách mặt cánh chịu kéo 1,5d; g đủ chỗ cho bụng, đường hàn và cờ lê; mép bản 2d
    const pe = c5(1.5 * d0), tp = Math.max(16, Math.ceil(s.d / 2) * 2), p = c5(3 * d0), gg = c5(Math.max(3 * d0, g.tw + 3 * d0)), wp = Math.max(g.bf, gg + 2 * c5(1.5 * d0));
    const ys = [g.h - g.tf / 2 + pe, g.h - 1.5 * g.tf - pe]; for (let i = 2; i < (s._rows || 2); i++) ys.push(ys[ys.length - 1] - p);
    Object.assign(o, { ys: ys.map(y => Math.round(y)).filter(y => y > g.h / 3), g: gg, c: Math.floor((wp - gg) / 2), a: c5(2 * d0), st: Math.min(tp, j.mt ?? tp), tout: Math.min(tp, j.mt ?? tp) });
  }
  delete o._rows; return o;
}
export function groupK(s, Fs) { const B = steps(s); let K = 0; for (const F of Fs) K = Math.max(K, check(B, F).K); return { K, ok: detailing(B).every(q => q.ok) }; }
export function propose(j, Fs, grade, gc = 1) {
  const b = baseSol(j, grade, gc), tries = [];
  if (j.kind === 'brace') for (const nc of [2, 3, 4, 5, 6]) for (const d of [16, 20, 24]) for (const cls of ['5.6', '8.8']) tries.push({ ...b, nc, d, cls });
  else if (j.kind === 'bcp') { const nmax = Math.max(2, Math.min(8, Math.floor((j.geo.h - 2 * j.geo.tf - 80) / 60) + 1)); for (const cls of ['5.6', '8.8']) for (const d of [16, 20, 24]) for (let nr = 2; nr <= nmax; nr++) tries.push({ ...b, nr, d, cls }); }
  else for (const cls of ['8.8', '10.9']) for (const d of [20, 24, 30]) for (const r of [2, 3, 4]) tries.push({ ...b, cls, d, _rows: r });
  // không phương án nào đạt cả cấu tạo: lấy phương án nhỏ nhất đạt cường độ, người dùng sửa cấu tạo
  let last = null, str = null;
  for (const t of tries) { const s = layout(t, j); if (j.kind === 'bcp' && (s.nr - 1) * s.py + 2 * s.a > j.geo.h - 2 * j.geo.tf) continue; last = s; try { const q = groupK(s, Fs); if (q.K <= 1 && q.ok) return s; if (q.K <= 1 && !str) str = s; } catch { /* phương án không hợp lệ */ } }
  return str || last || layout(b, j);
}

// ---- nội lực tại đầu thanh: mọi tổ hợp "Chịu lực", mọi bước (Max/Min…) của ETABS; nhân γn như kiểm tra cấu kiện
export function endForces(getF, k, end, combos, gn = 1) {
  const o = [];
  for (const c of combos) { if (c.use !== 'uls') continue; const sets = getF(k, c); if (!sets) continue;
    for (const q of sets) { const i = end === 'I' ? 0 : q.x.length - 1, s = q.s, b = 6 * i; o.push({ combo: c.name + (q.tag ? ` (${q.tag})` : ''), F: { P: s[b] * gn, V2: s[b + 1] * gn, V3: s[b + 2] * gn, T: s[b + 3] * gn / 1e3, M2: s[b + 4] * gn / 1e3, M3: s[b + 5] * gn / 1e3 } }); } }
  return o;
}
// kiểm tra một nhóm nút: mỗi đầu thanh lấy tổ hợp bất lợi nhất
export function runJoint(j, getF, combos, gn = 1) {
  j.res = []; j.K = null; j.err = ''; j.missing = 0;
  if (!j.sol) return j;
  let B; try { B = steps(j.sol); } catch (e) { j.err = e.message; return j; }
  j.det = detailing(B); j.detOk = j.det.every(q => q.ok); j.B = B;
  for (const e of j.ends) {
    const L = endForces(getF, e.k, e.end, combos, gn); if (!L.length) { j.missing++; continue; }
    let w = null; for (const q of L) { const r = check(B, q.F); if (!w || r.K > w.K) w = { ...q, K: r.K, warn: r.warn }; }
    j.res.push({ e, ...w });
  }
  j.res.sort((a, b) => b.K - a.K); j.K = j.res.length ? j.res[0].K : null;
  return j;
}
export function jointForces(j, getF, combos, gn = 1) { return j.ends.flatMap(e => endForces(getF, e.k, e.end, combos, gn).map(q => q.F)); }

// ---- ô nhập của giải pháp: [khoá, nhãn, kiểu, danh sách chọn, hiện khi, hướng dẫn]. Ô ít lựa chọn là danh sách chọn
const ALL = () => true, EP = s => isEP(s.type), GR = s => !isEP(s.type), FRI = s => isFr(s.type);
export const FIELDS = [
  ['type', 'Kiểu liên kết', 'sel', Object.entries(TYPES), ALL, 'Chịu cắt: bu lông thường, lực truyền bằng cắt thân bu lông và ép mặt (14.2.9–14.2.12). Ma sát: bu lông cường độ cao siết có kiểm soát (14.3). Mặt bích: bu lông chịu kéo do M và N, lực cắt qua thân bu lông (14.2.13) hoặc bằng ma sát (14.3.6); 15.9.6.'],
  ['cls', 'Cấp độ bền bu lông', 'sel', Object.keys(BCLS).map(k => [k, k]), ALL, 'Bảng C.2, C.4. Liên kết ma sát và mặt bích chịu kéo dùng 8.8, 10.9 (14.3.2, 15.9.11).'],
  ['d', 'Đường kính bu lông', 'sel', Object.keys(BDIA).map(d => [+d, 'M' + d]), ALL, 'Bảng C.6. M18, M22, M27 chỉ dùng cho cột đường dây tải điện (Chú thích 2 Bảng C.6).'],
  ['acc', 'Cấp chính xác', 'sel', [['B', 'B – thông thường'], ['A', 'A – lỗ khoan đúng đường kính']], ALL, '14.2.3: cấp A khi lỗ khoan đúng đường kính thiết kế trên cấu kiện đã tổ hợp; còn lại cấp B.'],
  ['dl', 'Lỗ lớn hơn bu lông δ (mm)', 'sel', [[0, '0 – cấp A'], [1, '1'], [2, '2'], [3, '3']], ALL, 'Chú thích 1 Bảng 43: cấp B lấy 1, 2 hoặc 3 mm. Liên kết ma sát: δ dùng để chọn γh (Bảng 45).'],
  ['nv', 'Số mặt phẳng cắt (mặt ma sát) của một bu lông', 'sel', [[1, '1 – bản mã đơn, nối chồng'], [2, '2 – hai bản ghép kẹp hai bên']], GR, '(186), (192).'],
  ['vsel', 'Lực cắt lấy từ ETABS', 'sel', Object.entries(VSEL), ALL, 'V2: lực cắt trong mặt phẳng bụng của dầm, xà. Thanh giằng, nối cột: hợp lực V2 và V3.'],
  ['msel', 'Mô men lấy từ ETABS', 'sel', Object.entries(MSEL), ALL, 'Mặt bích: mô men gây kéo bu lông (M3 khi uốn trong mặt phẳng bụng). Nhóm chịu cắt: mô men trong mặt phẳng nhóm. Thanh giằng, dầm khớp: Không xét.'],
  ['e', 'Độ lệch tâm của lực cắt e (mm)', 'num', null, GR, 'Từ điểm đặt lực cắt (mặt gối, trục liên kết) đến trọng tâm nhóm bu lông; gây thêm mô men V·e (14.2.11).'],
  ['nc', 'Số cột bu lông dọc trục thanh', 'int', null, GR, 'Phương x là trục thanh, phương của lực dọc N.'],
  ['nr', 'Số hàng bu lông vuông góc trục thanh', 'int', null, GR, 'Phương y vuông góc trục thanh, trong mặt phẳng nhóm; là phương của lực cắt V.'],
  ['px', 'Khoảng cách giữa các cột px (mm)', 'num', null, s => GR(s) && s.nc > 1, 'Bảng 43: ≥ 2,5d (fy < 540 MPa); hàng ngoài ≤ min(8d; 12t).'],
  ['py', 'Khoảng cách giữa các hàng py (mm)', 'num', null, s => GR(s) && s.nr > 1, 'Bảng 43: ≥ 2,5d; hàng ngoài ≤ min(8d; 12t).'],
  ['ys', 'Khoảng cách từ các hàng bu lông phía chịu kéo đến trục quay (mm)', 'list', null, EP, 'Trục quay lấy tại trọng tâm cánh chịu nén; lực kéo phân phối tuyến tính theo khoảng cách (15.9.7, phương pháp gần đúng). Ghi các số cách nhau bởi dấu chấm phẩy, ví dụ 560; 470; 330.'],
  ['m', 'Số bu lông trên một hàng', 'sel', [[2, '2'], [4, '4']], EP, 'Thường là 2, mỗi bên bụng một bu lông.'],
  ['g', 'Khoảng cách hai bu lông trên một hàng g (mm)', 'num', null, s => EP(s) && s.m > 1, 'Đủ chỗ cho bụng, đường hàn và cờ lê; Bảng 43.'],
  ['sym', 'Bố trí đối xứng hai phía', 'sel', [[true, 'Có – mô men đổi chiều'], [false, 'Không']], EP, 'Có: phía chịu nén bố trí giống phía chịu kéo, lực cắt chia cho tất cả bu lông. Ứng dụng dùng |M| nên chỉ đúng khi bố trí đối xứng hoặc mô men không đổi chiều.'],
  ['a', 'Từ tâm lỗ đến mép, dọc phương lực a (mm)', 'num', null, ALL, 'Bảng 43: ≥ 2d (fy < 540 MPa). Bảng 44: a giữa 1,5d và 2d làm giảm khả năng ép mặt.'],
  ['c', 'Từ tâm lỗ đến mép, vuông góc phương lực c (mm)', 'num', null, ALL, 'Bảng 43: ≥ 1,5d với mép cắt, 1,2d với mép cán; ≤ min(4d; 8t).'],
  ['edge', 'Loại mép', 'sel', [['cut', 'Mép cắt'], ['roll', 'Mép cán']], ALL, 'Bảng 43.'],
  ['st', 'Tổng chiều dày nhỏ nhất cùng trượt về một phía Σt (mm)', 'num', null, ALL, '(187). Ví dụ bụng 8 kẹp giữa hai bản ghép 8: Σt = min(8; 16) = 8. Mặt bích: min(bản mặt bích, cánh cột).'],
  ['tout', 'Chiều dày cấu kiện bên ngoài mỏng nhất t (mm)', 'num', null, ALL, 'Bảng 43: giới hạn khoảng cách tối đa.'],
  ['grade', 'Thép bản nối', 'sel', GRADES.map(g => [g.name, `${g.name} (fu = ${g.fu} MPa)`]), ALL, 'Lấy mác thấp nhất giữa bản nối và cấu kiện được nối (ép mặt dùng fu). γm theo Bảng 3 của mác đã chọn.'],
  ['gc', 'Hệ số điều kiện làm việc γc', 'sel', [[1, '1 – thông thường'], [0.95, '0,95'], [0.9, '0,9']], ALL, 'Bảng 1.'],
  ['k14', 'Tăng số bu lông theo 14.2.14', 'sel', K14.map((t, i) => [i, t]), ALL, 'Ứng dụng chia khả năng chịu lực của bu lông cho 1,1 hoặc 1,5.'],
  ['surf', 'Làm sạch bề mặt ma sát', 'sel', SURF.map((q, i) => [i, `${q[0]} (μ = ${vn(q[1])})`]), FRI, 'Bảng 45. Ghi phương pháp trên bản vẽ (14.3.8).'],
  ['dyn', 'Tải trọng', 'sel', [[false, 'Tĩnh'], [true, 'Động']], FRI, 'Dùng để chọn γh (Bảng 45) và diện tích tính bền (14.3.11).'],
  ['ang', 'Kiểm soát lực siết', 'sel', [[false, 'Theo mô men xoắn'], [true, 'Theo góc quay đai ốc (γh × 0,9)']], FRI, 'Chú thích 1 Bảng 45.'],
  ['bp', 'Bề rộng bản kiểm tra tiết diện thực b (mm)', 'num', null, GR, 'Bản mã, bản ghép hoặc cánh thép góc chịu lực dọc N; 0 là bỏ qua. Thép góc: đề xuất b = A/t để An = A − d·t (7.1.1.2).'],
  ['tp', 'Tổng chiều dày các bản đó (mm)', 'num', null, s => GR(s) && s.bp > 0, 'Ví dụ hai bản ghép 8: 16.'],
  ['n2', 'Số lỗ trên một tiết diện ngang', 'int', null, s => GR(s) && s.bp > 0, '7.1.1.2, lỗ thẳng hàng. 0: lấy bằng số hàng.'],
];
export function boltBasis() {
  return [
    'Tiêu chuẩn: TCVN 5575:2024 – Thiết kế kết cấu thép: 6.4 và Bảng 5 (cường độ tính toán của liên kết một bu lông); 14.2 (liên kết bu lông); 14.3 (liên kết bu lông cường độ cao chịu ma sát); 15.9.6 (liên kết mặt bích); Bảng 1, 3, 43, 44, 45; Phụ lục C (Bảng C.4, C.6).',
    'Nội lực P, V2, V3, M2, M3 lấy nguyên tại đầu thanh trong bảng kết quả ETABS, với mọi tổ hợp "Chịu lực" và nhân hệ số tầm quan trọng γn; ứng dụng không giải lại mô hình. Mỗi vị trí trình bày tổ hợp bất lợi nhất.',
    'Giải pháp liên kết (bu lông, bố trí, bản thép) do người thiết kế chọn; ứng dụng đề xuất phương án nhỏ nhất đạt yêu cầu để làm điểm bắt đầu. Các vị trí cùng loại nút, cùng tiết diện được gộp thành một nhóm dùng chung một giải pháp.',
    'Nhóm bu lông chịu cắt (chịu cắt, ma sát): lực dọc và lực cắt chia đều cho các bu lông (14.2.10, 14.3.4); mô men trong mặt phẳng nhóm, kể cả V·e, phân phối tỉ lệ với khoảng cách đến trọng tâm nhóm (14.2.11); bu lông xa nhất kiểm tra theo hợp lực (14.2.12). Nhóm là lưới đều nc × nr; các thành phần cộng theo trị tuyệt đối, thiên về an toàn.',
    'Mặt bích: lực kéo trong bu lông do mô men phân phối tuyến tính theo khoảng cách đến trục quay đặt tại trọng tâm cánh chịu nén, Nt = M·ymax/(m·Σyi²) + max(N; 0)/n. Đây là phương pháp gần đúng mà 15.9.7 cho phép. Mô men lấy trị tuyệt đối, nên bố trí bu lông phải đối xứng hoặc mô men không đổi chiều. Lực nén không được kể để giảm lực kéo.',
    'Cường độ bu lông: fvb, ftb lấy trị nhỏ hơn giữa Bảng C.4 và hệ số của Bảng 5 (cấp 5.8: Bảng C.4 ghi fvb = 210 MPa, công thức cho 205 MPa). fcb tính theo Bảng 5 với γm của thép bản (Bảng C.5 cho trị số ứng với γm ≈ 1,025).',
    'Không gồm: độ bền bản mặt bích chịu uốn, cánh và bụng cột trong vùng nút, sườn gia cường (15.9.8 c, 15.9.9); đường hàn (14.1); phá hoại cắt khối của bản mã; ổn định bản mã; bu lông neo và chân cột (tính riêng ở tab Chân cột – bu lông neo, theo Phụ lục L); mỏi; xoắn T. Các phần này phải kiểm tra riêng.',
  ];
}

// ---- cấu hình dùng chung cho giao diện và báo cáo (conn-ui.js, report-bolt.js)
export const KIT = {
  key: 'joints', p: 'j', code: 'LK', find: findJoints, propose, run: runJoint, check, text: solText, name: jointName, kind: j => KINDS[j.kind], FIELDS, basis: boltBasis,
  mate: j => ['brace', 'bb', 'cc'].includes(j.kind) ? '' : j.mate,
  relay: j => layout({ ...j.sol, _rows: j.sol.ys.length || 2 }, j), layBtn: 'Đặt lại khoảng cách theo đường kính', zero: ['e', 'bp', 'n2', 'px', 'py'],
  fix(s, k, j) {
    if (k === 'type' && isEP(s.type) && !s.ys.length) Object.assign(s, layout({ ...s, msel: 'M3' }, j));
    if (k === 'type' && !isEP(s.type) && s.nc * s.nr < 1) Object.assign(s, { nc: 2, nr: 1 });
    if (k === 'acc' && s.acc === 'A') s.dl = 0;
  },
  det: 'Cấu tạo (Bảng 43, 14.3.7)', doc: 'LIÊN KẾT BU LÔNG', short: 'Liên kết bu lông', file: 'Lien ket bu long', kindHead: 'Loại nút', unit: 'nhóm nút',
  none: 'Không tìm thấy nút liên kết giữa các thanh thép.', head: j => `Kiểu liên kết: ${TYPES[j.sol.type]}. Giải pháp: ${solText(j.sol)}.`,
};
