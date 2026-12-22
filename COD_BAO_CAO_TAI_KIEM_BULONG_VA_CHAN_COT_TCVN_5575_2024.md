# Tái kiểm tra liên kết bu lông và bu lông neo chân cột theo TCVN 5575:2024

| Nội dung | Phạm vi |
|---|---|
| Ngày | 18/12/2026 |
| Phiên bản | `e9e8327`, gồm tab chân cột từ `e74a578` |
| Tài liệu phản hồi | [Phản hồi GEM và COD](PHAN_HOI_GOP_Y_BULONG_GEM_COD.md) |
| Báo cáo lần trước | [Rà soát liên kết bu lông](COD_BAO_CAO_RA_SOAT_LIEN_KET_BU_LONG_TCVN_5575_2024.md) · [Góp ý GEM](GEM_GOP_Y_BULONG_TCVN_5575_2024.md) |

## 1. Kết luận

**Liên kết bu lông đã sửa phần lớn các ca cũ. Phần bu lông neo chân cột vẫn có các trường hợp báo “Đạt” khi phép kiểm tra cần thiết chưa được thực hiện.** Các mục cần ưu tiên là cân bằng vùng tiếp xúc bản đế–bê tông khi lực dọc đổi dấu, nội lực ngoài phương đang xét, lực cắt giao cho chốt, tải động thiếu kiểm tra mỏi và chiều sâu neo lắp sau.

Đã chạy `npm test` và chạy trực tiếp `node tests/core.test.mjs` để xem từng ca. Kết quả 42/42 đạt, gồm các ca hồi quy GEM/COD và XML ETABS mẫu. Các ca bổ sung dưới đây chạy qua hàm tính thực tế. Ca chốt chống cắt còn được xuất Excel và đọc lại kết luận. Các tệp Excel/PDF chưa được kiểm tra bằng phần mềm hiển thị bên ngoài. Mã nguồn và bảng Excel độc lập chưa được thay đổi trong đợt rà soát này.

## 2. Đối chiếu phản hồi về liên kết bu lông

| Mục | Kết quả tái kiểm tra |
|---|---|
| BL-01 | Ca một bu lông chịu mô men đã được đánh dấu ngoài phạm vi. Trạng thái được tổng hợp từ mọi tổ hợp. |
| BL-02 | Ca hai vị trí và hai ULS, chỉ có một cặp có dữ liệu, đã báo thiếu ba cặp. Excel tổng hợp đã xét cả cấu tạo. Còn một lỗ hổng về vị trí tiết diện ETABS, xem mục T01. |
| BL-03 | Cấp 5.6 và 5.8 đã bị báo không đạt cấu tạo cho liên kết ma sát và mặt bích. Với tải động, khe hở 2 mm, app vẫn chấp nhận kết quả bằng cách chọn giá trị `γh` lớn hơn của cột 3–6 mm. Đây là giả thiết thiết kế đã công khai và có lợi về phía giảm sức kháng trong công thức (191). Bảng 45 không cho giá trị trực tiếp tại điểm này. Cần thể hiện giả thiết ở kết luận khi lập báo cáo tuân thủ. |
| BL-04 | Ca `Nt = Pb` với lực trượt dương đã không đạt. |
| BL-05 | Đã xử lý dấu mô men chính ở mặt bích một phía và bổ sung lựa chọn `M2 + M3`. Phân phối hai phương vẫn là mô hình gần đúng. Chưa kiểm tra được ảnh hưởng của thành phần lực cắt bị loại khi chọn riêng `V2` hoặc `V3`, xem mục T02. |
| BL-06 | `An ≤ 0` đã trả lỗi. Nhánh `fy > 440 MPa` đã dùng `fud/1,3`. Đã bổ sung (5) cho thép góc đơn, còn thiếu điều kiện hình học, xem mục T03. Với 14.3.11, app chọn diện tích kiểm tra theo tải tĩnh/động nhưng vẫn dùng toàn bộ lực dọc đầu thanh. Đề nghị bên lập trình giải trình riêng cách xét phần lực đã truyền bằng ma sát tại tiết diện đang xét. |
| BL-07 | Cấp chính xác B với `δ = 0` đã bị loại. Đã liên kết kiểm tra cấu tạo giảm khoảng cách với phương lực chủ đạo. Khi hướng tải thay đổi đáng kể giữa các tổ hợp, cần xác nhận lại các khoảng cách đang dùng theo Bảng 43–44. |
| BL-08 | Ca một cột, sáu hàng, M20 đã cho `L = 400 mm`, `β = 0,98`. `max(Lx,Ly)` khắc phục trường hợp lực chạy dọc hàng. Với tải xiên, giá trị này không bao trên hình chiếu toàn nhóm theo hướng trượt. Ví dụ lưới dài 400 mm theo hai trục có chiều dài chiếu 565,7 mm theo đường chéo. Cần xác định miền dùng quy ước theo trục hoặc giải trình cách xét hướng lực theo 14.2.10. |

Đối chiếu tại [mã kiểm thử hồi quy](tests/core.test.mjs#L132-L162), [công thức, cấu tạo và xử lý kết quả](js/bolt.js#L78-L181), [Excel tổng hợp](js/report-bolt.js#L60-L70) và [TCVN 5575:2024, Điều 14.2–14.3 và Bảng 43–45](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=106).

### T01 — Có bản ghi nội lực vẫn chưa chứng minh đủ nội lực tại đúng đầu thanh

Code coi cặp vị trí–tổ hợp là có dữ liệu nếu bộ kết quả tồn tại, rồi lấy phần tử đầu hoặc cuối. Ca đầu I có hai tổ hợp, A chỉ có trạm `x = 0`, B chỉ có trạm `x = 999 mm`, vẫn cho `missing = 0` và “Đạt”. Cần xác minh trạm đầu/cuối ứng với vị trí truyền lực, kể cả end offset và quy ước trạm của ETABS, trước khi đánh dấu cặp đó đã được kiểm tra. Logic này dùng chung cho chân cột. [Đọc nội lực đầu thanh](js/bolt.js#L255-L278)

### T02 — Thành phần lực cắt ngoài lựa chọn được bỏ qua

Ca mặt bích chọn `V2/M3`, chỉ có `V3 = 500 kN`, cho `K = 0` và không có cảnh báo. Cần xét cả hai thành phần khi mô hình cho phép, hoặc ghi trạng thái ngoài phạm vi nếu có nội lực quan trọng chưa được mô hình truyền. [Chọn nội lực mặt bích](js/bolt.js#L133-L144)

### T03 — Điều kiện hình học của công thức (5) cho thép góc đơn

Mã chỉ xét `b > 0`, một hàng bu lông và `fy ≤ 380 MPa`. Ca cánh góc rộng 75 mm, tâm lỗ cách mép tự do 45 mm, cho khoảng cách từ sống góc đến tâm lỗ 30 mm, nhỏ hơn `0,5b = 37,5 mm`. App vẫn tính `K5 = 0,680` ở `N = 100 kN` và báo cấu tạo đạt. Cần kiểm tra cả khoảng cách từ sống đến hàng lỗ và từ hàng lỗ đến mép theo 7.1.1.3. Cần nêu cơ sở nếu dùng cột bốn bu lông của Bảng 6 cho hàng nhiều hơn bốn. [Kiểm tra thép góc đơn](js/bolt.js#L110-L125) · [TCVN 5575:2024, Điều 7.1.1.3 và Bảng 6](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=28)

## 3. Rà soát chân cột và bu lông neo

Phần đã đối chiếu đúng dạng là `fba = 0,8fy` theo 6.5, tỷ số bền kéo `k0·P/(Asa·fba)` theo (L.1), lực siết cơ bản theo L.4.1 và hệ số `k0` của ba lựa chọn hiện có. Các bội số đường kính cho bốn dạng neo được hỗ trợ khớp các cột tương ứng trong Bảng L.1 ở các cỡ app đang cung cấp. Các công thức (L.5), (L.9) và (L.10) còn phụ thuộc điều kiện áp dụng bên dưới. [Vật liệu và các hệ số trong app](js/base.js#L8-L47) · [TCVN 5575:2024, Phụ lục L](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=228)

### NEO-01 — Mất vùng bê tông chịu nén khi lực dọc qua 0

**Ưu tiên cao.** Khi lực dọc nén dương, app giải cân bằng với khối bê tông chịu nén và dùng (L.5). Khi lực dọc bằng 0 hoặc kéo, app đặt `x = 0`, `K ép mặt = 0` và chuyển sang (L.3). Điều L.4.5 dẫn công thức (L.3) cho nhóm neo giữ thiết bị. Việc chọn sơ đồ chân cột thép đặc theo L.4.7 cần dựa trên trạng thái tiếp xúc và cân bằng. Mô men vẫn có thể tạo vùng nén ở một mép bản đế khi hợp lực dọc bằng 0 hoặc kéo nhẹ.

**Ca tái hiện.** Bản đế `600 × 400 × 100 mm`, cột cao tiết diện 300 mm, hai neo M42 cấp 8.8 mỗi bên, tim neo cách mép 60 mm, bê tông B20, `φb = 1`, `M3 = 500 kN·m` và cắt bằng 0. Với lực dọc nén 0,001 kN, app cho `x = 267,59 mm`, lực kéo mỗi neo `615,45 kN` và `K = 1,093`. Khi lực dọc bằng 0, cùng mô men, app trả `x = 0`, lực kéo `520,83 kN` và **“Đạt”, K = 0,925**. Trong chính mô hình khối nén một phía hiện tại, nghiệm tại giới hạn lực dọc bằng 0 vẫn cho `x ≈ 267,59 mm` và `P ≈ 615,45 kN` từ cân bằng mô men.

**Tiêu chí xác nhận sửa.** Xác định khi nào bản đế chịu nén toàn phần, nén một phần hoặc tách khỏi bê tông. Chuyển nhánh ở điều kiện tiếp xúc phù hợp và kiểm tra liên tục qua `N = 0` trong ca trên. Nếu phương trình không có nghiệm chấp nhận được, báo rõ trạng thái. [Mô hình lực kéo và ép mặt](js/base.js#L73-L82) · [TCVN 5575:2024, L.4.5–L.4.7](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=230)

### NEO-02 — Mô men ngoài phương đang xét vẫn có thể dẫn tới “Đạt”

**Ưu tiên cao.** Chân cột chọn M3, chỉ có `M2 = 200 kN·m`, trả **“Đạt”, K = 0** kèm cảnh báo. Khi chọn “Không xét – chân khớp”, ca chỉ có `M3 = 200 kN·m` cũng trả “Đạt”, lần này không có cảnh báo. Bộ tổng hợp dùng trường `out` để chặn kết luận, còn `base.check()` chỉ trả `warn`. Nếu chọn riêng một phương lực cắt, thành phần còn lại cũng bị bỏ qua. Cần báo ngoài phạm vi khi tồn tại nội lực chưa được xét trong sơ đồ, kể cả khi app tự nhận dạng chân khớp. [Chọn nội lực chân cột](js/base.js#L63-L72) · [Tổng hợp trạng thái](js/bolt.js#L273-L289)

### NEO-03 — Chốt chống cắt tính riêng vẫn cho kết luận đạt chung

**Ưu tiên cao.** Chọn `vtrans = key` làm bỏ phép kiểm tra trượt. Ca `V2 = 500 kN`, lực dọc và mô men bằng 0, trả **“Đạt”, K = 0** qua `runBase()`. File Excel xuất từ cùng ca ghi **“ĐẠT”** ở cột kết luận. Chế độ đề xuất tự động cũng thử phương án chốt theo cùng tiêu chí `K ≤ 1`. Cần giữ kết quả các phép tính neo đã thực hiện và đánh dấu sức chịu cắt còn chờ kiểm tra chốt. [Kiểm tra lực trượt](js/base.js#L79-L90) · [Đề xuất phương án](js/base.js#L131-L139) · [Kết luận Excel](js/report-bolt.js#L60-L68)

### NEO-04 — Tải động có thể báo đạt dù không đạt mỏi

**Ưu tiên cao.** App có lựa chọn tải động và dùng `k0 = 1,35`, nhưng (L.2) chưa được tính và vẫn có thể kết luận “Đạt”. Ca neo thẳng lắp sau M42 bằng S235, 4 neo, lực nhổ 480 kN, `P = 120 kN/neo`, cho `K bền kéo theo L.1 = 0,841` với hệ số tải động. Nếu tải lặp từ `5 × 10⁶` chu kỳ, `χ = 0,60`, `ζ = 1,60`, `α = 1,00`, thì tỷ số theo (L.2) là **1,076**, vượt 1. Cần tính mỏi khi áp dụng hoặc trả trạng thái chưa kết luận với lựa chọn tải động. [Kiểm tra sức chịu kéo và hướng dẫn tải động](js/base.js#L78-L83) · [TCVN 5575:2024, L.4.2–L.4.3 và các bảng L.1–L.3](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=228)

### NEO-05 — Dùng sai hệ số chiều sâu ngàm cho neo lắp sau từ M24

**Ưu tiên cao.** L.5.1 yêu cầu lấy `m1 = 1` cho neo đường kính từ 24 mm lắp vào lỗ khoan của móng đã hoàn thành. `detailing()` và `baseLayout()` luôn tính `m1 = 0,66/Rbt`. Với neo thẳng M24, S235, móng B20, `m2 = 1`, app tính `H0 = 176 mm` và chấp nhận `H = 180 mm`. Theo công thức (L.10) và lựa chọn neo chịu lực trong Bảng L.1, giới hạn là **240 mm**. Cần dùng cùng quy tắc trong chọn kích thước và kiểm tra. [Kiểm tra ngàm](js/base.js#L93-L100) · [Đề xuất chiều sâu ngàm](js/base.js#L122-L129) · [TCVN 5575:2024, L.5.1](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=232)

### NEO-06 — Phạm vi áp dụng của kiểm tra ma sát và dữ liệu nén cục bộ

**Ưu tiên cao nếu dùng kết quả để kết luận đạt.** App mặc định đưa `√(V2² + V3²)` vào (L.9). Cần xác nhận loại chân đế, phương trượt so với mặt phẳng uốn, số neo phía chịu nén và cách lấy lực dọc tối thiểu tương ứng với tải gây trượt theo L.4.10. Với chân cột có các chân đế riêng cho từng nhánh, cần chọn sơ đồ phù hợp với (L.4) và (L.8) nếu mở rộng hỗ trợ. Phần bê tông nhận trực tiếp `φb` và dùng cho cả cân bằng vùng nén và kiểm tra ép mặt, nên cần kiểm tra giới hạn nhập và nêu căn cứ diện tích nén cục bộ, phân bố áp lực theo TCVN 5574:2018. [Ma sát và ép mặt trong app](js/base.js#L64-L89) · [TCVN 5575:2024, L.4.10](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=231) · [TCVN 5574:2018, Điều 8.1.5](https://www.rds.com.vn/TCXD1/TCVN5574-2018.pdf#page=78)

### NEO-07 — Điều kiện nhận dạng chân cột và phạm vi cấu tạo

**Ưu tiên trung bình.** `findBases()` coi đầu dưới của cột có bất kỳ khóa chuyển vị nào là chân cột, rồi phân ngàm/khớp theo khóa quay của nút. Cần xác nhận đây là gối truyền lực vào móng, xét giải phóng mô men của đầu thanh và đối chiếu trục địa phương trước khi gán sơ đồ. Cần làm rõ giới hạn với gối đàn hồi, liên kết nửa cứng và chân đế nhiều nhánh. Điều kiện hạn chế neo lắp sau ở L.2 hiện chỉ nằm trong hướng dẫn nhập. Bản đế, chốt, đường hàn, sườn và phá hoại bê tông cần có phạm vi kết luận rõ theo từng ca. [Nhận dạng gối và phạm vi thuyết minh](js/base.js#L104-L114) · [Hướng dẫn và phạm vi](js/base.js#L144-L175) · [TCVN 5575:2024, L.2](https://icci.vn/storage/documents/December2024/TCVN-5575-2024-tieu-chuan-thiet-ke-ket-cau-thep.pdf#page=227)

## 4. Dữ liệu chạy lại các ca chân cột

Từ thư mục repo, chạy `node --input-type=module` rồi dán đoạn dưới. Nội lực dùng trong `runBase()` cùng đơn vị với bảng ETABS đã đọc vào app, tức kN và kN·mm. Trong bảng diễn giải của `check()` mô men được đổi sang kN·m.

```js
import * as A from './js/base.js';

const base = {
  ...A.baseSol({ kind: 'fix', geo: { h: 300 } }, 'SS400'),
  L: 600, B: 400, tp: 40, ab: 60, sb: 280, d: 30, nt: 2, H: 600, ce: 150,
};
const combos = [{ use: 'uls', name: 'ULS1' }];

function run(label, changes, forces) {
  const joint = {
    sol: { ...base, ...changes }, ends: [{ k: 0, end: 'I', label: 'C1' }],
  };
  A.runBase(joint, () => [{ x: [0], s: forces }], combos);
  console.log(label, A.KIT.status(joint)[0], joint.K, joint.res[0]?.warn);
  if (joint.det) console.log(joint.det.find(row => row.t.includes('Chiều sâu ngàm')));
}

const bending = { d: 42, steel: 'c88', tp: 100, H: 2500, ce: 180 };
run('NEO-01 nén nhẹ', bending, [-0.001, 0, 0, 0, 0, 500000]);
run('NEO-01 N bằng 0', bending, [0, 0, 0, 0, 0, 500000]);
run('NEO-02 M2 ngoài phương', {}, [0, 0, 0, 0, 200000, 0]);
run('NEO-02 bỏ mô men', { msel: 'none' }, [0, 0, 0, 0, 0, 200000]);
run('NEO-03 chốt', { vtrans: 'key' }, [0, 500, 0, 0, 0, 0]);
run('NEO-04 tải động', {
  anc: 'straight', d: 42, tp: 100, H: 450, ce: 220, load: 'd',
}, [480, 0, 0, 0, 0, 0]);
run('NEO-05 neo lắp sau', { anc: 'straight', d: 24, H: 180 }, [0, 0, 0, 0, 0, 0]);
```

## 5. Phản hồi bên lập trình

Đề nghị ghi nội dung xử lý hoặc cơ sở giữ giả thiết hiện tại, commit và kết quả chạy lại. Bảng tính Excel độc lập vẫn thuộc nhóm việc còn lại theo phản hồi trước.

| Mục | Trạng thái | Nội dung xử lý hoặc giải trình | Commit và kiểm thử |
|---|---|---|---|
| T01–T03 và các lưu ý BL-03/06/07/08 | | | |
| NEO-01 | | | |
| NEO-02 | | | |
| NEO-03 | | | |
| NEO-04 | | | |
| NEO-05 | | | |
| NEO-06 | | | |
| NEO-07 | | | |
