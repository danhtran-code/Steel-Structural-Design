// Tab "Liên kết bu lông": chọn nút, nhập giải pháp, xem kiểm tra, xuất báo cáo.
import { FIELDS, KINDS, TYPES, findJoints, propose, layout, runJoint, jointForces, solText, check, isEP } from './bolt.js';
import { forceGetter } from './design.js';
import { GRADES } from './tcvn.js';
import { num } from './calc.js';

const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = k => k === null || k === undefined ? '—' : `<span class="${k > 1 ? 'bad' : 'ok'}">${num(k, 2)}</span>`;
export const kindOf = j => KINDS[j.kind];

export function mountBolt(C) {
  let sel = null, selE = 0; const open = new Set(['jf']);
  const S = () => C.S(), getF = () => forceGetter(S().res, S().x);
  const grade0 = (j) => { const s = S(), g = s.groups.find(q => q.frames.includes(j.ends[0].k)); return [s.x.grade, g?.p.grade].find(n => GRADES.some(q => q.name === n)) || 'SS400'; };
  // gọi khi mở tệp mới
  function init() {
    const s = S(), f = getF(); s.joints = findJoints(s.model, s.topo, s.groups); sel = s.joints.length ? 0 : null; selE = 0;
    for (const j of s.joints) { j.sol = propose(j, jointForces(j, f, s.combos, s.x.gn), grade0(j)); j.auto = true; }
    rerun();
  }
  // gọi khi tổ hợp, γn hoặc giải pháp thay đổi
  function rerun() { const s = S(); if (!s.joints) return; const f = getF(); for (const j of s.joints) if (j.on) runJoint(j, f, s.combos, s.x.gn); else { j.res = []; j.K = null; } list(); editor(); }
  function list() {
    const J = S().joints, on = J.filter(j => j.on), bad = on.filter(j => j.K > 1 || j.detOk === false || j.err);
    $('#jN').innerHTML = J.length ? `<b>${J.length}</b> nhóm nút, ${J.reduce((a, j) => a + j.ends.length, 0)} vị trí. Đang kiểm tra ${on.length} nhóm: <span class="ok">${on.length - bad.length} đạt</span>, <span class="bad">${bad.length} không đạt</span>.` : 'Không tìm thấy nút liên kết giữa các thanh thép.';
    $('#jX').disabled = $('#jP').disabled = !on.some(j => j.res?.length);
    $('#jT').innerHTML = '<thead><tr><th>Kiểm tra</th><th>Loại nút</th><th>Tiết diện</th><th>Nối vào</th><th class="n">Vị trí</th><th>Giải pháp</th><th>Tổ hợp bất lợi</th><th class="n">K max</th><th>Cấu tạo</th></tr></thead><tbody>' + J.map((j, i) => `<tr class="pick${sel === i ? ' sel' : ''}" data-j="${i}" tabindex="0"><td><input type="checkbox" data-on="${i}"${j.on ? ' checked' : ''} aria-label="Kiểm tra nhóm ${i + 1}"></td><td>${esc(kindOf(j))}</td><td>${esc(j.name)}${j.geo.shape === 'I' ? ` <span class="ref">h = ${Math.round(j.geo.h)}</span>` : ''}</td><td>${esc(j.kind === 'brace' || j.kind === 'bb' || j.kind === 'cc' ? '' : j.mate)}${j.mt && j.kind !== 'brace' ? ` <span class="ref">t = ${String(+j.mt.toFixed(1)).replace('.', ',')}</span>` : ''}</td><td class="n">${j.ends.length}</td><td>${j.on ? esc(solText(j.sol)) + (j.auto ? ' <span class="ref">(đề xuất)</span>' : '') : '<span class="ref">không kiểm tra</span>'}</td><td>${esc(j.res?.[0]?.combo ?? '')}</td><td class="n">${j.on ? (j.err ? '<span class="bad">lỗi</span>' : K(j.K)) : ''}</td><td>${j.on && j.det ? (j.detOk ? '<span class="ok">Đạt</span>' : '<span class="bad">Không đạt</span>') : ''}</td></tr>`).join('') + '</tbody>';
  }
  const fieldHtml = (j, [k, t, type, opts, when, h]) => {
    if (!when(j.sol)) return ''; const v = j.sol[k], id = `jf-${k}`;
    const ctl = type === 'sel' ? `<select id="${id}" data-f="${k}">${opts.map(([q, l], i) => `<option value="${i}"${String(q) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      : type === 'list' ? `<input id="${id}" data-f="${k}" value="${esc(v.map(y => String(+(+y).toFixed(1)).replace('.', ',')).join('; '))}" inputmode="decimal">`
        : `<input id="${id}" type="number" min="0" step="${type === 'int' ? 1 : 'any'}" data-f="${k}" value="${v ?? ''}">`;
    return `<div class="fld"><label for="${id}">${esc(t)}</label>${ctl}<small>${esc(h)}</small></div>`;
  };
  const tr = q => `<tr><td>${esc(q.d)}</td><td>${esc(q.s)}</td><td>${esc(q.t)}</td><td class="n">${typeof q.v === 'number' ? num(q.v) : esc(q.v)}</td><td>${esc(q.u)}</td><td>${esc(q.r)}</td></tr>`;
  const stepTable = rows => { let h = ''; return `<div class="tblw"><table><thead><tr><th>Đại lượng</th><th>Ký hiệu</th><th>Công thức</th><th class="n">Giá trị</th><th>Đơn vị</th><th>Điều khoản</th></tr></thead><tbody>${rows.map(q => (q.h !== h ? `<tr class="hd"><td colspan="6">${esc(h = q.h)}</td></tr>` : '') + tr(q)).join('')}</tbody></table></div>`; };
  function editor() {
    const s = S(), j = s.joints?.[sel];
    if (!j) { $('#jE').innerHTML = ''; return; }
    const r = j.res?.[Math.min(selE, (j.res?.length || 1) - 1)], c = r && j.B ? check(j.B, r.F) : null;
    $('#jE').innerHTML = `<h2>${esc(kindOf(j))}: ${esc(j.name)}${j.mate && !['brace', 'bb', 'cc'].includes(j.kind) ? ` → ${esc(j.mate)}` : ''}</h2>
      <p class="note">${j.ends.length} vị trí: ${esc(j.ends.slice(0, 8).map(e => e.label).join('; '))}${j.ends.length > 8 ? '…' : ''}</p>
      <div class="okb"><button class="sm" id="jProp">Đề xuất lại giải pháp</button><button class="sm" id="jLay">Đặt lại khoảng cách theo đường kính</button><button class="sm" id="jHi">Tô sáng trên mô hình</button></div>
      ${j.on ? '' : '<p class="note">Nhóm này đang không được kiểm tra. Đánh dấu ô "Kiểm tra" trong bảng để kiểm tra.</p>'}
      <details class="hlp" data-o="jf"${open.has('jf') ? ' open' : ''}><summary>Giải pháp liên kết: ${esc(solText(j.sol))}</summary><div class="form jform">${FIELDS.map(f => fieldHtml(j, f)).join('')}</div></details>
      ${j.err ? `<p class="bad">${esc(j.err)}</p>` : ''}
      ${j.on && j.res?.length ? `<div class="cols"><div class="tblw list"><table><thead><tr><th>Vị trí</th><th>Tổ hợp</th><th class="n">K</th></tr></thead><tbody>${j.res.map((q, i) => `<tr class="pick${q === r ? ' sel' : ''}" data-e="${i}" tabindex="0"><td>${esc(q.e.label)}</td><td>${esc(q.combo)}</td><td class="n">${K(q.K)}</td></tr>`).join('')}</tbody></table></div>
      <div><h3>Diễn giải tại ${esc(r.e.label)}, tổ hợp ${esc(r.combo)}</h3>${r.warn?.length ? `<p class="bad">${esc(r.warn.join(' '))}</p>` : ''}
      ${stepTable([...j.B.L, ...c.L])}<p><b>K = ${num(c.K)} ${c.K <= 1 ? '≤ 1: đạt' : '> 1: không đạt'}</b></p>
      <h3>Cấu tạo (Bảng 43, 14.3.7)</h3><div class="tblw"><table><thead><tr><th>Yêu cầu</th><th class="n">Thực tế (mm)</th><th class="n">Giới hạn (mm)</th><th>Điều khoản</th><th>Kết luận</th></tr></thead><tbody>${j.det.map(q => `<tr><td>${esc(q.t)}</td><td class="n">${num(q.v, 0)}</td><td class="n">${q.op} ${num(q.lim, 1)}</td><td>${q.r}</td><td>${q.ok ? '<span class="ok">Đạt</span>' : '<span class="bad">Không đạt</span>'}</td></tr>`).join('')}</tbody></table></div>
      ${j.missing ? `<p class="note">${j.missing} vị trí không có nội lực trong bảng ETABS với các tổ hợp đang chọn.</p>` : ''}</div></div>` : j.on && !j.err ? '<p class="note">Không có nội lực ETABS cho các vị trí này với tổ hợp đang chọn.</p>' : ''}`;
  }
  // ---- sự kiện
  const pick = e => { if (e.target.dataset.on !== undefined) return; const t = e.target.closest('tr.pick'); if (!t) return; if (t.dataset.j !== undefined) { sel = +t.dataset.j; selE = 0; list(); } else selE = +t.dataset.e; const sc = $('#jE .list')?.scrollTop; editor(); if (sc && t.dataset.e !== undefined && $('#jE .list')) $('#jE .list').scrollTop = sc; };
  for (const q of ['#jT', '#jE']) { $(q).addEventListener('click', pick); $(q).addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('tr.pick')) { e.preventDefault(); pick(e); } }); }
  document.addEventListener('toggle', e => { const k = e.target.dataset?.o; if (k === 'jf') e.target.open ? open.add(k) : open.delete(k); }, true);
  $('#jT').addEventListener('change', e => { const i = e.target.dataset.on; if (i === undefined) return; const j = S().joints[i]; j.on = e.target.checked; sel = +i; if (j.on) runJoint(j, getF(), S().combos, S().x.gn); else { j.res = []; j.K = null; } list(); editor(); });
  $('#jE').addEventListener('click', e => {
    const j = S().joints[sel]; if (!j) return; const id = e.target.id;
    if (id === 'jProp') { j.sol = propose(j, jointForces(j, getF(), S().combos, S().x.gn), j.sol.grade, j.sol.gc); j.auto = true; }
    else if (id === 'jLay') { j.sol = layout({ ...j.sol, _rows: j.sol.ys.length || 2 }, j); j.auto = false; }
    else if (id === 'jHi') return C.show([...new Set(j.ends.map(q => q.k))]);
    else return;
    runJoint(j, getF(), S().combos, S().x.gn); list(); editor();
  });
  $('#jE').addEventListener('change', e => {
    const k = e.target.dataset.f, j = S().joints[sel]; if (!k || !j) return; const f = FIELDS.find(q => q[0] === k), el = e.target, s = { ...j.sol };
    if (f[2] === 'sel') s[k] = f[3][+el.value][0];
    else if (f[2] === 'list') { const ys = el.value.split(/[;\s]+/).map(v => +v.replace(',', '.')).filter(v => v > 0); if (!ys.length) return editor(); s.ys = ys; }
    else { const v = +el.value; if (!(v > 0 || v === 0 && ['e', 'bp', 'n2', 'px', 'py'].includes(k)) || (f[2] === 'int' && !Number.isInteger(v))) return editor(); s[k] = v; }
    if (k === 'type' && isEP(s.type) && !s.ys.length) Object.assign(s, layout({ ...s, msel: 'M3' }, j));
    if (k === 'type' && !isEP(s.type) && s.nc * s.nr < 1) Object.assign(s, { nc: 2, nr: 1 });
    if (k === 'acc' && s.acc === 'A') s.dl = 0;
    j.sol = s; j.auto = false; runJoint(j, getF(), S().combos, S().x.gn); list(); editor(); $('#jf-' + k)?.focus();
  });
  // ---- xuất báo cáo
  const fname = x => `Lien ket bu long - ${S().info.file.replace(/\.xml$/i, '')}.${x}`;
  C.exp('#jX', async () => { const { buildBoltXlsx } = await import('./report-bolt.js'); C.save(await buildBoltXlsx(S(), window.ExcelJS), fname('xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); });
  C.exp('#jP', async () => { const { buildBoltPdf } = await import('./report-bolt.js'); C.save(buildBoltPdf(S(), window.jspdf.jsPDF, await C.fonts()), fname('pdf'), 'application/pdf'); });
  return { init, rerun };
}
export { TYPES };
