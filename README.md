# Kiểm tra kết cấu thép theo TCVN 5575:2024

Web app đọc tệp XML xuất từ bảng của ETABS (mô hình và kết quả), kiểm tra cấu kiện thép theo TCVN 5575:2024 và xuất thuyết minh Excel, PDF. Nội lực và chuyển vị lấy nguyên từ ETABS, app không giải lại mô hình. Mọi thứ chạy trong trình duyệt, tệp không gửi đi đâu.

## Chạy

    node serve.mjs        # rồi mở http://localhost:8080

Không cần cài gói. Có thể đưa `index.html`, `css/`, `js/`, `vendor/`, `fonts/` lên bất kỳ máy chủ tĩnh nào.

## Cách dùng

1. Trong ETABS: chạy phân tích, vào *File → Export*, chọn mục xuất bảng dữ liệu ra XML, đánh dấu **tất cả** bảng đầu vào (Model Definition) và kết quả (Analysis Results), chọn **tất cả** trường hợp tải và tổ hợp, lưu thành một tệp `.xml`. App tự lấy phần cần dùng (bắt buộc có Element Forces; cần Joint Displacements để kiểm tra võng).
2. Thả tệp `.xml` vào trang.
3. Tab **Thông tin bổ sung**: những gì ETABS không có (mác thép, tải tính toán hay tiêu chuẩn, khoảng cách giằng, γc, giới hạn võng, γn). Ô có ít lựa chọn là danh sách chọn. Ô nền vàng là giá trị thường dùng app điền sẵn; sửa hoặc bấm xác nhận. Báo cáo ghi rõ mục nào chưa xác nhận. Mở "Cách nhập và nơi tra" dưới mỗi ô để xem giá trị theo từng trường hợp và điều khoản.
4. Tab **Tham số nhóm**: đặt riêng cho từng loại tiết diện nếu cần; bấm tên cột có dấu ? để xem hướng dẫn. Kiểm tra tab **Tổ hợp tải trọng**, điền **Thông tin thuyết minh**, rồi xuất.

## Phạm vi

- Chữ I hai trục đối xứng (kể cả chiều cao thay đổi), ống tròn, hộp, chữ C, thép góc đơn. Bê tông và loại khác được bỏ qua và ghi rõ trong báo cáo.
- Độ bền đàn hồi (cấp 1), ổn định nén đúng tâm, nén uốn, ổn định tổng thể khi uốn, ổn định cục bộ, độ mảnh, độ võng, chuyển vị ngang.
- Nén + uốn của thép góc và chữ C: cộng tuyến tính, kiểm tra bổ sung thiên về an toàn, không phải công thức của tiêu chuẩn.
- μ của cột theo Bảng 32, coi khung là khung tự do (có chuyển vị ngang); phân biệt một tầng và nhiều tầng, cột biên và cột giữa. Đoạn công xôn: φb theo Bảng F.2.
- "Một cánh giữ liên tục": dầm, xà coi cánh trên được giữ; đoạn nào cánh dưới chịu nén thì vẫn kiểm tra như không có liên kết. Cột không biết cánh nào được giữ nên luôn xét trường hợp bất lợi. Chữ I: φ tra theo λ̄y/√cmax, cmax theo (D.4) với tử số 2 + α/9,87 (bản in ghi 1 + Ix/Iy + α/9,87, không khớp nghiệm đàn hồi). Chữ C: khi nén không được tăng φy.
- Khi tải trong ETABS là tải tính toán, võng và chuyển vị được chia cho hệ số γf mặc định của TCVN 2737:2023 (gió 2,1; hoạt tải 1,3…). Tải lập với hệ số khác thì phải sửa bảng này.
- Xà mái dốc trên khoảng 22° không được nối qua đỉnh nóc; app cảnh báo, cần nhập μx, Lx.
- Thanh tiết diện thay đổi: áp dụng công thức của tiết diện không đổi cho từng mặt cắt, là phép tính gần đúng.
- Chỉ cảnh báo, không thiết kế sườn cứng. Bụng dầm quá mảnh (λ̄w > 6√(fyd/σ), Phụ lục K.2) báo không đạt.
- Kiểm tra tại các mặt cắt (station) ETABS xuất ra. Độ võng giữa hai nút tích phân từ biểu đồ M3 của ETABS.
- Không gồm: liên kết, bản đế, bu lông neo, móng, cầu trục, mỏi, động đất, xoắn kiềm chế, P–Δ, thép tạo hình nguội.
- Mới thử với một tệp XML của ETABS 18.1.1. Tên cột của bảng giải phóng liên kết (Releases) và thép ống chưa đối chiếu được với tệp thật.

## Mã nguồn

| Tệp | Nội dung |
|---|---|
| `js/etabs-xml.js` | Đọc XML: mô hình, nội lực, chuyển vị; đối chiếu tổ hợp |
| `js/mesh.js`, `js/section.js` | Sơ đồ nối thanh, đặc trưng tiết diện |
| `js/tcvn.js`, `js/tcvn-lc.js` | Công thức TCVN 5575:2024; thép góc và chữ C |
| `js/design.js` | Thông tin bổ sung, chiều dài tính toán, nhóm, vòng lặp kiểm tra, cảnh báo |
| `js/calc.js` | Diễn giải từng bước, dùng chung cho Excel, PDF và giao diện |
| `js/help.js` | Danh sách ô nhập và hướng dẫn: giá trị theo trường hợp, điều khoản TCVN 5575:2024, TCVN 2737:2023 |
| `js/report-*.js` | Xuất thuyết minh |
| `tools/edb/` | Bộ đọc `.EDB` và bộ giải khung cũ, chỉ để kiểm chứng, app không dùng |

## Kiểm chứng

    npm test
    node tools/report_dump.mjs "ref/<tệp>.xml"     # xuất Excel không cần trình duyệt

`ref/` chứa tiêu chuẩn có bản quyền và mô hình của công trình, không đưa lên git.
