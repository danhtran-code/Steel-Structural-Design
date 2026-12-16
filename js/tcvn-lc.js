// TCVN 5575:2024 cho thép góc đơn (L) và thép chữ C. Đơn vị N, mm, MPa.
import { E0, phi } from './tcvn.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// φb của chữ C: F.7 với (F.3), (F.4) và Bảng F.1
export function phiC(s, Lef, fyd, mode) {
  const km = { midP: 1.75, midQ: 1.14 }[mode] || 1, br = mode === 'braced' || km > 1, alpha = (br ? 1.54 : 1) * s.It / s.Iy * (Lef / s.h) ** 2, A = clamp(alpha, 0.1, 400);
  const psi = br ? km * (A <= 40 ? 2.25 + 0.07 * A : 3.6 + 0.04 * A - 3.5e-5 * A * A) : mode === 'udl' ? 1.13 * (Math.sqrt(0.95 * A + 6.09 * 0.46 ** 2 + 5.78) - 2.47 * 0.46) : Math.sqrt(0.95 * A + 5.78);
  const phi1 = psi * s.Iy / s.Ix * (s.h / Lef) ** 2 * E0 / fyd; return { alpha, psi, phi1, phib: Math.min(1, 0.7 * phi1) };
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
  v.sN = Math.abs(N) / s.A;
  if (L) { Object.assign(v, bendL(s, q.Mx, q.My)); v.sig = v.sN + v.sM; add('strength', v.sig / R); v.tau = 1.5 * Math.max(Math.abs(q.Vx) / (s.h * s.tw), Math.abs(q.Vy) / (s.bf * s.tf)); add('shear', v.tau / (fv * gc)); }
  else {
    v.sMx = aMx / s.Wx; v.sMy = aMy / s.Wy; v.sM = v.sMx + v.sMy; v.sig = v.sN + v.sM; add('strength', v.sig / R);
    v.tau = Math.abs(q.Vx) * s.S / (s.Ix * s.tw); add('shear', v.tau / (fv * gc)); v.tauf = 1.5 * Math.abs(q.Vy) / (2 * s.Af); add('shearY', v.tauf / (fv * gc));
    v.s1 = v.sN + aMx * s.hw / 2 / s.Ix; v.t1 = Math.abs(q.Vx) * s.Sf / (s.Ix * s.tw); v.sred = Math.hypot(v.s1, Math.sqrt(3) * v.t1); add('reduced', 0.87 * v.sred / R);
  }
  v.lamx = p.lx / s.ix; v.lamy = p.ly / s.iy; v.lbx = v.lamx * k; v.lby = v.lamy * k; v.curvex = v.curvey = 'c';
  v.phix = phi(v.lbx, 'c'); v.phiy = p.contY ? 1 : phi(v.lby, 'c'); v.phimin = Math.min(v.phix, v.phiy);
  if (!L) { const b = phiC(s, Math.max(p.Lb, 1), fyd, p.ltb); v.alphaB = b.alpha; v.psi = b.psi; v.phi1 = b.phi1; v.phib = p.contY ? 1 : b.phib; }
  const lm = Math.max(v.lbx, v.lby);
  if (Nk) {
    v.Ar = s.A; v.webCase = 'axial';
    if (!L) { v.lw = s.hw / s.tw * k; v.luw = lm <= 1 ? 1.2 : Math.min(1.6, 1 + 0.2 * lm); if (v.lw > v.luw) { v.hd = Math.min(s.hw, s.tw * v.luw / k); v.Ad = v.Ar = s.A - (s.hw - v.hd) * s.tw; if (v.lw > 2 * v.luw) add('web', v.lw / (2 * v.luw)); } }
    v.axial = Nk / (v.phimin * v.Ar * R); add('axial', v.axial);
    const m = L ? bendL(s, Math.abs(st.Mx108), Math.abs(st.My)) : null; v.Mxs = Math.abs(st.Mx108); v.Mys = Math.abs(st.My); if (L) { v.sMs = m.sM; v.sb = { x0: m.x0, y0: m.y0, Mxd: m.Mxd, Myd: m.Myd }; } else v.sMs = v.Mxs / (v.phib * s.Wx) + v.Mys / s.Wy;
    if (v.sMs > 0.5) add('interact', Nk / (v.phimin * v.Ar * R) + v.sMs / R);
    v.lf = L ? (Math.max(s.h, s.bf) - Math.min(s.tw, s.tf)) / Math.min(s.tw, s.tf) * k : (s.bf - s.tw) / s.tf * k; v.luf = L ? 0.4 + 0.07 * clamp(lm, 0.8, 4) : 0.43 + 0.08 * clamp(lm, 0.8, 4); v.kf = 1; add('flange', v.lf / v.luf);
  } else if (!L && aMx + aMy > 0) { v.r69 = (aMx / (v.phib * s.Wx) + aMy / s.Wy) / R; add('ltb', v.r69); }
  return { checks: out, v };
}
