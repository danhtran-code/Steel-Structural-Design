import { readEtabsXml } from './etabs-xml.js'; import { buildMesh } from './mesh.js'; import * as D from './design.js'; import { GRADES, CHECKS } from './tcvn.js';
import { checkRows, materialRows, geomRows, where, ORDER, num, LTB } from './calc.js'; import { project3d, colorOf, COLORS, groupNote } from './report-common.js';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const S = { info: { project: '', item: '', place: '', engineer: '', checker: '', auto: '', date: new Date().toLocaleDateString('vi-VN'), file: '' } }; let sel = null, selR = null, selC = null, hi = new Set();
const msg = (t, e) => { const m = $('#msg'); m.hidden = !t; m.textContent = t || ''; m.className = e ? 'err' : ''; }, tick = () => new Promise(r => setTimeout(r, 30));
const K = k => `<span class="${k > 1 ? 'bad' : 'ok'}">${num(k, 2)}</span>`;

async function open(file) {
  if (!file) return;
  if (!/\.xml$/i.test(file.name)) return msg(`"${file.name}" không phải tệp .XML. ${/\.(e2k|\$et|edb)$/i.test(file.name) ? 'Tệp này chỉ có mô hình, không có kết quả phân tích. ' : ''}Trong ETABS: File → Export → XML, chọn tất cả thông số đầu vào và kết quả.`, 1);
  try {
    msg('Đang đọc mô hình và kết quả ETABS…'); await tick(); const { model, res } = readEtabsXml(await file.arrayBuffer()), topo = D.topology(model, buildMesh(model)), combos = D.defaultCombos(model, res), x = D.defaultExtra(model, combos);
    Object.assign(S, { model, res, topo, combos, x, groups: D.makeGroups(model, topo, x) }); S.info.file = file.name; S.info.project = S.info.auto === S.info.project ? file.name.replace(/\.xml$/i, '') : S.info.project; S.info.auto = file.name.replace(/\.xml$/i, '');
    sel = selR = selC = null; hi = new Set(); msg(''); $('#drop').hidden = true; $('#app').hidden = false; run(); params(); extraF(); combosT(); infoF(); tab('ext');
  } catch (e) { console.error(e); msg('Không đọc được tệp: ' + e.message, 1); }
}
function run() {
  S.design = D.runDesign(S.model, S.topo, S.groups, S.combos, S.res, S.x);
  S.warnings = S.model.warnings.map(m => ({ t: 'Mô hình', m })).concat(D.modelWarnings(S.model, S.res, S.combos, S.x), D.designWarnings(S.design));
  if (S.design.missing.length) S.warnings.push({ t: 'Thiếu nội lực', m: `${S.design.missing.length} thanh không có trong bảng ETABS với tổ hợp đang chọn (${S.design.missing.slice(0, 5).join(', ')}…). Các thanh này chưa được kiểm tra đầy đủ.` });
  if (!S.combos.some(c => c.use === 'uls')) S.warnings.push({ t: 'Chưa chọn tổ hợp', m: 'Không có tổ hợp "Chịu lực" nào nên độ bền và ổn định chưa được kiểm tra.' });
  const n = D.tally(S.design);
  $('#sum').innerHTML = `<b>${n.n}</b> thanh đã kiểm tra, <span class="ok">${n.n - n.bad} đạt</span>, <span class="bad">${n.bad} không đạt</span>${n.bad ? ` (${n.str} không đạt độ bền hoặc ổn định, ${n.serv} chỉ không đạt độ mảnh hoặc biến dạng)` : ''}`;
  $('#srcN').textContent = `Kết quả ETABS ${S.model.version}: ${S.res.rows} dòng nội lực, ${S.res.dispRows} dòng chuyển vị`; $('#bX').disabled = $('#bP').disabled = false;
  $('#warn').innerHTML = S.warnings.map((w, i) => `<div class="w"><b>${esc(w.t)}.</b> ${esc(w.m)}${w.frames || w.nodes ? `<button class="sm" data-w="${i}">Tô sáng trên mô hình</button>` : ''}</div>`).join('');
  groupsT(); detail(); draw();
}
function groupsT() {
  $('#gT').innerHTML = '<thead><tr><th>Nhóm</th><th>Tiết diện</th><th class="n">Thanh</th><th class="n">Không đạt</th><th>Quyết định bởi</th><th>Tổ hợp</th><th class="n">K max</th></tr></thead><tbody>' + S.groups.map((g, i) => { const r = g.res[0]; return `<tr class="pick${sel === i ? ' sel' : ''}" data-g="${i}" tabindex="0"><td>${D.CATS[g.cat]}</td><td>${esc(g.name)}</td><td class="n">${g.frames.length}</td><td class="n">${g.res.filter(q => q.ratio > 1).length}</td><td>${r?.gov ? CHECKS[r.gov.id][0] : groupNote(g)}</td><td>${esc(r?.gov?.combo ?? '')}</td><td class="n">${r?.gov ? K(g.ratio) : '—'}</td></tr>`; }).join('') + '</tbody>';
}
function detail() {
  const g = S.groups[sel]; if (!g || !g.res.length) { $('#det').innerHTML = '<p class="note">Chọn một nhóm trong bảng, hoặc bấm vào một thanh trên mô hình, để xem từng bước tính.</p>'; return; }
  const r = g.res.find(q => q.k === selR) || g.res[0]; selR = r.k; const hs = ORDER.filter(i => r.best?.[i]).map(i => r.best[i]), h = hs.find(q => q.id === selC) || r.gov;
  const tr = q => `<tr><td>${esc(q.d)}</td><td>${esc(q.s)}</td><td>${esc(q.t)}</td><td class="n">${num(q.v)}</td><td>${q.u}</td><td>${esc(q.r)}</td></tr>`;
  $('#det').innerHTML = `<h2>${D.CATS[g.cat]} ${esc(g.name)}: thanh ${esc(r.f.label)}, tầng ${esc(r.f.storyName)}</h2><div class="cols"><div class="tblw list"><table><thead><tr><th>Thanh</th><th>Tầng</th><th class="n">K</th></tr></thead><tbody>${g.res.map(q => `<tr class="pick${q === r ? ' sel' : ''}" data-r="${q.k}" tabindex="0"><td>${esc(q.f.label)}</td><td>${esc(q.f.storyName)}</td><td class="n">${q.gov ? K(q.ratio) : '—'}</td></tr>`).join('')}</tbody></table></div><div>${h ? `<div class="tblw"><table><thead><tr><th>Phép kiểm tra</th><th>Điều khoản</th><th>Tổ hợp</th><th class="n">x (m)</th><th class="n">K</th></tr></thead><tbody>${hs.map(q => `<tr class="pick${q === h ? ' sel' : ''}" data-c="${q.id}" tabindex="0"><td>${CHECKS[q.id][0]}</td><td>${CHECKS[q.id][1]}</td><td>${esc(q.combo)}</td><td class="n">${num(q.x / 1000, 2)}</td><td class="n">${K(q.ratio)}</td></tr>`).join('')}</tbody></table></div><h3>${CHECKS[h.id][0]}</h3><p class="note">${esc(where(h, r))}</p><div class="tblw"><table><thead><tr><th>Đại lượng</th><th>Ký hiệu</th><th>Công thức</th><th class="n">Giá trị</th><th>Đơn vị</th><th>Điều khoản</th></tr></thead><tbody>${[...materialRows(r), ...(h.s ? geomRows(h.s) : []), ...checkRows(h, r)].map(tr).join('')}</tbody></table></div>` : '<p>Không có kết quả.</p>'}</div></div>`;
}
// ---- tham số
const P = [['on', 'Kiểm tra', 'b'], ['grade', 'Mác thép', 'g'], ['gm', 'γm', 'n'], ['gc', 'γc', 'n'], ['mux', 'μx', 'o'], ['Lx', 'Lx (mm)', 'o'], ['Ly', 'Ly (mm)', 'o'], ['Lb', 'Giằng cánh Lef (mm)', 'o'], ['ltb', 'Ổn định khi uốn', 'l'], ['contY', 'Một cánh giữ liên tục', 'b'], ['noMy', 'Bỏ qua My', 'b'], ['a', 'Bước sườn (mm)', 'n0'], ['lim', '[λ] nén', 'n0'], ['defl', 'Võng L/n', 'n0']];
function params() {
  $('#pT').innerHTML = `<thead><tr><th>Nhóm</th>${P.map(p => `<th>${p[1]}</th>`).join('')}</tr></thead><tbody>` + S.groups.map((g, i) => `<tr><td><b>${esc(g.name)}</b><br>${D.CATS[g.cat]}</td>` + P.map(([k, n, t]) => { const v = g.p[k], a = `data-i="${i}" data-k="${k}" aria-label="${n} ${esc(g.name)}"`, as = g.assumed.includes(k) ? ' class="as"' : '';
    if (t === 'b') return `<td><input type="checkbox" ${a}${v ? ' checked' : ''}></td>`;
    if (t === 'g') return `<td><select ${a}${as}><option value="ETABS">Theo ETABS (${esc(g.p.matName)})</option>${GRADES.map(q => `<option${q.name === v ? ' selected' : ''}>${q.name}</option>`).join('')}</select></td>`;
    if (t === 'l') return `<td><select ${a}>${Object.entries(LTB).map(([q, s]) => `<option value="${q}"${q === v ? ' selected' : ''}>${s}</option>`).join('')}</select></td>`;
    const ph = k === 'mux' || k === 'Lx' || k === 'Ly' ? Math.max(...g.frames.map(f => k === 'mux' ? S.topo[f].mu : S.topo[f][k])) : 0;
    return `<td><input type="number" min="0" step="any" ${a}${as} value="${v ?? ''}" placeholder="${t === 'o' ? (k === 'Lb' ? '= Ly' : '≤ ' + num(ph, 2)) : ''}"></td>`; }).join('') + '</tr>').join('') + '</tbody>';
}
$('#pT').addEventListener('change', e => { const { i, k } = e.target.dataset; if (!k) return; const g = S.groups[i], t = P.find(p => p[0] === k)[2], el = e.target;
  if (t === 'b') g.p[k] = el.checked; else if (t === 'g') { g.p.grade = el.value; const q = GRADES.find(x => x.name === el.value); g.p.useTable = !!q && q.name !== D.matchGrade(g.p.matName)?.name; if (q) { g.p.gm = q.gm; $(`[data-i="${i}"][data-k="gm"]`).value = q.gm; } } else if (t === 'l') g.p[k] = el.value;
  else { const v = el.value === '' ? null : +el.value; if (v === null && t !== 'o' || v !== null && !(v > 0 || t === 'n0' && v === 0)) { el.value = g.p[k] ?? ''; return; } g.p[k] = v; if (k === 'Ly') g.p.capLy = false; }
  g.assumed = g.assumed.filter(q => q !== k); el.classList.remove('as');
  run(); });
// ---- thông tin bổ sung
const XF = [['grade', 'Mác thép chung', 'ETABS đang khai báo {mat}. SS400 là giả thiết thiên về an toàn; sửa theo mác thực tế.'], ['load', 'Tải nhập trong ETABS là', 'Quyết định có nhân thêm hệ số độ tin cậy hay không, và tải dùng để tính võng.'], ['brace', 'Khoảng cách điểm giữ xà mái (mm)', 'Khoảng cách giữa các xà gồ có chống xiên, giữ được cả hai cánh.'], ['gc', 'Hệ số điều kiện làm việc γc', 'Bảng 1. Cột nhà công cộng có thể là 0,95.'], ['gcL', 'γc của thép góc đơn', 'Bảng 1, điểm 8: 0,75 khi liên kết một cánh.'], ['noMb', 'Mô men trong thanh giằng thép góc', 'Chọn bỏ qua nếu liên kết thực tế là khớp.'], ['dBeam', 'Võng dầm, xà mái: L / …', 'Giới hạn theo TCVN 2737:2023, tuỳ nhịp và loại kết cấu.'], ['dCol', 'Chuyển vị ngang cột: H / …', 'Tuỳ chiều cao và loại tường bao che.'], ['gn', 'Hệ số tầm quan trọng γn', 'TCVN 2737:2023, theo cấp hậu quả của công trình.']];
function extraF() {
  const x = S.x, mats = [...new Set(S.groups.filter(g => !g.why).map(g => g.p.matName))].join(', '), opt = (o, v) => o.map(([k, t]) => `<option value="${k}"${String(v) === String(k) ? ' selected' : ''}>${esc(t)}</option>`).join(''), as = k => x.ok[k] ? '' : ' class="as"';
  $('#xF').innerHTML = XF.map(([k, t, h]) => `<label>${t}${k === 'grade' ? `<select data-k="grade"${as(k)}>${opt([['ETABS', `Theo ETABS (${mats})`], ...GRADES.map(g => [g.name, `${g.name} (fy = ${g.fy[0][1]} MPa)`])], x.grade)}</select>` : k === 'load' ? `<select data-k="load"${as(k)}>${opt(Object.entries(D.LOADS), x.load)}</select>` : k === 'noMb' ? `<select data-k="noMb"${as(k)}>${opt([['0', 'Có xét'], ['1', 'Bỏ qua']], x.noMb ? '1' : '0')}</select>` : `<input type="number" min="0" step="any" data-k="${k}"${as(k)} value="${x[k]}">`}<small>${esc(h.replace('{mat}', mats))}</small></label>`).join('');
  $('#xG').hidden = x.load === 'combo'; $('#xGn').textContent = x.load === 'design' ? 'Hệ số đã nhân sẵn trong từng trường hợp tải. Ứng dụng chia lại cho hệ số này để có tải tiêu chuẩn khi tính võng và chuyển vị. Để 1 nghĩa là dùng nguyên trị số đã nhập, thiên về an toàn.' : 'Hệ số độ tin cậy được nhân thêm khi kiểm tra chịu lực. Võng và chuyển vị dùng trị số chưa nhân.';
  $('#xT').innerHTML = '<thead><tr><th>Trường hợp tải</th><th>Loại</th><th>Hệ số</th></tr></thead><tbody>' + S.model.cases.map((c, i) => `<tr><td>${esc(c.name)}</td><td>${esc({ Dead: 'Tĩnh tải', 'Super Dead': 'Tĩnh tải thêm', Live: 'Hoạt tải', Wind: 'Gió' }[c.type] || c.type)}</td><td><input type="number" min="0.5" step="0.05" data-g="${i}"${as('gam')} value="${+x.gam[i].toFixed(3)}" aria-label="Hệ số ${esc(c.name)}"></td></tr>`).join('') + '</tbody>';
  const n = [...XF.map(q => q[0]), ...(x.load === 'combo' ? [] : ['gam'])].filter(k => !x.ok[k]).length; $('#xN').textContent = n ? `${n} mục đang dùng giá trị đề xuất (nền vàng).` : 'Tất cả đã được xác nhận.'; $('#xOk').disabled = !n;
}
$('#t-ext').addEventListener('change', e => { const el = e.target, x = S.x, k = el.dataset.k; let key = k;
  if (el.dataset.g !== undefined) { if (!(+el.value > 0)) return extraF(); x.gam[el.dataset.g] = +el.value; key = 'gam'; }
  else if (k === 'grade') x.grade = el.value; else if (k === 'load') { x.load = el.value; x.gam = D.defaultGammas(S.model, x.load); x.ok.gam = false; } else if (k === 'noMb') x.noMb = el.value === '1'; else { if (!(+el.value > 0)) return extraF(); x[k] = +el.value; }
  x.ok[key] = true; for (const g of S.groups) if (!g.why) D.applyExtra(g, x, key); run(); params(); extraF(); });
$('#xOk').addEventListener('click', () => { for (const k of [...XF.map(q => q[0]), 'gam']) S.x.ok[k] = true; for (const g of S.groups) g.assumed = []; run(); params(); extraF(); });
function combosT() {
  $('#cT').innerHTML = '<thead><tr><th>Tổ hợp</th><th>Sử dụng</th><th>Thành phần</th></tr></thead><tbody>' + S.combos.map((c, i) => `<tr><td>${esc(c.name)}</td><td><select data-i="${i}" aria-label="Sử dụng ${esc(c.name)}">${[['uls', 'Chịu lực'], ['sls', 'Sử dụng'], ['off', 'Không dùng']].filter(([v]) => v === 'off' || c.f || v === 'uls' && c.has).map(([v, t]) => `<option value="${v}"${c.use === v ? ' selected' : ''}>${t}</option>`).join('')}</select></td><td>${esc(c.f ? D.comboText(S.model, c.f) : c.note || 'Theo bảng nội lực ETABS')}</td></tr>`).join('') + '</tbody>';
}
$('#cT').addEventListener('change', e => { S.combos[e.target.dataset.i].use = e.target.value; run(); });
function infoF() { $('#iF').innerHTML = [['project', 'Công trình'], ['item', 'Hạng mục'], ['place', 'Địa điểm'], ['engineer', 'Người tính'], ['checker', 'Người kiểm tra'], ['date', 'Ngày']].map(([k, t]) => `<label>${t}<input data-k="${k}" value="${esc(S.info[k])}"></label>`).join(''); }
$('#iF').addEventListener('change', e => { S.info[e.target.dataset.k] = e.target.value; });
// ---- mô hình 3D
const cv = $('#cv'), V = { az: -0.65, el: 0.42, z: 1, px: 0, py: 0 }; let seg = [];
function draw() {
  const w = cv.clientWidth, h = cv.clientHeight, dp = devicePixelRatio || 1; if (!w || !S.model) return; cv.width = w * dp; cv.height = h * dp; const c = cv.getContext('2d'); c.scale(dp, dp);
  const pr = project3d(S.model, V.az, V.el), fr = S.model.frames, mid = [0, 1, 2].map(i => { const a = fr.flatMap(f => [f.P[i], f.P[i] + f.L * f.ax[0][i]]); return (Math.min(...a) + Math.max(...a)) / 2; }), o = pr(mid);
  if (!S.R) S.R = new WeakMap(); if (!S.R.has(S.model)) S.R.set(S.model, Math.max(...fr.map(f => Math.hypot(...f.P.map((v, i) => v - mid[i]))))); const s = V.z * Math.min(w / 2.1, h / 1.1) / S.R.get(S.model) * (w > h ? 1 : 1);
  const X = p => { const q = pr(p); return [w / 2 + V.px + (q[0] - o[0]) * s, h / 2 + V.py + (q[1] - o[1]) * s]; };
  seg = fr.map((f, k) => ({ k, a: X(f.P), b: X(f.P.map((v, i) => v + f.L * f.ax[0][i])), r: S.design.byFrame.get(k)?.ratio }));
  for (const q of [...seg].sort((a, b) => (a.r ?? 0) - (b.r ?? 0))) { const on = q.k === selR || hi.has(q.k), g = sel !== null && S.groups[sel].frames.includes(q.k); c.globalAlpha = (hi.size ? hi.has(q.k) : sel === null || g) ? 1 : 0.25; c.lineWidth = on ? 4 : g ? 2.4 : 1.5; c.strokeStyle = colorOf(q.r); c.beginPath(); c.moveTo(...q.a); c.lineTo(...q.b); c.stroke(); } c.globalAlpha = 1;
}
$('#leg').innerHTML = COLORS.map(([m, c], i) => `<span><i style="background:${c}"></i>${i === 3 ? 'K > 1, không đạt' : 'K ≤ ' + num(m, 1)}</span>`).join('') + '<span>Kéo để xoay, Shift + kéo để dời, cuộn để phóng</span>';
let dr = null; cv.addEventListener('pointerdown', e => { dr = { x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!dr) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y; dr.m += Math.abs(dx) + Math.abs(dy); dr.x = e.clientX; dr.y = e.clientY; if (e.shiftKey) { V.px += dx; V.py += dy; } else { V.az += dx * 0.008; V.el = Math.min(1.57, Math.max(0, V.el + dy * 0.008)); } draw(); });
cv.addEventListener('pointerup', e => { if (dr && dr.m < 5) { const b = cv.getBoundingClientRect(), p = [e.clientX - b.left, e.clientY - b.top]; let best = 8, k = null; for (const q of seg) { const d = [q.b[0] - q.a[0], q.b[1] - q.a[1]], l = d[0] ** 2 + d[1] ** 2 || 1, t = Math.min(1, Math.max(0, ((p[0] - q.a[0]) * d[0] + (p[1] - q.a[1]) * d[1]) / l)), r = Math.hypot(q.a[0] + t * d[0] - p[0], q.a[1] + t * d[1] - p[1]); if (r < best) { best = r; k = q.k; } } hi = new Set(); if (k === null) { sel = selR = selC = null; } else { sel = S.groups.findIndex(g => g.frames.includes(k)); selR = k; selC = null; } groupsT(); detail(); draw(); } dr = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); V.z = Math.min(20, Math.max(0.3, V.z * Math.exp(-e.deltaY * 0.0012))); draw(); }, { passive: false }); addEventListener('resize', draw);
// ---- sự kiện
const pick = e => { const t = e.target.closest('tr.pick'); if (!t) return; hi = new Set(); if (t.dataset.g !== undefined) { sel = +t.dataset.g; selR = selC = null; } else if (t.dataset.r !== undefined) { selR = +t.dataset.r; selC = null; } else selC = t.dataset.c; const sc = $('#det .list')?.scrollTop; groupsT(); detail(); draw(); if (sc && t.dataset.g === undefined && $('#det .list')) $('#det .list').scrollTop = sc; };
for (const q of ['#gT', '#det']) { $(q).addEventListener('click', pick); $(q).addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } }); }
$('#warn').addEventListener('click', e => { const w = S.warnings[e.target.dataset.w]; if (!w) return; hi = new Set(w.frames || S.model.frames.map((f, k) => k).filter(k => w.nodes.includes(S.model.frames[k].i - 1) || w.nodes.includes(S.model.frames[k].j - 1))); tab('res'); draw(); });
const tab = t => { for (const b of $('#tabs').children) { b.setAttribute('aria-selected', b.dataset.t === t); $('#t-' + b.dataset.t).hidden = b.dataset.t !== t; } draw(); }; $('#tabs').addEventListener('click', e => e.target.dataset.t && tab(e.target.dataset.t));
$('#fE').addEventListener('change', e => { open(e.target.files[0]); e.target.value = ''; }); $('#other').addEventListener('click', () => { $('#drop').hidden = false; $('#app').hidden = true; $('#bX').disabled = $('#bP').disabled = true; msg(''); });
for (const t of ['dragover', 'dragleave', 'drop']) document.addEventListener(t, e => { e.preventDefault(); $('#drop').classList.toggle('on', t === 'dragover'); if (t === 'drop' && !$('#drop').hidden) open(e.dataTransfer.files[0]); });
const save = (b, n, t) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: t })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }, fname = x => `Thuyet minh - ${S.info.file.replace(/\.xml$/i, '')}.${x}`;
const exp = (b, f) => $(b).addEventListener('click', async () => { const el = $(b), t = el.textContent; el.disabled = true; el.textContent = 'Đang xuất…'; await tick(); try { await f(); } catch (e) { console.error(e); msg('Xuất không thành công: ' + e.message, 1); } el.textContent = t; el.disabled = false; });
exp('#bX', async () => { const { buildXlsx } = await import('./report-xlsx.js'); save(await buildXlsx(S, window.ExcelJS), fname('xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); });
exp('#bP', async () => { const { buildPdf } = await import('./report-pdf.js'), fonts = {}; for (const [k, n] of [['normal', 'Regular'], ['bold', 'Bold']]) { const r = await fetch(`fonts/OpenSans-${n}.ttf`); if (!r.ok) throw new Error('không tải được phông chữ'); const u = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); fonts[k] = btoa(s); } save(buildPdf(S, window.jspdf.jsPDF, fonts), fname('pdf'), 'application/pdf'); });
