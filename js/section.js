// Đặc trưng hình học tiết diện. Đơn vị mm.
// Trục x-x của TCVN = trục 3 của ETABS (trục khoẻ), y-y = trục 2.

export function sectionFromDims(shape, d) {
  const { h, bf, tf, tw } = d;
  if (shape === 'I') {
    const hw = h - 2 * tf, Af = bf * tf, Aw = hw * tw;
    const A = 2 * Af + Aw;
    const Ix = (bf * h ** 3 - (bf - tw) * hw ** 3) / 12, Iy = (2 * tf * bf ** 3 + hw * tw ** 3) / 12;
    const Sf = Af * (h - tf) / 2, S = Sf + tw * hw * hw / 8;
    return { shape, h, bf, tf, tw, hw, Af, Aw, A, Ix, Iy, Wx: 2 * Ix / h, Wy: 2 * Iy / bf, S, Sf,
      ix: Math.sqrt(Ix / A), iy: Math.sqrt(Iy / A),
      It: 1.29 / 3 * (2 * bf * tf ** 3 + hw * tw ** 3), J: (2 * bf * tf ** 3 + hw * tw ** 3) / 3, tmax: Math.max(tf, tw) };
  }
  if (shape === 'PIPE') {
    const di = h - 2 * tw, A = Math.PI / 4 * (h * h - di * di), I = Math.PI / 64 * (h ** 4 - di ** 4);
    const i = Math.sqrt(I / A);
    return { shape, h, bf: h, tf: tw, tw, A, Ix: I, Iy: I, Wx: 2 * I / h, Wy: 2 * I / h, ix: i, iy: i, J: 2 * I, It: 2 * I, tmax: tw };
  }
  if (shape === 'BOX') {
    const hw = h - 2 * tf, bi = bf - 2 * tw, Af = bf * tf, Aw = 2 * hw * tw, A = bf * h - bi * hw;
    const Ix = (bf * h ** 3 - bi * hw ** 3) / 12, Iy = (h * bf ** 3 - hw * bi ** 3) / 12;
    const am = (bf - tw) * (h - tf), J = 4 * am * am / (2 * (bf - tw) / tf + 2 * (h - tf) / tw);
    return { shape, h, bf, tf, tw, hw, bi, Af, Aw, A, Ix, Iy, Wx: 2 * Ix / h, Wy: 2 * Iy / bf, ix: Math.sqrt(Ix / A), iy: Math.sqrt(Iy / A), J, It: J,
      Sfy: h * tw * (bf - tw) / 2, Sy: hw * tw * (bf - tw) / 2 + 2 * tf * bf * bf / 8, S: Af * (h - tf) / 2 + 2 * tw * hw * hw / 8, Sf: Af * (h - tf) / 2, tmax: Math.max(tf, tw) };
  }
  if (shape === 'C') {
    const hw = h - 2 * tf, Af = bf * tf, Aw = hw * tw, A = 2 * Af + Aw, cx = (Aw * tw / 2 + 2 * Af * bf / 2) / A;
    const Ix = (bf * h ** 3 - (bf - tw) * hw ** 3) / 12, Iy = hw * tw ** 3 / 12 + Aw * (cx - tw / 2) ** 2 + 2 * (tf * bf ** 3 / 12 + Af * (bf / 2 - cx) ** 2), Sf = Af * (h - tf) / 2;
    return { shape, h, bf, tf, tw, hw, cx, Af, Aw, A, Ix, Iy, Wx: 2 * Ix / h, Wy: Iy / (bf - cx), S: Sf + tw * hw * hw / 8, Sf, ix: Math.sqrt(Ix / A), iy: Math.sqrt(Iy / A), It: 0.37 * (2 * bf * tf ** 3 + hw * tw ** 3), J: (2 * bf * tf ** 3 + hw * tw ** 3) / 3, tmax: Math.max(tf, tw) };
  }
  if (shape === 'L') { // tw: cánh đứng, tf: cánh ngang; iy = bán kính quán tính nhỏ nhất (10.1.4)
    const a1 = h * tw, a2 = (bf - tw) * tf, A = a1 + a2, cx = (a1 * tw / 2 + a2 * (bf + tw) / 2) / A, cy = (a1 * h / 2 + a2 * tf / 2) / A;
    const Ix = tw * h ** 3 / 12 + a1 * (h / 2 - cy) ** 2 + (bf - tw) * tf ** 3 / 12 + a2 * (tf / 2 - cy) ** 2, Iy = h * tw ** 3 / 12 + a1 * (tw / 2 - cx) ** 2 + tf * (bf - tw) ** 3 / 12 + a2 * ((bf + tw) / 2 - cx) ** 2;
    const Ixy = a1 * (tw / 2 - cx) * (h / 2 - cy) + a2 * ((bf + tw) / 2 - cx) * (tf / 2 - cy), Imin = (Ix + Iy) / 2 - Math.hypot((Ix - Iy) / 2, Ixy), J = (h * tw ** 3 + (bf - tw) * tf ** 3) / 3;
    return { shape, h, bf, tf, tw, A, cx, cy, Ix, Iy, Ixy, Imin, ix: Math.sqrt(Math.min(Ix, Iy) / A), iy: Math.sqrt(Imin / A), J, It: J, tmax: Math.max(tf, tw) };
  }
  return null;
}

const lerp = (a, b, t) => a + (b - a) * t;

// Kích thước tiết diện của thanh tại vị trí x (mm) tính từ đầu i
export function dimsAt(model, f, x) {
  const s = model.sections[f.sec - 1];
  if (s.shape !== 'NP') return { ...s, name: s.name };
  const tot = s.segs.reduce((a, g) => a + g.len, 0);
  let t = Math.min(1, Math.max(0, (f.np0 || 0) + x / (f.npL || f.L))) * tot;
  let k = 0;
  while (k < s.segs.length - 1 && t > s.segs[k].len + 1e-9) t -= s.segs[k++].len;
  const g = s.segs[k], a = model.sections[g.i - 1], b = model.sections[g.j - 1], u = Math.min(1, t / g.len);
  const o = { shape: a.shape, mat: a.mat, name: s.name };
  for (const q of ['h', 'bf', 'tf', 'tw', 'A', 'J', 'I22', 'As2', 'As3']) o[q] = lerp(a[q], b[q], u);
  o.I33 = lerp(Math.sqrt(a.I33), Math.sqrt(b.I33), u) ** 2;
  return o;
}

// Đặc trưng dùng cho bài toán cơ học (diện tích chịu cắt lấy theo ETABS)
export function mechAt(model, f, x) {
  const d = dimsAt(model, f, x), p = ['I', 'PIPE', 'BOX'].includes(d.shape) && model.sections[f.sec - 1].shape === 'NP' ? sectionFromDims(d.shape, d) : null;
  const m = model.materials[(d.mat || 1) - 1];
  return { A: p?.A ?? d.A, J: p?.J ?? d.J, I33: p?.Ix ?? d.I33, I22: p?.Iy ?? d.I22, As2: d.As2, As3: d.As3, E: m.E, G: m.G, w: m.w };
}

// vị trí gãy khúc của tiết diện trong phạm vi thanh
export function breaksOf(model, f) {
  const s = model.sections[f.sec - 1];
  if (s.shape !== 'NP') return [];
  const tot = s.segs.reduce((a, g) => a + g.len, 0), Lt = f.npL || f.L, out = [];
  let c = 0;
  for (const g of s.segs) { c += g.len; const x = (c / tot - (f.np0 || 0)) * Lt; if (x > 1 && x < f.L - 1) out.push(x); }
  return out;
}
