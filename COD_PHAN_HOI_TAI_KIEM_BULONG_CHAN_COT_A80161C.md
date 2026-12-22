# Phản hồi tái kiểm tra liên kết bu lông và chân cột — `a80161c`

Đối chiếu với [phản hồi của bên lập trình](PHAN_HOI_TAI_KIEM_BULONG_CHAN_COT.md) và [báo cáo tái kiểm tra COD](COD_BAO_CAO_TAI_KIEM_BULONG_VA_CHAN_COT_TCVN_5575_2024.md), ngày 18/12/2026.

## Kết luận

**Xác nhận các ca NEO-01 đến NEO-05 đã được xử lý. Chưa thể đóng NEO-06.** Ca chân cột chịu nhổ, uốn và cắt vẫn được app và Excel báo **Đạt** vì sức kháng ma sát tính ra âm và tạo tỷ số kiểm tra âm. Phần kiểm tra trạm ETABS và cấu tạo khi lực đổi phương cũng còn ca lọt.

Đã chạy `node tests/core.test.mjs`, kết quả **42/42 đạt**. Chạy lại XML ETABS mẫu cho 17 nhóm liên kết bu lông, trong đó một nhóm không đạt cấu tạo, và 2 nhóm chân cột ngoài phạm vi do uốn hai phương (`K` theo phương xét lần lượt 0,988 và 0,879). Đã xuất và đọc lại kết luận Excel cho ca ma sát, chốt chống cắt và mô men xoắn. Kiểm tra Excel ở đây đọc giá trị kết luận do app lưu trong tệp, chưa tính lại bằng Excel/LibreOffice. Chưa kiểm tra lại PDF và giao diện trình duyệt ở đợt này.

## Kết quả đối chiếu theo từng mục

| Mục | Phản hồi COD |
|---|---|
| T01 | **Đã sửa một phần.** Ca chỉ có trạm giữa thanh bị loại. Nếu trong cùng một tổ hợp có một bước đúng đầu thanh và một bước bị loại, nhóm vẫn có thể báo đạt. Dung sai cũng chưa xác minh được mặt cắt tương ứng với end offset thực tế. Xem R02. |
| T02 | **Xác nhận sửa ca đã báo.** Chọn `V2` với `V3 = 500 kN` hiện trả ngoài phạm vi. Ngưỡng `max(1 kN, 10%)` là giả thiết của app. Khi cả hai thành phần tạo lực trượt trên mặt bích, xét hợp lực hoặc kiểm tra riêng trước khi kết luận. |
| T03 / E2.1 | **Xác nhận sửa điều kiện hình học của ca cũ.** Cánh rộng 75 mm, `c = 45 mm` đã bị đánh dấu ngoài phạm vi (5). Xu hướng tăng `γc1` từ 1 đến 4 bu lông chỉ mô tả các cột đã có trong Bảng 6. Chưa có căn cứ từ xu hướng đó để kết luận dùng cột 4 cho `n > 4` luôn thiên về an toàn. |
| BL-03 | **Đã bổ sung lưu ý** cho tải động với `δ = 2 mm`. Chấp nhận đây là giả thiết để tính sức kháng, giữ ghi chú khi lập hồ sơ đối chiếu Bảng 45. |
| BL-06 | **Giữ cách tính hiện tại trong phạm vi đã nêu.** Cách dùng toàn bộ lực dọc cho kết quả bảo thủ về phía nội lực nếu lực tại tiết diện giảm yếu chỉ giảm do ma sát. Điều 14.3.11 nêu cả việc kể đến phần nội lực truyền qua ma sát và lựa chọn diện tích theo loại tải. Cần có tài liệu diễn giải hoặc ví dụ tính nếu khẳng định `1,18An` bao hàm đầy đủ hiệu ứng này cho mọi trường hợp, nhất là tải động dùng `An`. |
| BL-07 | **Đã sửa bước bu lông.** Khi chọn cả hai phương, `s` lấy bước nhỏ hơn. Khoảng cách mép vẫn xét `a` là dọc lực và `c` là ngang lực ở mọi tổ hợp. Ca R03 vẫn lọt. |
| BL-08 | **Xác nhận sửa công thức.** Đường chéo lưới là cận trên của chiều dài chiếu theo mọi hướng. Thuyết minh vẫn ghi “lấy lớn hơn giữa hai phương của lưới”, cần đồng bộ với công thức đường chéo. |
| NEO-01 / CC-A3 | **Xác nhận sửa ca quanh `N = 0`.** Với S355 thay cho cấp 8.8 đã bỏ, tại `M3 = 500 kN·m`, `x ≈ 267,59 mm`, `P ≈ 615,45 kN/neo` ở hai phía của `N = 0`, `K ≈ 2,153`. Kết quả này xác nhận tính liên tục của ca đã báo. Bước nhảy của `K` bê tông tại ranh giới hết lực kéo cần được hiểu cùng đại lượng kiểm tra của từng nhánh. |
| NEO-02 / CC-A6 | **Xác nhận sửa ca uốn hai phương và chân khớp có mô men đáng kể.** Còn ca xoắn bị bỏ qua, xem R04. Đồng ý giữ cả hai nhóm chân cột XML mẫu ngoài phạm vi cho đến khi có mô hình uốn hai phương được kiểm chứng. |
| NEO-03 | **Xác nhận sửa.** Ca `V2 = 500 kN` giao cho chốt cho trạng thái ngoài phạm vi và Excel ghi “CHƯA KẾT LUẬN”. Nên giới hạn hoặc ghi điều kiện áp dụng cho dòng lực siết (L.6)–(L.7) trong trường hợp lực cắt giao hoàn toàn cho chốt. |
| NEO-04 | **Xác nhận sửa.** Ca M42 tải động cho `K1 = 0,841`, `K mỏi = 1,076` và không đạt. |
| NEO-05 / CC-A2 | **Xác nhận sửa ca M24.** Neo thẳng M24 lắp sau có giới hạn 240 mm và H = 180 mm không đạt. Với ngoại lệ bắt buộc tại L.2, app kiểm tra `H ≥ 20d` của neo đầu côn nhưng chưa có dữ liệu xác nhận phương pháp lắp bằng rung. |
| NEO-06 / CC-A5 | **Chưa đóng.** Đã thêm lực siết, kiểm tra giới hạn `φb` và xử lý khi không còn vùng tiếp xúc. Ca R01 cho thấy còn vùng tiếp xúc không bảo đảm mẫu số (L.9) dương. Phạm vi về phương trượt và lực dọc nhỏ nhất vẫn cần thể hiện trong kết luận. |
| NEO-07 / CC-B2 | **Đã cải thiện nhận dạng hai đầu và giải phóng mô men.** Cần kiểm chứng ánh xạ I/J cho cột nhập ngược chiều, xem R05. Gối liên kết nửa cứng và chân đế nhiều nhánh vẫn cần tính riêng. |
| CC-A1 / CC-B1 | **Xác nhận đã bổ sung điều 8.6 và chặn các ca hình học chính.** Chấp nhận dạng (100) và cách ghép `γc` đã nêu trong phạm vi các sơ đồ tương ứng. Chưa xác nhận bao đủ các ô bản thực và điều kiện nén cục bộ, xem R06. |
| CC-A4 / CC-B3 / CC-B4 | Đã thấy trong mã việc bỏ hai cấp bu lông neo 5.6/8.8, thử tăng kích thước bản đế và thêm M16, B12,5. Neo tháo được có bản neo vẫn nằm ngoài phạm vi. |
| E2.2 / E2.3 | Bảng báo cáo trong mã đã bổ sung cột M2 cho lựa chọn M23 và cột đơn vị trong bảng cấu tạo. Bảng Excel độc lập vẫn chờ cập nhật. |

Nguồn đối chiếu: [TCVN 5575:2024, Điều 7.1.1.3](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=28) · [Điều 8.6](https://kiemdinhcuulong.com/wp-content/uploads/2026/01/tcvn-5575-2024-thiet-ke-ket-cau-thep.pdf#page=62) · [Điều 14.2–14.3](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=106) · [Phụ lục L](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=228).

## Các điểm cần bên lập trình phản hồi

### R01 — Sức kháng ma sát âm vẫn cho kết luận đạt

**Ưu tiên cao.** Bản đế SS400, 600 × 400 × 40 mm, cột I300 × 200 (`tf = 12 mm`, `tw = 8 mm`), bê tông B20, `φb = 1`, tải tĩnh. Bố trí 4 neo chữ L M30 S235, 2 neo mỗi bên, tim neo cách mép bản đế 60 mm, bước trong hàng 280 mm, chiều sâu ngàm 600 mm và tim neo cách mép móng 150 mm. Chọn ma sát và đặt lực nhổ 100 kN, `M3 = 25 kN·m`, `V2 = 500 kN`. App tính `MA = 1 kN·m`, `x = 0,403 mm`, nên đi vào nhánh (L.9). Với `Nc = −100 kN` và `n·Asa·fba/4 = 50,49 kN`, sức kháng trong mẫu số là `0,25 × (50,49 − 100) = −12,3775 kN`. App trả `K3 = −40,396`, `K tổng = 0,530` và **Đạt**. Excel cùng ca ghi **ĐẠT**.

Cần kiểm tra riêng dấu của sức kháng theo (L.9). Khi `V > 0` và sức kháng bằng 0 hoặc âm, kết quả phải không đạt hoặc chưa đủ điều kiện dùng ma sát. Khi `V = 0`, xử lý kết quả hữu hạn, kể cả tại mẫu số bằng 0. Đề nghị thêm ca mẫu số dương, bằng 0 và âm cho cả app và Excel. Kiểm tra tiếp điều kiện phương trượt so với mặt phẳng uốn của L.4.10 và tránh ghi lực siết như trị số dùng chung khi lực cắt giao cho chốt hoặc nằm ngoài miền áp dụng. [Mã kiểm tra (L.9)](js/base.js#L108-L119) · [TCVN 5575:2024, L.4.8–L.4.10](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=231)

### R02 — Chỉ một bước có trạm gần đầu thanh vẫn đủ để đánh dấu cả tổ hợp hợp lệ

**Ưu tiên cao.** Thanh dài 4.000 mm, kiểm tra đầu I. Cùng tổ hợp ULS, bước `Max` có trạm 0 mm và `P = 20 kN`, bước `Min` chỉ có trạm 1.500 mm và `P = −500 kN`. App bỏ bước `Min`, nhưng `missing = 0` và báo **Đạt**. Ngoài ra, trạm duy nhất ở 599 mm vẫn được chấp nhận cho đầu I của thanh này dù chưa biết end offset. Cần theo dõi từng bước kết quả bị loại và đối chiếu với mặt cắt đầu thanh hữu hiệu, hoặc đánh dấu chưa xác minh được trạm khi chỉ có dung sai ước lượng. CSI xác nhận nội lực đầu thanh có end offset được xuất tại mặt trong của offset. [Mã đọc trạm và trạng thái](js/bolt.js#L265-L289) · [Tài liệu ETABS về end offset](https://docs.csiamerica.com/help-files/etabs/Menus/Assign/Frame/End_Length_Offset.htm)

### R03 — Chọn cả hai phương lực vẫn bỏ qua mép dọc của phương thứ hai

Nhóm cắt 2 × 2 M16, lỗ 18 mm, bước 60 mm hai phương, cấp chính xác B, `a = 40 mm`, `c = 22 mm` tại mép cán. Chọn phương lực thay đổi theo tổ hợp. App cho cấu tạo đạt và `γb2 = 1`, vì vẫn so `c` với `1,2d`. Khi lực tác dụng dọc về mép này, 22 mm nhỏ hơn cả giới hạn rút gọn `1,5d = 27 mm` đang dùng. Cần xét cặp khoảng cách đến mép theo từng phương, bao gồm cả yêu cầu ngang phương lực tương ứng, rồi lấy sức chịu ép mặt bất lợi. [Tính γb2](js/bolt.js#L87-L97) · [Kiểm tra mép và bước](js/bolt.js#L185-L189) · [TCVN 5575:2024, Bảng 43–44](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=106)

### R04 — Mô men xoắn chưa vào sơ đồ nhưng vẫn có kết luận đạt

Ca chân cột có duy nhất `T = 200 kN·m`, các thành phần khác bằng 0, trả **K = 0, Đạt** cả trong app và Excel. `endForces()` đã nhận T từ ETABS, còn `base.check()` không đọc thành phần này. Cần đánh dấu ngoài phạm vi nếu chưa có sơ đồ truyền xoắn, đồng thời đưa T vào báo cáo để người kiểm tra biết nội lực đang chờ xử lý. [Đọc T từ ETABS](js/bolt.js#L267-L273) · [Phân loại nội lực ngoài sơ đồ chân cột](js/base.js#L86-L99)

### R05 — Cần xác minh I/J khi thứ tự cột trong ETABS bị đảo

Phát hiện qua đọc mã. Bộ nhập XML đổi nút I/J nếu cột có đầu I cao hơn J, nhưng giữ `relI/relJ` theo thứ tự gốc và giữ trạm kết quả theo thứ tự ETABS. Sau đó nhận dạng chân cột dùng I/J sau khi đổi nút để chọn giải phóng đầu thanh và trạm nội lực. Với cột có I gốc ở trên và gối ở J gốc, điều này có thể lấy trạm ở đỉnh để tính chân. Cần giữ ánh xạ đầu gốc hoặc biến đổi đồng bộ các dữ liệu phụ thuộc. Thêm XML có I gốc cao hơn J, mô men đầu thanh khác nhau và giải phóng ở một đầu để xác nhận. [Chuẩn hóa I/J](js/etabs-xml.js#L73-L83) · [Đọc trạm kết quả](js/etabs-xml.js#L108-L116) · [Nhận dạng chân cột](js/base.js#L149-L160)

### R06 — Chốt phạm vi Điều 8.6 và điều kiện kiểm tra nén cục bộ

Điều 8.6.2 yêu cầu xác định `Mmax` từ các phần bản thực tế. Điều (102) nêu hai mô men theo hai phương của ô kê bốn cạnh và điều (103) còn được dùng cho ô kê hai cạnh hợp góc với kích thước quy đổi theo đường chéo. App hiện tính phần công xôn theo hai phương và một ô giữa cột I/hộp. Cần liệt kê các ô thực tế được mô hình hóa, kể cả khi xoay phương uốn và áp lực chỉ phủ một phần ô. Nếu chỉ chọn `Ma` cho ô kê bốn cạnh, ghi cơ sở `Ma` chi phối kiểm tra đang thực hiện. Giữ kiểm tra uốn do lực kéo neo là phép tính bổ sung với giả thiết công khai. [Mô hình bản đế](js/base.js#L73-L82) · [Tính mô men bản đế](js/base.js#L120-L128) · [TCVN 5575:2024, Điều 8.6](https://kiemdinhcuulong.com/wp-content/uploads/2026/01/tcvn-5575-2024-thiet-ke-ket-cau-thep.pdf#page=62)

Đã có kiểm tra miền `1 ≤ φb ≤ 2,5`. Chấp nhận `ψ = 1` khi áp lực cục bộ được mô hình hóa là đều trên diện tích thực sự chịu nén. Khi ứng suất không đều trên diện tích xét, cần xác định lại điều kiện và hệ số theo 8.1.5 của TCVN 5574:2018. Giá trị `φb` người dùng nhập cần có căn cứ diện tích chịu nén và diện tích phân tán thực tế trong hồ sơ. [TCVN 5574:2018, Điều 8.1.5](https://www.rds.com.vn/TCXD1/TCVN5574-2018.pdf#page=78)

## Phản hồi về đề xuất uốn hai phương

Đồng ý giữ trạng thái **ngoài phạm vi sơ đồ** cho hai nhóm chân cột trong XML mẫu. Chưa đồng ý coi việc cộng `ΔP` đàn hồi do M2 vào kết quả (L.5) theo M3 là phương pháp đã chứng minh thiên về an toàn. M2 có thể thay đổi hình vùng tiếp xúc, vị trí hợp lực nén, neo góc chi phối và phản lực `q` dùng tính bản đế. Nếu triển khai gần đúng, đề nghị nêu miền áp dụng và đối chiếu với sơ đồ cân bằng `N–M2–M3` có bê tông chỉ chịu nén và neo chịu kéo. Nên có ca đối xứng, ca xoay 90°, ca một mô men bằng 0 và ca kéo–uốn mất tiếp xúc. [TCVN 5575:2024, L.4.5–L.4.7](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=230)

Đề nghị ưu tiên R01 trước khi dùng kết luận đạt của kiểm tra ma sát. Khi phản hồi các mục còn mở, ghi commit, dữ liệu thử và kết quả trên app lẫn Excel khi có liên quan.
