// Giải khung không gian đàn hồi tuyến tính (sơ đồ không biến dạng – TCVN 5575:2024, 9.2.3).
// Đơn vị: kN, mm. Nội lực theo quy ước ETABS: P(+) kéo, V2, V3, T, M2, M3.
import { mechAt, breaksOf } from '../../js/section.js';
import { buildMesh } from '../../js/mesh.js';

const G3 = [[-Math.sqrt(0.6), 5 / 9], [0, 8 / 9], [Math.sqrt(0.6), 5 / 9]];

export function analyze(model, onProgress = () => {}) {
  const warnings = [];
  const { nodes, jmap, els, elOf } = buildMesh(model), used = new Set(els.flatMap(e => [e.i, e.j]));
  const ncase = model.patterns.length;
  for (const e of els) buildElement(model, e, ncase);
  // ---- đánh số (Cuthill–McKee đảo) và ma trận skyline
  const adj = nodes.map(() => new Set()); for (const e of els) { adj[e.i].add(e.j); adj[e.j].add(e.i); }
  const order = [], seen = new Uint8Array(nodes.length), deg = n => adj[n].size;
  const bfs = s => { const q = [s], v = new Set(q); for (let i = 0; i < q.length; i++) for (const m of [...adj[q[i]]].sort((a, b) => deg(a) - deg(b))) if (!v.has(m)) { v.add(m); q.push(m); } return q; };
  for (const s0 of [...used].sort((a, b) => deg(a) - deg(b))) if (!seen[s0]) { let q = bfs(s0); q = bfs(q[q.length - 1]); for (const n of q) { seen[n] = 1; order.push(n); } }
  order.reverse();
  const eq = new Int32Array(nodes.length * 6).fill(-1); let N = 0;
  for (const n of order) for (let d = 0; d < 6; d++) if (!nodes[n].fix?.[d]) eq[n * 6 + d] = N++;
  const top = new Int32Array(N).map((_, i) => i);
  const dofs = e => [0, 1, 2, 3, 4, 5].map(d => eq[e.i * 6 + d]).concat([0, 1, 2, 3, 4, 5].map(d => eq[e.j * 6 + d]));
  for (const e of els) { e.dof = dofs(e); const m = Math.min(...e.dof.filter(x => x >= 0)); for (const x of e.dof) if (x >= 0 && m < top[x]) top[x] = m; }
  const col = Array.from({ length: N }, (_, i) => new Float64Array(i - top[i] + 1)); // cột i: hàng top[i]..i
  const F = Array.from({ length: ncase }, () => new Float64Array(N));
  for (const e of els) {
    const K = toGlobal(e.K, e.f.ax);
    for (let a = 0; a < 12; a++) { const A = e.dof[a]; if (A < 0) continue; for (let b = 0; b < 12; b++) { const B = e.dof[b]; if (B >= 0 && B <= A) col[A][B - top[A]] += K[a * 12 + b]; } }
    for (let c = 0; c < ncase; c++) { const g = vecToGlobal(e.fef[c], e.f.ax); for (let a = 0; a < 12; a++) if (e.dof[a] >= 0) F[c][e.dof[a]] -= g[a]; }
  }
  onProgress('Phân tích ma trận độ cứng', N);
  // LDLᵀ skyline
  const diag0 = Float64Array.from(col, c => c[c.length - 1]), D = new Float64Array(N), bad = [];
  for (let j = 0; j < N; j++) {
    const cj = col[j], tj = top[j];
    for (let i = tj; i < j; i++) { const ci = col[i], ti = top[i], k0 = Math.max(ti, tj); let s = cj[i - tj]; for (let k = k0; k < i; k++) s -= ci[k - ti] * cj[k - tj]; cj[i - tj] = s; }
    let dj = cj[j - tj];
    for (let i = tj; i < j; i++) { const g = cj[i - tj], l = g / D[i]; dj -= g * l; cj[i - tj] = l; }
    if (!(dj > 1e-10 * Math.max(diag0[j], 1e-9))) { bad.push(j); dj = Math.max(diag0[j], 1) * 1e6; }
    D[j] = dj;
  }
  if (bad.length) {
    const nm = new Set(); for (let n = 0; n < nodes.length; n++) for (let d = 0; d < 6; d++) if (bad.includes(eq[n * 6 + d])) nm.add(`${nodes[n].label} (${['UX', 'UY', 'UZ', 'RX', 'RY', 'RZ'][d]})`);
    warnings.push(`Hệ có ${bad.length} bậc tự do biến hình, đã khoá tạm: ${[...nm].slice(0, 8).join(', ')}${nm.size > 8 ? '…' : ''}`);
  }
  const U = F.map(f => {
    const u = Float64Array.from(f);
    for (let j = 0; j < N; j++) { const c = col[j], t = top[j]; let s = u[j]; for (let k = t; k < j; k++) s -= c[k - t] * u[k]; u[j] = s; }
    for (let j = 0; j < N; j++) u[j] /= D[j];
    for (let j = N - 1; j >= 0; j--) { const c = col[j], t = top[j], x = u[j]; for (let k = t; k < j; k++) u[k] -= c[k - t] * x; }
    return u;
  });
  // ---- nội lực phần tử, phản lực
  const reac = nodes.map(n => n.fix ? Array.from({ length: ncase }, () => new Float64Array(6)) : null);
  const ends = els.map(e => Array.from({ length: ncase }, (_, c) => {
    const g = e.dof.map(x => x < 0 ? 0 : U[c][x]), l = vecToLocal(g, e.f.ax), p = Float64Array.from(e.fef[c]);
    for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) p[a] += e.K[a * 12 + b] * l[b];
    const gl = vecToGlobal(p, e.f.ax);
    for (const [n, o] of [[e.i, 0], [e.j, 6]]) if (reac[n]) for (let d = 0; d < 6; d++) reac[n][c][d] += gl[o + d];
    return { p, u: l };
  }));
  const frames = model.frames.map((f, k) => {
    const xs = [], at = [];
    for (const ei of elOf[k]) {
      const e = els[ei], n = Math.max(2, Math.ceil(12 * (e.b - e.a) / f.L)), pts = new Set(Array.from({ length: n + 1 }, (_, q) => e.a + (e.b - e.a) * q / n));
      for (const b of breaksOf(model, f)) if (b > e.a + 1 && b < e.b - 1) pts.add(b);
      for (const x of [...pts].sort((a, b) => a - b)) { xs.push(x); at.push(ei); }
    }
    const cs = Array.from({ length: ncase }, (_, c) => {
      const o = new Float64Array(6 * xs.length);
      xs.forEach((x, q) => o.set(internal(els[at[q]], ends[at[q]][c].p, c, x - els[at[q]].a), 6 * q));
      return o;
    });
    return { x: Float64Array.from(xs), cases: cs, el: at };
  });
  // ---- kiểm tra cân bằng
  const balance = model.patterns.map((p, c) => {
    const load = [0, 0, 0], re = [0, 0, 0];
    for (const e of els) for (const l of e.loads[c]) { const R = resultant(l); for (let d = 0; d < 3; d++) load[d] += R[0] * e.f.ax[0][d] + R[1] * e.f.ax[1][d] + R[2] * e.f.ax[2][d]; }
    reac.forEach(r => r && re.forEach((_, d) => re[d] += r[c][d]));
    return { name: p.name, load, reac: re };
  });
  const err = Math.max(...balance.map(b => Math.hypot(...b.load.map((v, d) => v + b.reac[d])) / (Math.hypot(...b.load) || 1)));
  if (err > 1e-3) warnings.push(`Sai số cân bằng lực ${(err * 100).toFixed(2)} % – kết quả tự giải không đáng tin cậy.`);
  const disp = (n, c) => [0, 1, 2, 3, 4, 5].map(d => { const x = eq[n * 6 + d]; return x < 0 ? 0 : U[c][x]; });
  return { nodes, jmap, els, elOf, frames, ends, reac, balance, err, disp, warnings, ndof: N, deflection: (k, c) => deflection(model, els, elOf[k], ends, c) };
}

// tải hình thang trên phần tử → véc tơ cục bộ
function buildElement(model, e, ncase) {
  const { f } = e, l = e.b - e.a;
  e.l = l;
  const toLoc = v => f.ax.map(a => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]);
  const brk = [0, ...breaksOf(model, f).map(b => b - e.a).filter(b => b > 1 && b < l - 1), l];
  const np = model.sections[f.sec - 1].shape === 'NP', grid = [0];
  for (let i = 0; i + 1 < brk.length; i++) { const m = np ? 8 : 4; for (let q = 1; q <= m; q++) grid.push(brk[i] + (brk[i + 1] - brk[i]) * q / m); }
  e.loads = Array.from({ length: ncase }, () => []);
  for (const L of f.loads) {
    const a = Math.max(L.a, e.a), b = Math.min(L.b, e.b); if (b - a < 1e-6) continue;
    const q = x => L.p + (L.q - L.p) * (L.b > L.a ? (x - L.a) / (L.b - L.a) : 0);
    let dir, k = 1;
    if (L.dir <= 3) dir = [0, 1, 2].map(i => +(i === L.dir - 1));
    else if (L.dir <= 9) { const d = (L.dir - 4) % 3, g = [0, 0, 0]; g[d] = d === 2 ? -1 : 1; dir = toLoc(g); if (L.dir >= 7) k = Math.sqrt(Math.max(0, 1 - f.ax[0][d] ** 2)); }
    else { dir = toLoc([0, 0, -1]); if (L.dir === 11) k = Math.hypot(f.ax[0][0], f.ax[0][1]); }
    e.loads[L.pat - 1]?.push({ a: a - e.a, b: b - e.a, p: dir.map(d => d * k * q(a)), q: dir.map(d => d * k * q(b)) });
  }
  const gl = toLoc([0, 0, -1]);
  model.patterns.forEach((p, c) => {
    if (!p.selfWt) return;
    const pts = np ? grid : [0, l];
    for (let i = 0; i + 1 < pts.length; i++) { const A = mechAt(model, f, e.a + pts[i]), B = mechAt(model, f, e.a + pts[i + 1]); e.loads[c].push({ a: pts[i], b: pts[i + 1], p: gl.map(d => d * A.A * A.w * p.selfWt), q: gl.map(d => d * B.A * B.w * p.selfWt) }); }
  });
  // ma trận độ mềm công xôn (ngàm đầu i), tích phân Gauss
  const gset = new Set(grid); for (const c of e.loads) for (const q of c) { gset.add(q.a); gset.add(q.b); }
  const gr = [...gset].sort((a, b) => a - b).filter((x, i, a) => i === 0 || x - a[i - 1] > 1e-6);
  const s = { fa: 0, ft: 0, z: [0, 0, 0], y: [0, 0, 0] }, u0 = Array.from({ length: ncase }, () => new Float64Array(6));
  for (let i = 0; i + 1 < gr.length; i++) for (const [t, w] of G3) {
    const h = (gr[i + 1] - gr[i]) / 2, x = (gr[i + 1] + gr[i]) / 2 + t * h, W = w * h, m = mechAt(model, f, e.a + x), r = l - x;
    const a = W / (m.E * m.A), b = W / (m.E * m.I33), c = W / (m.E * m.I22), v2 = m.As2 > 0 ? W / (m.G * m.As2) : 0, v3 = m.As3 > 0 ? W / (m.G * m.As3) : 0, tt = W / (m.G * m.J);
    s.fa += a; s.ft += tt; s.z[0] += b * r * r + v2; s.z[1] += b * r; s.z[2] += b; s.y[0] += c * r * r + v3; s.y[1] -= c * r; s.y[2] += c;
    for (let k = 0; k < ncase; k++) {
      const n = cant(e.loads[k], x), u = u0[k];
      u[0] += a * n[0]; u[3] += tt * n[3];
      u[1] += b * r * n[5] + v2 * n[1]; u[5] += b * n[5];
      u[2] += -c * r * n[4] + v3 * n[2]; u[4] += c * n[4];
    }
  }
  const Kj = new Float64Array(36), dz = s.z[0] * s.z[2] - s.z[1] ** 2, dy = s.y[0] * s.y[2] - s.y[1] ** 2;
  Kj[0] = 1 / s.fa; Kj[21] = 1 / s.ft; Kj[7] = s.z[2] / dz; Kj[35] = s.z[0] / dz; Kj[11] = Kj[31] = -s.z[1] / dz;
  Kj[14] = s.y[2] / dy; Kj[28] = s.y[0] / dy; Kj[16] = Kj[26] = -s.y[1] / dy;
  const H = new Float64Array(36); for (let i = 0; i < 6; i++) H[i * 7] = 1; H[4 * 6 + 2] = -l; H[5 * 6 + 1] = l; // M_i = M_j + r×F
  const HK = mul(H, Kj), HKH = new Float64Array(36);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 6; k++) HKH[i * 6 + j] += HK[i * 6 + k] * H[j * 6 + k];
  const K = e.K = new Float64Array(144);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { K[i * 12 + j] = HKH[i * 6 + j]; K[i * 12 + 6 + j] = -HK[i * 6 + j]; K[(j + 6) * 12 + i] = -HK[i * 6 + j]; K[(i + 6) * 12 + 6 + j] = Kj[i * 6 + j]; }
  e.fef = u0.map((u, c) => {
    const p = new Float64Array(12), R = cant(e.loads[c], 0);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) p[6 + i] -= Kj[i * 6 + j] * u[j];
    for (let i = 0; i < 6; i++) { let v = 0; for (let j = 0; j < 6; j++) v += H[i * 6 + j] * p[6 + j]; p[i] = -v - R[i]; }
    return p;
  });
  const rel = []; if (e.relI & 1) rel.push(4); if (e.relI & 2) rel.push(5); if (e.relJ & 1) rel.push(10); if (e.relJ & 2) rel.push(11);
  for (const r of rel) {
    const d = K[r * 13]; if (Math.abs(d) < 1e-12) continue;
    const row = K.slice(r * 12, r * 12 + 12);
    for (const p of e.fef) { const q = p[r] / d; for (let i = 0; i < 12; i++) p[i] -= row[i] * q; }
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) K[i * 12 + j] -= row[i] * row[j] / d;
  }
}
const mul = (a, b) => { const o = new Float64Array(36); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 6; k++) o[i * 6 + j] += a[i * 6 + k] * b[k * 6 + j]; return o; };

// nội lực công xôn tại x do tải nằm từ x đến đầu j: [N,V2,V3,T,M2,M3]
function cant(loads, x) {
  const o = [0, 0, 0, 0, 0, 0];
  for (const L of loads) {
    const a = Math.max(L.a, x), b = L.b; if (b <= a) continue;
    const h = b - a, t = L.b > L.a ? (a - L.a) / (L.b - L.a) : 0;
    for (let d = 0; d < 3; d++) {
      const p = L.p[d] + (L.q[d] - L.p[d]) * t, q = L.q[d], R = (p + q) / 2 * h, M = R * (a - x) + h * h * (p + 2 * q) / 6;
      o[d] += R; if (d === 1) o[5] += M; else if (d === 2) o[4] -= M;
    }
  }
  return o;
}
const resultant = L => [0, 1, 2].map(d => (L.p[d] + L.q[d]) / 2 * (L.b - L.a));
function internal(e, p, c, x) {
  const o = cant(e.loads[c], x), r = e.l - x;
  for (let i = 0; i < 4; i++) o[i] += p[6 + i];
  o[4] += p[10] - r * p[8]; o[5] += p[11] + r * p[7];
  return o;
}
const vecToGlobal = (v, ax) => { const o = new Float64Array(12); for (let b = 0; b < 12; b += 3) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) o[b + i] += ax[k][i] * v[b + k]; return o; };
const vecToLocal = (v, ax) => { const o = new Float64Array(12); for (let b = 0; b < 12; b += 3) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) o[b + k] += ax[k][i] * v[b + i]; return o; };
function toGlobal(K, ax) {
  const T = new Float64Array(144), o = new Float64Array(144);
  for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b += 3) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) T[a * 12 + b + i] += K[a * 12 + b + k] * ax[k][i];
  for (let b = 0; b < 12; b++) for (let a = 0; a < 12; a += 3) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) o[(a + i) * 12 + b] += ax[k][i] * T[(a + k) * 12 + b];
  return o;
}

// chuyển vị tuyệt đối (toàn cục) dọc thanh cho một trường hợp tải: [{x, u:[ux,uy,uz]}]
function deflection(model, els, ids, ends, c) {
  const out = [];
  for (const id of ids) {
    const e = els[id], { p, u } = ends[id][c], n = 16, dx = e.l / n, th = [0, 0], v = [0, 0], pts = [[0, 0, 0]];
    const st = x => { const s = internal(e, p, c, x), m = mechAt(model, e.f, e.a + x); return [s[5] / (m.E * m.I33), -s[4] / (m.E * m.I22), m.As2 > 0 ? s[1] / (m.G * m.As2) : 0, m.As3 > 0 ? s[2] / (m.G * m.As3) : 0]; };
    let a = st(0);
    for (let i = 1; i <= n; i++) {
      const m = st((i - 0.5) * dx), b = st(i * dx);
      for (let d = 0; d < 2; d++) { // Simpson cho độ cong
        v[d] += th[d] * dx + dx * dx * (a[d] + 2 * m[d]) / 6 + dx * (a[2 + d] + 4 * m[2 + d] + b[2 + d]) / 6;
        th[d] += dx * (a[d] + 4 * m[d] + b[d]) / 6;
      }
      pts.push([i * dx, v[0], v[1]]); a = b;
    }
    const k = [(u[7] - u[1] - v[0]) / e.l, (u[8] - u[2] - v[1]) / e.l];
    for (const q of pts) {
      const t = q[0] / e.l, l = [u[0] + (u[6] - u[0]) * t, u[1] + q[1] + k[0] * q[0], u[2] + q[2] + k[1] * q[0]];
      out.push({ x: e.a + q[0], u: [0, 1, 2].map(i => e.f.ax[0][i] * l[0] + e.f.ax[1][i] * l[1] + e.f.ax[2][i] * l[2]) });
    }
  }
  return out;
}

// tổ hợp tuyến tính: combo → [{pat, sf}]
export function comboFactors(model, idx, depth = 0) {
  const c = model.combos[idx], v = new Float64Array(model.patterns.length); let ok = c.type === 0 && depth < 6;
  for (const it of c.items) {
    if (it.combo > 0) { const s = comboFactors(model, it.combo - 1, depth + 1); if (!s) ok = false; else s.forEach((x, i) => v[i] += x * it.sf); }
    else { const k = model.cases[it.kase - 1]; if (!k) { ok = false; continue; } for (const p of k.parts) v[p.pat - 1] += p.sf * it.sf; }
  }
  return ok ? v : null;
}
