import { num } from './calc.js';
import { LOADS } from './design.js';
export const groupNote = g => g.why || (g.p.on ? 'Không có nội lực' : 'Không kiểm tra');
export const groupResult = r => r.unsupported ? 'Chưa hỗ trợ tiết diện' : 'Không có nội lực';
export function basis({ model, res, design, x }) {
  const noMy = design.groups.filter(g => g.p.noMy && g.p.on).map(g => g.name);
  return [
    'Tiêu chuẩn: TCVN 5575:2024 – Thiết kế kết cấu thép; tải trọng và giới hạn chuyển vị theo TCVN 2737:2023.',
    `Nội lực, chuyển vị nút lấy nguyên từ bảng kết quả của ETABS ${model.version} (${res.rows} dòng nội lực, ${res.dispRows} dòng chuyển vị); ứng dụng không giải lại mô hình. ${res.audit.n ? `Đã đối chiếu ${res.audit.n} trị số: nội lực tổ hợp bằng tổng các trường hợp tải (sai lệch lớn nhất ${(res.audit.worst * 100).toExponential(0).replace('.', ',')} %).` : ''}`,
    ...(x.load === 'char' ? ['Nội lực kiểm tra chịu lực được cộng từ các trường hợp tải của ETABS theo hệ số tổ hợp nhân với hệ số độ tin cậy ở bảng thông tin bổ sung.'] : []),
    'Độ võng: chuyển vị nút theo ETABS; phần cong giữa hai nút tích phân từ biểu đồ mô men M3 của ETABS. Nội lực được kiểm tra tại các mặt cắt (station) mà ETABS xuất ra.',
    'Độ bền kiểm tra trong giai đoạn đàn hồi (cấp 1), không kể phát triển biến dạng dẻo. Tiết diện không bị giảm yếu (An = A).',
    'Trục x–x (trục khoẻ) ứng với trục 3 của ETABS; trục y–y ứng với trục 2. Nội lực lấy trong cùng một tổ hợp, K = mức sử dụng, đạt khi K ≤ 1.',
    'Cấu kiện có chiều cao thay đổi được kiểm tra tại từng mặt cắt, dùng tiết diện và nội lực của chính mặt cắt đó. Các công thức (108), (110), (115) lập cho tiết diện không đổi nên đây là phép tính gần đúng; với cột, kèo vát nhiều cần kiểm chứng thêm bằng phân tích ổn định tổng thể, tỉ số tải trọng tới hạn trên tải trọng tính toán không nhỏ hơn γs = 1,3 (4.3.2).',
    `Cường độ: lấy trị số nhỏ hơn giữa bảng của tiêu chuẩn và khai báo trong ETABS, trừ nhóm được chọn khác. Hệ số tầm quan trọng γn = ${num(x.gn, 2)}.`,
    ...(design.groups.some(g => ['L', 'C'].includes(g.shape) && g.p.on) ? ['Thép góc đơn dùng bán kính quán tính nhỏ nhất (10.1.4). Phép kiểm tra "nén và uốn đồng thời" của thép góc và chữ C cộng tuyến tính ứng suất nén có kể φ với ứng suất uốn; đây là kiểm tra bổ sung thiên về an toàn, không phải công thức của tiêu chuẩn. Xoắn do lệch tâm uốn chưa xét.'] : []),
    ...(design.groups.some(g => g.p.on && g.p.noM) ? ['Bỏ qua mô men trong thanh giằng thép góc theo lựa chọn của người dùng (coi liên kết là khớp).'] : []),
    ...(design.groups.some(g => g.why) ? [`Không kiểm tra: ${design.groups.filter(g => g.why).map(g => `${g.name} (${g.frames.length} thanh) – ${g.why.toLowerCase()}`).join('; ')}.`] : []),
    ...(noMy.length ? [`Bỏ qua My và V3 theo lựa chọn của người dùng ở các nhóm: ${noMy.join(', ')}. Chỉ hợp lệ khi có hệ giằng dọc chịu toàn bộ lực dọc nhà.`] : []),
    'Không thuộc phạm vi: liên kết (liên kết bu lông, chân cột và bu lông neo có thuyết minh riêng ở tab Liên kết bu lông và tab Chân cột – bu lông neo), móng, cầu trục, mỏi, động đất, xoắn kiềm chế, hiệu ứng P–Δ, thanh rỗng và thép thành mỏng tạo hình nguội.',
  ];
}
// bảng thông tin bổ sung: [nội dung, giá trị, tình trạng]
export function extraRows({ model, x }) {
  const s = k => x.ok[k] ? 'Người dùng nhập' : 'Mặc định, cần xác nhận', g = model.cases.map((c, i) => [c.name, x.gam[i]]).filter(([, v]) => v !== 1);
  return [['Mác thép chung', x.grade === 'ETABS' ? 'theo vật liệu ETABS' : x.grade, s('grade')], ['Tải nhập trong ETABS', LOADS[x.load], s('load')], ...(x.load === 'combo' ? [] : [[x.load === 'design' ? 'Hệ số độ tin cậy đã có trong tải (chia ra khi tính võng)' : 'Hệ số độ tin cậy nhân thêm khi kiểm tra chịu lực', g.length ? g.map(([n, v]) => `${n}: ${num(v, 2)}`).join('; ') + (g.length < model.cases.length ? '; còn lại: 1' : '') : 'tất cả: 1', s('gam')]]),
    ['Khoảng cách điểm giữ ngoài mặt phẳng của xà mái (xà gồ có chống xiên)', `${num(x.brace, 0)} mm`, s('brace')], ['γc chung', num(x.gc, 2), s('gc')], ['γc thép góc đơn (Bảng 1, điểm 8)', num(x.gcL, 2), s('gcL')], ['Mô men trong thanh giằng thép góc', x.noMb ? 'bỏ qua' : 'có xét', s('noMb')], ['Giới hạn võng dầm, xà mái', `L/${x.dBeam}`, s('dBeam')], ['Giới hạn chuyển vị ngang cột', `H/${x.dCol}`, s('dCol')], ['Hệ số tầm quan trọng γn', num(x.gn, 2), s('gn')]];
}
// dữ liệu hình chiếu trục đo của mô hình
export function project3d(model, az = -0.65, el = 0.42) {
  const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
  return p => [p[0] * ca - p[1] * sa, -(p[2] * ce + (p[0] * sa + p[1] * ca) * se), (p[0] * sa + p[1] * ca) * ce - p[2] * se];
}
export const COLORS = [[0.5, '#2f7d5b'], [0.8, '#8aa83a'], [1, '#d9992b'], [Infinity, '#c0392b']];
export const colorOf = k => k === undefined || k === null ? '#8c989f' : COLORS.find(([m]) => k <= m)[1];
