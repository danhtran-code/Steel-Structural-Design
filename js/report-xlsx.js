import { materialRows, geomRows, checkRows, where, ORDER, num } from './calc.js';
import { CHECKS } from './tcvn.js';
import { CATS, comboText } from './design.js';
import { basis, groupResult, groupNote, extraRows } from './report-common.js';

const NAVY = 'FF1F3A4D', LIGHT = 'FFE9EEF1', OKC = 'FF1E7B4A', BAD = 'FFB3261E', F = 'Times New Roman';
const thin = { style: 'thin', color: { argb: 'FFB8C4CB' } }, box = { top: thin, left: thin, bottom: thin, right: thin };
export async function buildXlsx(ctx, ExcelJS) {
  const { model, info, combos, design, warnings, res } = ctx, wb = new ExcelJS.Workbook(); wb.creator = info.engineer || ''; wb.calcProperties.fullCalcOnLoad = true;
  const used = new Set(), nameOf = s => { let n = s.replace(/[\\/*?:[\]]/g, ' ').slice(0, 28), k = n, i = 2; while (used.has(k.toLowerCase())) k = n + ' ' + i++; used.add(k.toLowerCase()); return k; };
  const sheet = (n, cols, land) => { const ws = wb.addWorksheet(nameOf(n), { pageSetup: { paperSize: 9, orientation: land ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .5, right: .4, top: .6, bottom: .6, header: .3, footer: .3 } }, views: [{ showGridLines: false }] }); ws.columns = cols.map(width => ({ width })); ws.properties.defaultRowHeight = 16; ws.headerFooter.oddFooter = '&L&8TCVN 5575:2024&R&8Trang &P/&N'; return ws; };
  const font = (c, o = {}) => { c.font = { name: F, size: 11, ...o }; return c; };
  const title = (ws, t, n) => { const r = ws.addRow([t]); ws.mergeCells(r.number, 1, r.number, n); font(r.getCell(1), { bold: true, size: 14, color: { argb: NAVY } }); r.height = 24; ws.addRow([]); };
  const sub = (ws, t, n) => { const r = ws.addRow([t]); ws.mergeCells(r.number, 1, r.number, n); const c = font(r.getCell(1), { bold: true, color: { argb: NAVY } }); for (let i = 1; i <= n; i++) r.getCell(i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT } }; c.alignment = { wrapText: true, vertical: 'middle' }; return r; };
  const head = (ws, a) => { const r = ws.addRow(a); r.eachCell(c => { font(c, { bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.border = box; c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; }); return r; };
  const line = (ws, a, fmt = []) => { const r = ws.addRow(a); a.forEach((_, i) => { const c = font(r.getCell(i + 1)); c.border = box; c.alignment = { wrapText: true, vertical: 'middle', horizontal: typeof a[i] === 'number' || (a[i] && a[i].formula) ? 'right' : 'left' }; if (fmt[i]) c.numFmt = fmt[i]; }); return r; };
  const status = (ws, r, col, src2) => { const c = r.getCell(col); c.alignment = { horizontal: 'center', vertical: 'middle' }; c.font = { name: F, size: 11, bold: true }; ws.addConditionalFormatting({ ref: c.address, rules: [{ type: 'expression', priority: 1, formulae: [`${src2}>1`], style: { font: { color: { argb: BAD }, bold: true } } }, { type: 'expression', priority: 2, formulae: [`${src2}<=1`], style: { font: { color: { argb: OKC }, bold: true } } }] }); };
  const para = (ws, t, n, o = {}) => { const r = ws.addRow([t]); ws.mergeCells(r.number, 1, r.number, n); const c = font(r.getCell(1), o); c.alignment = { wrapText: true, vertical: 'top' }; const w = ws.columns.slice(0, n).reduce((s, q) => s + q.width, 0); r.height = 15.5 * Math.max(1, Math.ceil(t.length * 1.05 / w)); };

  // 1. Thông tin
  const w1 = sheet('Thong tin', [34, 70]); title(w1, 'THUYẾT MINH TÍNH TOÁN KẾT CẤU THÉP', 2);
  for (const [a, b] of [['Công trình', info.project], ['Hạng mục', info.item], ['Địa điểm', info.place], ['Người tính', info.engineer], ['Người kiểm tra', info.checker], ['Ngày', info.date], ['Tệp mô hình', info.file], ['Phiên bản ETABS', model.version], ['Nguồn nội lực', res.name]]) { const r = line(w1, [a, b ?? '']); r.getCell(1).font = { name: F, size: 11, bold: true }; r.getCell(2).alignment = { horizontal: 'left', wrapText: true }; }
  w1.addRow([]); sub(w1, 'Cơ sở tính toán và phạm vi', 2); for (const t of basis(ctx)) para(w1, '– ' + t, 2);
  w1.addRow([]); sub(w1, 'Thông tin bổ sung (ETABS không có)', 2); for (const [a, b, c] of extraRows(ctx)) { const r = line(w1, [a, `${b} (${c.charAt(0).toLowerCase() + c.slice(1)})`]); r.getCell(2).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true }; r.height = 15.5 * Math.max(Math.ceil(a.length / 32), Math.ceil((String(b).length + c.length) / 66)); if (/^Mặc định/.test(c)) r.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF3C9' } }; }
  if (warnings.length) { w1.addRow([]); sub(w1, 'Cảnh báo về mô hình', 2); for (const w of warnings) para(w1, `– ${w.t}: ${w.m}`, 2, { color: { argb: BAD } }); }

  // 2. Tổng hợp (điền sau khi có ô kết quả)
  const w2 = sheet('Tong hop', [24, 19, 9, 32, 20, 14, 11, 9, 16], true);
  const w3 = sheet('To hop', [16, 16, 80]); title(w3, 'TỔ HỢP TẢI TRỌNG', 3); head(w3, ['Tổ hợp', 'Sử dụng', 'Thành phần']);
  for (const c of combos) line(w3, [c.name, { uls: 'Chịu lực', sls: 'Sử dụng', off: 'Không dùng' }[c.use], c.f ? comboText(model, c.f) : c.note || 'Theo bảng nội lực ETABS']);
  const w4 = sheet('Vat lieu & tham so', [26, 20, 12, 10, 10, 8, 8, 12, 12, 14, 14, 24, 12, 12], true); title(w4, 'VẬT LIỆU VÀ THAM SỐ KIỂM TRA THEO NHÓM', 14);
  head(w4, ['Nhóm', 'Tiết diện', 'Mác thép', 'fy (MPa)', 'fu (MPa)', 'γm', 'γc', 'μx', 'Lx (mm)', 'Ly (mm)', 'Giằng cánh Lef (mm)', 'Sơ đồ ổn định khi uốn', 'Xét My', 'Võng L/n']);
  const u = v => v === null || v === undefined ? 'từ mô hình' : v, lt = { auto: 'tự động', braced: '≥ 2 điểm giằng', midP: '1 điểm, lực tập trung', midQ: '1 điểm, tải đều', udl: 'không giằng, tải đều', pure: 'không giằng, M đều' };
  for (const g of design.groups) { const p = g.p, r0 = g.res[0]; line(w4, [CATS[g.cat], g.name, p.grade === 'ETABS' ? p.matName : p.grade, r0?.pr?.fy ?? p.fyE, r0?.pr?.fu ?? p.fuE, p.gm, p.gc, u(p.mux), u(p.Lx), u(p.Ly), p.Lb ?? (p.Ly === null ? 'từ mô hình' : 'bằng Ly'), lt[p.ltb], p.noMy ? 'KHÔNG' : 'Có', p.defl || '—']); }

  // 3. Nhóm chi tiết
  const links = new Map();
  design.groups.filter(g => g.p.on && g.res.length && Object.keys(g.env).length).forEach((g, gi) => {
    const N = 6, ws = sheet(`${gi + 1}. ${g.name}`, [50, 10, 46, 16, 10, 18]); title(ws, `${gi + 1}. ${CATS[g.cat].toUpperCase()} ${g.name} – ${g.frames.length} thanh`, N);
    const put = (rows, scope) => rows.forEach(q => {
      const hasF = q.f && typeof q.v === 'number', f = hasF ? q.f.replace(/\{(\w+)\}/g, (_, k) => { const a = scope.get(k); if (!a) throw new Error(`Thiếu ô ${k} trong ${g.name}/${q.k}`); return a; }) : null;
      const val = q.v === null || q.v === undefined ? '—' : hasF ? { formula: f, result: q.v } : q.v;
      const r = line(ws, [q.d, q.s, q.t || (hasF ? '' : typeof q.v === 'number' ? '' : ''), val, q.u, q.r]); const c = r.getCell(4); c.alignment = { horizontal: 'right', vertical: 'middle' };
      const a = Math.abs(q.v); if (typeof q.v === 'number') c.numFmt = a >= 1e7 ? '0.000E+00' : a >= 1000 ? '#,##0' : a >= 100 ? '0.0' : Number.isInteger(q.v) && !hasF ? '0' : '0.000'; if (!hasF) c.font = { name: F, size: 11, color: { argb: 'FF1F4E9E' } };
      const len = Math.max(q.d.length / 48, (q.t || '').length / 44, q.r.length / 17); if (len > 1) r.height = 15.5 * Math.ceil(len); scope.set(q.k, `$D$${r.number}`); return r; });
    const hs = ORDER.filter(i => g.env[i]).map(i => g.env[i]), np = model.sections[g.sec - 1].shape === 'NP', r0 = hs.find(h => h.s)?.r;
    const base = new Map(); sub(ws, 'Vật liệu', N); head(ws, ['Đại lượng', 'Ký hiệu', 'Công thức', 'Giá trị', 'Đơn vị', 'Điều khoản']); put(materialRows(r0), base);
    if (!np) { sub(ws, `Đặc trưng hình học ${g.name}`, N); put(geomRows(hs.find(h => h.s).s), base); }
    const at = {};
    hs.forEach((h, i) => { ws.addRow([]); sub(ws, `${i + 1}) ${CHECKS[h.id][0]} – ${CHECKS[h.id][1]}. Vị trí bất lợi nhất: ${where(h, h.r)}`, N).height = 32; const sc = new Map(base); if (np && h.s) put(geomRows(h.s), sc); put(checkRows(h, h.r), sc); const a = sc.get('ratio'), r = line(ws, ['Kết luận', '', '', { formula: `IF(${a}<=1,"ĐẠT","KHÔNG ĐẠT")`, result: h.ratio <= 1 ? 'ĐẠT' : 'KHÔNG ĐẠT' }, '', '']); status(ws, r, 4, a); at[h.id] = `'${ws.name}'!${a}`; });
    links.set(g, at);
  });

  // Tổng hợp
  title(w2, 'TỔNG HỢP KẾT QUẢ KIỂM TRA THEO NHÓM', 9); head(w2, ['Nhóm', 'Tiết diện', 'Số thanh', 'Phép kiểm tra', 'Điều khoản', 'Thanh', 'Tổ hợp', 'K', 'Kết luận']);
  for (const g of design.groups) {
    if (!links.has(g)) { line(w2, [CATS[g.cat], g.name, g.frames.length, groupNote(g), '', '', '', '', '—']); continue; }
    for (const i of ORDER) { const h = g.env[i]; if (!h) continue; const gov = h.ratio === g.ratio; const a = links.get(g)[i], r = line(w2, [CATS[g.cat], g.name, g.frames.length, CHECKS[i][0], CHECKS[i][1], `${h.r.f.label} ${h.r.f.storyName}`, h.combo, { formula: a, result: h.ratio }, null], [, , , , , , , '0.00']); r.getCell(9).value = { formula: `IF(H${r.number}<=1,"ĐẠT","KHÔNG ĐẠT")`, result: h.ratio <= 1 ? 'ĐẠT' : 'KHÔNG ĐẠT' }; r.getCell(9).border = box; status(w2, r, 9, `H${r.number}`); if (gov) for (const c of [1, 2, 3, 4, 5, 6, 7, 8]) r.getCell(c).font = { name: F, size: 11, bold: true }; }
  }
  w2.views = [{ state: 'frozen', ySplit: 3, showGridLines: false }]; w2.pageSetup.printTitlesRow = '3:3';

  const w5 = sheet('Tung thanh', [12, 12, 12, 24, 20, 10, 32, 11, 9, 10, 16], true); title(w5, 'KẾT QUẢ TỪNG THANH', 11); head(w5, ['Thanh', 'Tầng', 'Unique Name', 'Nhóm', 'Tiết diện', 'L (m)', 'Phép kiểm tra quyết định', 'Tổ hợp', 'x (m)', 'K', 'Kết luận']);
  for (const g of design.groups) for (const r of g.res) { const q = line(w5, [r.f.label, r.f.storyName, String(r.f.name), CATS[g.cat], g.name, r.f.L / 1000, r.gov ? CHECKS[r.gov.id][0] : groupResult(r), r.gov?.combo ?? '', r.gov ? r.gov.x / 1000 : '', r.gov ? r.ratio : '', r.gov ? (r.ratio <= 1 ? 'ĐẠT' : 'KHÔNG ĐẠT') : '—'], [, , , , , '0.00', , , '0.00', '0.00']); if (r.gov) { q.getCell(11).font = { name: F, size: 11, bold: true, color: { argb: r.ratio <= 1 ? OKC : BAD } }; } }
  w5.autoFilter = { from: 'A3', to: 'K3' }; w5.views = [{ state: 'frozen', ySplit: 3, showGridLines: false }]; w5.pageSetup.printTitlesRow = '3:3';
  return wb.xlsx.writeBuffer();
}
export { num };
