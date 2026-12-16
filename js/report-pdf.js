import { materialRows, geomRows, checkRows, where, ORDER, num } from './calc.js';
import { CHECKS } from './tcvn.js';
import { CATS, comboText, tally } from './design.js';
import { basis, project3d, colorOf, COLORS, groupResult, groupNote, extraRows } from './report-common.js';

const NAVY = [31, 58, 77], OKC = [30, 123, 74], BAD = [179, 38, 30], hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function buildPdf(ctx, jsPDF, fonts) {
  const { model, info, combos, design, warnings } = ctx, d = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [k, v] of Object.entries(fonts)) { d.addFileToVFS(k + '.ttf', v); d.addFont(k + '.ttf', 'OS', k); } d.setFont('OS', 'normal');
  const L = 20, W = 175, B = 280; let y = 22; const toc = [];
  const st = { font: 'OS', fontSize: 8.5, cellPadding: { top: 0.9, bottom: 0.9, left: 1.6, right: 1.6 }, lineColor: [190, 200, 206], lineWidth: 0.15, textColor: [25, 32, 38], overflow: 'linebreak' };
  const table = o => { d.autoTable({ startY: y, margin: { left: L, right: 210 - L - W, top: 22, bottom: 18 }, theme: 'grid', styles: st, headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold', halign: 'center', valign: 'middle' }, rowPageBreak: 'avoid', ...o }); y = d.lastAutoTable.finalY + 8; };
  const need = h => { if (y + h > B) { d.addPage(); y = 22; } };
  const H = (t, lv = 1) => { if (lv === 1 && y > 190) { d.addPage(); y = 22; } need(lv === 1 ? 30 : 24); d.setFont('OS', 'bold').setFontSize(lv === 1 ? 13 : 10.5).setTextColor(...NAVY); const l = d.splitTextToSize(t, W); d.text(l, L, y); if (lv === 1) toc.push([t, d.getNumberOfPages()]); y += l.length * (lv === 1 ? 6 : 5) + 1.5; d.setFont('OS', 'normal').setTextColor(25, 32, 38); };
  const P = (t, o = {}) => { d.setFont('OS', 'normal').setFontSize(9.5).setTextColor(...(o.color || [25, 32, 38])); const l = d.splitTextToSize(t, W - 4); need(l.length * 4.6); d.text('–', L, y); d.text(l, L + 4, y); y += l.length * 4.6 + 1.2; };
  const res = (k, c) => { if (c.section === 'body') { c.cell.styles.textColor = k > 1 ? BAD : OKC; c.cell.styles.fontStyle = 'bold'; } };
  // bìa
  d.setFillColor(...NAVY).rect(0, 0, 8, 297, 'F'); d.setFont('OS', 'bold').setFontSize(22).setTextColor(...NAVY); d.text(['THUYẾT MINH TÍNH TOÁN', 'KẾT CẤU THÉP'], L + 4, 70, { lineHeightFactor: 1.35 });
  d.setFont('OS', 'normal').setFontSize(12).setTextColor(70, 84, 94).text('Kiểm tra cấu kiện theo TCVN 5575:2024', L + 4, 94); y = 115;
  table({ body: [['Công trình', info.project], ['Hạng mục', info.item], ['Địa điểm', info.place], ['Người tính', info.engineer], ['Người kiểm tra', info.checker], ['Ngày', info.date], ['Tệp mô hình', `${info.file} (ETABS ${model.version})`]].map(r => [r[0], r[1] || '']), theme: 'plain', styles: { ...st, fontSize: 11, cellPadding: 2.2, lineWidth: 0 }, margin: { left: L + 2 }, columnStyles: { 0: { cellWidth: 42, textColor: [90, 104, 114] }, 1: { fontStyle: 'bold' } } });
  d.addPage(); const tocPage = d.getNumberOfPages(); d.addPage(); y = 22;

  H('1. Cơ sở tính toán'); basis(ctx).forEach(t => P(t)); y += 3;
  H('Thông tin bổ sung (ETABS không có)', 2); table({ head: [['Nội dung', 'Giá trị', 'Tình trạng']], body: extraRows(ctx), columnStyles: { 0: { cellWidth: 70 }, 2: { cellWidth: 38 } } });
  if (warnings.length) { H('Cảnh báo về mô hình – cần xử lý trước khi sử dụng kết quả', 2); warnings.forEach(w => P(`${w.t}: ${w.m}`, { color: BAD })); y += 3; }
  H('2. Mô hình kết cấu');
  { const fr = model.frames, n = k => design.groups.filter(g => g.cat === k).reduce((s, g) => s + g.frames.length, 0); P(`${model.joints.length} nút, ${fr.length} thanh (${Object.entries(CATS).filter(([k]) => n(k)).map(([k, v]) => `${v.toLowerCase()}: ${n(k)}`).join('; ')}). Tầng: ${model.stories.map(s => `${s.name} +${num(s.elev / 1000, 2)} m`).join('; ')}.`); }
  need(110); { const pr = project3d(model), S = model.frames.map((f, k) => ({ a: pr(f.P), b: pr(f.P.map((v, i) => v + f.L * f.ax[0][i])), r: design.byFrame.get(k)?.ratio })), all = S.flatMap(s => [s.a, s.b]), mn = [0, 1].map(i => Math.min(...all.map(p => p[i]))), mx = [0, 1].map(i => Math.max(...all.map(p => p[i]))), sc = Math.min(W / (mx[0] - mn[0]), 88 / (mx[1] - mn[1]));
    const ox = L + (W - sc * (mx[0] - mn[0])) / 2; S.sort((p, q) => (p.r ?? 0) - (q.r ?? 0)); d.setLineWidth(0.22); for (const s of S) { d.setDrawColor(...hex(colorOf(s.r))); d.line(ox + (s.a[0] - mn[0]) * sc, y + (s.a[1] - mn[1]) * sc, ox + (s.b[0] - mn[0]) * sc, y + (s.b[1] - mn[1]) * sc); } y += sc * (mx[1] - mn[1]) + 6;
    d.setFontSize(8.5); let x = L; COLORS.forEach(([m, c], i) => { d.setFillColor(...hex(c)).rect(x, y - 2.6, 6, 2.6, 'F'); const t = i === 0 ? 'K ≤ 0,5' : m === Infinity ? 'K > 1 (không đạt)' : `K ≤ ${num(m, 1)}`; d.text(t, x + 8, y); x += 34; }); y += 5; d.setTextColor(90, 104, 114).text('Hình 1. Sơ đồ mô hình, màu theo mức sử dụng K lớn nhất của từng thanh', L, y); y += 8; }
  H('3. Tổ hợp tải trọng'); table({ head: [['Tổ hợp', 'Sử dụng', 'Thành phần']], body: combos.map(c => [c.name, { uls: 'Chịu lực', sls: 'Sử dụng', off: 'Không dùng' }[c.use], c.f ? comboText(model, c.f) : c.note || 'Theo bảng nội lực ETABS']), columnStyles: { 0: { cellWidth: 24 }, 1: { cellWidth: 22 } } });
  H('4. Tham số kiểm tra theo nhóm'); const u = v => v === null || v === undefined ? 'mô hình' : num(v, 2).replace(/,00$/, '');
  table({ head: [['Nhóm', 'Tiết diện', 'Thép', 'fy', 'γm', 'γc', 'μx', 'Lx (mm)', 'Ly (mm)', 'Lef cánh', 'Xét My']], body: design.groups.map(g => [CATS[g.cat], g.name, g.p.grade === 'ETABS' ? g.p.matName : g.p.grade, num(g.res[0]?.pr?.fy ?? g.p.fyE, 0), num(g.p.gm, 2), num(g.p.gc, 2), g.p.mux === null && g.cat === 'column' ? 'tính' : u(g.p.mux ?? 1), u(g.p.Lx), u(g.p.Ly), g.p.Lb === null ? '= Ly' : u(g.p.Lb), g.p.noMy ? 'Không' : 'Có']), styles: { ...st, fontSize: 7.8 } });
  H('5. Tổng hợp kết quả'); const tl = tally(design); P(`Đã kiểm tra ${tl.n} thanh: ${tl.n - tl.bad} thanh đạt, ${tl.bad} thanh không đạt${tl.bad ? `, trong đó ${tl.str} thanh không đạt độ bền hoặc ổn định, ${tl.serv} thanh chỉ không đạt độ mảnh hoặc biến dạng` : ''}.`);
  table({ head: [['Nhóm', 'Tiết diện', 'Số thanh', 'Không đạt', 'Phép kiểm tra quyết định', 'Thanh', 'Tổ hợp', 'Kmax', 'Kết luận']], body: design.groups.map(g => { const r = g.res[0]; return r?.gov ? [CATS[g.cat], g.name, g.frames.length, g.res.filter(q => q.ratio > 1).length, CHECKS[r.gov.id][0], `${r.f.label} ${r.f.storyName}`, r.gov.combo, num(g.ratio, 2), g.ratio <= 1 ? 'ĐẠT' : 'KHÔNG ĐẠT'] : [CATS[g.cat], g.name, g.frames.length, '', groupNote(g), '', '', '—', '—']; }), styles: { ...st, fontSize: 8 }, columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'center', cellWidth: 21 } }, didParseCell: c => { if (c.column.index === 8 && c.cell.raw !== '—') res(c.cell.raw === 'ĐẠT' ? 0 : 2, c); } });

  H('6. Tính toán chi tiết'); P('Với mỗi nhóm, từng phép kiểm tra được trình bày tại thanh, tổ hợp và mặt cắt bất lợi nhất của phép kiểm tra đó.');
  P('Ký hiệu λ* là độ mảnh quy ước (tiêu chuẩn viết là λ có gạch ngang phía trên): λ* = λ·√(fyd/E).');
  const bar = t => String(t).replaceAll('λ\u0304', 'λ*').replaceAll(' →', ':'), rows = q => q.map(r => [bar(r.d), bar(r.s), bar(r.t), num(r.v), r.u, r.r]), cs = { 0: { cellWidth: 56 }, 1: { cellWidth: 14 }, 2: { cellWidth: 48 }, 3: { cellWidth: 20, halign: 'right' }, 4: { cellWidth: 13 }, 5: { cellWidth: 24 } }, hd = [['Đại lượng', 'Ký hiệu', 'Công thức', 'Giá trị', 'Đơn vị', 'Điều khoản']];
  design.groups.filter(g => g.p.on && Object.keys(g.env || {}).length).forEach((g, i) => {
    const hs = ORDER.filter(k => g.env[k]).map(k => g.env[k]), np = model.sections[g.sec - 1].shape === 'NP', h0 = hs.find(h => h.s);
    H(`6.${i + 1}. ${CATS[g.cat]} ${g.name} (${g.frames.length} thanh)`, 1);
    table({ head: hd, body: [...rows(materialRows(h0.r)), ...(np ? [] : rows(geomRows(h0.s)))], columnStyles: cs, styles: { ...st, fontSize: 8 } });
    hs.forEach((h, j) => { need(Math.min(240, 26 + 5.6 * (checkRows(h, h.r).length + (np && h.s ? 9 : 0)))); H(`${j + 1}) ${CHECKS[h.id][0]} – ${CHECKS[h.id][1]}`, 2); d.setFontSize(8.5).setTextColor(90, 104, 114).text(`Vị trí: ${where(h, h.r)}`, L, y); y += 2.5;
      const b = [...(np && h.s ? geomRows(h.s).filter(r => ['h', 'bf', 'tf', 'tw', 'A', 'Wx', 'Wy', 'ix', 'iy'].includes(r.k)) : []), ...checkRows(h, h.r)]; const n = b.length - 1;
      table({ pageBreak: 'avoid', body: [...rows(b), [{ content: `K = ${num(h.ratio)} ${h.ratio <= 1 ? '≤' : '>'} 1: ${h.ratio <= 1 ? 'ĐẠT' : 'KHÔNG ĐẠT'}`, colSpan: 6, styles: { fontStyle: 'bold', halign: 'right', textColor: h.ratio <= 1 ? OKC : BAD } }]], columnStyles: cs, styles: { ...st, fontSize: 8 }, didParseCell: c => { if (c.row.index === n) c.cell.styles.fontStyle = 'bold'; } }); });
  });
  H('7. Kết quả từng thanh'); table({ head: [['Thanh', 'Tầng', 'Tiết diện', 'L (m)', 'Phép kiểm tra quyết định', 'Tổ hợp', 'x (m)', 'K', 'Kết luận']], body: design.groups.flatMap(g => g.res.map(r => [r.f.label, r.f.storyName, g.name, num(r.f.L / 1000, 2), r.gov ? CHECKS[r.gov.id][0] : groupResult(r), r.gov?.combo ?? '', r.gov ? num(r.gov.x / 1000, 2) : '', r.gov ? num(r.ratio, 2) : '—', r.gov ? (r.ratio <= 1 ? 'ĐẠT' : 'KHÔNG ĐẠT') : '—'])), styles: { ...st, fontSize: 7.5, cellPadding: { top: 0.5, bottom: 0.5, left: 1.4, right: 1.4 } }, columnStyles: { 3: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'center' } }, didParseCell: c => { if (c.column.index === 8 && c.cell.raw !== '—') res(c.cell.raw === 'ĐẠT' ? 0 : 2, c); } });
  // mục lục, chân trang
  d.setPage(tocPage); d.setFont('OS', 'bold').setFontSize(13).setTextColor(...NAVY).text('Mục lục', L, 22); let ty = 32; d.setFontSize(10).setTextColor(25, 32, 38); for (const [t, p] of toc) { d.setFont('OS', 'normal'); const x = /^6\.\d/.test(t) ? L + 6 : L; d.text(t, x, ty); d.text(String(p), L + W, ty, { align: 'right' }); d.link(L, ty - 4, W, 5.5, { pageNumber: p }); ty += 6.5; }
  const n = d.getNumberOfPages(); for (let p = 2; p <= n; p++) { d.setPage(p); d.setFont('OS', 'normal').setFontSize(8).setTextColor(110, 122, 130); d.text(d.splitTextToSize(`${info.project || 'Thuyết minh kết cấu thép'} – TCVN 5575:2024`, 140)[0], L, 12); d.text(`Trang ${p}/${n}`, L + W, 12, { align: 'right' }); d.setDrawColor(190, 200, 206).setLineWidth(0.2).line(L, 14, L + W, 14); }
  return d.output('arraybuffer');
}
