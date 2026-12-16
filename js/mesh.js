// Sơ đồ nối thanh (chỉ hình học): gộp nút trùng, tìm nút nằm giữa thanh và điểm thanh cắt nhau.
// Dùng để suy ra chiều dài tính toán; không giải nội lực.
export function buildMesh(model) {
  // ---- gộp nút trùng toạ độ (1 mm)
  const key = new Map(), nodes = [], jmap = [];
  model.joints.forEach((j, i) => {
    let hit = -1;
    const c = [j.x, j.y, j.z].map(Math.round);
    for (let a = -1; a <= 1 && hit < 0; a++) for (let b = -1; b <= 1 && hit < 0; b++) for (let e = -1; e <= 1 && hit < 0; e++) {
      const k = key.get(`${c[0] + a},${c[1] + b},${c[2] + e}`);
      if (k !== undefined && Math.hypot(nodes[k].x - j.x, nodes[k].y - j.y, nodes[k].z - j.z) <= 1) hit = k;
    }
    if (hit < 0) { hit = nodes.length; nodes.push({ x: j.x, y: j.y, z: j.z, fix: j.fix && [...j.fix], id: j.id, label: j.label }); key.set(c.join(), hit); }
    else if (j.fix) nodes[hit].fix = j.fix.map((v, q) => v | (nodes[hit].fix?.[q] || 0));
    jmap[i] = hit;
  });
  // ---- nút nằm giữa thanh và thanh cắt nhau (tự chia lưới như ETABS)
  const cuts = model.frames.map(() => []);
  const pos = (f, p) => { const a = f.ax[0], v = [p.x - f.P[0], p.y - f.P[1], p.z - f.P[2]], s = v[0] * a[0] + v[1] * a[1] + v[2] * a[2]; return [s, Math.hypot(v[0] - s * a[0], v[1] - s * a[1], v[2] - s * a[2])]; };
  const used = new Set(model.frames.flatMap(f => [jmap[f.i - 1], jmap[f.j - 1]]));
  model.frames.forEach((f, k) => { for (const n of used) { const [s, e] = pos(f, nodes[n]); if (e <= 1 && s > 1 && s < f.L - 1) cuts[k].push([s, n]); } });
  const bm = model.frames.map((f, k) => [f, k]).filter(([f]) => f.kind !== 'brace');
  for (let a = 0; a < bm.length; a++) for (let b = a + 1; b < bm.length; b++) {
    const [f, i] = bm[a], [g, j] = bm[b], u = f.ax[0], v = g.ax[0], w = [0, 1, 2].map(q => g.P[q] - f.P[q]);
    const uv = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], den = 1 - uv * uv; if (den < 1e-6) continue;
    const wu = w[0] * u[0] + w[1] * u[1] + w[2] * u[2], wv = w[0] * v[0] + w[1] * v[1] + w[2] * v[2];
    const s = (wu - uv * wv) / den, t = (uv * wu - wv) / den;
    if (s < 1 || s > f.L - 1 || t < 1 || t > g.L - 1) continue;
    const A = [0, 1, 2].map(q => f.P[q] + s * u[q]), B = [0, 1, 2].map(q => g.P[q] + t * v[q]);
    if (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) > 1) continue;
    if (cuts[i].some(c => Math.abs(c[0] - s) < 2) && cuts[j].some(c => Math.abs(c[0] - t) < 2)) continue;
    const n = nodes.length; nodes.push({ x: A[0], y: A[1], z: A[2], fix: null, label: 'giao' }); used.add(n); cuts[i].push([s, n]); cuts[j].push([t, n]);
  }
  // ---- phần tử
  const els = [], elOf = model.frames.map(() => []);
  model.frames.forEach((f, k) => {
    const c = [[0, jmap[f.i - 1]], ...cuts[k].sort((a, b) => a[0] - b[0]), [f.L, jmap[f.j - 1]]];
    for (let q = 0; q + 1 < c.length; q++) if (c[q + 1][0] - c[q][0] > 1) {
      const e = { f, k, a: c[q][0], b: c[q + 1][0], i: c[q][1], j: c[q + 1][1], relI: q === 0 ? f.relI : 0, relJ: q === c.length - 2 ? f.relJ : 0 };
      elOf[k].push(els.length); els.push(e);
    }
  });
  return { nodes, jmap, els, elOf };
}
