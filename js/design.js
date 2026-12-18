// Từ mô hình + nội lực → kiểm tra toàn bộ cấu kiện theo TCVN 5575:2024
import { dimsAt, sectionFromDims, breaksOf } from './section.js';
import { comboFactors } from './etabs-xml.js';
import { checkLC } from './tcvn-lc.js';
import { GRADES, gradeFy, checkPoint, CHECKS } from './tcvn.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const CATS = { column: 'Cột', rafter: 'Xà mái (kèo)', beam: 'Dầm', tie: 'Giằng / thanh chống dọc', cantilever: 'Công xôn', brace: 'Thanh giằng' };

// ---------- tổ hợp
export function defaultCombos(model, res) {
  const part = new Set(model.combos.filter(c => /Linear/i.test(c.type)).flatMap(c => c.items.map(i => i.combo)).filter(i => i >= 0));
  return model.combos.map((c, i) => {
    const f = comboFactors(model, i), has = res.has(c.name), o = { name: c.name, idx: i, f, has, use: 'off', note: '' };
    if (/Envelope/i.test(c.type)) o.note = 'Tổ hợp bao – bỏ qua vì các tổ hợp thành phần đã được kiểm tra';
    else if (part.has(i)) o.note = 'Tổ hợp thành phần, đã nằm trong tổ hợp khác';
    else if (!f && !has) o.note = 'Không phải tổ hợp tuyến tính và không có trong bảng nội lực ETABS';
    else o.use = /(^|[^A-Z])(SLS|SERV|TC|TTGH ?2|DV|VONG)/i.test(c.name) ? 'sls' : 'uls';
    return o;
  });
}
export const comboText = (model, f) => f ? [...f].map((v, i) => v ? `${v < 0 ? '−' : '+'} ${fmt(Math.abs(v))}·${model.cases[i].name}` : '').filter(Boolean).join(' ').replace(/^\+ /, '') : '';
const fmt = v => (+v.toFixed(4)).toString().replace('.', ',');

// ---------- thông tin bổ sung: ETABS không có, ứng dụng đề xuất mặc định, người dùng sửa
export const LOADS = { design: 'Tải tính toán (đã nhân hệ số độ tin cậy)', combo: 'Tải tiêu chuẩn, hệ số đã nằm trong tổ hợp', char: 'Tải tiêu chuẩn, chưa nhân hệ số ở đâu cả' };
export function defaultGammas(model, mode) {
  return model.cases.map(c => { const sw = c.selfWt > 1 && c.selfWt <= 1.3 ? c.selfWt : 0;
    if (mode === 'combo') return 1;
    if (sw) return mode === 'design' ? sw : 1;
    return /Wind/i.test(c.type) ? 2.1 : /Live/i.test(c.type) ? 1.3 : /Super/i.test(c.type) ? 1.2 : /Dead/i.test(c.type) ? 1.1 : /Seis|Quake/i.test(c.type) ? 1 : 1.2; });
}
export function defaultExtra(model, combos) {
  const mx = Math.max(0, ...combos.filter(c => c.use !== 'off' && c.f).flatMap(c => [...c.f].map(Math.abs))), mode = mx > 1.051 ? 'combo' : model.cases.some(c => c.selfWt > 1.001) ? 'design' : 'char', used = new Set(model.frames.map(f => model.sections[f.sec - 1].mat)), mats = model.materials.filter((m, i) => used.has(i + 1) && m.type === 'Steel'), gr = mats.map(m => matchGrade(m.name));
  return { grade: gr.length && gr.every(Boolean) ? 'ETABS' : 'SS400', load: mode, gam: defaultGammas(model, mode), brace: 3000, gc: 1, gcL: 0.75, noMb: false, dBeam: 250, dCol: 300, gn: 1, ok: {} };
}
// hệ số dùng cho kiểm tra chịu lực và cho kiểm tra biến dạng
export const ulsFactors = (f, x) => x.load === 'char' ? f.map((v, i) => v * x.gam[i]) : f;
export const slsFactors = (f, x, explicit) => x.load === 'design' ? f.map((v, i) => v / x.gam[i]) : x.load === 'combo' && !explicit ? f.map(v => Math.sign(v) * Math.min(1, Math.abs(v))) : f;

// ---------- liên kết, chiều dài tính toán
export function topology(model, mesh) {
  const { nodes, elOf, els } = mesh, fr = model.frames;
  const onF = fr.map((f, k) => { const o = []; elOf[k].forEach((e, i) => { if (!i) o.push([els[e].a, els[e].i]); o.push([els[e].b, els[e].j]); }); return o; });
  const at = nodes.map(() => []); onF.forEach((l, k) => l.forEach(([x, n]) => at[n].push([k, x])));
  const reach = (k, s) => { const z = onF[k].map(([, n]) => nodes[n].z); return s > 0 ? Math.max(...z) : -Math.min(...z); };
  const isEnd = (k, x) => x < 2 || x > fr[k].L - 2;
  // chuỗi thanh thẳng hàng
  const root = fr.map((_, k) => k), find = k => root[k] === k ? k : (root[k] = find(root[k]));
  at.forEach((l, n) => { const e = l.filter(([k, x]) => isEnd(k, x)); for (let a = 0; a < e.length; a++) for (let b = a + 1; b < e.length; b++) {
    const A = fr[e[a][0]], B = fr[e[b][0]]; if (A.kind !== B.kind || A.kind === 'brace') continue;
    const dir = (f, x) => f.ax[0].map(v => x < 2 ? v : -v);
    if (dot(dir(A, e[a][1]), dir(B, e[b][1])) < (A.kind === 'column' ? -0.999 : -0.7)) {
      // nối chuỗi chỉ khi liên kết cứng
      const rl = (f, x) => (x < 2 ? f.relI : f.relJ) & 2; if (!rl(A, e[a][1]) && !rl(B, e[b][1])) root[find(e[a][0])] = find(e[b][0]);
    } } });
  const chains = new Map(); fr.forEach((_, k) => { const r = find(k); if (!chains.has(r)) chains.set(r, []); chains.get(r).push(k); });
  const info = fr.map(() => null), jn = nodes.map(n => n.id ? n.id - 1 : null);
  // dầm trước, cột sau: cột cần biết dầm nối vào có phải là công xôn không
  const stub = (k, n) => { const x = onF[k].find(q => q[1] === n)[0], S = (info[k]?.segx || []).filter(([a, b]) => x >= a - 2 && x <= b + 2); return fr[k].kind === 'beam' && S.length > 0 && S.every(q => q[2]); };
  for (const ks of [...chains.values()].sort((a, b) => (fr[a[0]].kind === 'column') - (fr[b[0]].kind === 'column'))) {
    const own = new Set(ks), ax = fr[ks[0]].ax;
    // toạ độ dọc chuỗi: tích luỹ theo chiều dài
    const st = new Map(); const q = [[ks[0], 0, 1]], done = new Set([ks[0]]);
    while (q.length) { const [k, o, s] = q.pop(); st.set(k, [o, s]); for (const [x, n] of [onF[k][0], onF[k][onF[k].length - 1]]) for (const [k2, x2] of at[n]) if (own.has(k2) && !done.has(k2) && isEnd(k2, x2)) {
      done.add(k2); const p = o + s * x, f2 = fr[k2], same = dot(f2.ax[0], fr[k].ax[0]) > 0 ? s : -s; q.push([k2, p - same * x2, same]); } }
    const pts = new Map(); for (const k of ks) { const [o, s] = st.get(k) || [0, 1]; for (const [x, n] of onF[k]) pts.set(n, o + s * x); }
    const ownN = new Set(pts.keys());
    // đầu kia của thanh nối tới phải dẫn về gối/cột khác thì mới là điểm giằng
    const anchored = k0 => { const seen = new Set([k0]), qq = [k0]; while (qq.length) { const k = qq.pop(); for (const [, n] of onF[k]) { if (ownN.has(n)) continue; if (nodes[n].fix) return true; for (const [k2] of at[n]) if (!own.has(k2) && !seen.has(k2)) { if (fr[k2].kind === 'column') return true; seen.add(k2); qq.push(k2); } } } return false; };
    const anc = new Map(), nodesInfo = [...pts].map(([n, p]) => {
      let rx = !!(nodes[n].fix?.some((v, d) => v && d < 3)), ry = rx; const link = [];
      for (const [k] of at[n]) if (!own.has(k)) { if (!anc.has(k)) anc.set(k, anchored(k)); if (!anc.get(k) || fr[ks[0]].kind === 'column' && stub(k, n)) continue; link.push(k); const d = fr[k].ax[0]; if (fr[k].kind === 'column' && fr[ks[0]].kind === 'beam') ry = true; if (Math.abs(dot(d, ax[1])) > 0.5) rx = true; if (Math.abs(dot(d, ax[2])) > 0.5) ry = true; }
      return { n, p, rx, ry, link };
    }).sort((a, b) => a.p - b.p);
    const seg = key => { const P = nodesInfo.filter((q, i) => q[key] || i === 0 || i === nodesInfo.length - 1), o = []; for (let i = 0; i + 1 < P.length; i++) o.push([P[i].p, P[i + 1].p, P[i], P[i + 1]]); return o; };
    const SX = seg('rx'), SY = seg('ry');
    for (const k of ks) {
      const [o, s] = st.get(k) || [0, 1], lo = Math.min(o, o + s * fr[k].L), hi = lo + fr[k].L, hit = S => S.filter(([a, b]) => Math.min(b, hi) - Math.max(a, lo) > 1);
      const first = nodesInfo[0], last = nodesInfo[nodesInfo.length - 1], free = e => !e.rx && !e.ry;
      const toX = S => hit(S).map(([a, b, A, B]) => [s > 0 ? a - o : o - b, s > 0 ? b - o : o - a, S === SX ? A.rx !== B.rx : A.ry !== B.ry]); // phần tử thứ ba: một đầu tự do
      info[k] = { ks, off: o, dir: s, sx: hit(SX), sy: hit(SY), segx: toX(SX), segy: toX(SY), total: last.p - first.p, free: free(first) || free(last), ends: [first, last], on: onF[k], jn: jn, over: fr[k].kind === 'beam' && hit(SX).some(([, , A, B]) => A.rx !== B.rx) };
      info[k].Lx = Math.max(...info[k].sx.map(([a, b]) => b - a), 1); info[k].Ly = Math.max(...info[k].sy.map(([a, b]) => b - a), 1);
    }
  }
  // μx của cột (khung có chuyển vị ngang): Bảng 32, (140)–(143) và các trường hợp riêng
  const meanI = k => { const f = fr[k]; let a = 0; for (let i = 0; i < 9; i++) a += dimsAt(model, f, f.L * (i + 0.5) / 9).I33; return a / 9; };
  const beamS = (k, n, col) => { // độ cứng chống xoay do dầm k cấp tại nút n trong mặt phẳng uốn của cột (trục 3 của cột)
    const f = fr[k]; if (f.kind !== 'beam') return []; if (Math.abs(dot(f.ax[0], col.ax[1])) < 0.5 || Math.abs(dot(f.ax[2], col.ax[2])) < 0.5) return [];
    const x = onF[k].find(q => q[1] === n)[0]; if ((x < 2 && f.relI & 2) || (x > f.L - 2 && f.relJ & 2)) return [];
    const I = meanI(k), sides = []; for (const [a, b, cant] of info[k].segx) { if (cant) continue; /* đoạn công xôn không giữ xoay cho cột */ if (Math.abs(a - x) < 2 || Math.abs(b - x) < 2) sides.push(b - a); }
    return sides.map(L => I / L); };
  // số nhịp khung đi qua nút: số cột nối với chuỗi xà, trừ 1
  const bays = ks => { const c = new Set(); for (const k of ks) for (const k2 of info[k].ks) for (const [, n] of onF[k2]) for (const [q] of at[n]) if (fr[q].kind === 'column') c.add(n); return c.size - 1; };
  const colAt = (n, s) => at[n].some(([k]) => fr[k].kind === 'column' && reach(k, s) > s * nodes[n].z + 1);
  fr.forEach((f, k) => {
    if (f.kind !== 'column') { info[k].mu = 1; info[k].muNote = ''; return; }
    const r = info[k].sx.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a), L = r[1] - r[0], ic = meanI(k) / L, low = nodes[r[2].n].z < nodes[r[3].n].z;
    const bot = low ? r[2] : r[3], top = low ? r[3] : r[2];
    // cột giữa: k(n1 + n2)/(k + 1); cột biên: như khung một nhịp (Chú thích Bảng 32)
    const ng = e => { const S = e.link.map(b => [b, beamS(b, e.n, f)]).filter(q => q[1].length), m = S.flatMap(q => q[1]), kb = m.length > 1 ? Math.max(2, bays(S.map(q => q[0]))) : 1; return { s: m.reduce((a, b) => a + b, 0) / ic, F: kb / (kb + 1), kb }; };
    const fx = nodes[bot.n].fix, up = colAt(top.n, 1), dn = !fx && colAt(bot.n, -1), multi = up || dn, T = ng(top), n = T.s * (multi ? (up ? T.F : 2 * T.F) : T.kb > 1 ? T.F : 1); let mu, note, p; const tg = `${multi ? 'khung nhiều tầng' : 'khung một tầng'}${T.kb > 1 ? `, cột giữa, ${T.kb} nhịp` : ''}`;
    // có ngàm quanh trục uốn?
    if (fx) { const a3 = f.ax[2], d = Math.abs(a3[0]) > 0.7 ? 3 : Math.abs(a3[1]) > 0.7 ? 4 : 5; p = fx[d] ? Infinity : 0; } else { const B = ng(bot); p = B.s * (dn ? B.F : 2 * B.F); }
    if (p === Infinity && (!multi || n < 0.03)) { mu = Math.sqrt((n + 0.56) / (n + 0.14)); note = `(141), ${tg}: chân ngàm, n = ${fmt(+n.toFixed(3))}`; }
    else if (p === Infinity) { mu = n <= 0.2 ? 1.21 * Math.sqrt((n + 0.22) / (n + 0.08)) : Math.sqrt((n + 0.28) / n); note = `Bảng 32, ${tg}: chân ngàm, n = ${fmt(+n.toFixed(3))}`; }
    else if (p === 0 && multi && n > 0.03) { mu = n <= 0.2 ? 2.15 * Math.sqrt((n + 0.22) / n) : 2 * Math.sqrt((n + 0.28) / n); note = `Bảng 32, ${tg}: chân khớp, n = ${fmt(+n.toFixed(3))}`; }
    else if (p === 0 && (fx || n > 0.03)) { mu = n > 0.03 ? 2 * Math.sqrt(1 + 0.38 / n) : 1; note = n > 0.03 ? `(140), ${tg}: chân khớp, n = ${fmt(+n.toFixed(3))}` : 'hai đầu khớp, giữ ở hai đầu: μ = 1'; }
    else { const P = Math.min(50, Math.max(0.03, p)), N = Math.max(0.03, n);
      mu = N <= 0.2 ? (P + 0.68) * Math.sqrt(N + 0.22) / Math.sqrt(0.68 * P * (P + 0.9) * (N + 0.08) + 0.1 * N) : (P + 0.63) * Math.sqrt(N + 0.28) / Math.sqrt(P * N * (P + 0.9) + 0.1 * N);
      note = `(${N <= 0.2 ? 142 : 143}), ${tg}: p = ${fmt(+p.toFixed(3))}, n = ${fmt(+n.toFixed(3))}`; }
    info[k].mu = mu; info[k].muNote = note;
    info[k].LyC = Math.max(...info[k].segy.map(([a, b, c]) => (c ? 2 : 1) * (b - a))); // đỉnh cột không được giữ ngoài mặt phẳng: Bảng 31, μ = 2
  });
  return info;
}

// cảnh báo về mô hình
export function modelWarnings(model, res, combos, x) {
  const w = [], fr = model.frames, P = k => [fr[k].P, fr[k].P.map((v, i) => v + fr[k].L * fr[k].ax[0][i])];
  const ov = [], set = new Set();
  for (let a = 0; a < fr.length; a++) for (let b = a + 1; b < fr.length; b++) {
    const u = fr[a].ax[0]; if (Math.abs(dot(u, fr[b].ax[0])) < 0.9999) continue;
    const [p, q] = P(b), o = fr[a].P, pr = v => { const d = v.map((x, i) => x - o[i]), s = dot(d, u); return [s, Math.hypot(...d.map((x, i) => x - s * u[i]))]; }, [s1, e1] = pr(p), [s2, e2] = pr(q);
    if (e1 > 5 || e2 > 5) continue; const l = Math.min(fr[a].L, Math.max(s1, s2)) - Math.max(0, Math.min(s1, s2));
    if (l > 10) { ov.push([a, b, l]); set.add(a); set.add(b); }
  }
  if (ov.length) w.push({ t: 'Thanh chồng lên nhau', m: `${set.size} thanh trùng trục và chồng lên nhau trên một đoạn dài (ví dụ ${ov.slice(0, 3).map(([a, b, l]) => `${fr[a].label}–${fr[b].label}: ${(l / 1000).toFixed(2).replace('.', ',')} m`).join('; ')}; tiết diện ${[...new Set([...set].map(k => model.sections[fr[k].sec - 1].name))].join(', ')}). Hai thanh chồng cùng chia nhau tải trọng, nên nội lực mỗi thanh có thể nhỏ hơn thực tế. Cần kiểm tra lại mô hình ETABS.`, frames: [...set] });
  const inUse = combos.filter(c => c.use !== 'off' && c.f), zs = model.joints.map(j => j.z), base = Math.min(...zs), big = new Map(); let top = null;
  model.joints.forEach((n, i) => { const h = n.z - base; if (h < 1000) return; for (const c of inUse) { const u = res.disp(i, slsFactors(c.f, x, c.use === 'sls')); if (!u) continue; const q = Math.hypot(u[0], u[1]); if (q > h / 150) { if (!big.has(i) || q > big.get(i)) big.set(i, q); if (!top || q > top.q) top = { q, n, h, c: c.name }; } } });
  if (top) w.push({ t: 'Chuyển vị ngang lớn', m: `${big.size} nút có chuyển vị ngang vượt 1/150 chiều cao. Lớn nhất ${Math.round(top.q)} mm tại nút ${top.n.label} tầng ${top.n.storyName} (cao ${(top.h / 1000).toFixed(1).replace('.', ',')} m so với chân, tức 1/${Math.round(top.h / top.q)}), tổ hợp ${top.c}. ${x.load === 'design' && x.gam.some(v => v !== 1) ? 'Trị số lấy từ ETABS, đã chia hệ số độ tin cậy để về tải tiêu chuẩn.' : 'Đây là trị số của ETABS.'} Cần xem lại hệ giằng, độ cứng khung và liên kết.`, nodes: [...big.keys()] });
  const zero = model.cases.map((c, i) => i).filter(i => inUse.some(c => c.f[i]) && res.has(model.cases[i].name) && fr.every((_, k) => (res.forces(k, model.cases[i].name) || []).every(q => q.s.every(v => Math.abs(v) < 1e-6)))).map(i => model.cases[i].name);
  if (zero.length) w.push({ t: 'Trường hợp tải rỗng', m: `${zero.join(', ')} có trong tổ hợp nhưng gây nội lực bằng 0 ở mọi thanh. Kiểm tra xem có quên nhập tải không.` });
  const bent = fr.filter((f, k) => f.kind === 'brace' && !f.relI && !f.relJ && inUse.some(c => (res.forces(k, c.name) || []).some(q => { for (let i = 0; i < q.x.length; i++) if (Math.hypot(q.s[6 * i + 4], q.s[6 * i + 5]) > 200) return true; return false; })));
  if (bent.length) w.push({ t: 'Thanh giằng nối cứng', m: `${bent.length} thanh giằng không khai báo khớp hai đầu nên chịu mô men đáng kể. Nếu thực tế liên kết bản mã/bu lông là khớp, nên giải phóng mô men (Releases) trong ETABS rồi chạy lại, vì nội lực các thanh khác cũng thay đổi theo.`, frames: bent.map(f => fr.indexOf(f)) });
  // xà hai bên đỉnh nóc gập quá 45° không được nối thành một chuỗi (xem topology)
  const at = new Map(); fr.forEach((f, k) => { if (f.kind === 'beam') for (const [n, s, rl] of [[f.i, 1, f.relI], [f.j, -1, f.relJ]]) { if (!at.has(n)) at.set(n, []); at.get(n).push({ k, d: f.ax[0].map(v => v * s), rl }); } });
  const steep = new Set(); for (const l of at.values()) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const p = l[a], q = l[b], c = dot(p.d, q.d), h = p.d[0] * q.d[0] + p.d[1] * q.d[1]; if (!(p.rl & 2 || q.rl & 2) && c >= -0.7 && h < -0.05 && Math.abs(p.d[0] * q.d[1] - p.d[1] * q.d[0]) < 0.02 && p.d[2] * q.d[2] > 0) { steep.add(p.k); steep.add(q.k); } }
  if (steep.size) w.push({ t: 'Mái dốc lớn', m: `${steep.size} thanh xà gặp nhau ở đỉnh nóc với độ dốc trên khoảng 22° nên được xét như hai xà riêng. Khi đó μ của cột có thể nhỏ hơn thực tế. Nhập μx của cột và Lx của xà ở tab Tham số nhóm, với Lx là tổng chiều dài hai nửa xà.`, frames: [...steep] });
  if (!res.dispRows) w.push({ t: 'Thiếu chuyển vị', m: 'Tệp XML không có bảng Joint Displacements nên độ võng và chuyển vị ngang chưa được kiểm tra.' });
  return w;
}

// cảnh báo rút ra từ kết quả kiểm tra
export function designWarnings(design) {
  const w = [], pick = k => design.groups.map(g => ({ n: g.name, f: g.res.filter(r => r[k]).map(r => r.k) })).filter(q => q.f.length), put = (k, t, m) => { const L = pick(k); if (L.length) w.push({ t, m: `${L.reduce((s, q) => s + q.f.length, 0)} thanh (${[...new Set(L.map(q => q.n))].join(', ')}) ${m}`, frames: L.flatMap(q => q.f) }); };
  put('stiffB', 'Cần sườn cứng ngang cho bụng dầm', 'có độ mảnh quy ước bản bụng λ̄w > 3,2. Theo 8.5.9 phải đặt sườn cứng ngang, bước không quá 2hef (tới 3hef nếu đủ điều kiện). Nhập bước sườn ở bảng tham số; khi chưa nhập, ô bản bụng lấy bằng cả nhịp.');
  put('stiffC', 'Cần sườn cứng ngang cho bụng cột, thanh nén', 'có λ̄w ≥ 2,3. Theo 7.3.3 và 9.4.4 phải đặt sườn cứng ngang cách nhau 2,5hef đến 3,0hef.');
  put('thin', 'Bụng dầm quá mảnh', 'có λ̄w > 6√(fyd/σ), vượt phạm vi công thức (79). Phải tính như dầm bụng mảnh theo 8.5.16 và K.2 (ứng dụng chưa có), hoặc tăng chiều dày bụng.');
  put('thick', 'Chiều dày vượt bảng mác thép', 'dày hơn giới hạn của bảng cường độ đang dùng. Ứng dụng tạm lấy fy ở dải dày nhất trong bảng, có thể cao hơn thực tế. Cần tra tiêu chuẩn sản phẩm.');
  const hot = design.groups.filter(g => g.p.on && ['PIPE', 'BOX'].includes(g.shape) && g.p.gm < 1.1); if (hot.length) w.push({ t: 'Hệ số γm của thép ống', m: `${hot.map(g => g.name).join(', ')}: đang dùng γm = 1,05. Nếu là ống tạo hình nóng thì γm = 1,10 (Bảng 3, điểm 1); sửa ở cột γm của bảng tham số.` });
  return w;
}

// ---------- nhóm và tham số mặc định
export const gradeGm = (name, g) => !g ? 1.1 : /J[R02]|K2/i.test(name.replace(/[\s_-]/g, '')) ? 1.1 : g.gm; // Bảng 3: thép theo tiêu chuẩn nước ngoài (hậu tố EN) và ống tạo hình nóng 1,10
export function matchGrade(name) { const u = name.toUpperCase().replace(/[\s_-]/g, ''); return GRADES.filter(g => u.startsWith(g.name)).sort((a, b) => b.name.length - a.name.length)[0] || null; }
export function makeGroups(model, topo, x) {
  const map = new Map();
  model.frames.forEach((f, k) => {
    const s = model.sections[f.sec - 1], sl = Math.abs(f.ax[0][2]);
    const trans = f.loads.length > 0, t = topo[k];
    const cat = f.kind === 'column' ? 'column' : f.kind === 'brace' ? 'brace' : t.free && t.ks.length === 1 || /^CN/i.test(s.name) ? 'cantilever' : sl > 0.01 ? 'rafter' : trans || s.shape === 'NP' || f.relI || f.relJ ? 'beam' : 'tie';
    const key = `${cat}|${s.name}`; if (!map.has(key)) map.set(key, { key, cat, sec: f.sec, name: s.name, frames: [] }); map.get(key).frames.push(k);
  });
  const ord = Object.keys(CATS);
  const L = [...map.values()].sort((a, b) => ord.indexOf(a.cat) - ord.indexOf(b.cat) || a.name.localeCompare(b.name));
  for (const g of L) {
    const s = model.sections[g.sec - 1], m = model.materials[s.mat - 1] || model.materials[0], gr = matchGrade(m.name);
    const main = g.cat === 'column' && g.frames.some(k => topo[k].ks.some(q => fixedBase(model, q)));
    g.p = { on: true, grade: gr?.name || 'ETABS', matName: m.name, fyE: m.fy, fuE: m.fu, gm: gradeGm(m.name, gr), gc: 1,
      mux: null, Lx: null, Ly: g.cat === 'rafter' ? 3000 : null, Lb: null, a: 0, ltb: 'auto', contY: false, noMy: false,
      lim: g.cat === 'brace' ? 200 : g.cat === 'column' && main ? 180 : 210, limA: g.cat === 'brace' ? 0 : 60, limT: g.cat === 'brace' ? 400 : g.cat === 'tie' ? 400 : 0,
      defl: g.cat === 'column' ? 300 : g.cat === 'brace' ? 0 : 250 };
    g.shape = s.shape; g.why = s.shape === 'CONC' ? 'Bê tông, ngoài phạm vi' : s.shape === 'OTHER' || s.bad ? `Chưa hỗ trợ tiết diện${s.why ? ` (${s.why})` : ''}` : ''; if (g.why) g.p.on = false; g.assumed = [];
    applyExtra(g, x);
  }
  return L;
}
// gán thông tin bổ sung chung cho một nhóm; `only` = khoá vừa đổi
export function applyExtra(g, x, only) {
  const set = (k, key, v) => { if (only && only !== key) return; g.p[k] = v; g.assumed = g.assumed.filter(q => q !== k); if (!x.ok[key]) g.assumed.push(k); }, L = g.shape === 'L', gr = GRADES.find(q => q.name === x.grade);
  set('grade', 'grade', x.grade === 'ETABS' ? matchGrade(g.p.matName)?.name || 'ETABS' : x.grade); if (!only || only === 'grade') { const q = gr || matchGrade(g.p.matName); g.p.useTable = !!gr && matchGrade(g.p.matName)?.name !== gr.name; g.p.gm = gr ? gr.gm : gradeGm(g.p.matName, q); }
  if (g.cat === 'rafter') { set('Ly', 'brace', x.brace); if (!only || only === 'brace') g.p.capLy = true; }
  if (L) { set('gc', 'gcL', x.gcL); if (!only || only === 'noMb') g.p.noM = x.noMb; } else set('gc', 'gc', x.gc);
  if (g.cat === 'column') set('defl', 'dCol', x.dCol); else if (g.cat !== 'brace') set('defl', 'dBeam', x.dBeam);
}
const fixedBase = (model, k) => { const f = model.frames[k]; return !!(model.joints[f.i - 1].fix || model.joints[f.j - 1].fix); };

const tableMax = p => { const g = GRADES.find(x => x.name === p.grade); return g ? g.fy[g.fy.length - 1][0] : Infinity; };
export const groupFy = (p, t) => { const g = GRADES.find(x => x.name === p.grade); if (!g) return { fy: p.fyE, fu: p.fuE }; return { fy: Math.min(gradeFy(g, t), p.useTable ? 1e9 : p.fyE || 1e9), fu: Math.min(g.fu, p.useTable ? 1e9 : p.fuE || 1e9) }; };

export function frameParams(g, t, f) {
  const p = g.p, mu = p.mux ?? (t.over ? 2 : t.mu), L0 = p.Lx ?? t.Lx, Ly = p.Ly === null ? t.Ly : p.capLy ? Math.min(p.Ly, t.Ly) : p.Ly, Lb = p.Lb ?? Ly;
  const canti = g.cat === 'cantilever' && t.free;
  return { mu: canti && p.mux === null ? 2 : mu, L0, lx: (canti && p.mux === null ? 2 : mu) * L0, ly: p.Ly !== null ? Ly : canti ? 2 * Ly : g.cat === 'column' ? Math.max(Ly, t.LyC || 0) : Ly, Lb, muNote: p.mux !== null ? 'người dùng nhập' : canti || t.over ? 'đoạn công xôn' : t.muNote || 'giữ hai đầu',
    ltb: p.ltb !== 'auto' ? p.ltb : canti ? 'cantP' : t.Lx / Lb > 2.9 ? 'braced' : t.Lx / Lb > 1.9 ? (f.loads.length ? 'midQ' : 'midP') : f.loads.length ? 'udl' : 'pure', a: p.a, contY: p.contY };
}

// nội lực ETABS dùng cho kiểm tra chịu lực: bảng tổ hợp nếu không phải nhân thêm hệ số, ngược lại cộng từ bảng các trường hợp tải
export function forceGetter(etabs, x) { const memo = new Map(); return (k, c) => { const key = k + '|' + c.name; if (!memo.has(key)) { const f = c.f && ulsFactors(c.f, x), same = !c.f || f.every((v, i) => Math.abs(v - c.f[i]) < 1e-12); memo.set(key, (same && etabs.forces(k, c.name)) || (c.f ? etabs.sum(k, f) : null)); } return memo.get(key); }; }
// ---------- kiểm tra
export function runDesign(model, topo, groups, combos, etabs, x) {
  const gn = x.gn, res = new Map(), uls = combos.filter(c => c.use === 'uls'), own = combos.filter(c => c.use === 'sls' && c.f), sls = (own.length ? own : uls.filter(c => c.f)).map(c => ({ name: c.name, f: slsFactors(c.f, x, own.length > 0) })), missing = new Set();
  // nội lực ETABS: bảng tổ hợp nếu không phải nhân thêm hệ số, ngược lại cộng từ bảng các trường hợp tải
  const forces = forceGetter(etabs, x);
  // mô men dọc chuỗi thanh thẳng hàng, theo toạ độ của thanh k
  const along = (k, c, si) => { const t = topo[k], o = []; for (const k2 of t.ks) { if (k2 !== k && Math.abs(dot(model.frames[k2].ax[1], model.frames[k].ax[1])) < 0.7) continue; const q = forces(k2, c)?.[si], t2 = topo[k2]; if (q) o.push({ n: q.x.length, x: i => (t2.off + t2.dir * q.x[i] - t.off) * t.dir, m: (i, d) => Math.abs(q.s[6 * i + d]), s: (i, d) => q.s[6 * i + d] }); } return o; };
  // trị số có dấu nhỏ nhất của s·M3 trên đoạn: < 0 nghĩa là cánh phía trục 2 âm chịu nén
  const least = (P, a, b, sg) => { let m = 0; for (const q of P) for (let i = 0; i < q.n; i++) { const x = q.x(i); if (x >= a - 1 && x <= b + 1) m = Math.min(m, sg * q.s(i, 5)); } return m * gn * 1e3; };
  const peak = (P, a, b, d) => { let m = 0; for (const q of P) for (let i = 0; i < q.n; i++) { const xi = q.x(i); if (xi >= a - 1 && xi <= b + 1) m = Math.max(m, q.m(i, d)); if (i + 1 < q.n) { const xj = q.x(i + 1); for (const z of [a, b]) if ((z - xi) * (z - xj) < 0) m = Math.max(m, Math.abs(q.s(i, d) + (q.s(i + 1, d) - q.s(i, d)) * (z - xi) / (xj - xi))); } } return m * gn * 1e3; };
  for (const g of groups) {
    g.res = []; if (!g.p.on) continue;
    for (const k of g.frames) {
      const f = model.frames[k], sec = model.sections[f.sec - 1], t = topo[k], fp = frameParams(g, t, f), np = sec.shape === 'NP', LC = sec.shape === 'L' || sec.shape === 'C';
      const best = {}, r = { k, g, f, fp, best, gov: null, unsupported: false };
      const S = new Map(), secAt = x => { const key = np ? Math.round(x) : 0; if (!S.has(key)) S.set(key, sectionFromDims(dimsAt(model, f, x).shape, dimsAt(model, f, x))); return S.get(key); };
      if (!secAt(0)) { r.unsupported = true; g.res.push(r); res.set(k, r); continue; }
      const tmax = np ? Math.max(...sec.segs.flatMap(q => [q.i, q.j]).map(i => Math.max(model.sections[i - 1].tf, model.sections[i - 1].tw))) : secAt(0).tmax;
      const { fy, fu } = groupFy(g.p, tmax), fyd = fy / g.p.gm, pr = { ...fp, fy, fu, gm: g.p.gm, gc: g.p.gc, fyd, fyf: fyd, fud: fu / g.p.gm, fv: 0.58 * fyd };
      r.pr = pr; r.thick = tableMax(g.p) < tmax ? tmax : 0;
      // đoạn công xôn: φb theo Bảng F.2, Lef = chiều dài công xôn
      const prC = new Map(), prAt = xi => { if (f.kind === 'brace' || fp.ltb === 'cantP' || g.p.ltb !== 'auto') return pr; const e = t.segx.find(([a, b, c]) => c && xi >= a - 1 && xi <= b + 1); if (!e) return pr; if (!prC.has(e)) prC.set(e, { ...pr, ltb: 'cantP', Lb: g.p.Lb ?? e[1] - e[0] }); return prC.get(e); };
      const up = f.kind === 'column' ? 0 : Math.sign(f.ax[1][2]);
      let maxT = 0, maxC = 0, alpha = 0.5, kf = 1.25, comp = false;
      for (const c of uls) {
        const sets = forces(k, c); if (!sets) { missing.add(`${f.label} (${f.storyName})`); continue; }
        for (let si = 0; si < sets.length; si++) { const { x, s, tag } = sets[si], P = np && !pr.contY ? null : along(k, c, si), pk = new Map(), mx = (a, b, d) => { const key = `${a}|${b}|${d}`; if (!pk.has(key)) pk.set(key, peak(P, a, b, d)); return pk.get(key); };
          const n = x.length, M3 = new Float64Array(n), M2 = new Float64Array(n);
          for (let i = 0; i < n; i++) { M3[i] = g.p.noM ? 0 : s[6 * i + 5] * gn * 1e3; M2[i] = g.p.noMy || g.p.noM ? 0 : s[6 * i + 4] * gn * 1e3; }
          const segOf = (S2, xi) => S2.find(([a, b]) => xi >= a - 1 && xi <= b + 1) || [0, f.L];
          if (f.kind === 'beam') { let N = 0, I = 0; for (let i = 0; i < n; i++) { N = Math.max(N, -s[6 * i] * gn * 1e3); if (Math.abs(M3[i]) > Math.abs(M3[I])) I = i; } const S1 = secAt(x[I]); if (N > 1 && Math.abs(M3[I]) * S1.A / (N * S1.Wx) <= 20) comp = true; } // dầm, xà có kể đến nén (điểm 5 Bảng 33)
          for (let i = 0; i < n; i++) {
            const Pi = s[6 * i] * gn * 1e3, q = { N: -Pi, Vx: s[6 * i + 1] * gn * 1e3, Vy: g.p.noMy ? 0 : s[6 * i + 2] * gn * 1e3, Mx: M3[i], My: M2[i] }, sc = secAt(x[i]);
            let st = { Mx108: q.Mx, Mx110: q.Mx, My: q.My };
            if (!np) {
              const [a, b] = segOf(t.segx, x[i]); const mM = g.p.noM ? 0 : mx(a, b, 5), [a2, b2] = segOf(t.segy, x[i]), m2 = g.p.noMy || g.p.noM ? 0 : Math.max(mx(a2, b2, 4), Math.abs(q.My));
              let [a1, b1, fr1] = segOf(t.segy, x[i]); const Lb = fp.Lb; if (g.p.Ly !== null && b1 - a1 > Lb * 1.01) { const z = a1 + Math.floor((x[i] - a1) / Lb) * Lb; b1 = Math.min(b1, z + Lb); a1 = z; }
              const d = (b1 - a1) / 3, m3 = g.p.noM ? 0 : mx(a1 + d, b1 - d, 5), mA = Math.max(g.p.noM ? 0 : mx(a1, b1, 5), Math.abs(q.Mx)); st = { Mx108: mM, Mx4: mA, Mx110: fr1 && f.kind === 'column' || g.cat === 'cantilever' ? mA : Math.max( /* 9.2.6: một đầu tự do → mô men ở ngàm */ m3, mA / 2, g.p.Ly !== null ? Math.abs(q.Mx) : 0), My: m2 };
            }
            maxT = Math.max(maxT, Pi); maxC = Math.max(maxC, -Pi);
            if (pr.contY) { const [a, b] = segOf(t.segy, x[i]); st.freeC = up ? least(P, a, b, up) < -1e3 : mx(a, b, 5) > 1e3; }
            const pp = prAt(x[i]), R = LC ? checkLC(sc, q, st, pp) : checkPoint(sc, q, st, pp, true), V = R.v;
            if (V.axial) alpha = Math.max(alpha, V.axial, V.r9 || 0, V.r108 || 0, V.r110 || 0, V.r115 || 0, V.re || 0); // φ thay bằng φe khi nén lệch tâm
            if (V.kfc) kf = Math.min(kf, V.kfc); if (V.stiffB && !(g.p.a > 0)) r.stiffB = true; if (V.stiffC) r.stiffC = true; if (V.r6 > 1) r.thin = true;
            for (const h of R.checks) if (!best[h.id] || h.ratio > best[h.id].ratio) best[h.id] = { id: h.id, ratio: h.ratio, combo: c.name, tag, x: x[i], q, st, i, v: V, s: sc, fp: pp === pr ? fp : { ...fp, ltb: pp.ltb, Lb: pp.Lb } };
          }
        }
      }
      // độ mảnh giới hạn
      const s0 = np ? secAt(f.L / 2) : secAt(0), lm = Math.max(fp.lx / s0.ix, fp.ly / s0.iy);
      const needC = g.cat === 'column' || g.cat === 'brace' || g.cat === 'tie' || comp;
      if (needC && maxC > 0.01e3 && g.p.lim) { const lim = g.p.lim - g.p.limA * Math.min(1, alpha); best.slender = { id: 'slender', ratio: lm / lim, v: { lam: lm, lamx: fp.lx / s0.ix, lamy: fp.ly / s0.iy, lim, alpha: Math.min(1, alpha), kind: 'nén' }, s: s0, combo: '—', x: 0 }; }
      else if (needC && maxT > 0 && g.p.limT) best.slender = { id: 'slender', ratio: lm / g.p.limT, v: { lam: lm, lamx: fp.lx / s0.ix, lamy: fp.ly / s0.iy, lim: g.p.limT, kind: 'kéo' }, s: s0, combo: '—', x: 0 };
      // 7.3.11, 9.4.9: chỉ nâng giới hạn bản cánh khi độ mảnh giới hạn quyết định tiết diện
      if (g.p.defl && etabs.dispRows) { const d = deflection(model, topo[k], f, k, sls, g, etabs); if (d) best[d.id] = d; }
      if (best.flange?.v.kfc && best.slender?.v.kind === 'nén' && kf > 1) { const o = Math.max(...Object.values(best).filter(h => !['slender', 'flange', 'web'].includes(h.id)).map(h => h.ratio)); if (best.slender.ratio >= o) { best.flange.v = { ...best.flange.v, kf }; best.flange.ratio /= kf; } }
      r.maxC = maxC; r.maxT = maxT;
      for (const h of Object.values(best)) if (!r.gov || h.ratio > r.gov.ratio) r.gov = h;
      r.ratio = r.gov?.ratio ?? 0; g.res.push(r); res.set(k, r);
    }
    g.res.sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0));
    // trị số bất lợi nhất của từng phép kiểm tra trong nhóm
    g.env = {}; for (const r of g.res) for (const h of Object.values(r.best || {})) if (!g.env[h.id] || h.ratio > g.env[h.id].ratio) g.env[h.id] = { ...h, r };
    g.ratio = g.res[0]?.ratio ?? 0;
  }
  return { byFrame: res, groups, missing: [...missing] };
}

// Độ võng: chuyển vị nút lấy từ bảng Joint Displacements; phần cong giữa hai nút tích phân từ biểu đồ M3 của ETABS.
function deflection(model, t, f, k, sls, g, etabs) {
  let best = null; const J = t.jn, put = h => { if (!best || h.ratio > best.ratio) best = h; };
  for (const c of sls) {
    const u = n => { const j = J[n]; return j == null ? null : etabs.disp(j, c.f); };
    if (g.cat === 'column') {
      const pair = [[f.i - 1, f.j - 1, f.L]]; const [A, B] = t.ends; if (t.ks.length > 1 && J[A.n] != null && J[B.n] != null) { const p = [J[A.n], J[B.n], B.p - A.p]; if (f.L < 2000) pair.length = 0; pair.push(p); }
      for (const [a, b, H] of pair) { const p = etabs.disp(a, c.f), q = etabs.disp(b, c.f); if (!p || !q) continue; const d = Math.hypot(q[0] - p[0], q[1] - p[1]), lim = H / g.p.defl; put({ id: 'drift', ratio: d / lim, combo: c.name, x: f.L, v: { d, lim, L: H, n: g.p.defl } }); }
      continue;
    }
    const F = etabs.sum(k, c.f)?.[0]; if (!F) continue; const vz = Math.abs(f.ax[1][2]) > 0.7, ax = vz ? [0, 0, 1] : f.ax[1], kb = vz ? f.ax[1][2] : 1, pts = [];
    const own = t.on.map(([x, n]) => [x, u(n)]).filter(q => q[1]).map(([x, d]) => [x, dot(d, ax)]);
    for (let i = 0; i < own.length; i++) { pts.push(own[i]); if (i + 1 < own.length) for (const [x, v] of bow(model, f, F, own[i][0], own[i + 1][0])) pts.push([x, v * kb + own[i][1] + (own[i + 1][1] - own[i][1]) * (x - own[i][0]) / (own[i + 1][0] - own[i][0])]); }
    for (const [a, b, A, B] of t.sx) {
      const ua = u(A.n), ub = u(B.n); if (!ua || !ub) continue; const za = dot(ua, ax), zb = dot(ub, ax), canti = A.rx !== B.rx, L = canti ? 2 * (b - a) : b - a; let d = 0, xd = 0;
      for (const [x, z] of pts) { const p = t.off + t.dir * x; if (p < a - 1 || p > b + 1) continue; const v = Math.abs(z - (canti ? A.rx ? za : zb : za + (zb - za) * (p - a) / (b - a))); if (v > d) { d = v; xd = x; } }
      const lim = L / g.p.defl; put({ id: 'defl', ratio: d / lim, combo: c.name, x: xd, v: { d, lim, L, n: g.p.defl, canti } });
    }
  }
  return best;
}
// đường cong tương đối so với dây cung giữa x1 và x2; M3 nội suy Hermite với dM3/dx = −V2
export function bow(model, f, F, x1, x2, n = 24) {
  const X = F.x, N = X.length, E = model.materials[(model.sections[f.sec - 1].mat || 1) - 1].E, M = x => { let i = 0; while (i < N - 2 && (X[i + 1] < x || X[i + 1] - X[i] < 1e-6)) i++; const h = X[i + 1] - X[i], m0 = F.s[6 * i + 5], m1 = F.s[6 * i + 11]; if (!(h > 1e-6)) return m0; if (x < X[i]) return m0 - (-F.s[6 * i + 1]) * (X[i] - x); if (x > X[i + 1]) return m1 - F.s[6 * i + 7] * (x - X[i + 1]); const t = (x - X[i]) / h, d0 = -F.s[6 * i + 1] * h, d1 = -F.s[6 * i + 7] * h; return (2 * t ** 3 - 3 * t * t + 1) * m0 + (t ** 3 - 2 * t * t + t) * d0 + (3 * t * t - 2 * t ** 3) * m1 + (t ** 3 - t * t) * d1; };
  if (N < 2) return []; const h = (x2 - x1) / n, k = x => M(x) / (E * dimsAt(model, f, x).I33), o = []; let th = 0, v = 0, a = k(x1);
  for (let i = 1; i <= n; i++) { const m = k(x1 + (i - .5) * h), b = k(x1 + i * h); v += th * h + h * h * (a + 2 * m) / 6; th += h * (a + 4 * m + b) / 6; a = b; o.push([x1 + i * h, v]); }
  return o.slice(0, -1).map(([x, w]) => [x, w - v * (x - x1) / (x2 - x1)]);
}
// số thanh không đạt: về chịu lực (độ bền, ổn định) và chỉ về độ mảnh, biến dạng
const SERV = ['slender', 'defl', 'drift'];
export function tally(design) { const all = [...design.byFrame.values()].filter(r => r.gov), bad = all.filter(r => r.ratio > 1), str = bad.filter(r => Object.values(r.best).some(h => h.ratio > 1 && !SERV.includes(h.id))); return { n: all.length, bad: bad.length, str: str.length, serv: bad.length - str.length }; }
export { CHECKS, breaksOf };
