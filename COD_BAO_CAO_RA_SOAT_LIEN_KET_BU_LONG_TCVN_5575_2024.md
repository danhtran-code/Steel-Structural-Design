# Báo cáo rà soát kiểm tra liên kết bu lông theo TCVN 5575:2024

| Thông tin | Nội dung |
|---|---|
| Dự án | Steel Structural Design |
| Ngày rà soát và cập nhật | 18/12/2026 |
| Phiên bản rà soát ban đầu | `9d5d4a8` |
| Phiên bản tái kiểm tra | `e9e8327`, gồm mô-đun chân cột từ `e74a578` |
| Phạm vi | Liên kết bu lông, bu lông neo chân cột, cấu tạo và kết luận trên giao diện, Excel, PDF |

## Kết quả cập nhật sau phản hồi

**Liên kết bu lông đã khắc phục phần lớn ca cũ. Phần chân cột vẫn có thể kết luận “Đạt” khi còn thiếu phép kiểm tra cần thiết.** Đã xác nhận **42/42 kiểm thử hiện có đạt**, gồm các ca hồi quy GEM/COD và tệp ETABS mẫu. Các phát hiện dưới đây đến từ ca kiểm tra bổ sung. Riêng ca chốt chống cắt đã xuất Excel và đọc lại kết luận. [Phản hồi của bên lập trình](PHAN_HOI_GOP_Y_BULONG_GEM_COD.md) · [Báo cáo tái kiểm tra chi tiết](COD_BAO_CAO_TAI_KIEM_BULONG_VA_CHAN_COT_TCVN_5575_2024.md)

### Liên kết bu lông

| Mục | Kết quả trên bản `e9e8327` |
|---|---|
| BL-01 | Đã chặn kết luận đạt cho nhóm một bu lông chịu mô men trong mặt phẳng nhóm. |
| BL-02 | Đã báo thiếu ba cặp vị trí–tổ hợp trong ca cũ và xét cấu tạo trong kết luận Excel. Còn trường hợp có bản ghi ETABS nhưng thiếu nội lực tại đúng trạm đầu thanh (T01). |
| BL-03 | Đã loại cấp 5.6 và 5.8 cho liên kết ma sát và mặt bích. Với tải động, khe hở 2 mm vẫn dùng `γh` của cột 3–6 mm theo giả thiết đã ghi trong thuyết minh. Cần thể hiện giả thiết này ở kết luận khi đối chiếu trực tiếp Bảng 45. |
| BL-04 | Đã chặn đạt khi `Nt ≥ Pb` và lực gây trượt dương. |
| BL-05 | Đã xử lý dấu mô men chính cho mặt bích một phía và bổ sung lựa chọn xét `M2 + M3`. Còn trường hợp thành phần lực cắt không được chọn bị bỏ qua, ví dụ chọn `V2` nhưng chỉ có `V3 = 500 kN` vẫn cho `K = 0` (T02). |
| BL-06 | Đã chặn `An ≤ 0` và dùng `fud/1,3` khi `fy > 440 MPa`. Phép kiểm tra thép góc đơn còn thiếu điều kiện hình học của công thức (5) (T03). Cần giải trình cách xác định lực dọc tại tiết diện giảm yếu theo 14.3.11. |
| BL-07 | Đã kiểm tra cấp chính xác đi cùng độ chênh lỗ và cho phép khoảng cách rút gọn khi xét hệ số ép mặt. Cần xác nhận khoảng cách áp dụng khi hướng tải thay đổi giữa các tổ hợp. |
| BL-08 | Ca một cột, sáu hàng đã cho `L = 400 mm` và `β = 0,98`. Cần làm rõ cách xác định `L` khi lực trượt xiên so với hai trục bố trí. |

### Bu lông neo chân cột

| Mục | Phát hiện trên bản `e9e8327` |
|---|---|
| NEO-01 | Giữ `M3 = 500 kN·m`, đổi lực dọc từ nén 0,001 kN về 0 làm kết quả chuyển từ **K = 1,093, Không đạt** sang **K = 0,925, Đạt**, do nhánh tính đặt vùng bê tông chịu nén bằng 0. |
| NEO-02 | Ca chỉ có mô men 200 kN·m ngoài phương được chọn vẫn trả **K = 0, Đạt**. Chọn bỏ qua mô men cũng có thể cho kết quả này mà không có cảnh báo. |
| NEO-03 | Ca giao lực cắt 500 kN cho chốt chống cắt tính riêng vẫn báo **Đạt** trên app và Excel dù chưa có kết quả kiểm tra chốt. |
| NEO-04 | Ca tải động đạt bền kéo theo (L.1) với **K = 0,841** nhưng vượt kiểm tra mỏi theo (L.2) với **K = 1,076**. App vẫn báo đạt. |
| NEO-05 | Neo thẳng M24 lắp sau trong móng B20 được app chấp nhận với chiều sâu **180 mm**. Ca đối chiếu theo (L.10) yêu cầu **240 mm** vì `m1 = 1`. |
| NEO-06 | Cần xác nhận điều kiện dùng (L.9) theo phương lực trượt, sơ đồ chân đế và lực dọc tương ứng. Cần kiểm tra cơ sở nhập hệ số nén cục bộ theo TCVN 5574:2018. |
| NEO-07 | Cần xác nhận gối được nhận dạng là chân cột thực, tính đúng theo giải phóng đầu thanh và làm rõ phạm vi kiểm tra cấu tạo, chốt, đường hàn và bê tông. |

Điều khoản đối chiếu, số liệu đầu vào và lệnh tái hiện có trong [báo cáo tái kiểm tra và bảng phản hồi](COD_BAO_CAO_TAI_KIEM_BULONG_VA_CHAN_COT_TCVN_5575_2024.md). Đợt cập nhật này ghi kết quả kiểm tra, chưa thay đổi mã nguồn hay bảng Excel độc lập.

## 1. Kết luận rà soát ban đầu

**Chưa đủ căn cứ kết luận mô-đun đáp ứng TCVN 5575:2024.** Công thức sức chịu lực cơ bản của một bu lông theo (186)–(188), tương tác cắt–kéo theo (190) và sức kháng trượt trên một mặt ma sát theo (191) có đúng dạng đại số. Các sai lệch ảnh hưởng đến kết luận nằm ở điều kiện áp dụng, phân phối nội lực, kiểm tra cấu tạo và xử lý trường hợp thiếu dữ liệu. Một số ca cho `K ≤ 1` dù sơ đồ tính chưa truyền được tải hoặc phép kiểm tra bắt buộc đã bị bỏ qua. [Mã tính sức chịu lực](js/bolt.js#L88-L105) · [TCVN 5575:2024, Điều 14.2–14.3](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=105)

`npm test` chạy đạt, gồm các ví dụ đối chiếu bảng tính Excel và kiểm tra trên tệp ETABS mẫu. Các ca biên dưới đây được chạy trực tiếp bằng mã tính của app. Phụ lục có lệnh tái hiện. Rà soát này chưa thay đổi mã nguồn.

## 2. Phát hiện và tiêu chí xác nhận sửa trên bản `9d5d4a8`

### BL-01 — Nhóm một bu lông vẫn báo đạt khi có mô men trong mặt phẳng nhóm

**Mức ưu tiên cao.** Khi `Σr² = 0`, app phát cảnh báo nếu có mô men nhưng vẫn tính `K` từ lực trực tiếp. Ca một bu lông, `M3 = 10 kN·m`, các nội lực còn lại bằng 0, cho `K = 0` và cấu tạo đạt. Theo sơ đồ phân phối ở 14.2.11–14.2.12, nhóm này không thể cân bằng mô men bằng các lực cắt phân phối cho bu lông. Cảnh báo chỉ được gắn vào bản ghi tổ hợp có `K` lớn nhất, nên có thể mất khi tổ hợp khác chi phối. [Phân phối lực và chọn tổ hợp](js/bolt.js#L129-L142) · [Kết quả từng vị trí](js/bolt.js#L229-L241) · [TCVN 5575:2024, Điều 14.2.11–14.2.12](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=106)

**Tiêu chí xác nhận sửa.** Ca trên phải có trạng thái vượt phạm vi sơ đồ tính hoặc không đạt. Trạng thái phải xuất hiện trên giao diện và báo cáo, kể cả khi một tổ hợp khác có `K` lớn hơn.

### BL-02 — Thiếu nội lực ETABS vẫn được tính là nhóm đạt

**Mức ưu tiên cao.** `endForces()` bỏ qua tổ hợp không có dữ liệu. `runJoint()` chỉ tăng `missing` khi vị trí thiếu toàn bộ tổ hợp. Ca có hai vị trí, hai tổ hợp ULS và chỉ một cặp vị trí–tổ hợp có dữ liệu cho `K = 0,263`, `missing = 1` và cấu tạo đạt. Giao diện vẫn tính nhóm vào số nhóm đạt. Excel và PDF cũng có thể tổng hợp `K` trên phần có dữ liệu mà không thể hiện mức độ thiếu. Riêng cột kết luận ở bảng tổng hợp Excel chỉ kiểm tra `K ≤ 1`, nên có thể ghi “ĐẠT” trong khi cột cấu tạo ghi “Không đạt”. [Xử lý dữ liệu](js/bolt.js#L222-L241) · [Tổng hợp trên giao diện](js/bolt-ui.js#L22-L27) · [Tổng hợp Excel](js/report-bolt.js#L55-L57) · [Tổng hợp PDF](js/report-bolt.js#L78-L83)

**Tiêu chí xác nhận sửa.** Theo dõi kết quả thiếu theo từng cặp vị trí–tổ hợp ULS. Hiển thị “Thiếu dữ liệu” nếu còn cặp bắt buộc chưa kiểm tra và ghi rõ những cặp bị thiếu. Khi dữ liệu đầy đủ, kết luận tổng hợp phải xét cả cường độ và cấu tạo. Các nhóm đã bật kiểm tra phải có trạng thái trong bảng tổng hợp, kể cả khi chưa có nội lực nào.

### BL-03 — Liên kết ma sát chấp nhận cấp bền và khe hở ngoài bảng

**Mức ưu tiên cao.** Danh sách cấp bền dùng chung cho mọi kiểu liên kết. Ca liên kết ma sát M20 cấp 5.6, `N = 10 kN`, cho `K = 0,590` và cấu tạo đạt. Điều 5.2.2.2 và 14.3.2 quy định cấp 8.8, 10.9 hoặc 12.9. Với tải động và `δ = 2 mm`, Bảng 45 không có ô tương ứng nhưng app vẫn tự chọn `γh = 1,70` cho bề mặt không gia công. [Chọn cấp bền](js/bolt.js#L247-L253) · [Chọn hệ số γh](js/bolt.js#L98-L102) · [TCVN 5575:2024, Điều 5.2.2.2](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=22)

**Tiêu chí xác nhận sửa.** Ràng buộc cấp bền theo loại liên kết và kiểm tra điều kiện Bảng 45 trước khi tra `γh`. Hai ca trên phải có thông báo nêu rõ lý do chưa thể kết luận đạt. Đối chiếu thêm chú thích về điều kiện bề mặt và phương pháp kiểm soát lực siết. [TCVN 5575:2024, Điều 14.3.2 và Bảng 45](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=108)

### BL-04 — Mặt bích vẫn có sức kháng trượt khi lực kéo đạt lực siết

**Mức ưu tiên cao.** App dùng `MAX(0.001, 1 − Nt/Pb)`. Điều 14.3.6 cho hệ số `1 − Nt/Pb`, bằng 0 tại `Nt = Pb`. Ca M20 cấp 8.8, `γc = 1`, `Nt = Pb = 109,76 kN` và lực cắt dương khoảng `0,034 kN` trên nhóm cho `K trượt = 0,50` và `K tổng = 1,00`. [Kiểm tra trượt khi bu lông chịu kéo](js/bolt.js#L140) · [TCVN 5575:2024, Điều 14.3.6](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=108)

**Tiêu chí xác nhận sửa.** Khi `Nt ≥ Pb` và lực gây trượt dương, phép kiểm tra ma sát phải không đạt. Xử lý riêng trường hợp lực gây trượt bằng 0 để kết quả trên app và Excel nhất quán.

### BL-05 — Mô hình mặt bích chỉ xét một phương và mất dấu mô men

**Mức ưu tiên cao.** `check()` chọn một trong `M2` và `M3`, lấy trị tuyệt đối và dùng một sơ đồ hàng bu lông chịu kéo. Ca mặt bích bất đối xứng cho cùng `Nt = 33,56 kN` với `M3 = +30` và `−30 kN·m`. Khi chọn `V2/M3`, ca chỉ có `V3/M2` khác 0 trả `K = 0`. Điều 15.9.7 yêu cầu xét sự làm việc không gian của mặt bích loại IIb và IIc và cho phép phương pháp gần đúng phù hợp. Công thức phân phối tuyến tính hiện tại là giả thiết mô hình của app. Để đánh giá toàn bộ nút theo 15.9.8–15.9.9 còn cần kiểm tra bản mặt bích, đường hàn và vùng cánh/bụng cột khi áp dụng. [Chọn nội lực và tính lực bu lông](js/bolt.js#L119-L127) · [Phạm vi mô hình trong thuyết minh](js/bolt.js#L280-L288) · [TCVN 5575:2024, Điều 15.9](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=119)

**Tiêu chí xác nhận sửa.** Nêu rõ miền áp dụng của mô hình gần đúng và điều kiện mà app có thể tự kiểm tra. Với mặt bích bất đối xứng, dùng dấu mô men để chọn đúng phía chịu kéo hoặc báo chưa hỗ trợ chiều tải đó. Khi có thành phần nội lực đáng kể ngoài sơ đồ, xử lý thành phần đó hoặc báo chưa đủ điều kiện kết luận. Ghi rõ phạm vi của kết luận nếu báo cáo chỉ kiểm tra nhóm bu lông.

### BL-06 — Phép kiểm tra tiết diện thực bị bỏ qua hoặc áp dụng ngoài điều kiện

**Mức ưu tiên cao.** Khi đã nhập bản rộng 18 mm, dày 8 mm và có một lỗ 18 mm trên tiết diện, `An = 0`. Điều kiện `Aef > 0` làm app bỏ hẳn `K4`. Với `N = 40 kN`, app vẫn trả `K = 0,526`. Với dữ liệu hợp lệ, kiểm tra hiện dùng `fyd` cho mọi mác thép. Điều 7.1.1.1 quy định thay `fyd` bằng `fud/γu` cho các trường hợp nêu tại điều này, gồm thép có `fy > 440 MPa`. Với giằng thép góc đơn nối qua một cánh, cần xét công thức (5) của 7.1.1.3 khi thỏa điều kiện áp dụng. [Tính diện tích thực](js/bolt.js#L107-L111) · [Điều kiện xuất K4](js/bolt.js#L141) · [TCVN 5575:2024, Điều 7.1.1](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=25)

**Tiêu chí xác nhận sửa.** Khi người dùng đã nhập kích thước kiểm tra, `An ≤ 0` phải báo hình học không hợp lệ. Xác định đúng biểu thức kiểm tra theo loại cấu kiện, cách liên kết và mác thép. Với liên kết ma sát, làm rõ cách xác định lực dọc tại tiết diện giảm yếu theo 14.3.11, kể đến phần nội lực truyền qua ma sát. [TCVN 5575:2024, Điều 14.3.11](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=109)

### BL-07 — Kiểm tra cấu tạo và hệ số ép mặt chưa nhất quán

**Mức ưu tiên trung bình.** App nhận cấp chính xác B với `δ = 0`, trong khi Chú thích 1 Bảng 43 quy định độ chênh dương cho cấp B. Ngược lại, phần tính sức chịu ép mặt có xét hệ số giảm `γb` theo Bảng 44, nhưng phần cấu tạo vẫn bắt buộc các khoảng cách thông thường của Bảng 43, kể cả trường hợp đủ điều kiện áp dụng Chú thích 4. Giá trị `s` dùng ở Bảng 44 đang lấy từ bước nhỏ nhất của bố trí, trong khi bảng định nghĩa `s` theo phương lực. [Đường kính lỗ và hệ số ép mặt](js/bolt.js#L78-L93) · [Kiểm tra cấu tạo](js/bolt.js#L145-L154) · [TCVN 5575:2024, Bảng 43–44](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=104)

**Tiêu chí xác nhận sửa.** Kiểm tra cấp chính xác và độ chênh đường kính cùng nhau. Xác định rõ phương lực khi chọn `a`, `s`, sau đó dùng nhất quán trong kiểm tra cấu tạo và tính ép mặt. Nếu triển khai bố trí rút gọn, kiểm tra điều kiện áp dụng và giới hạn dưới của khoảng cách trước khi nội suy `γb`.

### BL-08 — Chiều dài mối nối luôn lấy theo trục thanh

**Mức ưu tiên trung bình.** App dùng `L = (nc−1) × px`, trong khi 14.2.10 xác định khoảng cách hai bu lông ngoài cùng dọc theo lực trượt. Với một cột, sáu hàng cách nhau 80 mm, M20 và lực trượt dọc theo hàng, app tính `L = 0`, `β = 1` dù chiều dài theo phương lực là 400 mm. [Công thức chiều dài và β](js/bolt.js#L94-L96) · [TCVN 5575:2024, Điều 14.2.10](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf#page=106)

**Tiêu chí xác nhận sửa.** Tính `L` theo phương trượt của trường hợp áp dụng. Thêm ca kiểm tra theo hai phương bố trí, ca vượt ngưỡng `16d` và ca lực phân bố trên toàn chiều dài thuộc ngoại lệ của 14.2.10. Ghi rõ quy ước đường kính dùng trong biểu thức β.

## 3. Bảng phản hồi của bên lập trình

Đề nghị ghi trạng thái từng mục, kèm giải trình điều khoản hoặc giả thiết tính nếu có cách hiểu khác. Khi đã sửa, ghi commit và kết quả chạy lại ca tái hiện hoặc kiểm thử tương đương.

| Mục | Trạng thái | Giải trình hoặc nội dung sửa | Commit và kiểm thử |
|---|---|---|---|
| BL-01 | | | |
| BL-02 | | | |
| BL-03 | | | |
| BL-04 | | | |
| BL-05 | | | |
| BL-06 | | | |
| BL-07 | | | |
| BL-08 | | | |

## Phụ lục — Chạy lại các ca kiểm tra trên bản `9d5d4a8`

Chạy từ thư mục gốc của repo `Steel Structural Design` với Node.js. Các lực nhập bằng kN, mô men bằng kN·m và kích thước bằng mm.

```bash
node --input-type=module <<'NODE'
import { baseSol, check, detailing, runJoint, steps } from './js/bolt.js';

const base = baseSol({ kind: 'brace', geo: {} }, 'SS400');
const unloaded = { P: 0, V2: 0, V3: 0, T: 0, M2: 0, M3: 0 };
const friction = { type: 'slip', cls: '8.8', d: 20, a: 45, c: 35, st: 10, tout: 10 };
const endPlate = {
  ...friction, type: 'ep', ys: [300, 210], sym: false, vsel: 'V2', msel: 'M3',
};

function inspect(id, solution, forces) {
  const b = steps({ ...base, ...solution });
  const result = check(b, { ...unloaded, ...forces });
  const rows = Object.fromEntries(result.L.map(row => [row.k, row.v]));
  console.log(id, {
    K: result.K, detailingOk: detailing(b).every(row => row.ok),
    warnings: result.warn, Nt: rows.Nt, K1: rows.K1, K4: rows.K4,
    gammaH: b.V.gh, Pb: b.V.Pb, An: b.V.An, L: b.V.Lj, beta: b.V.beta,
  });
}

inspect('BL-01', { nc: 1, msel: 'M3' }, { M3: 10 });

const joint = { sol: base, ends: [{ k: 0, end: 'I' }, { k: 1, end: 'I' }] };
const combos = ['A', 'B'].map(name => ({ name, use: 'uls' }));
const oneResult = [{ x: [0], s: [20, 0, 0, 0, 0, 0] }];
runJoint(joint, (k, combo) => k === 0 && combo.name === 'A' ? oneResult : null, combos);
console.log('BL-02', {
  K: joint.K, detailingOk: joint.detOk, missingEnds: joint.missing,
  checkedEnds: joint.res.length,
});

inspect('BL-03 cấp 5.6', { ...friction, cls: '5.6' }, { P: 10 });
inspect('BL-03 tải động δ=2', { ...friction, dyn: true, dl: 2 }, { P: 10 });

const frictionEndPlate = { ...endPlate, type: 'epf', sym: true, ys: [300] };
const { V } = steps({ ...base, ...frictionEndPlate });
inspect('BL-04', frictionEndPlate, {
  M3: V.Pb * V.m * 300 / 1000, V2: V.Qbh * V.n * 0.0005,
});

inspect('BL-05 M3 dương', endPlate, { M3: 30 });
inspect('BL-05 M3 âm', endPlate, { M3: -30 });
inspect('BL-05 ngoài phương được chọn', endPlate, { V3: 100, M2: 30 });

inspect('BL-06', { bp: 18, tp: 8, n2: 1 }, { P: 40 });
inspect('BL-07 cấp B, δ=0', { ...friction, dl: 0 }, { P: 10 });
inspect('BL-08', {
  nc: 1, nr: 6, py: 80, d: 20, vsel: 'V2', a: 45, c: 35,
}, { V2: 200 });
NODE
```

Nguồn đối chiếu gồm bản PDF trong thư mục `ref/` của dự án và bản công khai. Trạng thái hiệu lực của tiêu chuẩn được tra trên cổng thông tin tiêu chuẩn quốc gia. [Bản PDF công khai](https://rds.com.vn/uploads/TCVN%205575-2024%20ti%C3%AAu%20chu%E1%BA%A9n%20thi%E1%BA%BFt%20k%E1%BA%BF%20k%E1%BA%BFt%20c%E1%BA%A5u%20th%C3%A9p.pdf) · [Hồ sơ TCVN 5575:2024](https://tieuchuan.vsqi.gov.vn/tieuchuan/view?sohieu=TCVN+5575%3A2024)
