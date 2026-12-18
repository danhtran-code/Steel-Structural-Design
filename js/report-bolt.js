// Thuyết minh liên kết bu lông và chân cột – bu lông neo: Excel (ô tính là công thức) và PDF.
import { KIT } from './bolt.js';
import { num } from './calc.js';

// R: cấu hình KIT của bolt.js (liên kết bu lông) hoặc base.js (chân cột – bu lông neo)
const done = (S, R) => S[R.key].map((j, i) => ({ j, i })).filter(({ j }) => j.on && j.res?.length && j.B);
const onAll = (S, R) => S[R.key].map((j, i) => ({ j, i })).filter(({ j }) => j.on);
const limT = q => typeof q.lim === 'number' ? `${q.op} ${num(q.lim, 1)}` : `${q.op} ${q.lim}`, dec = v => Number.isInteger(v) || Math.abs(v) >= 20 ? 0 : 2, valT = q => typeof q.v === 'number' ? num(q.v, dec(q.v)) : String(q.v), unitT = q => q.u ?? (q.txt || typeof q.v !== 'number' ? '' : 'mm');
const info0 = S => [['Công trình', S.info.project], ['Hạng mục', S.info.item], ['Địa điểm', S.info.place], ['Người tính', S.info.engineer], ['Người kiểm tra', S.info.checker], ['Ngày', S.info.date], ['Tệp mô hình', `${S.info.file} (ETABS ${S.model.version})`]];
// M23: thêm cột M2 bên cạnh M3
const m23 = j => j.sol.msel === 'M23', forceCols = (j, r) => [r.F.P, j.sol.vsel === 'V3' ? Math.abs(r.F.V3) : j.sol.vsel === 'V23' ? Math.hypot(r.F.V2, r.F.V3) : Math.abs(r.F.V2), j.sol.msel === 'none' ? 0 : Math.abs(j.sol.msel === 'M2' ? r.F.M2 : r.F.M3), ...(m23(j) ? [Math.abs(r.F.M2)] : [])];
const combosUsed = S => S.combos.filter(c => c.use === 'uls').map(c => c.name).join(', ');

// ---------------- Excel
const NAVY = 'FF1F3A4D', LIGHT = 'FFE9EEF1', OKC = 'FF1E7B4A', BAD = 'FFB3261E', FN = 'Times New Roman';
const thin = { style: 'thin', color: { argb: 'FFB8C4CB' } }, box = { top: thin, left: thin, bottom: thin, right: thin };
export async function buildBoltXlsx(S, ExcelJS, R = KIT) {
  const wb = new ExcelJS.Workbook(); wb.creator = S.info.engineer || ''; wb.calcProperties.fullCalcOnLoad = true;
  const used = new Set(), nameOf = s => { let n = s.replace(/[\\/*?:[\]']/g, ' ').slice(0, 28), k = n, i = 2; while (used.has(k.toLowerCase())) k = n + ' ' + i++; used.add(k.toLowerCase()); return k; };
  const sheet = (n, cols, land) => { const ws = wb.addWorksheet(nameOf(n), { pageSetup: { paperSize: 9, orientation: land ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .5, right: .4, top: .6, bottom: .6, header: .3, footer: .3 } }, views: [{ showGridLines: false }] }); ws.columns = cols.map(width => ({ width })); ws.headerFooter.oddFooter = `&L&8${R.short} – TCVN 5575:2024&R&8Trang &P/&N`; return ws; };
  const font = (c, o = {}) => { c.font = { name: FN, size: 11, ...o }; return c; };
  const title = (ws, t, n) => { const r = ws.addRow([t]); ws.mergeCells(r.number, 1, r.number, n); font(r.getCell(1), { bold: true, size: 14, color: { argb: NAVY } }); r.height = 24; ws.addRow([]); };
  const sub = (ws, t, n) => { const r = ws.addRow([t]); ws.mergeCells(r.number, 1, r.number, n); font(r.getCell(1), { bold: true, color: { argb: NAVY } }); for (let i = 1; i <= n; i++) r.getCell(i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT } }; r.getCell(1).alignment = { wrapText: true, vertical: 'middle' }; return r; };
  const head = (ws, a) => { const r = ws.addRow(a); r.eachCell(c => { font(c, { bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.border = box; c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; }); return r; };
  const line = (ws, a, fmt = []) => { const r = ws.addRow(a); a.forEach((v, i) => { const c = font(r.getCell(i + 1)); c.border = box; c.alignment = { wrapText: true, vertical: 'middle', horizontal: typeof v === 'number' || v?.formula ? 'right' : 'left' }; if (fmt[i]) c.numFmt = fmt[i]; }); return r; };
  const para = (ws, t, n, o = {}) => { const r = ws.addRow([t]); ws.mergeCells(r.number, 1, r.number, n); const c = font(r.getCell(1), o); c.alignment = { wrapText: true, vertical: 'top' }; const w = ws.columns.slice(0, n).reduce((s, q) => s + q.width, 0); r.height = 15.5 * Math.max(1, Math.ceil(t.length * 1.05 / w)); };
  const status = (ws, c, ref) => { c.alignment = { horizontal: 'center', vertical: 'middle' }; ws.addConditionalFormatting({ ref: c.address, rules: [{ type: 'expression', priority: 1, formulae: [`${ref}>1`], style: { font: { color: { argb: BAD }, bold: true } } }, { type: 'expression', priority: 2, formulae: [`${ref}<=1`], style: { font: { color: { argb: OKC }, bold: true } } }] }); };
  const verdict = (ws, c) => { c.alignment = { horizontal: 'center', vertical: 'middle' }; ws.addConditionalFormatting({ ref: c.address, rules: [{ type: 'expression', priority: 1, formulae: [`${c.address}="ĐẠT"`], style: { font: { color: { argb: OKC }, bold: true } } }, { type: 'expression', priority: 2, formulae: [`${c.address}<>"ĐẠT"`], style: { font: { color: { argb: BAD }, bold: true } } }] }); };
  const nf = v => { const a = Math.abs(v); return a >= 1e6 ? '0.000E+00' : a >= 1000 ? '#,##0' : a >= 100 ? '0.0' : Number.isInteger(v) ? '0' : '0.000'; };

  const w1 = sheet('Thong tin', [34, 80]); title(w1, `THUYẾT MINH TÍNH TOÁN ${R.doc}`, 2);
  for (const [a, b] of info0(S)) { const r = line(w1, [a, b ?? '']); r.getCell(1).font = { name: FN, size: 11, bold: true }; }
  w1.addRow([]); sub(w1, 'Cơ sở tính toán, giả thiết và phạm vi', 2); for (const t of R.basis()) para(w1, '– ' + t, 2);
  para(w1, `– Tổ hợp "Chịu lực" đã xét: ${combosUsed(S)}. Hệ số tầm quan trọng γn = ${num(S.x.gn, 2)}.`, 2);
  const mc = R.mate ? 1 : 0, NC = 11 + mc, w2 = sheet('Tong hop', [7, 24, 26, ...(mc ? [22] : []), 8, 34, 26, 14, 9, 11, 30, 14], true);
  const links = [];
  for (const { j, i } of done(S, R)) {
    const N = 6, id = R.code + (i + 1), ws = sheet(`${id} ${j.name}`, [50, 10, 44, 14, 9, 20, ...(m23(j) ? [12] : [])]); title(ws, `${id}. ${R.name(j).toUpperCase()}`, N);
    para(ws, R.head(j), N, { bold: true });
    para(ws, `${j.ends.length} vị trí: ${j.ends.map(e => e.label).join('; ')}.`, N);
    const r0 = j.res[0], c = R.check(j.B, r0.F), sc = new Map(); let h = '';
    para(ws, `Trình bày tại vị trí bất lợi nhất: ${r0.e.label}, tổ hợp ${r0.combo}.`, N);
    if (r0.warn?.length) para(ws, 'Lưu ý: ' + r0.warn.join(' '), N, { color: { argb: BAD } });
    const kc = [];
    for (const q of [...j.B.L, ...c.L]) {
      if (q.h !== h) { sub(ws, h = q.h, N); head(ws, ['Đại lượng', 'Ký hiệu', 'Công thức', 'Giá trị', 'Đơn vị', 'Điều khoản']); }
      const f = q.f ? q.f.replace(/\{(\w+)\}/g, (_, k) => { const a = sc.get(k); if (!a) throw new Error(`Thiếu ô ${k} ở ${id}`); return a; }) : null;
      const r = line(ws, [q.d, q.s, q.t, f ? { formula: f, result: q.v } : q.v, q.u, q.r]), cell = r.getCell(4); if (typeof q.v === 'number') cell.numFmt = nf(q.v); if (!f) cell.font = { name: FN, size: 11, color: { argb: 'FF1F4E9E' } };
      if (Math.max(q.d.length / 48, q.t.length / 42) > 1) r.height = 15.5 * Math.ceil(Math.max(q.d.length / 48, q.t.length / 42));
      sc.set(q.k, `$D$${r.number}`); if (/^K\d$/.test(q.k)) kc.push(`$D$${r.number}`);
    }
    const rk = line(ws, ['Hệ số sử dụng lớn nhất', 'K', 'max(Ki)', { formula: `MAX(${kc.join(',')})`, result: c.K }, '', '']); rk.getCell(4).numFmt = '0.000'; rk.font = { name: FN, size: 11, bold: true };
    const rl = line(ws, ['Kết luận về cường độ', '', '', { formula: `IF(D${rk.number}<=1,"ĐẠT","KHÔNG ĐẠT")`, result: c.K <= 1 ? 'ĐẠT' : 'KHÔNG ĐẠT' }, '', '']); status(ws, rl.getCell(4), `D${rk.number}`);
    ws.addRow([]); sub(ws, R.det, N); head(ws, ['Yêu cầu', 'Thực tế', 'Giới hạn', 'Điều khoản', 'Đơn vị', 'Kết luận']);
    let d0 = 0, d1 = 0; for (const q of j.det) { const r = line(ws, [q.t, q.v, limT(q), q.r, unitT(q), q.ok ? 'Đạt' : 'Không đạt'], [, typeof q.v === 'number' && dec(q.v) ? '0.00' : '0']); d0 ||= r.number; d1 = r.number; r.getCell(6).font = { name: FN, size: 11, bold: true, color: { argb: q.ok ? OKC : BAD } }; }
    const [, , note] = R.status(j), rn = line(ws, ['Ghi chú: ngoài phạm vi sơ đồ, thiếu nội lực', '', '', note, '', '']); ws.mergeCells(rn.number, 4, rn.number, 6); if (note) rn.getCell(4).font = { name: FN, size: 11, color: { argb: BAD } }; rn.height = 15.5 * Math.max(1, Math.ceil(note.length / 70));
    const ok0 = R.status(j)[1], rg = line(ws, ['Kết luận chung (cường độ, cấu tạo, phạm vi)', '', '', { formula: `IF(LEN(D${rn.number})>0,"CHƯA KẾT LUẬN",IF(AND(D${rk.number}<=1,COUNTIF(F${d0}:F${d1},"Không đạt")=0),"ĐẠT","KHÔNG ĐẠT"))`, result: note ? 'CHƯA KẾT LUẬN' : ok0 ? 'ĐẠT' : 'KHÔNG ĐẠT' }, '', '']); rg.font = { name: FN, size: 11, bold: true }; verdict(ws, rg.getCell(4));
    const w = m23(j) ? 7 : 6; ws.addRow([]); sub(ws, 'Kết quả tại các vị trí (tổ hợp bất lợi nhất của từng vị trí)', w); head(ws, ['Vị trí', 'N (kN)', 'Tổ hợp', 'V (kN)', m23(j) ? 'M3 (kN·m)' : 'M (kN·m)', ...(m23(j) ? ['M2 (kN·m)'] : []), 'K']);
    for (const q of j.res) { const [n, v, m, m2] = forceCols(j, q), r = line(ws, [q.e.label, n, q.combo, v, m, ...(m23(j) ? [m2] : []), q.K], [, '0.00', , '0.00', '0.00', ...(m23(j) ? ['0.00'] : []), '0.000']); r.getCell(w).font = { name: FN, size: 11, bold: true, color: { argb: q.K <= 1 ? OKC : BAD } }; }
    links.push({ j, i, ref: `'${ws.name}'!$D$${rk.number}` });
  }
  for (const { j, i } of onAll(S, R)) if (!links.some(q => q.j === j)) links.push({ j, i, ref: null });
  links.sort((a, b) => a.i - b.i);
  title(w2, `TỔNG HỢP KIỂM TRA ${R.doc}`, NC); head(w2, ['Nhóm', R.kindHead, 'Tiết diện', ...(mc ? ['Nối vào'] : []), 'Số vị trí', 'Giải pháp', 'Vị trí bất lợi', 'Tổ hợp', 'K', 'Cấu tạo', 'Ghi chú', 'Kết luận']);
  const kL = String.fromCharCode(64 + 8 + mc);
  const jL = String.fromCharCode(64 + 9 + mc), nL = String.fromCharCode(64 + 10 + mc);
  for (const { j, i, ref } of links) {
    const [st0, ok0, note] = R.status(j), r0 = j.res?.[0], r = line(w2, [R.code + (i + 1), R.kind(j), j.name, ...(mc ? [R.mate(j)] : []), j.ends.length, R.text(j.sol), r0?.e.label ?? '', r0?.combo ?? '', ref ? { formula: ref, result: j.K } : '—', j.det ? (j.detOk ? 'Đạt' : 'Không đạt') : '', note, null], { [7 + mc]: '0.00' }), rc = r.getCell(NC);
    rc.value = ref ? { formula: `IF(LEN(${nL}${r.number})>0,"CHƯA KẾT LUẬN",IF(AND(${kL}${r.number}<=1,${jL}${r.number}="Đạt"),"ĐẠT","KHÔNG ĐẠT"))`, result: note ? 'CHƯA KẾT LUẬN' : ok0 ? 'ĐẠT' : 'KHÔNG ĐẠT' } : st0.toUpperCase(); rc.border = box; verdict(w2, rc);
    r.getCell(NC - 2).font = { name: FN, size: 11, bold: true, color: { argb: j.detOk ? OKC : BAD } }; if (note) r.getCell(NC - 1).font = { name: FN, size: 10, color: { argb: BAD } };
  }
  const off = S[R.key].filter(j => !j.on); if (off.length) { w2.addRow([]); para(w2, `Không kiểm tra theo lựa chọn của người dùng: ${off.map(j => `${R.name(j)} (${j.ends.length} vị trí)`).join('; ')}.`, NC); }
  w2.views = [{ state: 'frozen', ySplit: 3, showGridLines: false }]; w2.pageSetup.printTitlesRow = '3:3';
  return wb.xlsx.writeBuffer();
}

// ---------------- PDF
const NV = [31, 58, 77], OK = [30, 123, 74], BD = [179, 38, 30];
export function buildBoltPdf(S, jsPDF, fonts, R = KIT) {
  const d = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [k, v] of Object.entries(fonts)) { d.addFileToVFS(k + '.ttf', v); d.addFont(k + '.ttf', 'OS', k); } d.setFont('OS', 'normal');
  const L = 20, W = 175, Bt = 280; let y = 22; const toc = [];
  const st = { font: 'OS', fontSize: 8.5, cellPadding: { top: 0.9, bottom: 0.9, left: 1.6, right: 1.6 }, lineColor: [190, 200, 206], lineWidth: 0.15, textColor: [25, 32, 38], overflow: 'linebreak' };
  const table = o => { d.autoTable({ startY: y, margin: { left: L, right: 210 - L - W, top: 22, bottom: 18 }, theme: 'grid', styles: st, headStyles: { fillColor: NV, textColor: 255, fontStyle: 'bold', halign: 'center', valign: 'middle' }, rowPageBreak: 'avoid', ...o }); y = d.lastAutoTable.finalY + 6; };
  const need = h => { if (y + h > Bt) { d.addPage(); y = 22; } };
  const H = (t, lv = 1) => { if (lv === 1 && y > 200) { d.addPage(); y = 22; } need(24); d.setFont('OS', 'bold').setFontSize(lv === 1 ? 13 : 10.5).setTextColor(...NV); const l = d.splitTextToSize(t, W); d.text(l, L, y); if (lv === 1) toc.push([t, d.getNumberOfPages()]); y += l.length * (lv === 1 ? 6 : 5) + 1.5; d.setFont('OS', 'normal').setTextColor(25, 32, 38); };
  const P = (t, o = {}) => { d.setFont('OS', o.bold ? 'bold' : 'normal').setFontSize(9.5).setTextColor(...(o.color || [25, 32, 38])); const l = d.splitTextToSize(t, W - 4); need(l.length * 4.6); if (!o.plain) d.text('–', L, y); d.text(l, o.plain ? L : L + 4, y); y += l.length * 4.6 + 1.2; };
  const col = (c, ok) => { c.cell.styles.textColor = ok ? OK : BD; c.cell.styles.fontStyle = 'bold'; };
  d.setFillColor(...NV).rect(0, 0, 8, 297, 'F'); d.setFont('OS', 'bold').setFontSize(22).setTextColor(...NV); d.text(['THUYẾT MINH TÍNH TOÁN', R.doc], L + 4, 70, { lineHeightFactor: 1.35 });
  d.setFont('OS', 'normal').setFontSize(12).setTextColor(70, 84, 94).text('Kiểm tra theo TCVN 5575:2024, nội lực từ ETABS', L + 4, 94); y = 115;
  table({ body: info0(S).map(r => [r[0], r[1] || '']), theme: 'plain', styles: { ...st, fontSize: 11, cellPadding: 2.2, lineWidth: 0 }, margin: { left: L + 2 }, columnStyles: { 0: { cellWidth: 42, textColor: [90, 104, 114] }, 1: { fontStyle: 'bold' } } });
  d.addPage(); const tocPage = d.getNumberOfPages(); d.addPage(); y = 22;
  const D = done(S, R), A0 = onAll(S, R), mc = !!R.mate;
  H('1. Cơ sở tính toán'); R.basis().forEach(t => P(t)); P(`Tổ hợp "Chịu lực" đã xét: ${combosUsed(S)}. Hệ số tầm quan trọng γn = ${num(S.x.gn, 2)}.`);
  H('2. Tổng hợp kết quả');
  const nb = A0.filter(({ j }) => !R.status(j)[1]).length; P(`Đã kiểm tra ${A0.length} ${R.unit}, ${A0.reduce((a, { j }) => a + j.ends.length, 0)} vị trí: ${A0.length - nb} nhóm đạt, ${nb} nhóm không đạt hoặc chưa kết luận được (ngoài phạm vi sơ đồ, thiếu nội lực).`, { plain: true });
  const kc = 6 + mc; table({ head: [['Nhóm', R.kindHead, 'Tiết diện', ...(mc ? ['Nối vào'] : []), 'Số vị trí', 'Giải pháp', 'Tổ hợp', 'K', 'Cấu tạo', 'Kết luận']], body: A0.map(({ j, i }) => [R.code + (i + 1), R.kind(j), j.name, ...(mc ? [R.mate(j)] : []), j.ends.length, R.text(j.sol), j.res?.[0]?.combo ?? '', j.K === null ? '—' : num(j.K, 2), j.det ? (j.detOk ? 'Đạt' : 'Không đạt') : '', R.status(j)[0]]), styles: { ...st, fontSize: 7.6 }, columnStyles: { [kc - 3]: { halign: 'right' }, [kc]: { halign: 'right' } }, didParseCell: c => { if (c.section !== 'body') return; if (c.column.index === kc) col(c, +String(c.cell.raw).replace(',', '.') <= 1); if (c.column.index === kc + 1 || c.column.index === kc + 2) col(c, c.cell.raw === 'Đạt'); } });
  const off = S[R.key].filter(j => !j.on); if (off.length) P(`Không kiểm tra theo lựa chọn của người dùng: ${off.map(j => `${R.name(j)} (${j.ends.length} vị trí)`).join('; ')}.`);
  H('3. Tính toán chi tiết');
  const cs = { 0: { cellWidth: 56 }, 1: { cellWidth: 14 }, 2: { cellWidth: 46 }, 3: { cellWidth: 20, halign: 'right' }, 4: { cellWidth: 13 }, 5: { cellWidth: 26 } };
  D.forEach(({ j, i }) => {
    const r0 = j.res[0], c = R.check(j.B, r0.F);
    H(`3.${i + 1}. ${R.code}${i + 1} – ${R.name(j)}`, 1);
    P(R.head(j), { bold: true });
    P(`${j.ends.length} vị trí: ${j.ends.slice(0, 30).map(e => e.label).join('; ')}${j.ends.length > 30 ? '…' : ''}.`);
    P(`Trình bày tại vị trí bất lợi nhất: ${r0.e.label}, tổ hợp ${r0.combo}.`);
    const [st0, ok0, note] = R.status(j); P(`Kết luận chung: ${st0}${note ? '. ' + note : ''}.`, { bold: true, color: ok0 ? OK : BD });
    if (r0.warn?.length) P(r0.warn.join(' '), { color: BD });
    let h = ''; const body = [];
    for (const q of [...j.B.L, ...c.L]) { if (q.h !== h) body.push([{ content: h = q.h, colSpan: 6, styles: { fontStyle: 'bold', fillColor: [233, 238, 241], textColor: NV } }]); body.push([q.d, q.s, q.t, typeof q.v === 'number' ? num(q.v) : q.v, q.u, q.r]); }
    body.push([{ content: `K = ${num(c.K)} ${c.K <= 1 ? '≤' : '>'} 1: ${c.K <= 1 ? 'ĐẠT' : 'KHÔNG ĐẠT'}`, colSpan: 6, styles: { fontStyle: 'bold', halign: 'right', textColor: c.K <= 1 ? OK : BD } }]);
    table({ head: [['Đại lượng', 'Ký hiệu', 'Công thức', 'Giá trị', 'Đơn vị', 'Điều khoản']], body, columnStyles: cs, styles: { ...st, fontSize: 8 } });
    H(R.det, 2);
    table({ head: [['Yêu cầu', 'Thực tế', 'Giới hạn', 'Đơn vị', 'Điều khoản', 'Kết luận']], body: j.det.map(q => [q.t, valT(q), limT(q), unitT(q), q.r, q.ok ? 'Đạt' : 'Không đạt']), styles: { ...st, fontSize: 8 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } }, didParseCell: c2 => { if (c2.section === 'body' && c2.column.index === 5) col(c2, c2.cell.raw === 'Đạt'); } });
    if (j.res.length > 1) { H('Kết quả tại các vị trí', 2); table({ head: [['Vị trí', 'Tổ hợp', 'N (kN)', 'V (kN)', m23(j) ? 'M3 (kN·m)' : 'M (kN·m)', ...(m23(j) ? ['M2 (kN·m)'] : []), 'K']], body: j.res.map(q => { const [n, v, m, m2] = forceCols(j, q); return [q.e.label, q.combo, num(n, 2), num(v, 2), num(m, 2), ...(m23(j) ? [num(m2, 2)] : []), num(q.K, 2)]; }), styles: { ...st, fontSize: 7.6 }, columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } }, didParseCell: c2 => { if (c2.section === 'body' && c2.column.index === (m23(j) ? 6 : 5)) col(c2, +String(c2.cell.raw).replace(',', '.') <= 1); } }); }
  });
  d.setPage(tocPage); d.setFont('OS', 'bold').setFontSize(13).setTextColor(...NV).text('Mục lục', L, 22); let ty = 32; d.setFontSize(10).setTextColor(25, 32, 38);
  for (const [t, p] of toc) { if (ty > 280) break; d.setFont('OS', 'normal'); const x = /^3\.\d/.test(t) ? L + 6 : L; d.text(d.splitTextToSize(t, W - 20)[0], x, ty); d.text(String(p), L + W, ty, { align: 'right' }); d.link(L, ty - 4, W, 5.5, { pageNumber: p }); ty += 6.5; }
  const n = d.getNumberOfPages(); for (let p = 2; p <= n; p++) { d.setPage(p); d.setFont('OS', 'normal').setFontSize(8).setTextColor(110, 122, 130); d.text(d.splitTextToSize(`${S.info.project || 'Thuyết minh ' + R.short.toLowerCase()} – ${R.short} TCVN 5575:2024`, 140)[0], L, 12); d.text(`Trang ${p}/${n}`, L + W, 12, { align: 'right' }); d.setDrawColor(190, 200, 206).setLineWidth(0.2).line(L, 14, L + W, 14); }
  return d.output('arraybuffer');
}
