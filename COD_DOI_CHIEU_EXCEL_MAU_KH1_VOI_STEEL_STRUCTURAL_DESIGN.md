# Đối chiếu bảng tính mẫu KH1 với Steel Structural Design

| Thông tin | Phạm vi |
|---|---|
| Ngày | 18/12/2026 |
| Bảng mẫu | [Tinh ket cau thep KH1-THTP.xls](<ref/Tinh ket cau thep KH1-THTP.xls>) |
| Phiên bản app | `bc17934` |
| Cách kiểm tra | Đọc công thức và giá trị lưu trong `.xls`, chạy hàm tính của app với đầu vào trích từ workbook và tính tay lại các đại lượng chính |

## 1. Kết luận

**Phép tính uốn và cắt riêng của bốn dầm khớp khi dùng cùng dữ liệu. Sai lệch lớn tập trung ở chân cột.** Sheet `chan cot` có cả hai mô men nhưng phép kiểm tra bền tại `C62:C64` chỉ dùng `N/A`. Sheet `Ban de` chỉ chuyển lực dọc sang phép tính áp lực bản đế và chọn bu lông neo theo cấu tạo. Với đúng ca nén đúng tâm của sheet `Ban de`, áp lực bê tông khớp với app, còn chiều dày tính toán chênh vì hai bên dùng khác sơ đồ uốn bản và hệ số vật liệu.

Workbook có chín sheet. Bốn sheet `CSMD`, `GT`, `Dam thep G.A`, ` Dam thep G.B` tính dầm tổ hợp hàn. Hai sheet `chan cot`, `dau cot` tính cấu kiện cột. `Ban de` có số liệu bản đế, `TM` là phần diễn giải chân cột có dầm đế và sườn, `Sheet2` chỉ có tiêu đề. Trong các sheet đọc được, không có bảng kiểm tra định lượng cho liên kết bu lông thường, liên kết ma sát, mặt bích hoặc sức chịu lực của bu lông neo chân cột.

Đổi đơn vị theo `1 tf = 9,80665 kN`, `1 tf·m = 9,80665 kN·m`, `1 tf/m² = 0,00980665 MPa`. Cường độ workbook `21.000 tf/m²` và `12.000 tf/m²` lần lượt tương đương `205,940 MPa` và `117,680 MPa`. Lượt đối chiếu dùng các giá trị tương đương này để tách sai lệch công thức khỏi sai lệch chọn mác thép. Giá trị SS400/B20 dùng trong lượt minh họa bản đế là lựa chọn đại diện trong app, chưa xác nhận tương đương vật liệu dự án. [Mô hình vật liệu app](js/tcvn.js#L4-L16) · [Dữ liệu bê tông và thông số neo](js/base.js#L8-L26)

## 2. Bản đế và bu lông neo chân cột

### Ca nén đúng tâm theo `Ban de`

Dữ liệu chung gồm `N = 14,61 tf = 143,275 kN`, bản đế `628,57 × 350 mm`, diện tích `0,22 m²`. Tiết diện cột được dựng từ `chan cot!C14:C17` với bụng cao 280 mm, hai cánh dày 8 mm, suy ra tổng chiều cao 296 mm. Công thức `C16` có số danh nghĩa 300 mm nhưng dùng chiều dày bụng để trừ ở hai đầu. Ca đối chiếu giữ hình học thực sự được dùng trong công thức đặc trưng tiết diện của workbook. [Bảng tính mẫu](<ref/Tinh ket cau thep KH1-THTP.xls>)

| Đại lượng | Excel | App hoặc tính đối chiếu |
|---|---:|---:|
| Áp lực trung bình dưới bản đế | `D38 = N/A` = 0,65125 MPa | **0,65125 MPa**, khớp |
| Mô men uốn chi phối trên dải bản rộng 1 mm | `F44/F64` = 5.516,09 N·mm/mm, theo diện truyền tải hình thang | **9.003,85 N·mm/mm**, công xôn dọc chiều dài bản đế |
| Chiều dày yêu cầu | `E58` = **12,09 mm** | **15,44 mm** nếu dùng cùng sức kháng `R × γ = 205,940 × 1,1 MPa` để chỉ so mô hình uốn |
| Chiều dày yêu cầu theo bộ dữ liệu minh họa của app | — | **14,22 mm** với SS400, `fyd = 245/1,10 MPa`, `γc9 = 1,20`, `γc` cột = 1. Nhập chiều dày `12,09 mm` thì `K4 = 1,383`. |

App dùng độ vươn công xôn dọc `c = (628,57 − 296)/2 = 166,29 mm` và mô men `q·c²/2`. Excel dùng diện truyền tải hình thang với kích thước nhập riêng `D49:D51`, trong đó chiều cao hình thang là 110 mm. Cùng một áp lực `q`, mô men trên dải bản của app cao hơn **63,2%**. Khi giữ cùng sức kháng, chiều dày tính toán tăng **27,8%**. Giá trị 14,22 mm cho SS400 thấp hơn 15,44 mm do khác sức kháng. [Phản lực và uốn bản đế trong app](js/base.js#L103-L134) · [TCVN 5575:2024, Điều 8.6.2](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=61)

### Kiểm tra dữ liệu nền móng và nội lực

- `Ban de!G10` lấy lực dọc từ `chan cot!H44`. Công thức áp lực `D38` và mô men bản `F44` chưa lấy `Mx = 34,53 tf·m` hoặc `My = 2,04 tf·m` ở `chan cot!H42:H43`. Nếu chân cột thực tế là khớp thì cần xác nhận nội lực tại mặt móng theo đúng mô hình khớp. Nếu hai mô men thuộc cùng tổ hợp tại mặt móng, độ lệch tâm riêng theo phương chính đã là `Mx/N = 2,363 m`, lớn hơn nhiều nửa chiều dài bản đế `0,314 m`. Cách tính áp lực đều trên toàn bản đế không đại diện cho ca đó. [TCVN 5575:2024, L.4.7](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=230)
- Chạy minh họa theo phương chính với `N = 143,275 kN`, `M3 = 338,624 kN·m`, cùng kích thước bản đế, và **giả định** 4 neo chữ L M20 S235, tim neo cách mép bản 50 mm, bê tông B20, `φb = 1`, cho vùng nén `x ≈ 194,29 mm`, lực kéo `P ≈ 319,38 kN/neo`, `K1 ≈ 7,60`. Excel không có kết quả tương ứng. Đây là ca minh họa mức độ nhạy với mô men, không phải kết luận về cấu tạo neo thực tế. `My = 20,006 kN·m` bằng khoảng 5,9% `Mx`, nằm dưới ngưỡng chặn hiện tại của app; phép tính minh họa vẫn chỉ là uốn một phương. [Mô hình lực kéo neo](js/base.js#L86-L108) · [Kiểm tra kéo neo theo (L.1)](js/base.js#L117-L125)
- `Ban de!D17:D19` ghi mặt móng `500 × 400 mm`, `Am = 0,20 m²`, trong khi `D7` cho bản đế `0,22 m²` và `E34` dài 628,57 mm. Nếu kích thước ở `D17:D18` là kích thước thật của mặt gối bê tông, bản đế không nằm lọt. `D21` tính `mcb = (0,20/0,22)^(1/3) = 0,969`, còn `F5` vẫn dùng `mcb = 1,10` từ `D20`. Kết luận `C8` chỉ so diện tích thép đã chọn với diện tích yêu cầu theo `F5`; app cũng không tự kiểm tra việc bản đế nằm lọt trong hình bao móng vì không nhận hai kích thước này. [Kiểm tra cấu tạo hiện có](js/base.js#L138-L152) · [TCVN 5575:2024, Điều 8.6.1](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=61)
- `Ban de!A65:A70` chỉ nêu 2 hoặc 4 neo đường kính 20–25 mm theo cấu tạo. Thiếu tọa độ neo, vật liệu, chiều sâu, mép bê tông, lực cắt và nội lực từng tổ hợp tương ứng nên chưa có cơ sở so `K` bu lông neo giữa hai bên. Sheet `TM` mô tả chân cột có dầm đế và sườn, khác sơ đồ bản đế đơn giản dùng cho lượt tính app ở trên. [Bảng tính mẫu](<ref/Tinh ket cau thep KH1-THTP.xls>) · [Phạm vi được kiểm tra của app](js/base.js#L231-L238)

## 3. Cấu kiện cột

| Sheet | Kiểm tra trong Excel | App với cùng hình học, nội lực và cường độ `205,940 MPa` |
|---|---|---|
| `chan cot` | `C62/C63 = 2.435/21.000 = 0,116` tại hàng kiểm tra bền nén đúng tâm. `C64` ghi thỏa mãn. `H42:H44` chứa hai mô men và lực nén, nhưng hai mô men không đi vào `C62`. Riêng `C70` của workbook đã ghi không thỏa điều kiện theo kiểm tra độ lệch tâm tính đổi. | Kiểm tra ứng suất pháp tổ hợp `N/A + |Mx|/Wx + |My|/Wy` cho **802,95 MPa**, **K = 3,899**. `A`, `Wx`, `Wy` khớp với các ô `H24`, `H31`, `H32`. |
| `dau cot` | `C64 = 0,697` theo biểu thức tương tác có số mũ `n` và hệ số `Cx/Cy`. Sheet cũng có kiểm tra ổn định cục bộ bụng riêng ở `C100`. | Kiểm tra đàn hồi của app cho **167,77 MPa**, **K = 0,815**. Chênh **0,118** về tỷ số sử dụng, chủ yếu vì biểu thức tương tác khác. |

Các tỷ số trên dùng để đối chiếu độ bền ứng suất pháp. Kiểm tra ổn định tổng thể và cục bộ cần xét theo sơ đồ cấu kiện. Khi dùng biểu thức có hệ số `Cx/Cy` cần xác nhận các điều kiện áp dụng trong 9.1.1 và hệ số theo bảng của tiêu chuẩn đang dùng. [Công thức bền pháp tuyến của app](js/tcvn.js#L156-L171) · [TCVN 5575:2024, Điều 9.1.1](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=62)

## 4. Bốn sheet dầm tổ hợp hàn

Chạy cùng `M`, `V` và kích thước `h × bf × tf × tw` lấy từ `F12:F13`, `D27`, `D47`, `E50`, `D37`. Giữ cùng sức kháng uốn, cắt của bảng khi đối chiếu. `Wx` khớp ở cả bốn dầm. `K uốn` và `K cắt bụng` dưới đây khớp đến sai số làm tròn.

| Sheet | Tiết diện I (mm) | K uốn Excel / app | K cắt bụng Excel / app | K uốn–cắt Excel / app |
|---|---|---|---|---|
| `CSMD` | 300 × 150 × 10 × 8 | 0,172473 / 0,172473 | 0,051071 / 0,051071 | 0,142260 / 0,143730 |
| `GT` | 300 × 150 × 10 × 8 | 0,079299 / 0,079299 | 0,022839 / 0,022839 | 0,065352 / 0,065994 |
| `Dam thep G.A` | 500 × 200 × 10 × 8 | 0,997559 / 0,997559 | 0,200837 / 0,200837 | 0,838703 / 0,841424 |
| `Dam thep G.B` | 200 × 200 × 10 × 8 | 0,972814 / 0,972814 | 0,113456 / 0,113456 | 0,763418 / 0,766273 |

Giá trị Excel tương ứng lấy từ `D82/D83`, `D88/D89`, `D99/D100`. Ở kiểm tra kết hợp, Excel ghép ứng suất pháp tại mép bụng với ứng suất tiếp lớn nhất tại trục trung hòa theo `√(σ²+τ²)`. App lấy các thành phần tại mép bụng và dùng `√(σ²+3τ²)` với hệ số `0,87` trong tỷ số. Chênh lệch đã đo là **0,3–1,1%** theo tỷ lệ tương đối. Ca G.A đáng chú ý vì `K uốn ≈ 0,998` khi giữ vật liệu workbook, còn đổi sang SS400 theo thư viện app cho `K ≈ 0,922`. [Ứng suất hình học tiết diện I](js/section.js#L4-L12) · [Công thức bền dầm trong app](js/tcvn.js#L156-L173) · [TCVN 5575:2024, công thức (43a)](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=40)

Các kiểm tra ổn định cần cùng chiều dài không giằng, điều kiện giằng cánh, biểu đồ mô men và giả thiết tải. Bảng cũ cũng có tính hàn cánh–bụng và chiều cao đường hàn chọn ở `F219:F226`, ngoài phạm vi mô-đun liên kết bu lông của app. [Phạm vi ứng dụng](README.md)

## 5. Cách dùng bảng mẫu để đối chiếu tiếp

Các giá trị hình học, `M/Wx`, `V·S/(Ix·tw)` và `N/A` dùng được làm ca đối chiếu từng phép tính. Muốn dùng KH1 làm ca kiểm thử trọn vẹn cho bu lông neo, cần có bản vẽ chân cột và mặt móng, mác vật liệu, tọa độ/chiều sâu neo, sơ đồ khớp hoặc ngàm, và bảng nội lực đồng thời `N, M2, M3, V2, V3` ở mặt móng từ cùng tổ hợp. Khi đó mới so được trạng thái tiếp xúc và từng kiểm tra kéo, trượt, uốn bản đế với một bài tính độc lập theo cùng tiêu chuẩn.

Kết quả trên dựa trên công thức trích và giá trị lưu của workbook cùng các lượt chạy hàm app. Chưa tính lại toàn bộ workbook bằng Excel hoặc xác nhận workbook và XML ETABS cùng mô hình. Không sửa workbook hoặc mã nguồn trong đợt đối chiếu này.
