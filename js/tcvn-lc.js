// TCVN 5575:2024 cho thép góc đơn (L) và thép chữ C. Đơn vị N, mm, MPa.
import { E0, phi, psiF, isBraced, webBeam } from './tcvn.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// φb của chữ C: F.7 với (F.3), (F.4) và Bảng F.1
export function phiC(s, Lef, fyd, mode) {
  const alpha = (isBraced(mode) ? 1.54 : 1) * s.It / s.Iy * (Lef / s.h) ** 2, psi = psiF(mode, alpha);
  const phi1 = psi * s.Iy / s.Ix * (s.h / Lef) ** 2 * E0 / fyd; return { alpha, psi, phi1, phib: Math.min(1, 0.7 * phi1) };
}
// φc uốn–xoắn khi nén đúng tâm, (9), (10) với cmax theo (D.3). Trục đối xứng của chữ C là x nên uốn–xoắn gắn với λx
// (hình loại 5 Bảng D.6, μ dùng λx); (10) viết λy cho chữ Π có trục đối xứng y. Hai chỗ in trong bản tiêu chuẩn không
// dùng được nguyên văn: (D.3) in (α − ay/b) luôn bằng 0, đúng phải là độ lệch tâm (= 0 khi nén đúng tâm);
// Bảng D.6 in (6η1 + η1)², đúng phải là (6η1 + 1)² theo Iω, Ix cho ngay ở D.6.3.
export function phiTF(s, lamx, lbx) {
  const h = s.h - s.tf, b = s.bf - s.tw / 2, n = b * s.tf / (h * s.tw), al = 4 * n * (3 * n + 1) / ((2 * n + 1) * (6 * n + 1)), om = n * (3 * n + 2) / (6 * n + 1) ** 2;
  const rho = (s.Ix + s.Iy) / (s.A * b * b) + al * al, mu = 8 * om + 0.156 * s.It * lamx ** 2 / (s.A * b * b), del = 4 * rho / mu;
  const cm = 2 / (1 + del + Math.sqrt((1 - del) ** 2 + 16 / mu * al * al)), p1 = 7.6 * cm / Math.max(lbx, 1e-6) ** 2;
  return { eta1: n, alA: al, om, rho, muT: mu, delT: del, cmT: cm, p1T: p1, phic: p1 <= 0.85 ? p1 : Math.min(1, 0.68 + 0.21 * p1) };
}
// ứng suất uốn lớn nhất của thép góc (uốn xiên, hệ trục không chính). Chiều đặt cánh trong ETABS không biết chắc
// nên xét cả hai dấu của My và lấy trị số bất lợi.
export function bendL(s, Mx, My) {
  const D = s.Ix * s.Iy - s.Ixy ** 2, P = [[-s.cx, -s.cy], [s.bf - s.cx, -s.cy], [s.bf - s.cx, s.tf - s.cy], [-s.cx, s.h - s.cy], [s.tw - s.cx, s.h - s.cy]]; let b = { sM: -1 };
  for (const m of [My, -My]) for (const [x0, y0] of P) { const v = ((Mx * s.Iy - m * s.Ixy) * y0 + (m * s.Ix - Mx * s.Ixy) * x0) / D; if (Math.abs(v) > b.sM) b = { sM: Math.abs(v), x0, y0, Mxd: Mx, Myd: m }; }
  return b;
}
export function checkLC(s, q, st, p) {
  const { fyd, fv, gc } = p, R = fyd * gc, v = { ...q }, out = [], k = Math.sqrt(fyd / E0), N = q.N, Nk = N > 1 ? N : 0, L = s.shape === 'L', aMx = Math.abs(q.Mx), aMy = Math.abs(q.My), add = (id, r) => out.push({ id, ratio: Number.isFinite(r) ? r : 99 });
  v.lamx = p.lx / s.ix; v.lamy = p.ly / s.iy; v.lbx = v.lamx * k; v.lby = v.lamy * k;
  v.sN = Math.abs(N) / s.A; v.r4 = p.fy > 440 ? v.sN * 1.3 / (p.fud * gc) : 0; // 7.1.1.1
  if (L) { Object.assign(v, bendL(s, q.Mx, q.My)); v.sig = v.sN + v.sM; add('strength', Math.max(v.sig / R, v.r4)); v.tau = 1.5 * Math.max(Math.abs(q.Vx) / (s.h * s.tw), Math.abs(q.Vy) / (s.bf * s.tf)); add('shear', v.tau / (fv * gc)); }
  else {
    v.sMx = aMx / s.Wx; v.sMy = aMy / s.Wy; v.sM = v.sMx + v.sMy; v.sig = v.sN + v.sM;
    // (106), (107): thép fy > 440 MPa, uốn quanh y (tiết diện không đối xứng); W nhỏ nhất: thiên về an toàn
    v.r106 = 0; if (p.fy > 440 && Nk && aMy > 0) { v.d107 = Math.max(1e-3, 1 - 0.1 * Nk * v.lby ** 2 / (s.A * fyd)); v.r106 = Math.abs(Nk / s.A - aMy / (v.d107 * s.Wy)) * 1.3 / (p.fud * gc); }
    add('strength', Math.max(v.sig / R, v.r4, v.r106));
    v.tau = Math.abs(q.Vx) * s.S / (s.Ix * s.tw); add('shear', v.tau / (fv * gc)); v.tauf = 1.5 * Math.abs(q.Vy) / (2 * s.Af); add('shearY', v.tauf / (fv * gc));
    v.s1 = v.sN + aMx * s.hw / 2 / s.Ix; v.t1 = Math.abs(q.Vx) * s.Sf / (s.Ix * s.tw); v.sred = Math.hypot(v.s1, Math.sqrt(3) * v.t1); add('reduced', 0.87 * v.sred / R);
  }
  // Bảng 7: thép góc đơn mất ổn định quanh trục chính (imin) loại b, quanh trục song song cánh loại c
  const held = !L && !!p.contY && !st.freeC; v.held = held; v.curvex = 'c'; v.curvey = L ? 'b' : 'c';
  v.phix = phi(v.lbx, 'c'); v.phiy0 = phi(v.lby, v.curvey); v.phiy = v.phiy0; /* giữ một cánh chỉ miễn φb; khi nén cánh kia vẫn tự do, tiêu chuẩn không có công thức cho chữ C */ v.phimin = Math.min(v.phix, v.phiy);
  if (!L) { const b = phiC(s, Math.max(p.Lb, 1), fyd, p.ltb); v.alphaB = b.alpha; v.psi = b.psi; v.phi1 = b.phi1; v.phib = held ? 1 : b.phib; v.lw = s.hw / s.tw * k; }
  const lm = Math.max(v.lbx, v.lby);
  if (Nk) {
    v.Ar = s.A; v.webCase = 'axial';
    if (!L) { v.luw = lm <= 1 ? 1.2 : Math.min(1.6, 1 + 0.2 * lm); if (v.lw > v.luw) { v.hd = Math.min(s.hw, s.tw * v.luw / k); v.Ad = v.Ar = s.A - (s.hw - v.hd) * s.tw; if (v.lw > 2 * v.luw) add('web', v.lw / (2 * v.luw)); } }
    v.axial = Nk / (v.phimin * v.Ar * R); add('axial', v.axial);
    let ph = v.phimin; if (!L) { Object.assign(v, phiTF(s, v.lamx, v.lbx)); v.r9 = Nk / (v.phic * v.Ar * R); add('torsion', v.r9); ph = Math.min(ph, v.phic); }
    const m = L ? bendL(s, Math.abs(st.Mx108), Math.abs(st.My)) : null; v.Mxs = Math.abs(st.Mx108); v.Mys = Math.abs(st.My); if (L) { v.sMs = m.sM; v.sb = { x0: m.x0, y0: m.y0, Mxd: m.Mxd, Myd: m.Myd }; } else v.sMs = v.Mxs / (v.phib * s.Wx) + v.Mys / s.Wy;
    if (v.sMs > 0.5) add('interact', Nk / (ph * v.Ar * R) + v.sMs / R);
    v.kf = 1;
    if (L) { v.lf = Math.max((s.h - s.tf) / s.tw, (s.bf - s.tw) / s.tf) * k; v.luf = 0.4 + 0.07 * clamp(lm, 0.8, 4); }
    else { // (37); nén lệch tâm thêm (133), (134) của Bảng 24
      v.mx = v.Mxs * s.A / (Nk * s.Wx); v.my = v.Mys * s.A / (Nk * s.Wy); v.lf = (s.bf - s.tw) / s.tf * k; v.luf = 0.43 + 0.08 * clamp(lm, 0.8, 4);
      if (v.mx >= 0.01) v.luf = Math.min(v.luf, 0.36 + 0.1 * clamp(v.lbx, 0.8, 4)); if (v.my >= 0.01) v.luf = Math.min(v.luf, 0.36 + 0.1 * clamp(v.lby, 0.8, 4));
    }
    add('flange', v.lf / v.luf);
  } else if (!L && aMx + aMy > 0) {
    v.r69 = (aMx / (v.phib * s.Wx) + aMy / s.Wy) / R; add('ltb', v.r69);
    // cánh (96), bụng 8.5.1, (79): áp dụng như dầm chữ I; ccr lấy trị số nhỏ nhất của Bảng 13
    v.lf = (s.bf - s.tw) / s.tf * k; v.sc = Math.min(p.fyf, Math.max(v.sM / gc, 1)); v.luf = 0.5 * Math.sqrt(p.fyf / v.sc); v.kf = 1; add('flange', v.lf / v.luf);
    v.lwb = v.lw; if (v.lwb > 3.5) add('webBeam', webBeam(v, s, q, p, 1, 30));
  }
  if (!L) { v.stiffB = !Nk && v.lw > 3.2; v.stiffC = Nk > 0 && v.lw >= 2.3; }
  return { checks: out, v };
}
