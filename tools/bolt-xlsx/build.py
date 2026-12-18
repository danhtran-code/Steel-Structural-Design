# Dựng bảng tính Excel kiểm tra liên kết bu lông theo TCVN 5575:2024.
# Chạy: uv run python build.py [tệp_ra.xlsx]
# Mọi kết quả trong bảng tính là công thức Excel; chương trình này chỉ dựng bố cục, công thức và dữ liệu ví dụ.
import sys
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as CL
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.comments import Comment

OUT = sys.argv[1] if len(sys.argv) > 1 else 'Bang tinh lien ket bu long TCVN 5575-2024.xlsx'
FONT = 'Arial'
F = lambda **k: Font(name=FONT, size=k.pop('size', 10), **k)
INP = PatternFill('solid', fgColor='FFF2CC')       # ô người dùng nhập
CALC = PatternFill('solid', fgColor='FFFFFF')
HEAD = PatternFill('solid', fgColor='1F3A4D')
SUB = PatternFill('solid', fgColor='DCE6EC')
OKF = PatternFill('solid', fgColor='D9EAD3')
BADF = PatternFill('solid', fgColor='F4CCCC')
thin = Side(style='thin', color='B7C3CA')
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
WRAP = Alignment(wrap_text=True, vertical='top')
CEN = Alignment(horizontal='center', vertical='center', wrap_text=True)
BLUE = '0000FF'

wb = Workbook()
S_HD, S_NL, S_CT, S_KT, S_TM, S_BT = 'Hướng dẫn', 'Nội lực', 'Cấu tạo', 'Kiểm tra', 'Thuyết minh', 'Bảng tra'
ws_hd = wb.active; ws_hd.title = S_HD
ws_nl, ws_ct, ws_kt, ws_tm, ws_bt = (wb.create_sheet(n) for n in (S_NL, S_CT, S_KT, S_TM, S_BT))
q = lambda s: f"'{s}'"


def put(ws, ref, v, font=None, fill=None, fmt=None, al=None, border=True):
    c = ws[ref]; c.value = v
    c.font = font or F(); c.alignment = al or Alignment(vertical='center', wrap_text=isinstance(v, str) and len(v) > 30)
    if fill: c.fill = fill
    if fmt: c.number_format = fmt
    if border: c.border = BOX
    return c


def title(ws, text, sub=None, width=8):
    ws['A1'] = text; ws['A1'].font = F(size=14, bold=True, color='1F3A4D')
    if sub: ws['A2'] = sub; ws['A2'].font = F(italic=True, color='5B6B75')
    ws.sheet_view.showGridLines = False


def header(ws, row, cols, labels, height=30):
    for c, t in zip(cols, labels):
        put(ws, f'{c}{row}', t, F(bold=True, color='FFFFFF'), HEAD, al=CEN)
    ws.row_dimensions[row].height = height


def dv_list(ws, rng, src, prompt=None):
    d = DataValidation(type='list', formula1=src, allow_blank=True, showDropDown=False)
    if prompt: d.promptTitle, d.prompt, d.showInputMessage = 'Chọn', prompt[:250], True
    d.error, d.errorTitle, d.showErrorMessage = 'Chọn một giá trị trong danh sách.', 'Giá trị không hợp lệ', True
    ws.add_data_validation(d); d.add(rng)


# =========================================================== BẢNG TRA
title(ws_bt, 'BẢNG TRA – TCVN 5575:2024', 'Trích các trị số dùng trong bảng tính, kèm số hiệu bảng và điều khoản. Không sửa các ô trên trang này.')
B = {}  # vị trí các bảng
# Bảng C.4 + Bảng 5
r = 4; put(ws_bt, f'A{r}', 'Bảng C.4 và Bảng 5 – Cường độ của bu lông (MPa)', F(bold=True), border=False)
header(ws_bt, r + 1, 'ABCDEFG', ['Cấp độ bền', 'fub', 'fyb', 'fvb theo Bảng C.4', 'ftb theo Bảng C.4', 'Hệ số fvb/fub (Bảng 5)', 'Hệ số ftb/fub (Bảng 5)'], 42)
C4 = [('5.6', 500, 300, 210, 225, 0.42, 0.45), ('5.8', 500, 400, 210, 210, 0.41, 0.41), ('8.8', 830, 660, 332, 448, 0.40, 0.54),
      ('10.9', 1040, 940, 416, 728, 0.40, 0.70), ('12.9', 1220, 1100, 427, 854, 0.35, 0.70)]
for i, row in enumerate(C4):
    for j, v in enumerate(row):
        put(ws_bt, f'{"ABCDEFG"[j]}{r + 2 + i}', v, al=CEN, fmt='0.00' if j >= 5 else None)
B['cls'] = (r + 2, r + 6)
put(ws_bt, f'A{r + 7}', 'Bảng tính lấy fvb = min(Bảng C.4; hệ số Bảng 5 × fub), ftb tương tự. Riêng cấp 5.8, Bảng C.4 ghi 210 MPa trong khi 0,41 × 500 = 205 MPa: bảng tính dùng 205 MPa.', F(italic=True, size=9), border=False)
# Bảng C.6
r = 13; put(ws_bt, f'A{r}', 'Bảng C.6 – Diện tích tiết diện bu lông', F(bold=True), border=False)
header(ws_bt, r + 1, 'ABCD', ['db (mm)', 'Bước ren p (mm)', 'Ab (mm²)', 'Abn (mm²)'])
C6 = [(16, 2.0, 201, 157), (18, 2.5, 254, 192), (20, 2.5, 314, 245), (22, 2.5, 380, 303), (24, 3.0, 452, 353), (27, 3.0, 572, 459),
      (30, 3.5, 706, 561), (36, 4.0, 1017, 816), (42, 4.5, 1385, 1120), (48, 5.0, 1809, 1472)]
for i, row in enumerate(C6):
    for j, v in enumerate(row): put(ws_bt, f'{"ABCD"[j]}{r + 2 + i}', v, al=CEN)
B['d'] = (r + 2, r + 11)
put(ws_bt, f'A{r + 12}', 'Đường kính 18, 22, 27 mm chỉ dùng cho cột đường dây tải điện và cột thiết bị phân phối điện ngoài trời (Chú thích 2 Bảng C.6).', F(italic=True, size=9), border=False)
# Bảng 45
r = 28; put(ws_bt, f'A{r}', 'Bảng 45 – Hệ số ma sát μ và hệ số γh (kiểm soát lực siết bằng mô men)', F(bold=True), border=False)
header(ws_bt, r + 1, 'ABCD', ['Phương pháp làm sạch bề mặt', 'μ', 'γh: động và δ = 3÷6; tĩnh và δ = 5÷6', 'γh: động và δ = 1; tĩnh và δ = 1÷4'], 42)
T45 = [('1. Phun cát thạch anh hoặc bột kim loại', 0.58, 1.35, 1.12), ('2. Bằng ngọn lửa hơi đốt', 0.42, 1.35, 1.12),
       ('3. Bằng bàn chải sắt', 0.35, 1.35, 1.17), ('4. Không gia công bề mặt', 0.25, 1.70, 1.30)]
for i, row in enumerate(T45):
    for j, v in enumerate(row): put(ws_bt, f'{"ABCD"[j]}{r + 2 + i}', v, al=CEN if j else WRAP)
B['surf'] = (r + 2, r + 5)
put(ws_bt, f'A{r + 6}', 'Chú thích 1 Bảng 45: kiểm soát lực siết bằng góc quay đai ốc thì γh nhân 0,9. Các trường hợp δ không nêu trong bảng (ví dụ tải động, δ = 2) được lấy theo cột bên trái, thiên về an toàn.', F(italic=True, size=9), border=False)
# Bảng 44, Bảng 5 ép mặt
r = 36; put(ws_bt, f'A{r}', 'Bảng 44 – Hệ số điều kiện làm việc γb; Bảng 5 – cường độ ép mặt', F(bold=True), border=False)
header(ws_bt, r + 1, 'ABC', ['Trường hợp', 'Giá trị', 'Ghi chú'])
T44 = [('Nhiều bu lông, chịu cắt và ép mặt, cấp chính xác A', 1.0, 'Bảng 44, điểm 1a'), ('Nhiều bu lông, chịu cắt và ép mặt, cấp chính xác B', 0.9, 'Bảng 44, điểm 1b'),
       ('Ép mặt khi a = 1,5d và s = 2d (fy ≤ 540 MPa)', 0.8, 'Bảng 44, điểm 2; a, s ở giữa trị này và trị của Bảng 43: nội suy tuyến tính'),
       ('fcb, bu lông cấp chính xác A', '1,60 fud', 'Bảng 5; fud = fu/γm'), ('fcb, bu lông cấp chính xác B', '1,35 fud', 'Bảng 5; fud = fu/γm')]
for i, row in enumerate(T44):
    for j, v in enumerate(row): put(ws_bt, f'{"ABC"[j]}{r + 2 + i}', v, al=WRAP if j != 1 else CEN)
put(ws_bt, f'A{r + 7}', 'Chú thích 1 Bảng 44: hệ số của điểm 1 và điểm 2 lấy đồng thời (nhân với nhau), γb ≤ 1. Bảng C.5 cho fcb theo γm = 1,025 (ví dụ fu = 380 MPa, cấp B: 500 MPa) dù ghi 1,05; bảng tính dùng công thức của Bảng 5 với γm người dùng nhập.', F(italic=True, size=9), border=False)
# Bảng 43
r = 46; put(ws_bt, f'A{r}', 'Bảng 43 – Khoảng cách bố trí bu lông (d là đường kính lỗ, t là chiều dày cấu kiện bên ngoài mỏng nhất)', F(bold=True), border=False)
header(ws_bt, r + 1, 'ABC', ['Khoảng cách', 'fy < 540 MPa', 'fy ≥ 540 MPa'])
T43 = [('Giữa tâm lỗ, tối thiểu', '2,5d', '3d'), ('Giữa tâm lỗ, tối đa ở hàng ngoài cùng không có thép góc viền mép', 'min(8d; 12t)', 'min(8d; 12t)'),
       ('Giữa tâm lỗ, tối đa ở hàng giữa (hoặc hàng ngoài có thép góc viền): chịu kéo / chịu nén', 'min(16d; 24t) / min(12d; 18t)', 'như cột bên'),
       ('Tâm lỗ đến mép, dọc phương lực, tối thiểu', '2d', '2,5d'), ('Tâm lỗ đến mép, vuông góc phương lực, tối thiểu: mép cắt / mép cán', '1,5d / 1,2d', '1,5d / 1,2d'),
       ('Tâm lỗ đến mép, tối đa', 'min(4d; 8t)', 'min(4d; 8t)'), ('Liên kết ma sát, mép vát bất kỳ, theo mọi phương', '1,3d', '1,3d'),
       ('Lỗ so le, tối thiểu dọc phương lực', 'u + 1,5d', 'u + 1,5d'),
       ('Đường kính lỗ d (Chú thích 1)', 'cấp A: d = db; cấp B: d = db + 1, 2 hoặc 3 mm', '')]
for i, row in enumerate(T43):
    for j, v in enumerate(row): put(ws_bt, f'{"ABC"[j]}{r + 2 + i}', v, al=WRAP)
# Bảng 1
r = 58; put(ws_bt, f'A{r}', 'Bảng 1 – Hệ số điều kiện làm việc γc (trích)', F(bold=True), border=False)
header(ws_bt, r + 1, 'AB', ['Trường hợp', 'γc'])
T1 = [('Trường hợp không nêu trong Bảng 1', 1.0), ('Cột nhà công nghiệp một tầng có cầu trục', 1.05), ('Tiết diện giảm yếu bởi lỗ bu lông (trừ liên kết ma sát), fy ≤ 440 MPa, tải tĩnh: tính bền', 1.10),
      ('Cột nhà nhiều tầng cao đến 150 m; cột nhà ở, nhà công cộng có tải thường xuyên ≥ 80 % tải tính toán', 0.95), ('Thanh căng, neo, dây chịu kéo, tính bền theo tiết diện không giảm yếu', 0.90),
      ('Thanh nén thép góc đơn liên kết một cánh', 0.75)]
for i, row in enumerate(T1):
    for j, v in enumerate(row): put(ws_bt, f'{"AB"[j]}{r + 2 + i}', v, al=WRAP if not j else CEN)
put(ws_bt, f'A{r + 8}', 'Các hệ số γc < 1 không lấy đồng thời (Chú thích 1 Bảng 1).', F(italic=True, size=9), border=False)
# danh sách chọn
r = 70; put(ws_bt, f'A{r}', 'Danh sách chọn (dùng cho ô nhập)', F(bold=True), border=False)
LISTS = {
    'type': ['Chịu cắt', 'Ma sát', 'Mặt bích, cắt qua bu lông', 'Mặt bích, cắt bằng ma sát'],
    'vsel': ['V2', 'V3', 'V2 và V3 (hợp lực)'], 'msel': ['M3', 'M2', 'Không xét', 'M3 và M2 đồng thời'], 'acc': ['A', 'B'],
    'fdir': ['Dọc trục thanh', 'Vuông góc trục thanh', 'Thay đổi theo tổ hợp'], 'yn': ['Có', 'Không'], 'sgn': ['Dương', 'Âm'],
    'edge': ['Mép cắt', 'Mép cán'], 'load': ['Tĩnh', 'Động'], 'tight': ['Mô men', 'Góc quay'],
    'k14': ['Không', 'Có bản đệm hoặc bản ghép một bên (+10 %)', 'Cánh thép góc nối qua miếng thép ngắn (+50 %)'],
    'nv': [1, 2], 'dlt': [0, 1, 2, 3, 4, 5, 6]}
LR = {}
for j, (k, vals) in enumerate(LISTS.items()):
    col = CL(1 + j); put(ws_bt, f'{col}{r + 1}', k, F(bold=True, size=9))
    for i, v in enumerate(vals): put(ws_bt, f'{col}{r + 2 + i}', v, F(size=9))
    LR[k] = f"={q(S_BT)}!${col}${r + 2}:${col}${r + 1 + len(vals)}"
LR['cls'] = f"={q(S_BT)}!$A${B['cls'][0]}:$A${B['cls'][1]}"
LR['d'] = f"={q(S_BT)}!$A${B['d'][0]}:$A${B['d'][1]}"
LR['surf'] = f"={q(S_BT)}!$A${B['surf'][0]}:$A${B['surf'][1]}"
# Bảng 6 (7.1.1.3)
r = 82; put(ws_bt, f'A{r}', 'Bảng 6 – Hệ số α1, α2 cho thép góc đơn chịu kéo nối một cánh bằng một hàng bu lông', F(bold=True), border=False)
header(ws_bt, r + 1, 'ABCDE', ['Số bu lông trong hàng', '1', '2', '3', '4'])
for i, (lab, vals) in enumerate([('α1', (1.70, 1.77, 1.45, 1.17)), ('α2', (0.05, 0.19, 0.36, 0.47))]):
    put(ws_bt, f'A{r + 2 + i}', lab, al=CEN)
    for j, v in enumerate(vals): put(ws_bt, f'{"BCDE"[j]}{r + 2 + i}', v, al=CEN, fmt='0.00')
B['t6'] = r + 2
put(ws_bt, f'A{r + 4}', 'β = 1 khi nhiều bu lông; một bu lông: β = 1 (a ≥ 2d), 0,85 (1,5d ≤ a < 2d), 0,65 (a < 1,5d), không nội suy. Áp dụng khi fy ≤ 380 MPa, trục hàng bu lông cách sống ≥ 0,5b và cách mép ≥ 1,2d. Bảng không có số liệu cho hơn 4 bu lông: bảng tính ghi "ngoài phạm vi".', F(italic=True, size=9), border=False)
for c, w in zip('ABCDEFG', (52, 16, 30, 30, 16, 16, 16)): ws_bt.column_dimensions[c].width = w
rng = lambda col, key: f"{q(S_BT)}!${col}${B[key][0]}:${col}${B[key][1]}"

# =========================================================== CẤU TẠO (thông số liên kết, mỗi cột một liên kết)
title(ws_ct, 'THÔNG SỐ CẤU TẠO LIÊN KẾT', 'Mỗi cột là một liên kết (LK1 … LK10). Nhập vào ô nền vàng; phần "Đại lượng tính toán" bên dưới tự tính, không sửa.')
NC = 10; C0 = 5; COLS = [CL(C0 + i) for i in range(NC)]; FIRST, LAST = COLS[0], COLS[-1]
header(ws_ct, 4, 'ABCD', ['Nhóm', 'Thông số', 'Ký hiệu', 'Đơn vị'])
for c in COLS: put(ws_ct, f'{c}4', '', F(bold=True, color='FFFFFF'), HEAD, al=CEN)
put(ws_ct, f'{CL(C0 + NC)}4', 'Hướng dẫn nhập, căn cứ', F(bold=True, color='FFFFFF'), HEAD, al=CEN)
# ví dụ: LK1 thanh giằng thép góc – bản mã; LK2 nối bụng dầm bằng bản ghép, ma sát; LK3 xà – cột mặt bích
EX = [
    dict(id='LK1', desc='Giằng L75x6 vào bản mã t = 8', type='Chịu cắt', vsel='V2 và V3 (hợp lực)', msel='Không xét', fdir='Dọc trục thanh', e=0, cls='5.6', db=16, acc='B', dlt=2, nv=1, nc=2, nr=1, px=60, py=0, a=40, ce=30, edge='Mép cán', m=None, g=None,
         sym=None, hf=None, msgn=None, ys=[], st=6, tout=6, fy=245, fu=400, gm=1.05, gc=1.0, k14='Không', surf=T45[3][0], load='Tĩnh', tight='Mô men', bp=144, tp=6, n2=1, lb=75),
    dict(id='LK2', desc='Nối bụng dầm I400 (bụng 8) bằng 2 bản ghép 8', type='Ma sát', vsel='V2', msel='M3', fdir='Thay đổi theo tổ hợp', e=50, cls='10.9', db=20, acc='B', dlt=2, nv=2, nc=2, nr=4, px=70, py=80, a=45, ce=40, edge='Mép cắt', m=None, g=None,
         sym=None, hf=None, msgn=None, ys=[], st=8, tout=8, fy=245, fu=400, gm=1.05, gc=1.0, k14='Không', surf=T45[2][0], load='Tĩnh', tight='Mô men', bp=330, tp=16, n2=4, lb=0),
    dict(id='LK3', desc='Xà I600 (cánh 14) – cột, mặt bích t = 20, cánh cột t = 14', type='Mặt bích, cắt qua bu lông', vsel='V2 và V3 (hợp lực)', msel='M3 và M2 đồng thời', fdir=None, e=0, cls='8.8', db=24, acc='B', dlt=2, nv=1, nc=None, nr=None, px=None, py=None, a=55, ce=45, edge='Mép cắt', m=2, g=110,
         sym='Có', hf=586, msgn='Dương', ys=[555, 465, 375], st=14, tout=14, fy=245, fu=400, gm=1.05, gc=1.0, k14='Không', surf=T45[3][0], load='Tĩnh', tight='Mô men', bp=0, tp=0, n2=None, lb=0)]
ROWS = {}  # khoá → số dòng
ROW_LIST = [
    ('Chung', 'id', 'Mã liên kết (dùng ở cột "Mã LK" của trang Nội lực)', '', '', None, 'Tên ngắn, không trùng nhau.'),
    ('Chung', 'desc', 'Mô tả vị trí, cấu kiện', '', '', None, 'Ghi để đối chiếu với bản vẽ.'),
    ('Chung', 'type', 'Kiểu liên kết', '', '', 'type', 'Chịu cắt: bu lông thường, lực truyền bằng cắt và ép mặt (14.2). Ma sát: bu lông cường độ cao có kiểm soát lực siết (14.3). Mặt bích: bu lông chịu kéo do N và M, lực cắt truyền qua bu lông (14.2.13) hoặc bằng ma sát (14.3.6), 15.9.6.'),
    ('Chung', 'vsel', 'Lực cắt của ETABS dùng cho liên kết', '', '', 'vsel', 'V2 cho liên kết trong mặt phẳng bụng (dầm, xà). Chịu cắt và Ma sát: lực cắt này vuông góc với trục thanh, trong mặt phẳng nhóm bu lông.'),
    ('Chung', 'msel', 'Mô men của ETABS dùng cho liên kết', '', '', 'msel', 'Mặt bích: mô men gây kéo bu lông (M3 khi uốn trong mặt phẳng bụng). Chịu cắt, Ma sát: mô men trong mặt phẳng nhóm bu lông. Thanh giằng khớp: Không xét.'),
    ('Chung', 'fdir', 'Phương lực chủ đạo (Chịu cắt, Ma sát)', '', '', 'fdir', 'Bảng 43, 44: a và s đo dọc phương lực. Thanh giằng: dọc trục thanh. Dầm gối khớp một cột bu lông đứng: vuông góc trục thanh. Phương lực đổi giữa các tổ hợp (nối dầm chịu cả N và V): "Thay đổi theo tổ hợp", khi đó s lấy min(px; py), mép a và c đều xét như mép dọc lực. Mặt bích: để trống.'),
    ('Chung', 'e', 'Độ lệch tâm của lực cắt so với trọng tâm nhóm bu lông', 'e', 'mm', None, 'Chịu cắt, Ma sát: khoảng cách từ điểm đặt lực cắt (thường là trục liên kết hoặc mép cấu kiện) đến trọng tâm nhóm; tạo thêm mô men V·e. Mặt bích: để 0.'),
    ('Bu lông', 'cls', 'Cấp độ bền', '', '', 'cls', 'Bảng C.2, C.4. Liên kết ma sát và mặt bích chịu kéo nên dùng 8.8, 10.9 (14.3.2, 15.9.11).'),
    ('Bu lông', 'db', 'Đường kính bu lông', 'db', 'mm', 'd', 'Bảng C.6.'),
    ('Bu lông', 'acc', 'Cấp chính xác', '', '', 'acc', '14.2.3: cấp A khi lỗ khoan đúng đường kính thiết kế trên cấu kiện đã tổ hợp; thông thường là cấp B.'),
    ('Bu lông', 'dlt', 'Chênh lệch đường kính lỗ và bu lông', 'δ', 'mm', 'dlt', 'Chú thích 1 Bảng 43: cấp A δ = 0; cấp B δ = 1, 2 hoặc 3 mm. Liên kết ma sát: δ dùng để chọn γh (Bảng 45).'),
    ('Bu lông', 'nv', 'Số mặt phẳng cắt (ma sát) của một bu lông', 'nv, nf', '', 'nv', '1 khi nối chồng hoặc bản mã đơn; 2 khi có hai bản ghép kẹp hai bên.'),
    ('Nhóm bu lông (Chịu cắt, Ma sát)', 'nc', 'Số cột bu lông dọc trục thanh (phương lực dọc N)', 'nc', '', None, 'Trục x là trục thanh. Mặt bích: để trống.'),
    ('Nhóm bu lông (Chịu cắt, Ma sát)', 'nr', 'Số hàng bu lông theo phương vuông góc', 'nr', '', None, 'Trục y vuông góc trục thanh, trong mặt phẳng nhóm.'),
    ('Nhóm bu lông (Chịu cắt, Ma sát)', 'px', 'Khoảng cách giữa các cột bu lông (theo x)', 'px', 'mm', None, 'Để 0 nếu chỉ có một cột.'),
    ('Nhóm bu lông (Chịu cắt, Ma sát)', 'py', 'Khoảng cách giữa các hàng bu lông (theo y)', 'py', 'mm', None, 'Để 0 nếu chỉ có một hàng.'),
    ('Mép', 'a', 'Khoảng cách từ tâm lỗ đến mép, dọc phương lực', 'a', 'mm', None, 'Lấy trị nhỏ nhất trong các cấu kiện được liên kết. Dùng cho Bảng 43 và γb (Bảng 44, điểm 2).'),
    ('Mép', 'ce', 'Khoảng cách từ tâm lỗ đến mép, vuông góc phương lực', 'c', 'mm', None, 'Lấy trị nhỏ nhất.'),
    ('Mép', 'edge', 'Loại mép', '', '', 'edge', 'Mép cắt (cắt nhiệt, cắt máy) hay mép cán của thép hình.'),
    ('Mặt bích', 'm', 'Số bu lông trên một hàng', 'm', '', None, 'Thường là 2 (hai bên bụng).'),
    ('Mặt bích', 'g', 'Khoảng cách giữa các bu lông trong một hàng', 'g', 'mm', None, ''),
    ('Mặt bích', 'sym', 'Bố trí đối xứng hai phía (mô men đổi chiều)', '', '', 'yn', 'Có: các hàng đã khai được lặp lại đối xứng qua giữa tiết diện, n = m·k·2, chịu được mô men hai chiều. Không: chỉ các hàng đã khai, mô men chỉ được gây kéo về phía đó (ô bên dưới).'),
    ('Mặt bích', 'hf', 'Khoảng cách giữa trọng tâm hai cánh', 'h − tf', 'mm', None, 'Bố trí đối xứng: kiểm tra hàng trong cùng không chồng lên hàng đối xứng của nó, 2·ymin − (h − tf) ≥ khoảng cách tối thiểu (Bảng 43).'),
    ('Mặt bích', 'msgn', 'Chiều mô men ETABS gây kéo các hàng đã khai (bố trí một phía)', '', '', 'sgn', 'Chỉ dùng khi không đối xứng. Dòng nội lực có mô men ngược chiều được ghi "ngoài phạm vi sơ đồ".'),
] + [('Mặt bích', f'y{i}', f'Khoảng cách từ hàng bu lông {i} đến trục quay', f'y{i}', 'mm', None,
      'Trục quay lấy tại trọng tâm cánh chịu nén. Nhập các hàng phía chịu kéo theo thứ tự bất kỳ, để trống hàng không có. Bảng tính dùng |M|: nếu mô men đổi dấu mà bố trí hai phía khác nhau thì khai hai liên kết riêng, mỗi liên kết cho một chiều mô men và gán đúng dòng nội lực.' if i == 1 else '') for i in range(1, 9)] + [
    ('Bản thép', 'st', 'Tổng chiều dày nhỏ nhất của các cấu kiện cùng trượt về một phía', 'Σt', 'mm', None, '(187): ví dụ bụng 8 kẹp giữa hai bản ghép 8 → Σt = min(8; 8 + 8) = 8. Mặt bích: min(mặt bích, cánh cột).'),
    ('Bản thép', 'tout', 'Chiều dày cấu kiện bên ngoài mỏng nhất', 't', 'mm', None, 'Dùng cho các giới hạn tối đa của Bảng 43.'),
    ('Bản thép', 'fy', 'Giới hạn chảy của thép cấu kiện được liên kết', 'fy', 'MPa', None, 'Lấy theo mác thép, chiều dày (Phụ lục B). SS400 dày ≤ 16: 245; CCT34: 220.'),
    ('Bản thép', 'fu', 'Giới hạn bền của thép cấu kiện được liên kết', 'fu', 'MPa', None, 'SS400: 400. Lấy trị nhỏ nhất trong các cấu kiện.'),
    ('Bản thép', 'gm', 'Hệ số độ tin cậy về vật liệu', 'γm', '', None, 'Bảng 3: thép theo TCVN 1,05; thép theo tiêu chuẩn nước ngoài 1,10.'),
    ('Hệ số', 'gc', 'Hệ số điều kiện làm việc', 'γc', '', None, 'Bảng 1 (xem trang Bảng tra). Thông thường 1,0.'),
    ('Hệ số', 'k14', 'Tăng số bu lông theo 14.2.14', '', '', 'k14', 'Liên kết qua bản đệm hoặc dùng bản ghép một bên: +10 %. Cánh nhô ra của thép góc, chữ C nối qua miếng thép ngắn: +50 %. Bảng tính chia khả năng chịu lực cho 1,1 hoặc 1,5.'),
    ('Ma sát', 'surf', 'Phương pháp làm sạch bề mặt', 'μ', '', 'surf', 'Bảng 45. Ghi rõ trên bản vẽ (14.3.8).'),
    ('Ma sát', 'load', 'Tính chất tải trọng', '', '', 'load', 'Chọn γh theo Bảng 45.'),
    ('Ma sát', 'tight', 'Phương pháp kiểm soát lực siết', '', '', 'tight', 'Góc quay đai ốc: γh × 0,9 (Chú thích 1 Bảng 45).'),
    ('Tiết diện thực', 'bp', 'Chiều rộng bản thép kiểm tra tiết diện thực', 'bp', 'mm', None, 'Chịu cắt, Ma sát: bản ghép, bản mã chịu lực dọc N. Để 0 để bỏ qua kiểm tra này.'),
    ('Tiết diện thực', 'tp', 'Tổng chiều dày các bản thép đó', 'tp', 'mm', None, 'Ví dụ hai bản ghép 8 → 16.'),
    ('Tiết diện thực', 'n2', 'Số lỗ trên một tiết diện ngang', 'n2', '', None, '7.1.1.2, lỗ xếp thẳng hàng. Để trống thì lấy bằng nr.'),
    ('Tiết diện thực', 'lb', 'Thép góc đơn nối một cánh: bề rộng cánh được liên kết', 'b', 'mm', None, '7.1.1.3, Bảng 6: thép góc đơn chịu kéo nối một cánh bằng một hàng bu lông, fy ≤ 380 MPa: kiểm tra thêm (5). c ở trên là khoảng cách từ trục hàng bu lông đến mép cánh; cần 1,2d ≤ c ≤ 0,5b. Để 0 nếu không phải thép góc.'),
]
r = 5; grp = None
for g, k, lab, sym, unit, lst, note in ROW_LIST:
    ROWS[k] = r
    if g != grp: put(ws_ct, f'A{r}', g, F(bold=True), SUB); grp = g
    else: put(ws_ct, f'A{r}', '', fill=SUB)
    put(ws_ct, f'B{r}', lab, al=WRAP); put(ws_ct, f'C{r}', sym, al=CEN); put(ws_ct, f'D{r}', unit, al=CEN)
    for i, c in enumerate(COLS):
        v = None
        if i < len(EX):
            e = EX[i]
            v = e['ys'][int(k[1]) - 1] if k[0] == 'y' and k[1:].isdigit() and int(k[1]) <= len(e['ys']) else (None if k[0] == 'y' and k[1:].isdigit() else e.get(k))
        cell = put(ws_ct, f'{c}{r}', v, F(color=BLUE), INP, al=CEN)
    put(ws_ct, f'{CL(C0 + NC)}{r}', note, F(size=9), al=WRAP)
    if lst: dv_list(ws_ct, f'{FIRST}{r}:{LAST}{r}', LR[lst])
    r += 1
ROWS['_end_in'] = r - 1
# --- đại lượng tính toán
r += 1; put(ws_ct, f'A{r}', 'ĐẠI LƯỢNG TÍNH TOÁN (tự động)', F(bold=True, color='FFFFFF'), HEAD); [put(ws_ct, f'{CL(j)}{r}', '', fill=HEAD) for j in range(2, C0 + NC + 1)]
r += 1
Y = lambda c: f'{c}{ROWS["y1"]}:{c}{ROWS["y8"]}'
DER = [
    ('ok', 'Liên kết có dùng', '', '', '=IF({id}="",0,1)', '0', 'Cột không có mã liên kết thì bỏ qua.'),
    ('fl', 'Là liên kết mặt bích (1 = có)', '', '', '=IF(LEFT({type},8)="Mặt bích",1,0)', '0', ''),
    ('fr', 'Truyền lực cắt bằng ma sát (1 = có)', '', '', '=IF(OR({type}="Ma sát",{type}="Mặt bích, cắt bằng ma sát"),1,0)', '0', ''),
    ('d0', 'Đường kính lỗ', 'd', 'mm', '={db}+{dlt}', '0.0', 'Chú thích 1 Bảng 43.'),
    ('Ab', 'Diện tích tiết diện nguyên của bu lông', 'Ab', 'mm²', f'=INDEX({rng("C", "d")},MATCH({{db}},{rng("A", "d")},0))', '0', 'Bảng C.6.'),
    ('Abn', 'Diện tích tiết diện phần ren', 'Abn', 'mm²', f'=INDEX({rng("D", "d")},MATCH({{db}},{rng("A", "d")},0))', '0', 'Bảng C.6.'),
    ('ci', 'Vị trí cấp độ bền trong Bảng C.4', '', '', f'=MATCH({{cls}},{rng("A", "cls")},0)', '0', ''),
    ('fub', 'Cường độ tiêu chuẩn của thép bu lông', 'fub', 'MPa', f'=INDEX({rng("B", "cls")},{{ci}})', '0', 'Bảng C.4.'),
    ('fvb', 'Cường độ chịu cắt tính toán của bu lông', 'fvb', 'MPa', f'=MIN(INDEX({rng("D", "cls")},{{ci}}),INDEX({rng("F", "cls")},{{ci}})*{{fub}})', '0.0', '6.4, Bảng 5, Bảng C.4.'),
    ('ftb', 'Cường độ chịu kéo tính toán của bu lông', 'ftb', 'MPa', f'=MIN(INDEX({rng("E", "cls")},{{ci}}),INDEX({rng("G", "cls")},{{ci}})*{{fub}})', '0.0', '6.4, Bảng 5, Bảng C.4.'),
    ('fyd', 'Cường độ tính toán theo giới hạn chảy của bản thép', 'fyd', 'MPa', '={fy}/{gm}', '0.0', 'Bảng 2.'),
    ('fud', 'Cường độ tính toán theo giới hạn bền của bản thép', 'fud', 'MPa', '={fu}/{gm}', '0.0', 'Bảng 2.'),
    ('fcb', 'Cường độ chịu ép mặt tính toán', 'fcb', 'MPa', '=IF({acc}="A",1.6,1.35)*{fud}', '0.0', 'Bảng 5 (fy ≤ 540 MPa).'),
    ('nyr', 'Số hàng bu lông của mặt bích', '', '', f'=COUNT({Y("{c}")})', '0', ''),
    ('ns', 'Số phía bố trí bu lông của mặt bích', '', '', '=IF(AND({fl}=1,{sym}="Có"),2,1)', '0', 'Đối xứng: 2.'),
    ('n', 'Tổng số bu lông của liên kết', 'n', '', '=IF({fl}=1,{m}*{nyr}*{ns},{nc}*{nr})', '0', 'Mặt bích: m·k·(1 hoặc 2).'),
    ('xg', 'Mặt bích: khoảng cách từ bu lông ngoài cùng của hàng đến trục giữa (uốn M2)', 'xmax', 'mm', '=IF({fl}=1,({m}-1)*{g}/2,0)', '0.0', 'Chỉ dùng khi chọn "M3 và M2 đồng thời".'),
    ('x2', 'Mặt bích: tổng bình phương khoảng cách ngang của mọi bu lông', 'Σxi²', 'mm²', '=IF({fl}=1,{nyr}*{ns}*{g}^2*{m}*({m}^2-1)/12,0)', '0', 'k·(1 hoặc 2)·g²·m(m² − 1)/12.'),
    ('xm', 'Khoảng cách lớn nhất từ trọng tâm nhóm đến bu lông, theo x', 'xmax', 'mm', '=IF({fl}=1,0,{px}*({nc}-1)/2)', '0.0', ''),
    ('ym', 'Khoảng cách lớn nhất từ trọng tâm nhóm đến bu lông, theo y', 'ymax', 'mm', '=IF({fl}=1,0,{py}*({nr}-1)/2)', '0.0', ''),
    ('r2', 'Tổng bình phương khoảng cách từ các bu lông đến trọng tâm nhóm', 'Σr²', 'mm²', '=IF({fl}=1,0,{nr}*{px}^2*{nc}*({nc}^2-1)/12+{nc}*{py}^2*{nr}*({nr}^2-1)/12)', '0', 'Σ(xi² + yi²) với lưới nc × nr đều.'),
    ('y2', 'Tổng bình phương khoảng cách các hàng đến trục quay', 'Σyi²', 'mm²', f'=SUMSQ({Y("{c}")})', '0', 'Chỉ dùng cho mặt bích.'),
    ('y1m', 'Khoảng cách hàng xa nhất đến trục quay', 'y1', 'mm', f'=MAX({Y("{c}")})', '0', ''),
    ('ds', 'Khoảng cách nhỏ nhất giữa hai hàng mặt bích liền nhau', 'smin', 'mm',
     '=IF({nyr}<2,0,MIN(' + ','.join(f'IFERROR(SMALL({Y("{c}")},{i + 1})-SMALL({Y("{c}")},{i}),1000000000)' for i in range(1, 8)) + '))', '0', ''),
    ('dx', 'Khoảng cách lớn nhất giữa hai hàng mặt bích liền nhau', 'smax', 'mm',
     '=IF({nyr}<2,0,MAX(' + ','.join(f'IFERROR(SMALL({Y("{c}")},{i + 1})-SMALL({Y("{c}")},{i}),0)' for i in range(1, 8)) + '))', '0', ''),
    ('s', 'Khoảng cách giữa tâm lỗ dọc phương lực', 's', 'mm', '=IF({fl}=1,IF({nyr}<2,1000000000,{ds}),IF({fdir}="Vuông góc trục thanh",IF({nr}>1,{py},1000000000),IF({fdir}="Thay đổi theo tổ hợp",MIN(IF({nc}>1,{px},1000000000),IF({nr}>1,{py},1000000000)),IF({nc}>1,{px},1000000000))))', '0', 'Theo phương lực chủ đạo: px (dọc trục), py (vuông góc), min(px; py) khi phương lực thay đổi. Mặt bích: khoảng cách nhỏ nhất giữa hai hàng. 1000000000 nghĩa là chỉ có một bu lông theo phương đó.'),
    ('aF', 'Khoảng cách đến mép dọc phương lực dùng cho γb2', 'a', 'mm', '=IF(AND({fl}=0,{fdir}="Thay đổi theo tổ hợp"),MIN({a},{ce}),{a})', '0', 'Phương lực thay đổi: min(a; c).'),
    ('gb1', 'γb khi chịu cắt và ép mặt (Bảng 44, điểm 1)', 'γb1', '', '=IF({n}>1,IF({acc}="A",1,0.9),1)', '0.00', 'Liên kết một bu lông: không giảm theo điểm 1.'),
    ('gb2', 'γb bổ sung khi tính ép mặt (Bảng 44, điểm 2)', 'γb2', '', '=IF({fy}<=540,MIN(1,MAX(0.8,0.8+0.4*({aF}/{d0}-1.5)),IF({s}>=100000000,1,MAX(0.8,0.8+0.4*({s}/{d0}-2)))),1)', '0.000', '0,8 khi a = 1,5d và s = 2d; 1,0 khi a ≥ 2d và s ≥ 2,5d; nội suy tuyến tính ở giữa (Chú thích 2 Bảng 44).'),
    ('Nvb', 'Khả năng chịu cắt của một bu lông', 'Nvb', 'kN', '={fvb}*{Ab}*{nv}*{gb1}*{gc}/1000', '0.00', '(186).'),
    ('Ncb', 'Khả năng chịu ép mặt của một bu lông', 'Ncb', 'kN', '={fcb}*{db}*{st}*MIN(1,{gb1}*{gb2})*{gc}/1000', '0.00', '(187); γb = γb1·γb2 ≤ 1.'),
    ('Lj', 'Khoảng cách giữa hai bu lông ngoài cùng (lớn nhất theo mọi phương)', 'L', 'mm', '=IF({fl}=1,0,SQRT((({nc}-1)*{px})^2+(({nr}-1)*{py})^2))', '0', '14.2.10: đường chéo lưới, hình chiếu lớn nhất theo mọi phương lực.'),
    ('beta', 'Hệ số giảm cho mối nối dài', 'β', '', '=IF(AND({type}="Chịu cắt",{Lj}>16*{db}),MAX(0.75,1-0.005*({Lj}/{db}-16)),1)', '0.000', '14.2.10: L > 16d thì β = 1 − 0,005(L/d − 16) ≥ 0,75 (d lấy bằng db, thiên về an toàn).'),
    ('kinc', 'Hệ số tăng số bu lông', 'k', '', f'=CHOOSE(MATCH({{k14}},{LR["k14"][1:]},0),1,1.1,1.5)', '0.00', '14.2.14.'),
    ('Nbm', 'Khả năng chịu lực cắt tính toán của một bu lông', 'Nb,min', 'kN', '=MIN({Nvb},{Ncb})*{beta}/{kinc}', '0.00', '14.2.10 đến 14.2.12: min(Nvb; Ncb), nhân β, chia k.'),
    ('Ntb', 'Khả năng chịu kéo của một bu lông', 'Ntb', 'kN', '={ftb}*{Abn}*{gc}/1000', '0.00', '(188).'),
    ('si', 'Vị trí phương pháp làm sạch trong Bảng 45', '', '', f'=MATCH({{surf}},{rng("A", "surf")},0)', '0', ''),
    ('mu', 'Hệ số ma sát', 'μ', '', f'=INDEX({rng("B", "surf")},{{si}})', '0.00', 'Bảng 45.'),
    ('gh', 'Hệ số độ tin cậy của liên kết ma sát', 'γh', '', f'=INDEX({q(S_BT)}!$C${B["surf"][0]}:$D${B["surf"][1]},{{si}},IF(OR(AND({{load}}="Động",{{dlt}}<=1),AND({{load}}="Tĩnh",{{dlt}}<=4)),2,1))*IF({{tight}}="Góc quay",0.9,1)', '0.000', 'Bảng 45 và Chú thích 1.'),
    ('Vbh', 'Lực trượt tính toán của một mặt ma sát', 'Vbh', 'kN', '={ftb}*{Abn}*{mu}/{gh}/1000', '0.00', '(191), fbh = ftb theo 6.4.'),
    ('gbf', 'Hệ số điều kiện làm việc của liên kết ma sát', 'γb', '', '=IF({n}<5,0.8,IF({n}<10,0.9,1))', '0.00', '14.3.4: 0,8 khi n < 5; 0,9 khi 5 ≤ n < 10; 1,0 khi n ≥ 10.'),
    ('Qbh', 'Khả năng chịu trượt của một bu lông', 'Qbh', 'kN', '={Vbh}*{nv}*{gbf}*{gc}/{kinc}', '0.00', '(192) viết cho một bu lông: Vbh·nf·γb·γc, chia k (14.2.14).'),
    ('Pb', 'Lực siết của một bu lông', 'Pb', 'kN', '={ftb}*{Abn}/1000', '0.00', '14.3.6: Pb = fbh·Abn.'),
    ('An', 'Diện tích tiết diện thực của bản thép', 'An', 'mm²', '=IF({bp}>0,{tp}*({bp}-IF({n2}="",{nr},{n2})*{d0}),0)', '0', '7.1.1.2.'),
    ('fdn', 'Cường độ dùng để tính tiết diện thực', 'f', 'MPa', '=IF({fy}>440,{fud}/1.3,{fyd})', '0.0', '7.1.1.1: fy ≤ 440 MPa dùng fyd; fy > 440 MPa dùng fud/γu, γu = 1,3.'),
    ('g5', 'Áp dụng công thức (5) cho thép góc đơn (1 = có)', '', '', '=IF(AND({fl}=0,{lb}>0,{nr}=1,{fy}<=380,{bp}>0),1,0)', '0', '7.1.1.3.'),
    ('An1', 'Diện tích phần cánh giữa mép lỗ và mép thép góc', 'An1', 'mm²', '=IF({g5}=1,{tp}*({ce}-{d0}/2),0)', '0', '7.1.1.3: t(c − d/2).'),
    ('al1', 'Hệ số α1', 'α1', '', f'=IF({{g5}}=1,INDEX({q(S_BT)}!$B${B["t6"]}:$E${B["t6"]},MIN({{nc}},4)),0)', '0.00', 'Bảng 6.'),
    ('al2', 'Hệ số α2', 'α2', '', f'=IF({{g5}}=1,INDEX({q(S_BT)}!$B${B["t6"] + 1}:$E${B["t6"] + 1},MIN({{nc}},4)),0)', '0.00', 'Bảng 6.'),
    ('be6', 'Hệ số β', 'β', '', '=IF({g5}=1,IF({nc}=1,IF({a}>=2*{d0},1,IF({a}>=1.5*{d0},0.85,0.65)),1),0)', '0.00', 'Bảng 6: một bu lông theo a, không nội suy; nhiều bu lông 1.'),
    ('gc1', 'Hệ số điều kiện làm việc γc1', 'γc1', '', '=IF(AND({g5}=1,{An}>0),({al1}*{An1}/{An}+{al2})*{be6},0)', '0.000', '7.1.1.3: (α1·An1/An + α2)·β.'),
    ('o5', 'Ngoài phạm vi công thức (5)', '', '', '=IF({g5}=1,IF({nc}>4,"Thép góc nối một cánh bằng hơn 4 bu lông một hàng: Bảng 6 không có số liệu, kiểm tra riêng hoặc dùng hai hàng.",IF(OR({ce}>0.5*{lb},{ce}<1.2*{d0}),"Thép góc nối một cánh: cần 1,2d ≤ c ≤ 0,5b, ngoài phạm vi công thức (5) của 7.1.1.3.","")),"")', None, ''),
    ('err', 'Lỗi số liệu', '', '', '=IF(AND({fl}=0,{msel}="M3 và M2 đồng thời"),"M3 và M2 đồng thời chỉ dùng cho mặt bích.",IF(AND({bp}>0,{An}<=0),"An ≤ 0: kiểm tra bề rộng bản, chiều dày, số lỗ và đường kính lỗ.",IF(AND({fl}=1,{nyr}=0),"Chưa nhập khoảng cách hàng bu lông mặt bích.","")))', None, 'Có lỗi thì mọi dòng nội lực của liên kết ghi "CHƯA KẾT LUẬN".'),
    ('Aef', 'Diện tích dùng để kiểm tra bền', 'A', 'mm²', '=IF({An}<=0,0,IF({fr}=1,IF({load}="Động",{An},IF({An}>=0.85*{tp}*{bp},{tp}*{bp},1.18*{An})),{An}))', '0', 'Chịu cắt: An (7.1.1.2). Ma sát, tải tĩnh: A khi An ≥ 0,85A, ngược lại 1,18An; tải động: An (14.3.11).'),
    # cấu tạo
    ('kmn', 'Khoảng cách tối thiểu giữa tâm lỗ', '', 'mm', '=IF({fy}<540,2.5,3)*{d0}', '0.0', 'Bảng 43, mục 1a.'),
    ('kmx', 'Khoảng cách tối đa giữa tâm lỗ, hàng ngoài cùng', '', 'mm', '=MIN(8*{d0},12*{tout})', '0.0', 'Bảng 43, mục 1b.'),
    ('kmf', 'Khoảng cách tối thiểu giữa tâm lỗ dọc phương lực', '', 'mm', '=IF(AND({fy}<540,{fr}=0),2*{d0},{kmn})', '0.0', 'Chú thích 4 Bảng 43: fy < 540 MPa, liên kết ép mặt (đã kể γb2 của Bảng 44) được giảm đến 2d.'),
    ('chk0', 'Cấp độ bền 8.8 trở lên cho liên kết ma sát, mặt bích', '', '', '=IF({ok}=0,"",IF(OR({fr}=1,{fl}=1),IF(LEFT({cls},2)="5.","Không đạt","Đạt"),"—"))', None, '5.2.2.2, 14.3.2.'),
    ('chkA', 'Cấp chính xác và δ: cấp A δ = 0; cấp B δ = 1, 2, 3 mm', '', '', '=IF({ok}=0,"",IF(IF({acc}="A",{dlt}=0,AND({dlt}>=1,{dlt}<=3)),"Đạt","Không đạt"))', None, 'Chú thích 1 Bảng 43.'),
    ('chk1', 'Khoảng cách giữa tâm lỗ ≥ tối thiểu (dọc phương lực: kmf)', '', '', '=IF({ok}=0,"",IF(IF({fl}=1,AND(OR({nyr}<2,{ds}>={kmf}),OR({m}<2,{g}>={kmn})),AND(OR({nc}<2,{px}>=IF({fdir}="Vuông góc trục thanh",{kmn},{kmf})),OR({nr}<2,{py}>=IF({fdir}="Dọc trục thanh",{kmn},{kmf})))),"Đạt","Không đạt"))', None, 'Bảng 43, mục 1a và Chú thích 4.'),
    ('chk2', 'Khoảng cách giữa tâm lỗ ≤ tối đa (hàng ngoài cùng)', '', '', '=IF({ok}=0,"",IF(IF({fl}=1,AND({dx}<={kmx},OR({m}<2,{g}<={kmx})),AND(OR({nc}<2,{px}<={kmx}),OR({nr}<2,{py}<={kmx}))),"Đạt","Không đạt"))', None, 'Mặt bích: khoảng cách hai hàng liền nhau lớn nhất.'),
    ('chk3', 'Khoảng cách đến mép dọc phương lực: ép mặt ≥ 1,5d (fy < 540, Chú thích 4) / 2,5d; ma sát ≥ 1,3d', '', '', '=IF({ok}=0,"",IF({a}>=IF({fr}=1,1.3,IF({fy}<540,1.5,2.5))*{d0},"Đạt","Không đạt"))', None, 'Bảng 43, mục 2a, 2d và Chú thích 4.'),
    ('chk4', 'Khoảng cách đến mép vuông góc phương lực: ≥ 1,5d (mép cắt) / 1,2d (mép cán); ma sát ≥ 1,3d; phương lực thay đổi: c cũng xét như mép dọc lực', '', '', '=IF({ok}=0,"",IF(AND({ce}>=IF({fr}=1,1.3,IF({edge}="Mép cắt",1.5,1.2))*{d0},OR({fr}=1,{fl}=1,{fdir}<>"Thay đổi theo tổ hợp",{ce}>=IF({fy}<540,1.5,2.5)*{d0})),"Đạt","Không đạt"))', None, 'Bảng 43, mục 2b, 2d.'),
    ('chk5', 'Khoảng cách đến mép ≤ min(4d; 8t)', '', '', '=IF({ok}=0,"",IF(MAX({a},{ce})<=MIN(4*{d0},8*{tout}),"Đạt","Không đạt"))', None, 'Bảng 43, mục 2c.'),
    ('chk6', 'Liên kết ma sát: Σt ≤ 4db', '', '', '=IF({ok}=0,"",IF({fr}=0,"—",IF({st}<=4*{db},"Đạt","Không đạt")))', None, '14.3.7.'),
    ('chk7', 'Mặt bích đối xứng: hàng trong cùng cách hàng đối xứng 2·ymin − (h − tf) ≥ kmf', '', '', '=IF({ok}=0,"",IF(AND({fl}=1,{sym}="Có",{hf}>0,{nyr}>0),IF(2*MIN({Yc})-{hf}>={kmf},"Đạt","Không đạt"),"—"))', None, 'Bảng 43, bố trí đối xứng.'),
    ('cau', 'Kết luận cấu tạo', '', '', '=IF({ok}=0,"",IF(COUNTIF({chk0}:{chk7},"Không đạt")=0,"Đạt","Không đạt"))', None, ''),
]
for k, lab, sym, unit, f, fmt, note in DER:
    ROWS[k] = r
    put(ws_ct, f'A{r}', '', fill=SUB); put(ws_ct, f'B{r}', lab, al=WRAP); put(ws_ct, f'C{r}', sym, al=CEN); put(ws_ct, f'D{r}', unit, al=CEN)
    put(ws_ct, f'{CL(C0 + NC)}{r}', note, F(size=9), al=WRAP)
    r += 1
for k, lab, sym, unit, f, fmt, note in DER:
    for c in COLS:
        # {key} → ô cùng cột; {c} → chữ cột
        expr = f.replace('{Yc}', Y(c)).replace('{c}', c)
        for kk in sorted(ROWS, key=len, reverse=True):
            expr = expr.replace('{' + kk + '}', f'{c}{ROWS[kk]}')
        if k in ('ok',): body = expr
        else: body = '=IF(' + c + str(ROWS['ok']) + '=0,"",' + expr[1:] + ')' if not expr.startswith('=IF({ok}') and 'IF(' + c + str(ROWS['ok']) + '=0' not in expr else expr
        put(ws_ct, f'{c}{ROWS[k]}', body, fmt=fmt, al=CEN)
ROWS['_end'] = r - 1
ws_ct.column_dimensions['A'].width = 16; ws_ct.column_dimensions['B'].width = 50; ws_ct.column_dimensions['C'].width = 8; ws_ct.column_dimensions['D'].width = 7
for c in COLS: ws_ct.column_dimensions[c].width = 15
ws_ct.column_dimensions[CL(C0 + NC)].width = 70
ws_ct.freeze_panes = f'{FIRST}5'
for i, c in enumerate(COLS):
    if i >= len(EX): ws_ct[f'{c}4'].value = f'(LK{i + 1})'
    else: ws_ct[f'{c}4'].value = f'Liên kết {i + 1}'
cau_rng = f'{FIRST}{ROWS["chk1"]}:{LAST}{ROWS["cau"]}'
ws_ct.conditional_formatting.add(cau_rng, CellIsRule(operator='equal', formula=['"Không đạt"'], fill=BADF, font=F(bold=True, color='9C0006')))
ws_ct.conditional_formatting.add(cau_rng, CellIsRule(operator='equal', formula=['"Đạt"'], fill=OKF))
CT = lambda key: f"{q(S_CT)}!${FIRST}${ROWS[key]}:${LAST}${ROWS[key]}"   # một dòng của trang Cấu tạo

# =========================================================== NỘI LỰC
title(ws_nl, 'NỘI LỰC TẠI VỊ TRÍ LIÊN KẾT', 'Dán nội lực xuất từ ETABS (bảng Element Forces – Beams/Columns/Braces, tại đầu thanh có liên kết). Đơn vị kN, kN·m. Quy ước dấu của ETABS: P > 0 là kéo.')
NR = 200; R0 = 7
header(ws_nl, 6, 'ABCDEFGHIJ', ['STT', 'Vị trí (tên thanh, đầu I/J)', 'Tổ hợp', 'Mã LK', 'P (kN)', 'V2 (kN)', 'V3 (kN)', 'T (kN·m)', 'M2 (kN·m)', 'M3 (kN·m)'], 36)
EXF = [('B12 (đầu J)', 'COMB1', 'LK1', 45.2, 0.3, 0, 0, 0, 0.1), ('B12 (đầu J)', 'COMB3', 'LK1', -38.6, 0.2, 0, 0, 0, 0.1),
       ('D5 nối giữa nhịp', 'COMB1', 'LK2', 12.0, 118.0, 1.2, 0, 0.4, 32.5), ('D5 nối giữa nhịp', 'COMB6', 'LK2', -8.5, 96.4, 3.1, 0, 0.9, 41.8),
       ('X1 (đầu I, nút cột trục A)', 'COMB1', 'LK3', -22.4, 96.5, 0.8, 0.1, 0.6, -182.3), ('X1 (đầu I, nút cột trục A)', 'COMB10', 'LK3', 15.6, -41.2, 1.5, 0.2, 1.1, 118.4),
       ('X1 (đầu I, nút cột trục A)', 'COMB12', 'LK3', 18.9, 52.0, 2.4, 0.2, 1.4, -151.0)]
for i in range(NR):
    rr = R0 + i
    put(ws_nl, f'A{rr}', f'=IF(D{rr}="","",ROW()-{R0 - 1})', al=CEN)
    for j, c in enumerate('BCDEFGHIJ'):
        v = EXF[i][j] if i < len(EXF) else None
        put(ws_nl, f'{c}{rr}', v, F(color=BLUE), INP, fmt='0.00' if j >= 3 else None, al=CEN if j >= 2 else None)
dv_list(ws_nl, f'D{R0}:D{R0 + NR - 1}', f"={q(S_CT)}!${FIRST}${ROWS['id']}:${LAST}${ROWS['id']}", 'Mã liên kết đã khai ở trang Cấu tạo.')
for c, w in zip('ABCDEFGHIJ', (6, 30, 12, 9, 11, 11, 11, 11, 11, 11)): ws_nl.column_dimensions[c].width = w
ws_nl.freeze_panes = 'B7'
ws_nl['A4'] = 'Mỗi dòng là một cặp (vị trí, tổ hợp, bước Max/Min). Dán mọi tổ hợp "Chịu lực" tại mặt cắt đầu thanh: Station = 0 hoặc L, hoặc mặt vùng cứng (Offset I, L − Offset J) nếu thanh có End Length Offsets. Mô men xoắn T > max(1 kN·m; 10 % M) làm dòng đó "chưa kết luận".'
ws_nl['A4'].font = F(size=9, italic=True)

# =========================================================== KIỂM TRA
title(ws_kt, 'KIỂM TRA LIÊN KẾT BU LÔNG – TỪNG DÒNG NỘI LỰC', 'Trang này tính hoàn toàn bằng công thức, không nhập. K ≤ 1 là đạt. Lực một bu lông tính bằng kN.')
KC = ['STT', 'Vị trí', 'Tổ hợp', 'Mã LK', 'Cột LK', 'Kiểu liên kết', 'N (kN, kéo +)', 'V (kN)', 'M (kN·m)', '|M2| (kN·m)', 'n', 'Mt = M + V·e (kN·m)',
      'Fx 1 bu lông (kN)', 'Fy 1 bu lông (kN)', 'Nv: lực cắt 1 bu lông (kN)', 'Nt: lực kéo 1 bu lông (kN)', 'Khả năng chịu cắt (kN)', 'Ntb (kN)',
      'K cắt / trượt', 'K kéo', 'K (190)', 'K tiết diện thực', 'K thép góc (5)', 'K max', 'Cường độ', 'Cấu tạo', 'Ghi chú: ngoài phạm vi sơ đồ', 'Lưu ý', 'Kết luận', 'K (số)']
KL = [CL(i + 1) for i in range(len(KC))]
header(ws_kt, 6, KL, KC, 48)
KX = dict(zip(['stt', 'pos', 'combo', 'lk', 'k', 'type', 'N', 'V', 'M', 'M2', 'n', 'Mt', 'Fx', 'Fy', 'Nv', 'Nt', 'cap', 'Ntb', 'Kv', 'Kt', 'K190', 'Kn', 'K5', 'Kmax', 'res', 'cau', 'note', 'warn', 'kl', 'Kz'], KL))
for i in range(NR):
    rr = R0 + i; src = R0 + i
    P = lambda key: f'INDEX({CT(key)},${KX["k"]}{rr})'
    blank = f'${KX["lk"]}{rr}=""'
    NLc = lambda c: f'{q(S_NL)}!{c}{src}'
    mi = f'MATCH({P("msel")},{LR["msel"][1:]},0)'
    Ms = f'CHOOSE({mi},{NLc("J")},{NLc("I")},0,{NLc("J")})'                      # mô men có dấu đang xét
    Mo = f'CHOOSE({mi},ABS({NLc("I")}),ABS({NLc("J")}),0,0)'                       # mô men phương không chọn
    Vo = f'CHOOSE(MATCH({P("vsel")},{LR["vsel"][1:]},0),ABS({NLc("G")}),ABS({NLc("F")}),0)'  # lực cắt phương không chọn
    Tq = f'ABS({NLc("H")})'
    M_, V_ = f'{KX["M"]}{rr}', f'{KX["V"]}{rr}'
    fx = {
        'stt': f'=IF({q(S_NL)}!D{src}="","",ROW()-{R0 - 1})',
        'pos': f'=IF({q(S_NL)}!D{src}="","",{q(S_NL)}!B{src})',
        'combo': f'=IF({q(S_NL)}!D{src}="","",{q(S_NL)}!C{src})',
        'lk': f'=IF({q(S_NL)}!D{src}="","",{q(S_NL)}!D{src})',
        'k': f'=IF({blank},"",IFERROR(MATCH({KX["lk"]}{rr},{CT("id")},0),""))',
        'type': f'=IF({blank},"",IF(ISNUMBER(${KX["k"]}{rr}),{P("type")},"Mã chưa khai ở trang Cấu tạo"))',
        'N': f'=IF({blank},"",{NLc("E")})',
        'V': f'=IF({blank},"",CHOOSE(MATCH({P("vsel")},{LR["vsel"][1:]},0),ABS({NLc("F")}),ABS({NLc("G")}),SQRT({NLc("F")}^2+{NLc("G")}^2)))',
        'M': f'=IF({blank},"",ABS({Ms}))',
        'M2': f'=IF({blank},"",ABS({NLc("I")}))',
        'n': f'=IF({blank},"",{P("n")})',
        'Mt': f'=IF({blank},"",IF({P("fl")}=1,{M_},{M_}+{V_}*{P("e")}/1000))',
        # nhóm trong mặt phẳng: Fx do N và mô men (theo y), Fy do V và mô men (theo x), cộng trị tuyệt đối ở bu lông góc
        'Fx': f'=IF({blank},"",IF({P("fl")}=1,0,ABS({KX["N"]}{rr})/{KX["n"]}{rr}+IF({P("r2")}>0,{KX["Mt"]}{rr}*1000*{P("ym")}/{P("r2")},0)))',
        'Fy': f'=IF({blank},"",IF({P("fl")}=1,{V_}/{KX["n"]}{rr},{V_}/{KX["n"]}{rr}+IF({P("r2")}>0,{KX["Mt"]}{rr}*1000*{P("xm")}/{P("r2")},0)))',
        'Nv': f'=IF({blank},"",SQRT({KX["Fx"]}{rr}^2+{KX["Fy"]}{rr}^2))',
        'Nt': f'=IF({blank},"",IF({P("fl")}=1,IF({P("y2")}>0,{KX["Mt"]}{rr}*1000*{P("y1m")}/({P("m")}*{P("y2")}),0)+IF(AND({P("msel")}="M3 và M2 đồng thời",{P("x2")}>0),{KX["M2"]}{rr}*1000*{P("xg")}/{P("x2")},0)+MAX({KX["N"]}{rr},0)/{KX["n"]}{rr},0))',
        'cap': f'=IF({blank},"",IF({P("fr")}=1,{P("Qbh")}*IF({P("fl")}=1,MAX(0,1-{KX["Nt"]}{rr}/{P("Pb")}),1),{P("Nbm")}))',
        'Ntb': f'=IF({blank},"",IF({P("fl")}=1,{P("Ntb")},""))',
        'Kv': f'=IF({blank},"",IF({KX["cap"]}{rr}>0,{KX["Nv"]}{rr}/{KX["cap"]}{rr},IF({KX["Nv"]}{rr}>0,99,0)))',
        'Kt': f'=IF({blank},"",IF({P("fl")}=1,{KX["Nt"]}{rr}/{P("Ntb")},""))',
        'K190': f'=IF({blank},"",IF(AND({P("fl")}=1,{P("fr")}=0),SQRT(({KX["Nv"]}{rr}/{P("Nvb")})^2+({KX["Nt"]}{rr}/{P("Ntb")})^2),""))',
        'Kn': f'=IF({blank},"",IF(OR({P("fl")}=1,{P("Aef")}<=0),"",ABS({KX["N"]}{rr})*1000/({P("Aef")}*{P("fdn")}*{P("gc")})))',
        'K5': f'=IF({blank},"",IF(AND({P("g5")}=1,{P("gc1")}>0),MAX({KX["N"]}{rr},0)*1000*1.3/({P("An")}*{P("fud")}*{P("gc1")}),""))',
        'Kmax': f'=IF({blank},"",MAX({KX["Kv"]}{rr}:{KX["K5"]}{rr}))',
        'res': f'=IF({blank},"",IF({KX["Kmax"]}{rr}<=1,"Đạt","Không đạt"))',
        'cau': f'=IF({blank},"",{P("cau")})',
        # nội lực ngoài sơ đồ: không kết luận đạt (cùng quy tắc với ứng dụng web)
        'note': (f'=IF({blank},"",IF({P("err")}<>"",{P("err")},'
                 f'IF(AND({P("fl")}=1,{Mo}>1,{Mo}>0.1*{M_}),"Mô men phương không chọn = "&FIXED({Mo},2)&" kN·m: chọn ""M3 và M2 đồng thời"".",'
                 f'IF(AND({P("fl")}=1,{P("sym")}<>"Có",{Ms}*IF({P("msgn")}="Âm",-1,1)<-0.001),"Mô men đổi chiều: phía không có bu lông chịu kéo, chọn bố trí đối xứng hoặc kiểm tra riêng.",'
                 f'IF(AND({P("fl")}=0,{P("r2")}<=0,{KX["Mt"]}{rr}>0.001),"Một bu lông không chịu được mô men trong mặt phẳng nhóm (14.2.11).",'
                 f'IF(AND({Vo}>1,{Vo}>0.1*{V_}),"Lực cắt phương không chọn = "&FIXED({Vo},2)&" kN chưa được xét.",'
                 f'IF(AND({Tq}>1,{Tq}>0.1*{M_}),"Mô men xoắn T = "&FIXED({Tq},2)&" kN·m chưa được xét.",{P("o5")})))))))'),
        'warn': (f'=IF({blank},"",IF(AND({P("fl")}=0,{Mo}>1,{Mo}>0.1*{M_}),"Mô men phương kia = "&FIXED({Mo},2)&" kN·m không vào nhóm chịu cắt, kiểm tra riêng. ","")&'
                 f'IF(AND({P("fr")}=1,{P("load")}="Động",{P("dlt")}>1,{P("dlt")}<3),"γh: Bảng 45 không có cột cho tải động với δ = "&{P("dlt")}&" mm, đã lấy cột δ = 3÷6 mm.",""))'),
        'kl': f'=IF({blank},"",IF(LEN({KX["note"]}{rr})>0,"CHƯA KẾT LUẬN",IF(AND({KX["Kmax"]}{rr}<=1,{KX["cau"]}{rr}="Đạt"),"ĐẠT","KHÔNG ĐẠT")))',
        'Kz': f'=IF({blank},0,{KX["Kmax"]}{rr})',
    }
    for key in list(fx)[6:]:
        fx[key] = fx[key].replace('=IF(' + blank + ',', '=IF(NOT(ISNUMBER($' + KX['k'] + str(rr) + ')),', 1)
    for key, col in KX.items():
        fmt = {'N': '0.00', 'V': '0.00', 'M': '0.00', 'M2': '0.00', 'Mt': '0.00', 'Fx': '0.00', 'Fy': '0.00', 'Nv': '0.00', 'Nt': '0.00', 'cap': '0.00', 'Ntb': '0.00',
               'Kv': '0.000', 'Kt': '0.000', 'K190': '0.000', 'Kn': '0.000', 'K5': '0.000', 'Kmax': '0.000', 'Kz': '0.000'}.get(key)
        put(ws_kt, f'{col}{rr}', fx[key], fmt=fmt, al=CEN if key not in ('pos', 'type', 'note', 'warn') else WRAP,
            font=F(bold=True) if key in ('Kmax', 'res', 'kl') else (F(color='008000') if key in ('pos', 'combo', 'lk') else (F(size=9, color='9C0006') if key in ('note', 'warn') else None)))
for col, w in zip(KL, (5, 24, 9, 7, 6, 22, 9, 9, 9, 9, 5, 10, 9, 9, 10, 10, 11, 9, 9, 8, 8, 9, 9, 9, 10, 10, 34, 28, 14, 8)): ws_kt.column_dimensions[col].width = w
ws_kt.column_dimensions[KX['Kz']].hidden = True; ws_kt.column_dimensions[KX['k']].hidden = True
ws_kt.freeze_panes = 'E7'
for rr_all in (f'{KX["res"]}{R0}:{KX["cau"]}{R0 + NR - 1}', f'{KX["kl"]}{R0}:{KX["kl"]}{R0 + NR - 1}'):
    ws_kt.conditional_formatting.add(rr_all, CellIsRule(operator='equal', formula=['"Không đạt"'], fill=BADF, font=F(bold=True, color='9C0006')))
    ws_kt.conditional_formatting.add(rr_all, CellIsRule(operator='equal', formula=['"Đạt"'], fill=OKF))
    ws_kt.conditional_formatting.add(rr_all, CellIsRule(operator='equal', formula=['"CHƯA KẾT LUẬN"'], fill=PatternFill('solid', fgColor='FCE5CD'), font=F(bold=True, color='7F4F00')))
ws_kt['A4'] = ('Chịu cắt: K = Nv/Nb,min. Ma sát: K = Nv/Qbh. Mặt bích: K kéo = Nt/Ntb (188); cắt qua bu lông thì thêm K = Nv/Nb,min và (190); cắt bằng ma sát thì '
               'K = Nv/(Qbh·(1 − Nt/Pb)) (14.3.6), Nt ≥ Pb thì hết ma sát (K = 99). K tiết diện thực: (4) với An hoặc A theo 14.3.11. Thép góc đơn: (5) theo 7.1.1.3. '
               'Nội lực ngoài sơ đồ (mô men, lực cắt phương không chọn > max(1; 10 %), xoắn, mô men đổi chiều ở mặt bích một phía, lỗi số liệu): "CHƯA KẾT LUẬN". Chi tiết: trang Thuyết minh.')
ws_kt['A4'].font = F(size=9, italic=True); ws_kt.merge_cells(f'A4:{KX["kl"]}4'); ws_kt['A4'].alignment = WRAP; ws_kt.row_dimensions[4].height = 40
KR = lambda key: f"{q(S_KT)}!${KX[key]}${R0}:${KX[key]}${R0 + NR - 1}"

# =========================================================== THUYẾT MINH
ws = ws_tm
title(ws, 'THUYẾT MINH TÍNH TOÁN LIÊN KẾT BU LÔNG', 'Theo TCVN 5575:2024 – Thiết kế kết cấu thép. Nội lực tính toán lấy từ kết quả phân tích ETABS (tổ hợp theo TCVN 2737:2023).')
put(ws, 'A4', 'Dòng nội lực cần thuyết minh (số STT ở trang Kiểm tra; để trống = dòng có K lớn nhất)', F(bold=True), border=False)
ws.merge_cells('A4:D4')
put(ws, 'E4', None, F(color=BLUE, bold=True), INP, al=CEN)
put(ws, 'F4', f'=IF(ISNUMBER(IFERROR(INDEX({KR("k")},E4)*1,"")),E4,MATCH(MAX({KR("Kz")}),{KR("Kz")},0))', F(bold=True), fmt='0', al=CEN)
put(ws, 'G4', '← dòng đang thuyết minh', F(size=9, italic=True), border=False)
SEL = '$F$4'
KV = lambda key: f'INDEX({KR(key)},{SEL})'
LKC = f'INDEX({KR("k")},{SEL})'
CV = lambda key: f'INDEX({CT(key)},{LKC})'
r = 6
def sec(text):
    global r
    r += 1; put(ws, f'A{r}', text, F(bold=True, color='FFFFFF', size=11), HEAD, border=False)
    for c in 'BCDEF': ws[f'{c}{r}'].fill = HEAD
    r += 1
def para(text, h=None):
    global r
    put(ws, f'A{r}', text, F(), al=WRAP, border=False); ws.merge_cells(f'A{r}:F{r}')
    ws.row_dimensions[r].height = h or max(15, 15 * (len(text) // 110 + 1)); r += 1
def thead():
    global r
    header(ws, r, 'ABCDEF', ['Đại lượng', 'Ký hiệu', 'Công thức, diễn giải', 'Giá trị', 'Đơn vị', 'Căn cứ'], 20); r += 1
def line(lab, sym, form, val, unit, ref, fmt='0.00', bold=False):
    global r
    put(ws, f'A{r}', lab, al=WRAP); put(ws, f'B{r}', sym, al=CEN); put(ws, f'C{r}', form, F(size=9), al=WRAP)
    if isinstance(form, str) and form.startswith('= '): ws[f'C{r}'].data_type = 's'
    put(ws, f'D{r}', val, F(bold=bold), fmt=fmt, al=CEN); put(ws, f'E{r}', unit, al=CEN); put(ws, f'F{r}', ref, F(size=9), al=WRAP)
    r += 1

sec('1. CĂN CỨ TÍNH TOÁN')
for t in ['TCVN 5575:2024 Thiết kế kết cấu thép: 6.4 và Bảng 5 (cường độ tính toán của liên kết một bu lông); 14.2 (liên kết bu lông); 14.3 (liên kết ma sát); 15.9 (liên kết mặt bích); Bảng 1, 3, 43, 44, 45; Phụ lục C (vật liệu dùng cho liên kết).',
          'TCVN 2737:2023 Tải trọng và tác động: tổ hợp tải trọng dùng để xác định nội lực tính toán.',
          'Nội lực tính toán (P, V2, V3, T, M2, M3) lấy nguyên từ kết quả phân tích ETABS tại mặt cắt đầu thanh có liên kết, theo hệ trục địa phương của thanh. Thanh có vùng cứng đầu thanh (End Length Offsets) thì ETABS xuất nội lực đầu thanh tại mặt vùng cứng: lấy dòng có Station = Offset I (đầu I) hoặc L − Offset J (đầu J). Mỗi bước kết quả (Max, Min…) của mỗi tổ hợp là một dòng. Bảng tính không tự giải lại kết cấu.',
          'Thông số cấu tạo (bu lông, bản thép, khoảng cách) do người thiết kế nhập theo bản vẽ, ở trang Cấu tạo.']:
    para('– ' + t)
sec('2. GIẢ THIẾT VÀ PHẠM VI')
for t in ['Nhóm bu lông chịu cắt (Chịu cắt, Ma sát): lực dọc N và lực cắt V phân phối đều cho các bu lông (14.2.10, 14.3.4); mô men trong mặt phẳng nhóm, kể cả V·e, phân phối tỉ lệ với khoảng cách đến trọng tâm nhóm (14.2.11); bu lông chịu lực lớn nhất kiểm tra theo hợp lực (14.2.12). Nhóm là lưới đều nc × nr; các thành phần cộng theo trị tuyệt đối tại bu lông góc, thiên về an toàn. Khoảng cách a, s trong γb2 đo dọc phương lực chủ đạo đã chọn; phương lực thay đổi: s = min(px; py), a = min(a; c). L của 14.2.10 lấy theo đường chéo lưới.',
          'Mặt bích (15.9.6, 15.9.7): bu lông chịu kéo do mô men phân phối tuyến tính theo khoảng cách đến trục quay đặt tại trọng tâm cánh chịu nén, Nt = M·ymax/(m·Σyi²) + max(N; 0)/n (lực nén không được kể để giảm lực kéo). Chọn "M3 và M2 đồng thời": cộng thêm M2·xmax/Σxi² (phân phối đàn hồi theo khoảng cách ngang). Bố trí đối xứng: các hàng lặp lại đối xứng, chịu được mô men hai chiều; bố trí một phía: dòng có mô men ngược chiều đã khai được ghi ngoài phạm vi. Lực cắt chia đều cho mọi bu lông. Độ bền bản mặt bích và cánh cột (15.9.8 c, 15.9.9) chưa kiểm tra trong bảng tính này.',
          'Tiết diện thực: (4) với |N| (kéo hoặc nén), fy > 440 MPa thay fyd bằng fud/1,3 (7.1.1.1); liên kết ma sát dùng A hoặc 1,18An (tải tĩnh), An (tải động) theo 14.3.11 với toàn bộ lực dọc. Thép góc đơn chịu kéo nối một cánh bằng một hàng bu lông, fy ≤ 380 MPa: thêm (5) với α1, α2, β của Bảng 6, chỉ khi 1,2d ≤ c ≤ 0,5b và không quá 4 bu lông.',
          'Kết luận "ĐẠT" chỉ khi K ≤ 1, đạt cấu tạo và nội lực nằm trong sơ đồ. "CHƯA KẾT LUẬN" khi có nội lực chưa được xét: mô men hoặc lực cắt phương không chọn lớn hơn max(1; 10 %) phần đang xét (mặt bích), mô men xoắn T > max(1 kN·m; 10 % M), một bu lông chịu mô men, mô men đổi chiều ở mặt bích một phía, thép góc ngoài phạm vi (5), hoặc lỗi số liệu. Các ngưỡng này là quy ước của bảng tính, giống ứng dụng web.',
          'Không gồm: đường hàn, bản mặt bích chịu uốn, cánh và bụng cột trong vùng nút, phá hoại cắt khối, bu lông neo và chân cột (Phụ lục L, tính ở ứng dụng web), mỏi.']:
    para('– ' + t)
sec('3. SỐ LIỆU ĐẦU VÀO')
thead()
line('Mã liên kết', '', f'=INDEX({KR("lk")},{SEL})&" – "&{CV("desc")}', f'=INDEX({KR("lk")},{SEL})', '', 'Trang Cấu tạo', None)
line('Vị trí, tổ hợp', '', f'=INDEX({KR("pos")},{SEL})', f'=INDEX({KR("combo")},{SEL})', '', 'Trang Nội lực', None)
line('Kiểu liên kết', '', f'={KV("type")}', '', '', '14.2, 14.3, 15.9', None)
line('Lực dọc (kéo dương)', 'N', 'P của ETABS', f'={KV("N")}', 'kN', 'ETABS')
line('Lực cắt', 'V', f'="Lấy theo "&{CV("vsel")}', f'={KV("V")}', 'kN', 'ETABS')
line('Mô men', 'M', f'="Lấy theo "&{CV("msel")}', f'={KV("M")}', 'kN·m', 'ETABS')
line('Mô men M2 (dùng khi chọn M3 và M2 đồng thời)', '|M2|', 'M2 của ETABS', f'={KV("M2")}', 'kN·m', 'ETABS')
line('Bu lông', '', f'="Cấp "&{CV("cls")}&", M"&{CV("db")}&", cấp chính xác "&{CV("acc")}&", "&{CV("nv")}&" mặt phẳng cắt"', f'={KV("n")}', 'bu lông', 'Bảng C.2, C.6', '0')
line('Đường kính lỗ', 'd', '= db + δ', f'={CV("d0")}', 'mm', 'Chú thích 1 Bảng 43', '0.0')
line('Bố trí', '', f'=IF({CV("fl")}=1,{CV("nyr")}&" hàng × "&{CV("m")}&" bu lông"&IF({CV("sym")}="Có",", đối xứng hai phía","")&"; ymax = "&{CV("y1m")}&" mm; Σyi² = "&FIXED({CV("y2")},0,TRUE)&" mm²",{CV("nc")}&" cột × "&{CV("nr")}&" hàng; px = "&{CV("px")}&" mm, py = "&{CV("py")}&" mm; e = "&{CV("e")}&" mm")', '', '', 'Trang Cấu tạo', None)
line('Chiều dày nhỏ nhất cùng trượt về một phía', 'Σt', '', f'={CV("st")}', 'mm', '(187)', '0')
line('Thép cấu kiện được liên kết', 'fy / fu', f'=FIXED({CV("fy")},0,TRUE)&" / "&FIXED({CV("fu")},0,TRUE)&" MPa; γm = "&FIXED({CV("gm")},2,TRUE)&"; γc = "&FIXED({CV("gc")},2,TRUE)', f'={CV("fu")}', 'MPa', 'Bảng 1, 3', '0')
sec('4. CƯỜNG ĐỘ TÍNH TOÁN')
thead()
line('Cường độ tiêu chuẩn của thép bu lông', 'fub', 'Bảng C.4', f'={CV("fub")}', 'MPa', 'Bảng C.4', '0')
line('Cường độ chịu cắt của bu lông', 'fvb', 'min(Bảng C.4; hệ số Bảng 5 × fub)', f'={CV("fvb")}', 'MPa', '6.4, Bảng 5', '0.0')
line('Cường độ chịu kéo của bu lông', 'ftb', 'min(Bảng C.4; hệ số Bảng 5 × fub)', f'={CV("ftb")}', 'MPa', '6.4, Bảng 5', '0.0')
line('Cường độ tính toán theo giới hạn bền của bản thép', 'fud', '= fu/γm', f'={CV("fud")}', 'MPa', 'Bảng 2', '0.0')
line('Cường độ chịu ép mặt', 'fcb', f'=IF({CV("acc")}="A","1,60·fud (cấp chính xác A)","1,35·fud (cấp chính xác B)")', f'={CV("fcb")}', 'MPa', 'Bảng 5', '0.0')
line('Diện tích tiết diện nguyên / phần ren', 'Ab / Abn', f'=FIXED({CV("Ab")},0,TRUE)&" / "&FIXED({CV("Abn")},0,TRUE)&" mm²"', f'={CV("Abn")}', 'mm²', 'Bảng C.6', '0')
sec('5. KHẢ NĂNG CHỊU LỰC CỦA MỘT BU LÔNG')
thead()
line('Hệ số điều kiện làm việc (cắt, ép mặt)', 'γb1', 'Bảng 44, điểm 1', f'={CV("gb1")}', '', 'Bảng 44', '0.00')
line('Hệ số bổ sung khi ép mặt', 'γb2', f'="a/d = "&FIXED({CV("a")}/{CV("d0")},2,TRUE)&"; s/d = "&IF({CV("s")}>=100000000,"—",FIXED({CV("s")}/{CV("d0")},2,TRUE))&"; nội suy giữa 0,8 và 1,0"', f'={CV("gb2")}', '', 'Bảng 44, điểm 2, Chú thích 2', '0.000')
line('Khả năng chịu cắt', 'Nvb', '= fvb·Ab·nv·γb·γc', f'={CV("Nvb")}', 'kN', '(186)')
line('Khả năng chịu ép mặt', 'Ncb', '= fcb·db·Σt·γb·γc, γb = γb1·γb2 ≤ 1', f'={CV("Ncb")}', 'kN', '(187)')
line('Hệ số giảm cho mối nối dài', 'β', f'="L = "&FIXED({CV("Lj")},0,TRUE)&" mm; 16db = "&FIXED(16*{CV("db")},0,TRUE)&" mm"', f'={CV("beta")}', '', '14.2.10', '0.000')
line('Hệ số tăng số bu lông', 'k', f'={CV("k14")}', f'={CV("kinc")}', '', '14.2.14', '0.00')
line('Khả năng chịu lực cắt tính toán', 'Nb,min', '= min(Nvb; Ncb)·β/k', f'={CV("Nbm")}', 'kN', '14.2.10–14.2.12')
line('Khả năng chịu kéo', 'Ntb', '= ftb·Abn·γc', f'={CV("Ntb")}', 'kN', '(188)')
line('Hệ số ma sát / hệ số γh', 'μ / γh', f'=IF({CV("fr")}=1,{CV("surf")}&"; tải "&LOWER({CV("load")})&", δ = "&{CV("dlt")}&" mm, siết bằng "&LOWER({CV("tight")}),"Không áp dụng")', f'=IF({CV("fr")}=1,{CV("gh")},"—")', '', 'Bảng 45', '0.000')
line('Lực trượt tính toán của một mặt ma sát', 'Vbh', '= fbh·Abn·μ/γh, fbh = ftb', f'=IF({CV("fr")}=1,{CV("Vbh")},"—")', 'kN', '(191)')
line('Khả năng chịu trượt của một bu lông', 'Qbh', '= Vbh·nf·γb·γc/k; γb = 0,8 / 0,9 / 1,0 theo n', f'=IF({CV("fr")}=1,{CV("Qbh")},"—")', 'kN', '(192), 14.3.4')
line('Lực siết bu lông', 'Pb', '= fbh·Abn', f'=IF({CV("fr")}=1,{CV("Pb")},"—")', 'kN', '14.3.6')
sec('6. LỰC TÁC DỤNG LÊN BU LÔNG CHỊU LỰC LỚN NHẤT')
thead()
line('Mô men dùng để phân phối', 'Mt', f'=IF({CV("fl")}=1,"= M","= M + V·e = "&FIXED({KV("M")},2,TRUE)&" + "&FIXED({KV("V")},2,TRUE)&"×"&{CV("e")}&"/1000")', f'={KV("Mt")}', 'kN·m', '14.2.11')
line('Thành phần theo x', 'Fx', f'=IF({CV("fl")}=1,"—","= |N|/n + Mt·ymax/Σr²; ymax = "&FIXED({CV("ym")},0,TRUE)&" mm, Σr² = "&FIXED({CV("r2")},0,TRUE)&" mm²")', f'={KV("Fx")}', 'kN', '14.2.10, 14.2.11')
line('Thành phần theo y', 'Fy', f'=IF({CV("fl")}=1,"= V/n","= V/n + Mt·xmax/Σr²; xmax = "&FIXED({CV("xm")},0,TRUE)&" mm")', f'={KV("Fy")}', 'kN', '14.2.10, 14.2.11')
line('Lực cắt một bu lông (hợp lực)', 'Nv', '= √(Fx² + Fy²)', f'={KV("Nv")}', 'kN', '14.2.12', bold=True)
line('Lực kéo một bu lông', 'Nt', f'=IF({CV("fl")}=1,IF({CV("msel")}="M3 và M2 đồng thời","= M3·ymax/(m·Σyi²) + M2·xmax/Σxi² + max(N; 0)/n; xmax = "&FIXED({CV("xg")},0,TRUE)&" mm, Σxi² = "&FIXED({CV("x2")},0,TRUE)&" mm²","= M·ymax/(m·Σyi²) + max(N; 0)/n"),"Không có")', f'={KV("Nt")}', 'kN', '15.9.7, phân phối tuyến tính', bold=True)
sec('7. KIỂM TRA')
thead()
line('Chịu cắt hoặc trượt', 'K1', f'=IF({CV("fr")}=1,IF({CV("fl")}=1,"Nv/(Qbh·(1 − Nt/Pb)) = "&FIXED({KV("Nv")},2,TRUE)&"/"&FIXED({KV("cap")},2,TRUE),"Nv/Qbh = "&FIXED({KV("Nv")},2,TRUE)&"/"&FIXED({KV("cap")},2,TRUE)),"Nv/Nb,min = "&FIXED({KV("Nv")},2,TRUE)&"/"&FIXED({KV("cap")},2,TRUE))', f'={KV("Kv")}', '≤ 1', f'=IF({CV("fr")}=1,"14.3.5, 14.3.6","14.2.11, 14.2.12")', '0.000', True)
line('Chịu kéo', 'K2', f'=IF({CV("fl")}=1,"Nt/Ntb = "&FIXED({KV("Nt")},2,TRUE)&"/"&FIXED({CV("Ntb")},2,TRUE),"Không áp dụng")', f'=IF({CV("fl")}=1,{KV("Kt")},"—")', '≤ 1', '(188), 14.2.13', '0.000', True)
line('Đồng thời cắt và kéo', 'K3', '√[(Nv/Nvb)² + (Nt/Ntb)²]', f'=IF(AND({CV("fl")}=1,{CV("fr")}=0),{KV("K190")},"—")', '≤ 1', '(190)', '0.000', True)
line('Bền tiết diện thực của bản thép', 'K4', f'=IF(OR({CV("fl")}=1,{CV("Aef")}<=0),"Không kiểm tra","|N|/(A·f·γc); An = "&FIXED({CV("An")},0,TRUE)&" mm², A dùng = "&FIXED({CV("Aef")},0,TRUE)&" mm², f = "&FIXED({CV("fdn")},1,TRUE)&" MPa")', f'=IF(OR({CV("fl")}=1,{CV("Aef")}<=0),"—",{KV("Kn")})', '≤ 1', '(4), 7.1.1.1, 7.1.1.2, 14.3.11', '0.000', True)
line('Thép góc đơn nối một cánh', 'K5', f'=IF({CV("g5")}=1,"N·γu/(An·fud·γc1), γu = 1,3; An1 = "&FIXED({CV("An1")},0,TRUE)&" mm², α1 = "&FIXED({CV("al1")},2,TRUE)&", α2 = "&FIXED({CV("al2")},2,TRUE)&", β = "&FIXED({CV("be6")},2,TRUE)&", γc1 = "&FIXED({CV("gc1")},3,TRUE),"Không áp dụng")', f'=IF({CV("g5")}=1,{KV("K5")},"—")', '≤ 1', '(5), 7.1.1.3, Bảng 6', '0.000', True)
line('Hệ số sử dụng lớn nhất', 'K', '', f'={KV("Kmax")}', '', '', '0.000', True)
line('Kết luận về cường độ', '', '', f'={KV("res")}', '', '', None, True)
line('Ghi chú: ngoài phạm vi sơ đồ', '', f'=IF(LEN({KV("note")})>0,{KV("note")},"Không có")', '', '', '', None)
line('Lưu ý', '', f'=IF(LEN({KV("warn")})>0,{KV("warn")},"Không có")', '', '', '', None)
sec('8. KIỂM TRA CẤU TẠO (Bảng 43, 14.3.7)')
thead()
CHK = [('chk0', 'Cấp độ bền 8.8 trở lên (ma sát, mặt bích)', None, '5.2.2.2, 14.3.2'), ('chkA', 'Cấp chính xác và δ', None, 'Chú thích 1 Bảng 43'),
       ('chk1', 'Khoảng cách tối thiểu giữa tâm lỗ (dọc phương lực / phương kia)', 'kmf', 'Bảng 43, Chú thích 4'), ('chk2', 'Khoảng cách tối đa giữa tâm lỗ (hàng ngoài)', 'kmx', 'Bảng 43'),
       ('chk3', 'Đến mép, dọc phương lực', None, 'Bảng 43'), ('chk4', 'Đến mép, vuông góc phương lực', None, 'Bảng 43'), ('chk5', 'Đến mép, tối đa', None, 'Bảng 43'),
       ('chk6', 'Ma sát: Σt ≤ 4db', None, '14.3.7'), ('chk7', 'Mặt bích đối xứng: 2·ymin − (h − tf) ≥ kmf', 'kmf', 'Bảng 43')]
for k, lab, lim, ref in CHK:
    line(lab, '', (f'="Giới hạn "&FIXED({CV(lim)},0,TRUE)&" / "&FIXED({CV("kmn")},0,TRUE)&" mm"' if k == 'chk1' else f'="Giới hạn "&FIXED({CV(lim)},0,TRUE)&" mm"') if lim else '', f'={CV(k)}', '', ref, None)
line('Kết luận về cấu tạo', '', '', f'={CV("cau")}', '', '', None, True)
line('KẾT LUẬN CHUNG CỦA DÒNG NỘI LỰC', '', 'ĐẠT: K ≤ 1, đạt cấu tạo, nội lực trong sơ đồ', f'={KV("kl")}', '', '', None, True)
sec('9. TỔNG HỢP CÁC LIÊN KẾT')
header(ws, r, 'ABCDEFG', ['Mã liên kết', 'Mô tả', 'Số dòng nội lực', 'K lớn nhất', 'Cường độ', 'Cấu tạo', 'Kết luận'], 20); r += 1
for i, c in enumerate(COLS):
    idc = f"{q(S_CT)}!{c}${ROWS['id']}"
    put(ws, f'A{r}', f'=IF({idc}="","",{idc})', al=CEN); put(ws, f'B{r}', f'=IF({idc}="","",{q(S_CT)}!{c}${ROWS["desc"]})', al=WRAP)
    put(ws, f'C{r}', f'=IF({idc}="","",COUNTIF({KR("lk")},{idc}))', al=CEN, fmt='0')
    put(ws, f'D{r}', f'=IF(OR({idc}="",C{r}=0),"",SUMPRODUCT(MAX(({KR("lk")}={idc})*{KR("Kz")})))', al=CEN, fmt='0.000')
    put(ws, f'E{r}', f'=IF(D{r}="","",IF(D{r}<=1,"Đạt","Không đạt"))', al=CEN); put(ws, f'F{r}', f'=IF({idc}="","",{q(S_CT)}!{c}${ROWS["cau"]})', al=CEN)
    put(ws, f'G{r}', f'=IF({idc}="","",IF(C{r}=0,"THIẾU NỘI LỰC",IF(SUMPRODUCT(({KR("lk")}={idc})*(LEN({KR("note")})>0))>0,"CHƯA KẾT LUẬN",IF(AND(D{r}<=1,F{r}="Đạt"),"ĐẠT","KHÔNG ĐẠT"))))', F(bold=True), al=CEN)
    r += 1
tm_res = f'D20:D{r}'
ws.conditional_formatting.add(f'A8:G{r}', CellIsRule(operator='equal', formula=['"Không đạt"'], fill=BADF, font=F(bold=True, color='9C0006')))
ws.conditional_formatting.add(f'A8:G{r}', CellIsRule(operator='equal', formula=['"Đạt"'], fill=OKF))
for t in ('"CHƯA KẾT LUẬN"', '"THIẾU NỘI LỰC"'): ws.conditional_formatting.add(f'A8:G{r}', CellIsRule(operator='equal', formula=[t], fill=PatternFill('solid', fgColor='FCE5CD'), font=F(bold=True, color='7F4F00')))
for c, w in zip('ABCDEFG', (42, 10, 58, 13, 8, 22, 16)): ws.column_dimensions[c].width = w
ws.page_setup.orientation = 'portrait'; ws.page_setup.paperSize = 9; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_title_rows = '1:2'

# =========================================================== HƯỚNG DẪN
ws = ws_hd
title(ws, 'BẢNG TÍNH LIÊN KẾT BU LÔNG – TCVN 5575:2024', 'Kiểm tra liên kết bu lông của kết cấu thép từ nội lực tại vị trí liên kết (xuất từ ETABS) và thông số cấu tạo do người thiết kế nhập.')
rows = [
    ('Quy ước ô', ''),
    ('Ô nền vàng, chữ xanh', 'Người dùng nhập. Các ô khác là công thức, không sửa.'),
    ('Chữ xanh lá', 'Giá trị lấy từ trang khác.'),
    ('Nền xanh / đỏ', 'Đạt / Không đạt.'),
    ('Các bước', ''),
    ('1. Cấu tạo', 'Khai mỗi liên kết ở một cột (LK1 … LK10): kiểu liên kết, bu lông, bố trí, bản thép. Cột "Hướng dẫn nhập" ghi căn cứ và cách lấy từng thông số. Cuối trang có phần kiểm tra cấu tạo theo Bảng 43.'),
    ('2. Nội lực', 'Trong ETABS: Display → Show Tables → Analysis Results → Element Output → Frame Output → Element Forces (Beams / Columns / Braces). Lọc thanh có liên kết, lấy dòng tại mặt cắt đầu thanh: Station = 0 hoặc bằng chiều dài; thanh có vùng cứng đầu thanh (Assign → Frame → End Length Offsets) thì ETABS xuất nội lực đầu thanh tại mặt vùng cứng, Station = Offset I hoặc L − Offset J. Chọn mọi tổ hợp "Chịu lực" và mọi bước (Max, Min), rồi dán P, V2, V3, T, M2, M3 vào trang Nội lực. Ghi mã liên kết ở cột "Mã LK". Đơn vị kN và kN·m. Ứng dụng web làm bước này tự động từ tệp XML.'),
    ('3. Kiểm tra', 'Mỗi dòng nội lực được kiểm tra riêng. Kết luận: ĐẠT (K ≤ 1 và đạt cấu tạo), KHÔNG ĐẠT, hoặc CHƯA KẾT LUẬN khi có nội lực ngoài sơ đồ tính (xem cột "Ghi chú"). Cột "Lưu ý" ghi các giả thiết cần nêu trong hồ sơ.'),
    ('4. Thuyết minh', 'Mặc định trình bày dòng có K lớn nhất; nhập số STT để xem dòng khác. Cuối trang là bảng tổng hợp mọi liên kết. In trang này để đưa vào hồ sơ.'),
    ('Kiểu liên kết', ''),
    ('Chịu cắt', 'Bu lông thường (cấp 5.6 … 10.9), lực truyền bằng cắt thân bu lông và ép mặt: nối thanh giằng vào bản mã, nối dầm phụ vào dầm chính, bản ghép bụng không siết có kiểm soát. TCVN 5575:2024 14.2.9 đến 14.2.12.'),
    ('Ma sát', 'Bu lông cường độ cao siết có kiểm soát, lực truyền bằng ma sát giữa các bản thép: nối dầm, nối cột, kết cấu chịu tải động. 14.3.'),
    ('Mặt bích, cắt qua bu lông', 'Nối xà – cột, nối xà – xà bằng bản mặt bích; bu lông chịu kéo do mô men và lực dọc, đồng thời chịu cắt. 14.2.13, 15.9.6.'),
    ('Mặt bích, cắt bằng ma sát', 'Như trên nhưng bu lông siết có kiểm soát, lực cắt truyền bằng ma sát, kể đến giảm lực siết do lực kéo. 14.3.6, 15.9.6.'),
    ('Chưa gồm', ''),
    ('', 'Độ bền bản mặt bích, cánh cột và bụng cột vùng nút (15.9.8 c, 15.9.9); đường hàn (14.1); phá hoại cắt khối; bu lông neo và chân cột (Phụ lục L, có trong ứng dụng web); tải trọng mỏi; xoắn. Cần kiểm tra riêng.'),
    ('Ghi chú về số liệu của tiêu chuẩn', ''),
    ('fvb, ftb', 'Lấy trị nhỏ hơn giữa Bảng C.4 và công thức Bảng 5. Cấp 5.8: Bảng C.4 ghi 210 MPa, công thức cho 205 MPa.'),
    ('fcb', 'Tính bằng công thức Bảng 5 với γm nhập. Bảng C.5 cho trị số tương ứng γm = 1,025 (lớn hơn khoảng 2,5 %).'),
    ('Dữ liệu ví dụ', 'Ba liên kết LK1 … LK3 và 7 dòng nội lực là số liệu minh hoạ để thấy cách nhập: LK1 thép góc đơn (có công thức (5)), LK2 ma sát với phương lực thay đổi, LK3 mặt bích đối xứng với M3 và M2 đồng thời. Xoá hoặc ghi đè bằng số liệu công trình.'),
    ('Phiên bản', 'Đồng bộ với ứng dụng web Steel Structural Design sau các đợt rà soát GEM, COD ngày 18/12/2026 (commit 8854081).'),
]
r = 4
for a, b in rows:
    if b == '':
        put(ws, f'A{r}', a, F(bold=True, color='FFFFFF'), HEAD, border=False); ws[f'B{r}'].fill = HEAD
    else:
        put(ws, f'A{r}', a, F(bold=True), al=WRAP); put(ws, f'B{r}', b, al=WRAP)
        ws.row_dimensions[r].height = max(16, 15 * (len(b) // 95 + 1))
        if a == 'Ô nền vàng, chữ xanh': ws[f'A{r}'].fill = INP; ws[f'A{r}'].font = F(bold=True, color=BLUE)
        if a == 'Chữ xanh lá': ws[f'A{r}'].font = F(bold=True, color='008000')
        if a == 'Nền xanh / đỏ': ws[f'A{r}'].fill = OKF
    r += 1
ws.column_dimensions['A'].width = 30; ws.column_dimensions['B'].width = 110

for w in wb.worksheets:
    w.sheet_view.zoomScale = 100
wb.calculation.fullCalcOnLoad = True
wb.active = wb.index(ws_hd)
wb.save(OUT)
print(OUT, {k: v for k, v in ROWS.items() if k in ('id', 'cau', '_end')})
