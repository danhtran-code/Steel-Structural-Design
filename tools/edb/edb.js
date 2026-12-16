// Đọc trực tiếp file mô hình ETABS (.EDB).
//
// File .EDB = phần đầu 48 byte + ảnh xem trước PNG + luồng gzip chứa các đối tượng .NET
// tuần tự hoá. Định dạng không được CSI công bố; các vị trí dưới đây được giải mã và
// đối chiếu trên file ETABS 18.1.1. Mọi bản ghi đều được kiểm tra hợp lệ khi đọc, sai là báo lỗi
// chứ không đoán.  Đơn vị nội bộ của ETABS trong file: kN, mm.

const PNG_END = [0x49, 0x45, 0x4e, 0x44]; // "IEND"

export class EdbError extends Error {}

async function gunzip(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

export async function readEdb(buffer) {
  const raw = new Uint8Array(buffer);
  const head = new TextDecoder('latin1').decode(raw.subarray(0, 48));
  if (!head.startsWith('ETABS')) throw new EdbError('Đây không phải file .EDB của ETABS.');
  const version = head.slice(32, 48).trim() || head.slice(16, 32).trim();
  let p = find(raw, PNG_END, 0);
  p = p < 0 ? find(raw, [0x1f, 0x8b, 0x08], 48) : p + 8;
  if (p < 0 || raw[p] !== 0x1f || raw[p + 1] !== 0x8b)
    throw new EdbError(`Không tìm thấy dữ liệu mô hình trong file (ETABS ${version}).`);
  let data;
  try { data = await gunzip(raw.subarray(p)); }
  catch { throw new EdbError('File .EDB bị hỏng: không giải nén được dữ liệu mô hình.'); }
  return parseModel(data, version);
}

function find(a, pat, from, to = a.length) {
  const f = pat[0], n = pat.length;
  for (let i = a.indexOf(f, from); i >= 0 && i + n <= to; i = a.indexOf(f, i + 1)) {
    let k = 1;
    while (k < n && a[i + k] === pat[k]) k++;
    if (k === n) return i;
  }
  return -1;
}

class Rd {
  constructor(d) { this.d = d; this.v = new DataView(d.buffer, d.byteOffset, d.byteLength); }
  i32(o) { return this.v.getInt32(o, true); }
  f64(o) { return this.v.getFloat64(o, true); }
  // chuỗi .NET: độ dài 7-bit rồi UTF-8. Trả về [chuỗi, vị trí kế tiếp]
  str(o) {
    let n = 0, s = 0, b;
    do { b = this.d[o++]; n |= (b & 127) << s; s += 7; } while (b & 128);
    return [new TextDecoder().decode(this.d.subarray(o, o + n)), o + n];
  }
  // vị trí ngay sau "tên lớp + số hiệu phiên bản" của mọi đối tượng thuộc lớp `t`
  objs(t) {
    const pat = [1, t.length, ...new TextEncoder().encode(t)], out = [];
    for (let i = find(this.d, pat, 0); i >= 0; i = find(this.d, pat, i + pat.length))
      out.push({ at: i, o: i + pat.length + 4, ver: this.i32(i + pat.length) });
    return out;
  }
  guid(o) {
    const [g, n] = this.str(o);
    if (!/^[0-9a-f-]{36}$/i.test(g)) throw new EdbError('Cấu trúc file EDB khác với phiên bản được hỗ trợ (GUID).');
    return n;
  }
}

const SHAPE = { 1: 'I', 2: 'C', 3: 'T', 4: 'L', 5: '2L', 6: 'BOX', 7: 'PIPE', 14: 'NP' };
const PAT_TYPE = { 1: 'Tĩnh tải', 2: 'Tĩnh tải thêm', 3: 'Hoạt tải', 4: 'Hoạt tải giảm', 5: 'Động đất', 6: 'Gió', 7: 'Tuyết', 8: 'Khác' };

function parseModel(d, version) {
  const r = new Rd(d), warnings = [];
  const need = (c, m) => { if (!c) throw new EdbError(`Không đọc được ${m} – cấu trúc file EDB (ETABS ${version}) khác với phiên bản được hỗ trợ (18.1.1).`); };
  const fin = (...a) => a.every(x => Number.isFinite(x) && Math.abs(x) < 1e12);
  if (!version.startsWith('18.1')) warnings.push(`File tạo bằng ETABS ${version}; bộ đọc mới được kiểm chứng với ETABS 18.1.1. Hãy đối chiếu kỹ số liệu đọc được.`);

  // ---- tầng
  const stories = r.objs('Story').map(({ o }) => {
    o = r.guid(o); const [name, n] = r.str(o);
    return { name, height: r.f64(n + 4), elev: r.f64(n + 12) };
  });
  // ---- vật liệu
  const steelProps = r.objs('MaterialPropertySteel');
  const materials = r.objs('MaterialProperty').map(({ at, o }, i, all) => {
    const [name] = r.str(o + 1);
    const t = find(d, [...new TextEncoder().encode('MaterialTemperature')], at);
    const e = find(d, [1, 3, 0, 0, 0], t), end = all[i + 1]?.at ?? d.length;
    const s = steelProps.find(x => x.at > at && x.at < end);
    const g = find(d, [1, 3, 0, 0, 0], e + 29), nu = r.f64(g + 34);
    const m = { name, w: r.f64(t - 19), E: r.f64(e + 5), G: r.f64(g + 5), nu,
      fy: s ? r.f64(s.o) * 1000 : 0, fu: s ? r.f64(s.o + 8) * 1000 : 0 };
    return m;
  });
  need(materials.length && materials.every(m => fin(m.w, m.E, m.G)), 'vật liệu');
  // ---- tiết diện
  const layers = r.objs('S_RebarLayerNew').map(x => x.at), fs = r.objs('FrameSection');
  const fvAll = r.objs('FrameVariableSection');
  const sections = fs.map(({ at, o }, i) => {
    const end = fs[i + 1]?.at ?? fvAll[0]?.at ?? d.length;
    let [name, n] = r.str(o); n = r.guid(n + 2 - 0);
    const mat = r.i32(n + 2);
    const last = layers.filter(x => x > at && x < end).pop();
    need(last, `tiết diện ${name}`);
    const b = last + 21 - 2 + 0;
    return rdSection(r, name, mat, b - 1, need, fin);
  });
  for (const { o } of fvAll) {
    const n = r.guid(o), s = sections[r.i32(n) - 1];
    need(s && s.shape === 'NP', 'tiết diện thay đổi');
    s.segs.push({ i: r.i32(n + 4), j: r.i32(n + 8), len: r.f64(n + 12), lt: r.i32(n + 20), ei33: r.i32(n + 24), ei22: r.i32(n + 28) });
  }
  for (const s of sections) if (s.shape === 'NP') {
    need(s.segs.length, `các đoạn của tiết diện ${s.name}`);
    if (s.segs.some(g => g.lt !== 1)) warnings.push(`Tiết diện ${s.name}: có đoạn khai báo chiều dài tuyệt đối, ứng dụng đang coi tất cả là tỉ lệ.`);
  }
  // ---- nút
  const rest = r.objs('JointRestraint'), jo = r.objs('Joint');
  const joints = jo.map(({ at, o }, i) => {
    const [label, n] = r.str(o), end = jo[i + 1]?.at ?? d.length;
    const k = rest.find(x => x.at > at && x.at < end && x.at < at + 1200);
    const j = { id: i + 1, label, story: r.i32(n + 4), x: r.f64(n + 24), y: r.f64(n + 32), z: r.f64(n + 40), fix: null };
    need(fin(j.x, j.y, j.z), 'toạ độ nút');
    if (k) j.fix = Array.from(d.subarray(k.o + 10, k.o + 16), Number);
    return j;
  });
  need(joints.length, 'nút');
  for (const j of joints) if (j.fix) need(j.fix.every(v => v === 0 || v === 1), 'liên kết gối tựa');
  // ---- thanh
  const bays = r.objs('LineBay').map(({ o }) => r.str(r.guid(o))[0]);
  const fr = r.objs('Frame'), dl = r.objs('FrameDistributedLoad');
  const kinds = { 1: 'column', 2: 'beam', 3: 'brace' };
  const frames = fr.map(({ o }) => {
    let n = r.guid(o), name; [name, n] = r.str(n);
    const P = [61, 82, 103].map(k => r.f64(n + k)), Q = [69, 90, 111].map(k => r.f64(n + k));
    const R = Array.from({ length: 9 }, (_, k) => r.f64(n + 355 + 8 * k));
    const f = {
      name, bay: r.i32(n), story: r.i32(n + 4), i: r.i32(n + 17), j: r.i32(n + 21), kind: kinds[r.i32(n + 291)] || 'beam',
      L: r.f64(n + 427), sec: r.i32(n + 435), np0: r.f64(n + 443), npL: r.f64(n + 451),
      relI: r.i32(n + 541), relJ: r.i32(n + 545),
      ax: [0, 1, 2].map(c => [R[c], R[3 + c], R[6 + c]]), P, Q, loads: [],
    };
    need(joints[f.i - 1] && joints[f.j - 1] && sections[f.sec - 1] && fin(f.L, ...R), `thanh ${name}`);
    // kiểm tra chéo: toạ độ đầu thanh, chiều dài và trục 1 phải khớp với nút
    const a = joints[f.i - 1], b = joints[f.j - 1], dx = [b.x - a.x, b.y - a.y, b.z - a.z], L = Math.hypot(...dx);
    need(Math.abs(L - f.L) < 1 && dx.every((v, k) => Math.abs(v / L - f.ax[0][k]) < 1e-3), `hình học thanh ${name}`);
    return f;
  });
  need(frames.length, 'thanh');
  // nhãn thanh: danh sách LineBay xếp lần lượt cột, dầm, giằng
  const cnt = { column: 0, beam: 0, brace: 0 };
  for (const f of frames) cnt[f.kind] = Math.max(cnt[f.kind], f.bay);
  const firstB = bays.findIndex(b => /^B/.test(b)), firstD = bays.findIndex(b => /^D/.test(b));
  const base = { column: 0, beam: firstB < 0 ? cnt.column : firstB, brace: firstD < 0 ? bays.length : firstD };
  for (const f of frames) { f.label = bays[base[f.kind] + f.bay - 1] || f.name; f.storyName = stories[f.story - 1]?.name || ''; }
  // ---- tải phân bố trên thanh
  let fi = 0;
  for (const { at, o } of dl) {
    while (fi + 1 < fr.length && fr[fi + 1].at < at) fi++;
    const l = { pat: r.i32(o + 9), type: r.i32(o + 17), dir: r.i32(o + 21), a: r.f64(o + 26), b: r.f64(o + 34), p: r.f64(o + 42), q: r.f64(o + 50) };
    const rel = d[o + 25];
    need(fin(l.a, l.b, l.p, l.q) && l.dir >= 1 && l.dir <= 11, 'tải phân bố');
    const L = frames[fi].L;
    if (rel === 1 && l.b <= 1.0000001) { l.a *= L; l.b *= L; }
    if (l.type !== 1) warnings.push(`Thanh ${frames[fi].name}: tải phân bố dạng mô men chưa được hỗ trợ, đã bỏ qua.`);
    else frames[fi].loads.push(l);
  }
  // ---- trường hợp tải, tổ hợp
  const patterns = r.objs('LoadPattern').map(({ o }) => {
    const [name, n] = r.str(o), g = r.guid(n), i = find(d, [0xfc, 0xa9, 0xf1, 0xd2, 0x4d, 0x62, 0x60, 0x3f], g);
    const t = r.i32(g + 1);
    return { name, type: PAT_TYPE[t] || 'Khác', selfWt: i > 0 && i < g + 120 ? r.f64(i + 17) : 0 };
  });
  need(patterns.length && patterns.every(p => fin(p.selfWt) && Math.abs(p.selfWt) < 100), 'trường hợp tải');
  const cases = r.objs('LoadCase').map(({ at, o }, i, all) => {
    const [name] = r.str(o), end = all[i + 1]?.at ?? d.length, e = new TextEncoder().encode('LoadAssignment');
    const parts = [];
    for (let k = find(d, e, at, end); k >= 0; k = find(d, e, k + 5, end))
      parts.push({ pat: r.i32(k + 14 + 12), sf: r.f64(k + 14 + 27) });
    return { name, parts };
  });
  for (const c of cases) need(c.parts.every(p => patterns[p.pat - 1] && fin(p.sf)), `trường hợp phân tích ${c.name}`);
  const co = r.objs('Combo'), cl = r.objs('ComboLoad');
  const combos = co.map(({ at, o }, i) => {
    let [name, n] = r.str(o); n = r.guid(n); n = r.str(n + 1)[1];
    return { name, type: r.i32(n), at, end: co[i + 1]?.at ?? d.length, items: [] };
  });
  for (const { at, o } of cl) {
    const c = combos.find(c => at > c.at && at < c.end), kase = r.i32(o + 4), combo = r.i32(o + 8);
    c?.items.push({ kase, combo, sf: r.f64(o + 32) });
  }
  for (const c of combos) { delete c.at; delete c.end; need(c.items.every(x => fin(x.sf)), `tổ hợp ${c.name}`); }

  // tiết diện thay đổi: vật liệu là của các tiết diện thành phần, không phải trường vật liệu của chính nó
  for (const s of sections) if (s.shape === 'NP' && s.segs.length) {
    const ms = [...new Set(s.segs.flatMap(g => [sections[g.i - 1].mat, sections[g.j - 1].mat]))]; s.mat = ms.reduce((a, b) => (materials[b - 1]?.fy ?? 1e9) < (materials[a - 1]?.fy ?? 1e9) ? b : a);
    if (ms.length > 1) warnings.push(`Tiết diện thay đổi ${s.name} ghép từ nhiều vật liệu; kiểm tra theo vật liệu có fy nhỏ nhất (${materials[s.mat - 1].name}).`);
  }
  for (const s of sections) if (s.shape === 'I' && frames.some(f => f.sec === sections.indexOf(s) + 1) && s.bfb > 0 && (Math.abs(s.bfb - s.bf) > 0.5 || Math.abs(s.tfb - s.tf) > 0.5)) warnings.push(`Tiết diện ${s.name} có hai cánh khác nhau; ứng dụng kiểm tra như tiết diện đối xứng theo cánh trên nên kết quả không dùng được.`);

  // ---- các loại đối tượng chưa hỗ trợ: phải báo, không được lờ đi
  const unsup = { FramePointLoad: 'tải tập trung trên thanh', FrameConcentratedLoad: 'tải tập trung trên thanh', JointLoad: 'tải tập trung tại nút', JointForce: 'tải tập trung tại nút',
    FrameTemperatureLoad: 'tải nhiệt độ', FrameTempLoad: 'tải nhiệt độ', Area: 'phần tử tấm (sàn, vách)', Link: 'phần tử liên kết Link', JointSpring: 'gối đàn hồi', JointDisplacementLoad: 'chuyển vị cưỡng bức' };
  for (const [t, m] of Object.entries(unsup)) {
    const n = r.objs(t).length;
    if (n) warnings.push(`Mô hình có ${n} đối tượng "${t}" (${m}) mà ứng dụng chưa giải được – hãy nạp bảng nội lực xuất từ ETABS.`);
  }
  const text = new TextDecoder('latin1').decode(d.subarray(0, Math.min(d.length, 3e7)));
  const known = new Set(['FrameDistributedLoad', 'LoadPattern', 'LoadCase', 'LoadAssignment', 'ComboLoad', ...Object.keys(unsup)]);
  const other = new Set([...text.matchAll(/\x01[\x05-\x30]((?:Frame|Joint|Area|Point)[A-Za-z]*(?:Load|Force|Spring)[A-Za-z]*)/g)].map(m => m[1]).filter(t => !known.has(t)));
  for (const t of other) warnings.push(`Có đối tượng tải "${t}" chưa được hỗ trợ – nội lực tự giải có thể thiếu.`);
  if (frames.some(f => f.relI & ~3 || f.relJ & ~3)) warnings.push('Có thanh giải phóng liên kết dạng đặc biệt; ứng dụng chỉ xử lý khớp M2, M3.');
  return { version, stories, materials, sections, joints, frames, patterns, cases, combos, warnings };
}

function rdSection(r, name, mat, b, need, fin) {
  // b: gốc của khối thông số hình học
  const shape = SHAPE[r.i32(b + 55)] || 'OTHER';
  if (shape === 'NP') return { name, shape, mat, segs: [] };
  const g = k => r.f64(b + 65 + 8 * k), q = k => r.f64(b + 241 + 8 * k);
  const s = { name, shape, mat, h: g(0), bf: g(1), tf: g(2), tw: g(3), bfb: g(6), tfb: g(7),
    A: q(0), J: q(2), I33: q(3), I22: q(4), As2: q(6), As3: q(7) };
  need(fin(s.h, s.bf, s.tf, s.tw, s.A, s.I33, s.I22) && s.A > 0 && s.I33 > 0, `tiết diện ${name}`);
  return s;
}
