# Giải trình góp ý rà soát mã nguồn theo TCVN 5575:2024

**Dự án:** Steel Structural Design
**Trả lời tài liệu:** `GOP_Y_TCVN_5575_2024.md`
**Ngày:** 16/12/2026
**Phiên bản đã sửa:** commit [`0a878df`](https://github.com/danhtran-code/Steel-Structural-Design/commit/0a878df), đang chạy tại <https://danhtran-code.github.io/Steel-Structural-Design/>

## 1. Kết luận chung

Cảm ơn góp ý chi tiết. Từng mục đã được đối chiếu với văn bản tiêu chuẩn và với mã nguồn:

- **16/22 mục đúng**, đã sửa.
- **6/22 mục đúng một phần** (A1, A7, A9, B7, C1, C4): phần đúng đã sửa, phần chưa thống nhất được giải trình ở mục 2.
- Không có mục nào sai hoàn toàn.

Có ba điểm mong người góp ý xem lại, nêu ở mục 6.

## 2. Các mục đúng một phần

### A1. Hệ số μ của cột (Bảng 32)

- **Đồng ý:** code cũ cộng trực tiếp độ cứng dầm, thiếu hệ số phân phối cho khung nhiều tầng, nhiều nhịp và thiếu các trường hợp riêng. Ví dụ p = n = 0,25 cho μ = 2,06 là đúng.
- **Chưa thống nhất:**
  - Xà mái hai dốc không bị lấy nửa nhịp. Code nối hai nửa xà qua đỉnh nóc khi liên kết cứng, nên I/L lấy theo tổng chiều dài xà giữa hai cột. Đã thêm kiểm thử cho trường hợp này.
  - Góp ý chưa nêu Chú thích Bảng 32: cột biên của khung tự do nhiều nhịp lấy p, n như khung một nhịp.
- **Đã sửa:** phân biệt một tầng và nhiều tầng; tầng dưới cùng, giữa, trên cùng; cột biên và cột giữa; số nhịp k; các trường hợp riêng chân ngàm và chân khớp.

### A7. Thép có fy > 440 MPa

- **Đồng ý:** thiếu kiểm tra với fud/γu, γu = 1,3.
- **Chưa thống nhất:** 7.1.1.1 chỉ thay fyd bằng fud/γu trong công thức (4), tức là cho lực dọc. Tiêu chuẩn không yêu cầu thay trong (40), (42), (105), nên không dùng min(fyd, fud/1,3) cho ứng suất có uốn.
- **Đã sửa:** thêm kiểm tra (4) cho riêng lực dọc, và (106), (107) cho chữ C uốn quanh trục y.

### A9. Uốn–xoắn của chữ C chịu nén

- **Đồng ý:** thiếu kiểm tra theo 7.1.2.3.
- **Chưa thống nhất:** góp ý dùng λ̄y trong (10). Công thức này viết cho chữ Π (Hình 4), có trục đối xứng là y. Chữ C (loại 5, Bảng D.6) có trục đối xứng là x, và D.6.3 cũng tính μ theo λx. Uốn–xoắn luôn gắn với uốn quanh trục đối xứng, nên với chữ C phải dùng λ̄x.
- **Đã sửa:** thêm (9), (10) với λ̄x và cmax theo (D.3). Kết quả khớp nghiệm đàn hồi của tiết diện một trục đối xứng.
- **Nhận xét:** với chữ C 200×75×6×10 có Lx = Ly, φy vẫn nhỏ hơn φc. Uốn–xoắn quyết định ở tiết diện cánh rộng, mỏng: 150×150×5 dài 4 m có φc = 0,468, φy = 0,632.
- **Chưa làm:** vẫn giữ phép cộng tuyến tính khi chữ C nén uốn, chưa chuyển sang (108), (110), (115).

### B7. Thanh tiết diện thay đổi

- **Đồng ý** đây là phép tính gần đúng. Thuyết minh đã nêu cách làm từ trước, nên đây không phải lỗi tính.
- **Đã bổ sung** khuyến cáo kiểm chứng bằng phân tích ổn định tổng thể với γs ≥ 1,3 (4.3.2). Cách tính giữ nguyên.

### C1. Độ mảnh giới hạn của bản bụng

- **Đồng ý** về tiết diện hộp: đã dùng (124), (125) và nội suy theo Chú thích 1 Bảng 23.
- **Chưa thống nhất** về chữ I: Chú thích 2 Bảng 23 chỉ ghi λ̄uw "được xác định hai lần", không ghi phải lấy trị số bất lợi hơn. Ứng dụng vẫn lấy trị số nhỏ hơn để thiên về an toàn.

### C4. Trích dẫn và chi tiết nhỏ

| Nội dung | Ý kiến | Xử lý |
|---|---|---|
| Cắt cánh phải trích (41), không phải (53), (54) | Đúng | Đã sửa; tiết diện hộp tính theo Vy·Sy/(Iy·2tf) |
| (43a) trong cả hai mặt phẳng | Đúng | Đã thêm cho tiết diện hộp |
| Thép góc đơn quanh trục imin thuộc loại b | Đúng | Đã sửa; trục song song cánh vẫn là loại c |
| Thép góc có hai chiều dày khác nhau | Đúng | Đã ghép đúng cạnh với chiều dày |
| Bước nhảy của φ loại c tại λ̄ = 0,4 | Đúng | Đã bỏ, dùng (7) và chặn φ ≤ 1 |
| Chữ I cán h > 500 mm dùng loại a; (F.4) cho thép cán | Đúng theo tiêu chuẩn | Giữ nguyên: ứng dụng không phân biệt được thép cán với thép hàn từ dữ liệu ETABS. Thiên về an toàn |
| Hệ số cx, cy trong (119), (120) | Đúng theo tiêu chuẩn | Giữ bằng 1 vì ứng dụng tính đàn hồi (cấp 1). Thiên về an toàn |

## 3. Các mục nhóm A đồng ý và đã sửa

| Mục | Nội dung đã sửa |
|---|---|
| **A2** Cánh hộp | Dùng (132) khi m ≤ 5, nội suy tới (97) khi 5 < m ≤ 20. λ̄x = 2, mx = 5 cho 1,005 như góp ý. Uốn quanh y (my ≥ 0,1) xét thêm bản bụng là bản chịu nén |
| **A3** Công xôn | Thêm Bảng F.2, k = 8, hm = h − tf. Mặc định chọn dòng bất lợi (lực đầu mút đặt ở cánh kéo); người dùng đổi được. Áp dụng cả cho đoạn đầu thừa của dầm |
| **A4** Một cánh giữ liên tục | Không còn bỏ qua (110) và (115). Cánh tự do chịu nén: lấy trị số nhỏ hơn giữa c theo 9.2.5 và cmax theo (D.4), φb tính như không có liên kết. Cột không biết cánh nào được giữ nên xét trường hợp bất lợi |
| **A5** Mx để tính c | Đoạn có một đầu tự do lấy mô men lớn nhất trên đoạn, bao trùm mô men ở ngàm |
| **A6** Độ mảnh giới hạn | α xét cả φe, c·φy, φexy. Kiểm tra 210 − 60α cho dầm và xà khi mx ≤ 20. Cột chính xác định theo cả chuỗi cột xuống móng |
| **A8** Hệ số nâng 1,25 | Bỏ γc, dùng A nguyên. Chỉ áp dụng khi độ mảnh 10.4 là điều kiện quyết định |
| **A10** Bước sườn | Khi chưa khai sườn, lấy a bằng nhịp, không lấy Ly |
| **A11** 8.4.4 b) | Chỉ miễn khi b/t ≤ 35, 1 ≤ h/b ≤ 6 (h là khoảng cách trục hai cánh) và ứng suất do My không quá 1 % cường độ |

## 4. Các mục nhóm B, C đồng ý và đã sửa

| Mục | Nội dung đã sửa |
|---|---|
| **B1** Ống tròn | Thêm 11.2: điều kiện r/t, (153), (155). Khi mef > 20 không còn dùng (108) |
| **B2** Hộp | Thêm (31) khi nén đúng tâm. Hộp chịu uốn kiểm tra cả cánh và bụng, kể cả khi chỉ có My |
| **B3** Dầm chữ C | Thêm kiểm tra cục bộ cánh (96) và bụng (8.5.1, (79)), vận dụng như dầm chữ I |
| **B4** Sườn cứng, bụng mảnh | Cảnh báo khi λ̄w > 3,2 (dầm) và λ̄w ≥ 2,3 (cột). λ̄w > 6√(fyd/σ) báo không đạt; chưa tính theo K.2 |
| **B5** Nén uốn hai phương | Kiểm tra từ my > 0,01. My lấy trên đoạn theo phương y |
| **B6** Vật liệu | Hậu tố JR, J0, J2, K2 dùng γm = 1,10. Cảnh báo khi ống, hộp dùng γm < 1,10 và khi chiều dày vượt bảng. Thêm Q345, GS540. Không tự nâng γm cho ống vì ETABS không cho biết ống tạo hình nóng hay nguội |
| **C2** σc | Chia γc, chặn trên bằng fyf, dùng mô men của đoạn cho khớp với mx. Vẫn cộng ứng suất do lực nén, thiên về an toàn |
| **C3** mef,y > 20 | Xét riêng từng mặt phẳng, không còn miễn (108), (110) khi mef,x ≤ 20 |

## 5. Lỗi tìm thêm trong lúc rà soát

1. **Dầm công xôn giữ cột:** dầm mái đua từng được tính là giữ xoay cho cột, làm μ nhỏ hơn thực tế (một trường hợp 1,09, đúng phải là 2,0). Đã sửa.
2. **Cánh chữ C nén lệch tâm:** thiếu (133), (134) của Bảng 24. Đã thêm; (134) áp dụng cả cho chữ I khi có My.

## 6. Điểm đề nghị người góp ý xem lại

1. **Công thức (D.3):** bản in ghi (α − ay/b)², trong khi α = ay/b, nên số hạng này luôn bằng 0. Chúng tôi cho rằng số bị trừ phải là độ lệch tâm tương đối, bằng 0 khi nén đúng tâm, nên dùng α².
2. **Bảng D.6, loại 5:** mẫu số của ω in là (6η1 + η1)². Thay Ix của D.6.3 và Iω của tiết diện chữ C vào ω = Iω/(Ix·b²) thì mẫu số phải là (6η1 + 1)². Chúng tôi dùng (6η1 + 1)².
3. **Công thức (D.4):** tử số có Ix/Iy, cho trị số lớn hơn nhiều so với nghiệm đàn hồi của dầm có cánh kéo được giữ liên tục. Vì vậy ứng dụng không dùng riêng (D.4) khi cánh tự do chịu nén.

Nếu có bản gốc SP 16.13330 hoặc đính chính của TCVN 5575:2024, mong được đối chiếu giúp ba điểm này.

## 7. Kiểm chứng sau khi sửa

- 32 kiểm thử tự động đều đạt, trong đó có các ví dụ số của A1, A2, A3.
- Các công thức trình bày trong thuyết minh được so với kết quả tính trên 12.000 trường hợp ngẫu nhiên (chữ I, hộp, ống, chữ C, thép góc), không có sai lệch.
- Tính lại 1.466 công thức trong tệp Excel mẫu bằng LibreOffice: khớp toàn bộ.
- Ảnh hưởng trên mô hình mẫu 123 thanh thép:

| Mác thép | Không đạt trước khi sửa | Không đạt sau khi sửa | Trong đó không đạt độ bền, ổn định |
|---|---|---|---|
| SS400 | 106 | 106 | 71 → 72 |
| SM490 | 87 | 93 | 50 → 54 |

**Giới hạn:** mô hình mẫu không có ống, hộp hay bụng dầm mảnh. Các phần đó mới được kiểm bằng số liệu tự tạo, chưa thử trên công trình thật.

## 8. Trả lời phần E của góp ý (17/12/2026)

**Phiên bản đã sửa:** commit [`b59305b`](https://github.com/danhtran-code/Steel-Structural-Design/commit/b59305b), đang chạy trên trang web.

Cảm ơn đã xác nhận ba lỗi in ở (D.3), Bảng D.6 và (D.4). Cả hai điểm tồn đọng ở E.4 đều đúng và đã sửa. Lưu ý về mái dốc ở E.2 cũng đã được xử lý.

| Điểm góp ý | Ý kiến | Xử lý |
|---|---|---|
| **E.4.1** Tử số của (D.4) | Đúng. Chúng tôi dẫn lại độc lập và ra cùng kết quả | `cFlange` dùng 2 + α/9,87, có chú thích lỗi in. Kiểm thử mới xác nhận cmax luôn không nhỏ hơn nghiệm đàn hồi của thanh không có liên kết |
| **E.4.2** Thứ tự xét `kf` | Đúng | Võng và chuyển vị ngang được tính trước khi quyết định nâng giới hạn bản cánh |
| **E.2, A1** Mái dốc trên 22,5° | Đúng: hai nửa xà không được nối chuỗi, μ của cột có thể nhỏ hơn thực tế | Thêm cảnh báo "Mái dốc lớn" và hướng dẫn nhập μx, Lx. Chưa tự động tính |

### Khác với đề xuất ở E.4.1

Góp ý đề nghị φy = φy0·cmax. Chúng tôi tra φ theo độ mảnh quy đổi λ̄y/√cmax. Lý do: cmax là tỉ số lực tới hạn đàn hồi, nên khi độ mảnh nhỏ, nhân thẳng vào φ làm khả năng chịu lực tăng quá mức. Cách tra này luôn cho trị số không lớn hơn phép nhân.

Với tiết diện I 600×400×16×12, fyd = 213,6 MPa, nén đúng tâm:

| Ly | φy0 | cmax | φy ở commit `0a878df` | φy0·cmax | φy hiện nay |
|---|---|---|---|---|---|
| 3 m | 0,896 | 1,096 | 1,000 | 0,982 | 0,902 |
| 9 m | 0,543 | 1,286 | 1,000 | 0,698 | 0,610 |

Ở Ly = 9 m, góp ý nêu φy0 ≈ 0,35 và cmax = 1,24, còn chúng tôi tính được 0,543 (λ̄y = 3,11, đường cong c) và 1,286. Phần chênh của cmax có thể do It: ứng dụng dùng hệ số 1,29 cho chữ I. Chênh lệch này không làm đổi kết luận.

### Sửa thêm cùng nhóm lỗi

1. **Cánh được giữ chịu nén:** c trong (110) cũng lấy theo độ mảnh quy đổi. φey trong (115) trước đây tra với λ̄y = 0, nay tra với λ̄y/√cmax.
2. **Cánh tự do chịu nén:** áp dụng mức chặn c ≥ 0,3 của 9.2.5 cho cả cmax. Nếu không, thanh có liên kết lại yếu hơn thanh không có liên kết.
3. **Chữ C giữ một cánh, chịu nén:** trước đây lấy φy = 1, thiên về không an toàn. Nay dùng φy như thanh không có liên kết, vì tiêu chuẩn không có công thức cho trường hợp này.

### Kiểm chứng

- 35/35 kiểm thử đạt, gồm so khớp công thức thuyết minh trên 12.000 trường hợp ngẫu nhiên.
- Mô hình mẫu 123 thanh: số thanh không đạt không đổi (SS400: 106, SM490: 93). Khi bật "Một cánh giữ liên tục" cho mọi nhóm, mức sử dụng theo (6), (110), (115) có tăng nhưng không phải điều kiện quyết định.
- Các trị số TCVN 2737:2023 trong phần hướng dẫn nhập liệu đã đối chiếu với bản đầy đủ của tiêu chuẩn, không có sai lệch.
