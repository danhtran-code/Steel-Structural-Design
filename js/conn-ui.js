// Giao diện dùng chung cho tab "Liên kết bu lông" và "Chân cột – bu lông neo": chọn nhóm, nhập giải pháp, xem kiểm tra, xuất báo cáo.
// R là cấu hình (KIT) của bolt.js hoặc base.js; id phần tử có tiền tố R.p: #{p}N, #{p}X, #{p}P, #{p}T, #{p}E, ô nhập #{p}f-<khoá>.
import { jointForces } from './bolt.js';
import { forceGetter } from './design.js';
import { GRADES } from './tcvn.js';
import { num } from './calc.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = k => k === null || k === undefined ? '—' : `<span class="${k > 1 ? 'bad' : 'ok'}">${num(k, 2)}</span>`;

export function mountConn(C, R) {
  const p = R.p, $ = s => document.querySelector(s.replace(/#@/g, '#' + p)), fo = p + 'f';
  let sel = null, selE = 0; const open = new Set([fo]);
  const S = () => C.S(), all = () => S()[R.key], getF = () => forceGetter(S().res, S().x);
  // mặc định từ nhóm cấu kiện: mác thép; γm khi mác trùng; γc của cấu kiện mục 1, 2 Bảng 1 (Chú thích 4)
  const defs = j => { const s = S(), g = s.groups.find(q => q.frames.includes(j.ends[0].k)), grade = [s.x.grade, g?.p.grade].find(n => GRADES.some(q => q.name === n)) || 'SS400';
    return [grade, [0.95, 0.9, 0.87].includes(g?.p.gc) ? g.p.gc : 1, g && g.p.grade === grade && g.p.gm !== GRADES.find(q => q.name === grade).gm ? g.p.gm : null]; };
  const run1 = j => { if (j.on) R.run(j, getF(), S().combos, S().x.gn); else { j.res = []; j.K = null; } };
  // gọi khi mở tệp mới
  function init() {
    const s = S(), f = getF(); s[R.key] = R.find(s.model, s.topo, s.groups); sel = s[R.key].length ? 0 : null; selE = 0;
    for (const j of s[R.key]) { j.sol = R.propose(j, jointForces(j, f, s.combos, s.x.gn), ...defs(j)); j.auto = true; }
    rerun();
  }
  // gọi khi tổ hợp, γn hoặc giải pháp thay đổi
  function rerun() { if (!all()) return; for (const j of all()) run1(j); list(); editor(); }
  function list() {
    const J = all(), on = J.filter(j => j.on), un = on.filter(j => R.status(j)[2]), bad = on.filter(j => !R.status(j)[1] && !R.status(j)[2]);
    $('#@N').innerHTML = J.length ? `<b>${J.length}</b> ${R.unit}, ${J.reduce((a, j) => a + j.ends.length, 0)} vị trí. Đang kiểm tra ${on.length} nhóm: <span class="ok">${on.length - bad.length - un.length} đạt</span>, <span class="bad">${bad.length} không đạt</span>${un.length ? `, <span class="bad">${un.length} chưa kết luận</span> (ngoài phạm vi sơ đồ, thiếu nội lực hoặc lỗi số liệu)` : ''}.` : R.none;
    $('#@X').disabled = $('#@P').disabled = !on.some(j => j.res?.length);
    $('#@T').innerHTML = `<thead><tr><th>Kiểm tra</th><th>${R.kindHead}</th><th>Tiết diện</th>${R.mate ? '<th>Nối vào</th>' : ''}<th class="n">Vị trí</th><th>Giải pháp</th><th>Tổ hợp bất lợi</th><th class="n">K max</th><th>Cấu tạo</th><th>Kết luận</th></tr></thead><tbody>` + J.map((j, i) => `<tr class="pick${sel === i ? ' sel' : ''}" data-j="${i}" tabindex="0"><td><input type="checkbox" data-on="${i}"${j.on ? ' checked' : ''} aria-label="Kiểm tra nhóm ${i + 1}"></td><td>${esc(R.kind(j))}</td><td>${esc(j.name)}${j.geo.shape === 'I' ? ` <span class="ref">h = ${Math.round(j.geo.h)}</span>` : ''}</td>${R.mate ? `<td>${esc(R.mate(j))}${j.mt && j.kind !== 'brace' ? ` <span class="ref">t = ${String(+j.mt.toFixed(1)).replace('.', ',')}</span>` : ''}</td>` : ''}<td class="n">${j.ends.length}</td><td>${j.on ? esc(R.text(j.sol)) + (j.auto ? ' <span class="ref">(đề xuất)</span>' : '') : '<span class="ref">không kiểm tra</span>'}</td><td>${esc(j.res?.[0]?.combo ?? '')}</td><td class="n">${j.on ? (j.err ? '<span class="bad">lỗi</span>' : K(j.K)) : ''}</td><td>${j.on && j.det ? (j.detOk ? '<span class="ok">Đạt</span>' : '<span class="bad">Không đạt</span>') : ''}</td><td>${j.on ? (([t, ok]) => `<span class="${ok ? 'ok' : 'bad'}">${esc(t)}</span>`)(R.status(j)) : ''}</td></tr>`).join('') + '</tbody>';
  }
  const fieldHtml = (j, [k, t, type, opts, when, h]) => {
    if (!when(j.sol)) return ''; const v = j.sol[k], id = `${fo}-${k}`;
    const ctl = type === 'sel' ? `<select id="${id}" data-f="${k}">${opts.map(([q, l], i) => `<option value="${i}"${String(q) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      : type === 'list' ? `<input id="${id}" data-f="${k}" value="${esc(v.map(y => String(+(+y).toFixed(1)).replace('.', ',')).join('; '))}" inputmode="decimal">`
        : `<input id="${id}" type="number" min="0" step="${type === 'int' ? 1 : 'any'}" data-f="${k}" value="${v ?? ''}">`;
    return `<div class="fld"><label for="${id}">${esc(t)}</label>${ctl}<small>${esc(h)}</small></div>`;
  };
  const tr = q => `<tr><td>${esc(q.d)}</td><td>${esc(q.s)}</td><td>${esc(q.t)}</td><td class="n">${typeof q.v === 'number' ? num(q.v) : esc(q.v)}</td><td>${esc(q.u)}</td><td>${esc(q.r)}</td></tr>`;
  const stepTable = rows => { let h = ''; return `<div class="tblw"><table><thead><tr><th>Đại lượng</th><th>Ký hiệu</th><th>Công thức</th><th class="n">Giá trị</th><th>Đơn vị</th><th>Điều khoản</th></tr></thead><tbody>${rows.map(q => (q.h !== h ? `<tr class="hd"><td colspan="6">${esc(h = q.h)}</td></tr>` : '') + tr(q)).join('')}</tbody></table></div>`; };
  function editor() {
    const j = all()?.[sel];
    if (!j) { $('#@E').innerHTML = ''; return; }
    const r = j.res?.[Math.min(selE, (j.res?.length || 1) - 1)], c = r && j.B ? R.check(j.B, r.F) : null;
    $('#@E').innerHTML = `<h2>${esc(R.name(j))}</h2>
      <p class="note">${j.ends.length} vị trí: ${esc(j.ends.slice(0, 8).map(e => e.label).join('; '))}${j.ends.length > 8 ? '…' : ''}</p>
      <div class="okb"><button class="sm" data-a="prop">Đề xuất lại giải pháp</button><button class="sm" data-a="lay">${R.layBtn}</button><button class="sm" data-a="hi">Tô sáng trên mô hình</button></div>
      ${j.on ? '' : '<p class="note">Nhóm này đang không được kiểm tra. Đánh dấu ô "Kiểm tra" trong bảng để kiểm tra.</p>'}
      <details class="hlp" data-o="${fo}"${open.has(fo) ? ' open' : ''}><summary>Giải pháp: ${esc(R.text(j.sol))}</summary><div class="form jform">${R.FIELDS.map(f => fieldHtml(j, f)).join('')}</div></details>
      ${j.err ? `<p class="bad">${esc(j.err)}</p>` : ''}
      ${j.on && j.res?.length ? `<div class="cols"><div class="tblw list"><table><thead><tr><th>Vị trí</th><th>Tổ hợp</th><th class="n">K</th></tr></thead><tbody>${j.res.map((q, i) => `<tr class="pick${q === r ? ' sel' : ''}" data-e="${i}" tabindex="0"><td>${esc(q.e.label)}</td><td>${esc(q.combo)}</td><td class="n">${K(q.K)}</td></tr>`).join('')}</tbody></table></div>
      <div><h3>Diễn giải tại ${esc(r.e.label)}, tổ hợp ${esc(r.combo)}</h3>${r.out ? `<p class="bad"><b>Ngoài phạm vi sơ đồ tính.</b> ${esc(r.out)}</p>` : ''}${r.warn?.length ? `<p class="bad">${esc(r.warn.join(' '))}</p>` : ''}
      ${stepTable([...j.B.L, ...c.L])}<p><b>K = ${num(c.K)} ${c.K <= 1 ? '≤ 1: đạt' : '> 1: không đạt'}</b>. Kết luận của nhóm: <b>${esc(R.status(j)[0])}</b></p>
      <h3>${R.det}</h3><div class="tblw"><table><thead><tr><th>Yêu cầu</th><th class="n">Thực tế</th><th class="n">Giới hạn</th><th>Đơn vị</th><th>Điều khoản</th><th>Kết luận</th></tr></thead><tbody>${j.det.map(q => `<tr><td>${esc(q.t)}</td><td class="n">${typeof q.v === 'number' ? num(q.v, Number.isInteger(q.v) || Math.abs(q.v) >= 20 ? 0 : 2) : esc(q.v)}</td><td class="n">${q.op} ${typeof q.lim === 'number' ? num(q.lim, 1) : esc(q.lim)}</td><td>${esc(q.u ?? (q.txt || typeof q.v !== 'number' ? '' : 'mm'))}</td><td>${q.r}</td><td>${q.ok ? '<span class="ok">Đạt</span>' : '<span class="bad">Không đạt</span>'}</td></tr>`).join('')}</tbody></table></div>
      ${j.missing ? `<p class="bad">Thiếu nội lực ETABS ở ${j.missing} cặp vị trí – tổ hợp "Chịu lực", nhóm chưa kết luận được: ${esc(j.miss.slice(0, 10).join('; '))}${j.missing > 10 ? '…' : ''}</p>` : ''}</div></div>` : j.on && !j.err ? '<p class="note">Không có nội lực ETABS cho các vị trí này với tổ hợp đang chọn.</p>' : ''}`;
  }
  // ---- sự kiện
  const pick = e => { if (e.target.dataset.on !== undefined) return; const t = e.target.closest('tr.pick'); if (!t) return; if (t.dataset.j !== undefined) { sel = +t.dataset.j; selE = 0; list(); } else selE = +t.dataset.e; const sc = $('#@E .list')?.scrollTop; editor(); if (sc && t.dataset.e !== undefined && $('#@E .list')) $('#@E .list').scrollTop = sc; };
  for (const q of ['#@T', '#@E']) { $(q).addEventListener('click', pick); $(q).addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('tr.pick')) { e.preventDefault(); pick(e); } }); }
  document.addEventListener('toggle', e => { const k = e.target.dataset?.o; if (k === fo) e.target.open ? open.add(k) : open.delete(k); }, true);
  $('#@T').addEventListener('change', e => { const i = e.target.dataset.on; if (i === undefined) return; const j = all()[i]; j.on = e.target.checked; sel = +i; run1(j); list(); editor(); });
  $('#@E').addEventListener('click', e => {
    const j = all()[sel], a = e.target.dataset.a; if (!j || !a) return;
    if (a === 'prop') { j.sol = R.propose(j, jointForces(j, getF(), S().combos, S().x.gn), j.sol.grade, j.sol.gc, j.sol.gm); j.auto = true; }
    else if (a === 'lay') { j.sol = R.relay(j); j.auto = false; }
    else if (a === 'hi') return C.show([...new Set(j.ends.map(q => q.k))]);
    run1(j); list(); editor();
  });
  $('#@E').addEventListener('change', e => {
    const k = e.target.dataset.f, j = all()[sel]; if (!k || !j) return; const f = R.FIELDS.find(q => q[0] === k), el = e.target, s = { ...j.sol };
    if (f[2] === 'sel') s[k] = f[3][+el.value][0];
    else if (f[2] === 'list') { const ys = el.value.split(/[;\s]+/).map(v => +v.replace(',', '.')).filter(v => v > 0); if (!ys.length) return editor(); s[k] = ys; }
    else { const v = +el.value; if (!(v > 0 || v === 0 && R.zero.includes(k)) || (f[2] === 'int' && !Number.isInteger(v))) return editor(); s[k] = v; }
    R.fix(s, k, j); j.sol = s; j.auto = false; run1(j); list(); editor(); $(`#${fo}-${k}`)?.focus();
  });
  // ---- xuất báo cáo
  const fname = x => `${R.file} - ${S().info.file.replace(/\.xml$/i, '')}.${x}`;
  C.exp('#' + p + 'X', async () => { const { buildBoltXlsx } = await import('./report-bolt.js'); C.save(await buildBoltXlsx(S(), window.ExcelJS, R), fname('xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); });
  C.exp('#' + p + 'P', async () => { const { buildBoltPdf } = await import('./report-bolt.js'); C.save(buildBoltPdf(S(), window.jspdf.jsPDF, await C.fonts(), R), fname('pdf'), 'application/pdf'); });
  return { init, rerun };
}
