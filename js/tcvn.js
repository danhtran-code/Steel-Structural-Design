// Công thức TCVN 5575:2024. Đơn vị: N, mm, MPa (nội lực vào kN, kN·mm được đổi ở design.js).
export const E0 = 2.06e5, G0 = 0.79e5;

// Bảng 3 và Phụ lục M: [tên, fu, [[t_max, fy]...], γm mặc định]
export const GRADES = [
  ['S235', 360, [[16, 235], [40, 225], [100, 215]], 1.05], ['S275', 410, [[16, 275], [40, 265], [63, 255], [80, 245], [100, 235]], 1.05],
  ['S355', 470, [[16, 355], [40, 345], [63, 335], [80, 325], [100, 315]], 1.05], ['S450', 550, [[16, 450], [40, 430], [63, 410], [80, 390], [100, 380]], 1.05],
  ['HR235', 330, [[16, 235]], 1.05], ['HR275', 370, [[16, 275]], 1.05], ['HR355', 450, [[16, 355]], 1.05],
  ['GS400', 400, [[16, 245], [40, 235]], 1.05], ['WS400', 400, [[16, 245], [40, 235]], 1.05], ['GS490', 490, [[16, 285], [40, 275]], 1.05],
  ['WS490', 490, [[16, 325], [40, 315]], 1.05], ['WS520', 520, [[16, 365], [40, 355]], 1.05], ['WS570', 570, [[16, 460], [40, 450]], 1.05],
  ['SS400', 400, [[16, 245], [40, 235]], 1.1], ['SS490', 490, [[16, 285], [40, 275]], 1.1], ['SS540', 540, [[16, 400], [40, 390]], 1.1],
  ['SM400', 400, [[16, 245], [40, 235]], 1.1], ['SM490', 490, [[16, 325], [40, 315]], 1.1], ['SM490Y', 490, [[16, 365], [40, 355]], 1.1],
  ['SM520', 520, [[16, 365], [40, 355]], 1.1], ['SM570', 570, [[16, 460], [40, 450]], 1.1],
  ['Q235', 375, [[16, 235], [40, 225]], 1.1], ['Q275', 490, [[16, 275], [40, 265]], 1.1], ['A36', 400, [[100, 250]], 1.1],
].map(([name, fu, fy, gm]) => ({ name, fu, fy, gm }));
export const gradeFy = (g, t) => (g.fy.find(([m]) => t <= m) || g.fy[g.fy.length - 1])[1];

// (7), (8), Bảng 7, Bảng 31
const CURVE = { a: [0.03, 0.06, 3.8], b: [0.04, 0.09, 4.4], c: [0.04, 0.14, 5.8] };
export function phi(l, curve) {
  if (l <= 0) return 1;
  const [a, b, lim] = CURVE[curve];
  if (l < 0.6 && curve !== 'c') return 1;
  if (l < 0.4) return 1;
  const d = 9.87 * (1 - a + b * l) + l * l, f = 0.5 * (d - Math.sqrt(d * d - 39.48 * l * l)) / (l * l);
  return Math.min(1, l > lim ? Math.min(f, 7.6 / (l * l)) : f);
}

// Bảng D.3
export const PE_M = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9, 10, 12, 14, 17, 20];
export const PE_L = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9];
export const PE = `967 922 850 782 722 669 620 577 538 469 417 370 337 307 280 260 237 222 210 183 164 150 125 106 90 77
925 854 778 711 653 600 563 520 484 427 382 341 307 283 259 240 225 209 196 175 157 142 121 103 86 74
875 804 716 647 593 548 507 470 439 388 347 312 283 262 240 223 207 195 182 163 148 134 114 99 82 70
813 742 653 587 536 496 457 425 397 352 315 286 260 240 222 206 193 182 170 153 138 125 107 94 79 67
742 672 587 526 480 442 410 383 357 317 287 262 238 220 204 190 178 168 158 144 130 118 101 90 76 65
667 597 520 465 425 395 365 342 320 287 260 238 217 202 187 175 166 156 147 135 123 112 97 86 73 63
587 522 455 408 375 350 325 303 287 258 233 216 198 183 172 162 153 145 137 125 115 106 92 82 69 60
505 447 394 356 330 309 289 270 256 232 212 197 181 168 158 149 140 135 127 118 108 98 88 78 66 57
418 382 342 310 288 272 257 242 229 208 192 178 165 155 146 137 130 125 118 110 101 93 83 75 64 55
354 326 295 273 253 239 225 215 205 188 175 162 150 143 135 126 120 117 111 103 95 88 79 72 62 53
302 280 256 240 224 212 200 192 184 170 158 148 138 132 124 117 112 108 104 95 89 84 75 69 60 51
258 244 223 210 198 190 178 172 166 153 145 137 128 120 115 109 104 100
223 213 196 185 176 170 160 155 149 140 132 125 117 112 106 101 97 94
194 186 173 163 157 152 145 141 136 127 121 115 108 102 98 94 91 87
152 146 138 133 128 121 117 115 113 106 100 95 91 87 83 81 78 76
122 117 112 107 103 100 98 96 93`.split('\n').map(r => r.split(' ').map(v => +v / 1000));
// φe theo λ̄, mef; giữa m=0 và 0,1 nội suy từ φ; ngoài phạm vi bảng: ngoại suy thiên về an toàn
export function phiE(l, m, ph) {
  if (m <= 0) return ph;
  const M = Math.min(m, 20), L = Math.min(9, Math.max(0.5, l));
  const row = r => {
    const t = PE[r], n = t.length; let k = 0;
    if (M <= PE_M[0]) return t[0];
    if (M >= PE_M[n - 1]) return n === 26 ? t[n - 1] : t[n - 1] * (1 + PE_M[n - 1]) / (1 + M); // ô trống của bảng
    while (PE_M[k + 1] < M) k++;
    return t[k] + (t[k + 1] - t[k]) * (M - PE_M[k]) / (PE_M[k + 1] - PE_M[k]);
  };
  let r = 0; while (r < PE_L.length - 2 && PE_L[r + 1] < L) r++;
  let v = row(r) + (row(r + 1) - row(r)) * (L - PE_L[r]) / (PE_L[r + 1] - PE_L[r]);
  if (m > 20) v *= 21 / (1 + m);
  if (l > 9) v *= 81 / (l * l);
  if (m < 0.1) v = ph + (Math.min(v, ph) - ph) * m / 0.1;
  return Math.min(v, ph);
}

// Bảng D.2
const tri = (r, a, b, c) => r <= 0.25 ? a : r <= 0.5 ? a + (b - a) * (r - 0.25) / 0.25 : r < 1 ? b + (c - b) * (r - 0.5) / 0.5 : c;
export function eta(type, l, m, r) {
  const M = Math.min(Math.max(m, 0.1), 20);
  if (type === 4) return l <= 5 && M <= 5 ? 1.35 - 0.05 * M - 0.01 * (5 - M) * l : 1.10;
  if (type === 5) {
    if (l > 5) return tri(r, 1.2, 1.25, 1.3);
    return M <= 5 ? tri(r, 1.45 - 0.05 * M - 0.01 * (5 - M) * l, 1.75 - 0.1 * M - 0.02 * (5 - M) * l, 1.9 - 0.1 * M - 0.02 * (6 - M) * l) : tri(r, 1.2, 1.25, 1.4 - 0.02 * l);
  }
  if (type === 8) return l <= 5 && M <= 5 ? tri(r, 0.75 + 0.05 * M + 0.01 * (5 - M) * l, 0.5 + 0.1 * M + 0.02 * (5 - M) * l, 0.25 + 0.15 * M + 0.03 * (5 - M) * l) : 1;
  return 1;
}

// Phụ lục F – φb của dầm chữ I hai trục đối xứng. mode: 'braced' (≥2 điểm giằng), 'midP'/'midQ' (một điểm giằng giữa nhịp, lực tập trung giữa nhịp / tải đều ở cánh nén), 'pure' (mômen đều), 'udl' (tải đều đặt ở cánh nén)
export function phiB(s, Lef, fyd, mode) {
  const km = { midP: 1.75, midQ: 1.14 }[mode] || 1, braced = mode === 'braced' || km > 1, hm = braced ? s.h - s.tf : s.h, k = braced ? 8 : 4, h = s.h - s.tf;
  const al = k * (Lef * s.tf / (hm * s.bf)) ** 2 * (1 + 0.5 * hm * s.tw ** 3 / (s.bf * s.tf ** 3));
  const A = Math.min(400, Math.max(0.1, al));
  const psi = braced ? km * (A <= 40 ? 2.25 + 0.07 * A : 3.6 + 0.04 * A - 3.5e-5 * A * A)
    : mode === 'udl' ? 1.13 * (Math.sqrt(0.95 * A + 6.09 * 0.46 ** 2 + 5.78) - 2.47 * 0.46) : Math.sqrt(0.95 * A + 5.78);
  const p1 = psi * s.Iy / s.Ix * (h / Lef) ** 2 * E0 / fyd;
  return { alpha: al, psi, phi1: p1, phib: p1 <= 0.85 ? p1 : Math.min(1, 0.68 + 0.21 * p1) };
}
// 8.4.4, Bảng 12 (72): không cần kiểm tra ổn định tổng thể khi λ̄b ≤ λ̄ub
export function lbLimit(s) { const bt = Math.max(15, s.bf / s.tf); return 0.41 + 0.0032 * bt + (0.73 - 0.016 * bt) * s.bf / (s.h - s.tf); }

// cmax (D.1), chữ I hai trục đối xứng
export function cMax(s, ly, mx) {
  const h = s.h - s.tf, rho = (s.Ix + s.Iy) / (s.A * h * h), om = 0.25;
  const mu = 8 * om + 0.156 * s.It * ly * ly / (s.A * h * h), del = 4 * rho / mu, ex = mx * s.Wx / s.A;
  return 2 / (1 + del + Math.sqrt((1 - del) ** 2 + 16 / mu * (ex / h) ** 2));
}
// hệ số c, (111)–(113)
export function cFactor(s, mx, lyb, ly, phiy, phib) {
  const al = m => m <= 1 ? 0.7 : 0.65 + 0.05 * Math.min(m, 5), be = lyb <= 3.14 ? 1 : Math.sqrt(phi(3.14, 'c') / phiy);
  const f = m => Math.min(1, be / (1 + al(m) * m)), g = m => 1 / (1 + m * phiy / phib);
  let c = mx <= 5 ? f(mx) : mx >= 10 ? g(mx) : f(5) * (2 - 0.2 * mx) + g(10) * (0.2 * mx - 1);
  const cm = lyb > 3.14 ? cMax(s, ly, mx) : null;
  if (cm !== null) c = Math.min(c, cm);
  return { c: Math.min(1, Math.max(0.3, c)), cm, alphaC: mx <= 5 ? al(mx) : null, betaC: be };
}

// λ̄uw nén đúng tâm (Bảng 9) và λ̄uf (36)
export const luwAxial = (l, box) => box ? (l <= 1 ? 1.2 : Math.min(1.6, 1 + 0.2 * l)) : l <= 2 ? 1.3 + 0.15 * l * l : Math.min(2.3, 1.2 + 0.35 * l);
export const lufAxial = l => 0.36 + 0.1 * Math.min(4, Math.max(0.8, l));
const interp = (x, X, Y) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Y[Y.length - 1]; };
export const ccr18 = a => interp(a, [1, 1.2, 1.4, 1.6, 1.8, 2], [10.2, 12.7, 15.5, 20, 25.5, 30]);
export const ccr13 = d => interp(d, [0.8, 1, 2, 4, 6, 10, 30], [30, 31.5, 33.3, 34.6, 34.8, 35.1, 35.5]);

// ---- Kiểm tra một mặt cắt với một tổ hợp.
// s: tiết diện; q: {N (nén +), Mx, My, Vx(=V2), Vy(=V3)} tại mặt cắt; st: {Mx108, Mx110, My} mômen dùng cho ổn định
// p: {fyd, fud, fv, fyf, gc, lx, ly (chiều dài tính toán), Lb (khoảng cách giằng cánh nén), ltb, a (bước sườn), cont, phix...}
// Trả về {checks:[{id, ratio}], v: giá trị trung gian}
export function checkPoint(s, q, st, p, member) {
  const { fyd, fv, gc } = p, v = { ...q }, out = [], R = fyd * gc, add = (id, ratio) => { if (Number.isFinite(ratio)) out.push({ id, ratio }); else out.push({ id, ratio: 99 }); };
  const I = s.shape === 'I', box = s.shape === 'BOX', pipe = s.shape === 'PIPE', N = q.N, aMx = Math.abs(q.Mx), aMy = Math.abs(q.My);
  const k = Math.sqrt(fyd / E0);
  // độ bền
  if (pipe) {
    v.M = Math.hypot(q.Mx, q.My); v.sig = Math.abs(N) / s.A + v.M / s.Wx; add('strength', v.sig / R);
    v.tau = 2 * Math.hypot(q.Vx, q.Vy) / s.A; add('shear', v.tau / (fv * gc));
  } else {
    v.sN = Math.abs(N) / s.A; v.sMx = aMx / s.Wx; v.sMy = aMy / s.Wy; v.sig = v.sN + v.sMx + v.sMy; add('strength', v.sig / R);
    const tw = box ? 2 * s.tw : s.tw;
    v.tau = Math.abs(q.Vx) * s.S / (s.Ix * tw); add('shear', v.tau / (fv * gc));
    v.tauf = 1.5 * Math.abs(q.Vy) / (2 * s.Af); add('shearY', v.tauf / (fv * gc));
    v.s1 = Math.abs(N) / s.A + aMx * s.hw / 2 / s.Ix; v.t1 = Math.abs(q.Vx) * s.Sf / (s.Ix * tw); v.sred = Math.sqrt(v.s1 ** 2 + 3 * v.t1 ** 2); add('reduced', 0.87 * v.sred / R);
  }
  if (!member) return { checks: out, v };
  // ---- ổn định
  v.lamx = p.lx / s.ix; v.lamy = p.ly / s.iy; v.lbx = v.lamx * k; v.lby = v.lamy * k;
  const cx = pipe ? 'a' : 'b', cy = pipe ? 'a' : box ? 'b' : 'c'; v.curvex = cx; v.curvey = cy;
  v.phix = phi(v.lbx, cx); v.phiy = p.contY ? 1 : phi(v.lby, cy); v.phimin = Math.min(v.phix, v.phiy);
  v.Mxs = Math.abs(st.Mx108); v.Mxc = Math.abs(st.Mx110); v.Mys = Math.abs(st.My);
  let Nk = N > 1 ? N : 0, beamLike = true;
  if (Nk) {
    v.axial = Nk / (v.phimin * s.A * R);
    v.mx = v.Mxs * s.A / (Nk * s.Wx); v.my = v.Mys * s.A / (Nk * s.Wy); v.mxc = v.Mxc * s.A / (Nk * s.Wx);
    const r = pipe ? 1 : s.Af / s.Aw;
    if (pipe) { v.mx = Math.hypot(v.mx, v.my); v.lbm = Math.max(v.lbx, v.lby); v.etax = eta(4, v.lbm, v.mx, 1); v.mef = v.etax * v.mx; v.phiex = phiE(v.lbm, v.mef, v.phimin); beamLike = false; }
    else if (box) { v.etax = eta(5, v.lbx, v.mx, r); v.etay = eta(5, v.lby, v.my, s.hw * s.tw / (2 * s.Af)); v.mef = v.etax * v.mx; v.mefy = v.etay * v.my; beamLike = v.mef > 20 || v.mefy > 20; }
    else { v.etax = eta(5, v.lbx, v.mx, r); v.AfAwY = s.Aw / (2 * s.Af); v.etay = eta(8, v.lby, v.my, v.AfAwY); /* loại 8: Af là bản bụng, Aw là hai cánh */ v.mef = v.etax * v.mx; v.mefy = v.etay * v.my; beamLike = v.mef > 20 || v.mefy > 20; }
    v.AfAw = r;
    const small = !pipe && v.mx < 0.1 && v.my < 0.1;
    // ổn định cục bộ → diện tích tính toán
    let Ar = s.A, Ar110 = s.A; v.Ar = Ar;
    if (!pipe) {
      v.lw = s.hw / s.tw * k;
      const lmax = Math.max(v.lbx, v.lby), uwa = luwAxial(Math.max(lmax, 0), box);
      if (v.mx < 0.1 || box) { v.luw = uwa; v.webCase = 'axial'; }
      else {
        const u1 = v.lbx < 2 ? 1.3 + 0.15 * v.lbx ** 2 : Math.min(3.1, 1.2 + 0.35 * v.lbx);
        const sN = Nk / s.A, sM = v.Mxs * s.hw / 2 / s.Ix, s1 = sN + sM, s2 = sN - sM; v.alphaW = (s1 - s2) / s1; v.sig1 = s1;
        const cc = ccr18(Math.max(1, v.alphaW)), be = 0.15 * cc * Math.abs(q.Vx) / (s.hw * s.tw) / s1, aw = Math.max(1, v.alphaW);
        const u2 = Math.min(0.7 + 2.4 * aw, 1.42 * Math.sqrt(cc * R / (s1 * (2 - aw + Math.sqrt(aw * aw + 4 * be * be)))));
        const uA = v.mx < 1 ? uwa + (u1 - uwa) * v.mx : u1;
        const t = v.alphaW <= 0.5 ? 0 : v.alphaW >= 1 ? 1 : (v.alphaW - 0.5) / 0.5; // 0,5<α<1: nội suy
        v.luw1 = uA; v.luw2 = u2; v.webCase = 'ecc';
        v.webT = t;
        v.luw = beamLike ? 3.5 : uA;
      }
    }
    v.beamLike = beamLike;
    const fe = () => {
      if (pipe) { v.r108 = Nk / (v.phiex * s.A * R); return; }
      if (box) {
        v.phiex = phiE(v.lbx, v.mef, v.phix); v.phiey = phiE(v.lby, v.mefy, v.phiy); v.dx = v.lbx <= 1 ? 1 : 1 - 0.1 * Nk * v.lbx ** 2 / (s.A * fyd); v.dy = v.lby <= 1 ? 1 : 1 - 0.1 * Nk * v.lby ** 2 / (s.A * fyd);
        v.r119 = Math.max(Nk / (v.phiey * Ar * R) + v.Mxs / (Math.max(v.dx, 1e-3) * s.Wx * R), Nk / (v.phiex * Ar * R) + v.Mys / (Math.max(v.dy, 1e-3) * s.Wy * R)) ; return;
      }
      v.phiex = phiE(v.lbx, v.mef, v.phix); v.r108 = Nk / (v.phiex * Ar * R);
      const b = phiB(s, Math.max(p.Lb, 1), fyd, 'braced'); v.phibc = b.phib;
      const c = cFactor(s, v.mxc, v.lby, v.lamy, v.phiy, b.phib); v.c = c.c; v.cmax = c.cm; v.alphaC = c.alphaC; v.betaC = c.betaC;
      v.r110 = p.contY ? 0 : Nk / (v.c * v.phiy * Ar110 * R);
      if (v.my > 0.01) { v.phiey = phiE(v.lby, v.mefy, v.phiy); v.phiexy = v.phiey * (0.6 * Math.cbrt(v.c) + 0.4 * Math.sqrt(Math.sqrt(v.c))); v.r115 = Nk / (v.phiexy * Ar * R); }
    };
    if (!pipe && !box && !beamLike) {
      fe();
      // (130): xác định lại λ̄uw theo mức sử dụng, rồi tính lại với Ad nếu bụng vượt giới hạn
      if (v.webCase === 'ecc') {
        const t108 = v.r108, inPlane = v.c * v.phiy > v.phiex; v.webGov = inPlane ? '(108)' : '(110)';
        let u = inPlane ? v.luw1 : v.luw2;
        if (inPlane && v.luw2 > v.luw1) u = t108 >= 1 ? v.luw1 : t108 >= 0.8 ? v.luw1 + 5 * (v.luw2 - v.luw1) * (1 - t108) : v.luw2;
        u = v.luw1 + (u - v.luw1) * v.webT;
        v.luw = v.mx > 10 ? u + (3.5 - u) * Math.min(1, (v.mx - 10) / 10) : u; // 9.4.3: 10 < mx ≤ 20 nội suy với dầm
      }
    }
    if (!pipe) {
      const u = v.luw;
      if (v.lw > u) {
        const lc = Math.min(3.5, v.webCase === 'axial' ? Math.max(v.lbx, v.lby) : v.lbx);
        v.hd = Math.min(s.hw, Math.max(0, s.tw * (u - (v.lw / u - 1) * (box ? u - 2.9 - 0.2 * Math.min(2.3, lc) + 0.7 * v.lw : u - 1.2 - 0.15 * lc)) / k)); // (33), (34)
        v.Ad = s.A - (box ? 2 : 1) * (s.hw - v.hd) * s.tw; Ar = v.Ad; if ((v.alphaW ?? 0) <= 0.5) Ar110 = v.Ad;
        if (v.lw > 2 * u) add('web', v.lw / (2 * u));
      }
      v.Ar = Ar; v.Ar110 = Ar110; v.axial = Nk / (v.phimin * Ar * R);
      if (!beamLike) fe();
    } else fe();
    add('axial', v.axial);
    if (!small && !beamLike) {
      if (pipe) add('inplane', v.r108);
      else if (box) add('box', v.r119);
      else { if (v.mx >= 0.1) { add('inplane', v.r108); if (!p.contY) add('outplane', v.r110); } if (v.my >= 0.1 && !p.contY) add('biaxial', v.r115); }
    }
    // cánh
    if (I && !beamLike) {
      v.lf = (s.bf - s.tw) / 2 / s.tf * k; const lfx = Math.min(4, Math.max(0.8, v.mx < 0.1 ? Math.max(v.lbx, v.lby) : v.lbx)), uc = lufAxial(lfx);
      v.luf = v.mx <= 5 ? uc - 0.01 * (1.5 + 0.7 * lfx) * v.mx : null;
      const sc = Math.max(v.sN + v.sMx + v.sMy, 1), ub = 0.5 * Math.sqrt(p.fyf / sc);
      if (v.luf === null) { const u5 = uc - 0.05 * (1.5 + 0.7 * lfx); v.luf = v.mx >= 20 ? ub : u5 + (ub - u5) * (v.mx - 5) / 15; }
      // 9.4.9: khi tiết diện chọn theo độ mảnh, nâng giới hạn
      v.kf = Math.min(1.25, Math.max(1, Math.sqrt(1 / Math.max(v.axial, v.r108 || 0, v.r110 || 0, v.r115 || 0, 0.01))));
      add('flange', v.lf / (v.luf * v.kf));
    } else if (box && !beamLike) { v.lf = s.bi / s.tf * k; v.luf = luwAxial(v.lbx, true); v.kf = 1; add('flange', v.lf / v.luf); }
  }
  // ---- cấu kiện chịu uốn (N kéo, N = 0, hoặc mef > 20)
  if (beamLike && I && aMx + aMy > 0) {
    v.lw = s.hw / s.tw * k;
    v.lb = p.Lb / s.bf * k; v.lub = lbLimit(s); const b = phiB(s, Math.max(p.Lb, 1), fyd, p.ltb); Object.assign(v, { alphaB: b.alpha, psi: b.psi, phi1: b.phi1, phib: b.phib });
    v.ltbNA = p.contY || (['braced', 'midP', 'midQ'].includes(p.ltb) && v.lb <= v.lub && s.h / s.bf <= 6);
    if (v.ltbNA) v.phib = 1;
    v.r69 = (Nk / s.A + aMx / (v.phib * s.Wx) + aMy / s.Wy) / R; add('ltb', v.r69);
    v.lf = (s.bf - s.tw) / 2 / s.tf * k; v.sc = Math.max((v.sMx + v.sMy + (Nk ? v.sN : 0)) / gc, 1); v.luf = 0.5 * Math.sqrt(p.fyf / v.sc); v.kf = 1;
    add('flange', v.lf / v.luf);
    // bụng dầm (79)
    v.lwb = v.lw;
    if (v.lwb > 3.5) {
      const a = p.a > 0 ? p.a : Math.max(p.ly, s.hw), mu = Math.max(a, s.hw) / Math.min(a, s.hw), d = Math.min(a, s.hw);
      v.mu = mu; v.ld = d / s.tw * k; v.del = 0.8 * s.bf / s.hw * (s.tf / s.tw) ** 3; v.ccr = ccr13(v.del);
      v.scr = v.ccr * fyd / v.lwb ** 2; v.tcr = 10.3 * (1 + 0.76 / mu ** 2) * fv / v.ld ** 2; v.tm = Math.abs(q.Vx) / (s.tw * s.hw); v.sw = aMx * s.hw / 2 / s.Ix + (Nk ? Nk / s.A : 0);
      v.r79 = Math.hypot(v.sw / v.scr, v.tm / v.tcr) / gc; add('webBeam', v.r79);
    }
    v.stiff = v.lwb > 3.2;
  } else if (beamLike && box && aMx > 0) { v.lf = s.bi / s.tf * k; v.sc = Math.max(v.sig, 1); v.luf = 1.5 * Math.sqrt(p.fyf / v.sc); v.kf = 1; add('flange', v.lf / v.luf); }
  return { checks: out, v };
}

export const CHECKS = {
  strength: ['Độ bền pháp tuyến', '(40), (42), (105)'], shear: ['Độ bền cắt bụng', '(41)'], shearY: ['Độ bền cắt cánh', '(53), (54)'], reduced: ['Ứng suất tương đương', '(43a)'],
  axial: ['Ổn định nén đúng tâm', '(6)'], inplane: ['Ổn định trong mặt phẳng uốn', '(108)'], outplane: ['Ổn định ngoài mặt phẳng uốn', '(110)'], biaxial: ['Ổn định nén uốn hai phương', '(115)'], box: ['Ổn định hộp nén uốn', '(119), (120)'],
  interact: ['Nén và uốn đồng thời (cộng tuyến tính)', 'Thiên về an toàn'], ltb: ['Ổn định tổng thể khi uốn', '(68), (69)'], flange: ['Ổn định cục bộ bản cánh', '(36), (96), (131)'], web: ['Độ mảnh bản bụng', '7.3, 9.4'], webBeam: ['Ổn định bản bụng dầm', '(79)'],
  slender: ['Độ mảnh giới hạn', '10.4'], defl: ['Độ võng', 'TCVN 2737:2023'], drift: ['Chuyển vị ngang đỉnh cột', 'TCVN 2737:2023'],
};
