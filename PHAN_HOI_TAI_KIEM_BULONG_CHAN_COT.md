# Phản hồi báo cáo tái kiểm tra liên kết bu lông và chân cột – bu lông neo

| Nội dung | Phạm vi |
|---|---|
| Ngày | 18/12/2026 |
| Phiên bản đã sửa | `a80161c` (sau `e9e8327`) |
| Trả lời cho | [COD – Tái kiểm tra bu lông và chân cột](COD_BAO_CAO_TAI_KIEM_BULONG_VA_CHAN_COT_TCVN_5575_2024.md) · [GEM – mục E, F](GEM_GOP_Y_BULONG_TCVN_5575_2024.md) |
| Phản hồi lần trước | [Phản hồi GEM và COD](PHAN_HOI_GOP_Y_BULONG_GEM_COD.md) |

## 1. Tóm tắt

Hai báo cáo có 23 mục. Bên lập trình sửa mã theo 21 mục. Hai mục còn lại được giải trình và giữ nguyên cách tính: BL-06 (14.3.11) và chi tiết ψ trong CC-B1.

Phần chân cột thay đổi nhiều nhất:

- chọn sơ đồ theo MA thay cho dấu của lực dọc;
- kiểm tra bản đế theo 8.6;
- kiểm tra mỏi (L.2);
- hệ số m1 cho bu lông lắp sau;
- nội lực ngoài sơ đồ chuyển sang "chưa kết luận".

Bên lập trình đã chạy lại:

- `npm test`: 42/42 đạt. Các test chân cột và liên kết bu lông đã bổ sung ca cho từng mục bên dưới.
- Các ca tái hiện ở mục 4 báo cáo COD: kết quả ở mục 3. Ca NEO-04 cho K mỏi = **1,076**, đúng số COD đã tính.
- XML ETABS mẫu:
  - Liên kết bu lông: 17 nhóm, kết quả không đổi so với `e9e8327`. LK12 vẫn không đạt cấu tạo, đã có từ trước.
  - Chân cột: 2 nhóm, đều chuyển sang **"Ngoài phạm vi sơ đồ"** vì có M2 ≈ 16% M3. Xem mục 5.
  - Trạm nội lực: 0/2470 cặp vị trí – tổ hợp thiếu.
- Excel xuất ra được tính lại bằng thư viện `formulas`:
  - 0 lỗi công thức;
  - K trong Excel khớp ứng dụng;
  - cột kết luận ra đúng "KHÔNG ĐẠT" và "CHƯA KẾT LUẬN".
- PDF đã được xem lại trang cơ sở tính toán và trang tổng hợp.
- Giao diện chạy thử tự động không có lỗi console.

**Đính chính.** Phản hồi trước ghi "TCVN 5575:2024 không có công thức riêng cho bản đế". Câu đó **sai**. Tiêu chuẩn có mục 8.6 với các công thức (100)–(103), hệ số α ở Bảng E.2 và γc ở Bảng 1 mục 9. GEM chỉ ra đúng ở CC-A1. Lần này ứng dụng đã tính theo 8.6. Lời ghi sai trong ô nhập và phần cơ sở tính toán đã được sửa.

## 2. Phản hồi COD – liên kết bu lông

| Mục | Trạng thái | Nội dung xử lý hoặc giải trình | Kiểm thử |
|---|---|---|---|
| T01 | Đã sửa | Mỗi vị trí giờ mang chiều dài thanh L. Một bộ nội lực chỉ được dùng khi trạm đầu (đầu I) hoặc trạm cuối (đầu J) nằm trong dung sai max(10% L; 600 mm), không quá 25% L. Không có trạm như vậy thì cặp vị trí – tổ hợp được ghi thiếu nội lực, kèm lý do "không có trạm nội lực tại đầu thanh". Cách này áp dụng chung cho liên kết bu lông và chân cột. Dung sai phải đủ rộng vì ETABS xuất nội lực tại mặt vùng cứng đầu thanh khi có end offset. Trong XML mẫu, cột C72 dài 4000 mm có trạm cuối ở 3600 mm. Ứng dụng không đọc end offset, nên không xác định chính xác được mặt vùng cứng. | Ca trạm 1500–2500 mm trên thanh 4000 mm: thiếu 1 cặp. XML mẫu: 0 cặp bị loại. |
| T02 | Đã sửa | Lực cắt ở phương không chọn lớn hơn max(1 kN; 10% lực cắt đang xét) thì nhóm ghi "ngoài phạm vi sơ đồ". Với mặt bích, ứng dụng gợi ý chọn √(V2² + V3²). Với nhóm chịu cắt, lực đó thường vuông góc mặt phẳng nhóm, nên phải kiểm tra riêng. Khi đề xuất mặt bích, ứng dụng tự chọn √(V2² + V3²) nếu có tổ hợp với V3 đáng kể. | V2 = 10, V3 = 50 kN với chọn V2: ngoài phạm vi. Chọn V23: tính bình thường. |
| T03 | Đã sửa | Ứng dụng kiểm tra điều kiện của 7.1.1.3: trục hàng bu lông cách sống ≥ 0,5b và cách mép ≥ 1,2d, tức 1,2d ≤ c ≤ 0,5b. Không thoả thì nhóm ghi "ngoài phạm vi công thức (5)". Với hàng nhiều hơn 4 bu lông, ứng dụng giữ cột "4" của Bảng 6. Khi c ≤ 0,5b, tỉ số r = An1/An ≈ (0,5b − d/2)/(2b − d) không vượt khoảng 0,25. Với r ≤ 0,39, γc1 = (α1·r + α2)·β tăng dần qua các cột 1 → 4 của Bảng 6. Ví dụ, cột 4 ≥ cột 3 khi 1,17r + 0,47 ≥ 1,45r + 0,36, tức r ≤ 0,39. Bảng 6 không có cột cho n > 4, nên lấy cột 4 là thiên về an toàn theo xu hướng của bảng. Giả thiết này được ghi ở dòng α1 của thuyết minh ("≥ 4 lấy cột 4"). | L75 có c = 45 mm hoặc c = 20 mm: ngoài phạm vi. c = 30 mm: tính (5). |
| BL-03 | Đã sửa | Tải động với δ = 2 mm (1 < δ < 3) vẫn lấy cột δ = 3÷6 mm của Bảng 45. Giả thiết này nay hiện thành dòng "Lưu ý" ở từng vị trí, trong giao diện, Excel (dòng mới ở sheet chi tiết) và PDF. | Có cảnh báo khi tải động, δ = 2. |
| BL-06 | Giải trình | 14.3.11 viết: "có kể đến việc một nửa nội lực trong thân mỗi bu lông được truyền bằng ma sát". Sau đó tiêu chuẩn quy định cách kể: dùng A khi An ≥ 0,85A, ngược lại 1,18An (tải tĩnh), hoặc An (tải động), với **toàn bộ** lực dọc. Hệ số 1,18 chính là cách tiêu chuẩn kể phần lực truyền bằng ma sát. Vì vậy ứng dụng dùng nguyên lực dọc đầu thanh. Trừ thêm phần ma sát vào lực sẽ kể hai lần. | Không đổi. |
| BL-07 | Đã sửa | Ô "Phương lực chủ đạo" có thêm lựa chọn "Thay đổi theo tổ hợp – xét cả hai phương". Khi đó, khoảng cách s trong γb2 lấy min(px; py). Cả hai phương đều được kiểm tra cấu tạo như phương dọc lực theo Bảng 43, 44. | nc = 3, px = 70, nr = 2, py = 60: s = 60. |
| BL-08 | Đã sửa | L của 14.2.10 nay lấy √[((nc − 1)px)² + ((nr − 1)py)²]. Đây là hình chiếu lớn nhất của nhóm theo mọi phương lực. Ví dụ lưới 400 × 400 mm của COD cho L = 565,7 mm. Cách lấy này bao trùm mọi hướng lực, thiên về an toàn. | Lưới 3 × 6, px = 60, py = 80: L = √(120² + 400²). |

## 3. Phản hồi COD – chân cột và bu lông neo

| Mục | Trạng thái | Nội dung xử lý hoặc giải trình | Kiểm thử |
|---|---|---|---|
| NEO-01 | Đã sửa | Sơ đồ chọn theo MA = M + Nc·y1, là mô men của ngoại lực lấy với trục bu lông chịu kéo, với y1 = L/2 − a. MA > 0: có vùng nén ở mép đối diện. Khi đó x giải từ Rb,loc·bs·x·(h0 − x/2) = MA, và P = (Rb·bs·x − N)/n theo (L.5). Cách này áp dụng cả khi N = 0 hoặc kéo. MA ≤ 0: bản đế tách khỏi móng, P theo (L.3). Hai sơ đồ cho cùng P tại MA = 0. Δ < 0 (vùng nén vượt h0) cho K bê tông > 1. | Ca COD: thép c88 đã bị bỏ (xem CC-A4) nên thay bằng S355. Với N = −0,001, 0 và +0,001 kN, cả ba cho x = 267,59 mm, P = 615,45 kN, K = 2,153. Test liên tục quanh N = 0 và MA = 0. |
| NEO-02 | Đã sửa | Ba trường hợp sau ghi "ngoài phạm vi sơ đồ" và không kết luận đạt: (1) mô men ở phương không chọn lớn hơn max(1 kN·m; 10%); (2) chân khớp mà ETABS có mô men > 1 kN·m; (3) lực trượt ở phương không chọn đáng kể. Khi đề xuất, ứng dụng chọn phương mô men có trị lớn hơn. | Ca M2 = 200 và ca chân khớp M3 = 200: ngoài phạm vi. |
| NEO-03 | Đã sửa | Chọn "Chốt chống cắt" mà V > 0 thì nhóm ghi "chưa kết luận về chịu cắt". Các kiểm tra khác (bu lông, bê tông, bản đế) vẫn hiện đủ. Excel ra "CHƯA KẾT LUẬN" qua dòng ghi chú. Phương án chốt chỉ được đề xuất khi không có phương án ma sát nào đạt. Khi đó ứng dụng vẫn báo chưa kết luận. | Ca V2 = 500 kN: ngoài phạm vi. |
| NEO-04 | Đã sửa | Tải động có thêm kiểm tra mỏi (L.2): 1,8χζ·P/(α·Asa·fba) ≤ 1. χ lấy theo dạng bu lông (Bảng L.1), ζ theo đường kính (Bảng L.2), α theo số chu kỳ (Bảng L.3). Ô mới "Số chu kỳ tải trọng" có mặc định ≥ 5×10⁶ (α = 1), thiên về an toàn khi chưa biết. | Ca COD M42 thẳng lắp sau: K1 = 0,841, K mỏi = **1,076**, kết luận không đạt. |
| NEO-05 | Đã sửa | Theo L.5.1, bu lông lắp sau có d ≥ 24 mm lấy m1 = 1. Quy tắc này dùng chung trong kiểm tra và trong đặt kích thước. Hạn chế của L.2 cũng được kiểm tra trong phần cấu tạo. Với nhà có cầu trục, nhà cao tầng hoặc công trình cao chịu gió (ô mới; tự bật khi chọn tải "gió là chính"), không dùng bu lông thẳng lắp sau. Bu lông đầu côn trong trường hợp đó cần H ≥ 20d. | Ca COD M24 thẳng: giới hạn 240 mm, H = 180 mm không đạt. Test L.2. |
| NEO-06 | Đã sửa và giải trình | φb được kiểm tra trong khoảng [1; 2,5]. Ma sát (L.9) chỉ tính khi còn vùng nén (MA > 0). Bản đế tách khỏi móng mà có V > 0 thì K = 99, phải dùng chốt. n trong (L.9) là số bu lông phía chịu nén, bằng n một phía vì hai phía bố trí như nhau. N là lực dọc của cùng tổ hợp gây V: ứng dụng xét từng tổ hợp ETABS riêng, nên tổ hợp có N nhỏ nhất kèm V tương ứng được xét tự động. Bê tông dùng khối nén chữ nhật của L.4.7 với ứng suất đều Rb,loc. Vì vậy hệ số ψ cho phân bố không đều của TCVN 5574:2018 không áp dụng. φb do người dùng nhập theo diện tích Ab,max, giá trị 1 là thiên về an toàn. Sơ đồ chân đế riêng cho từng nhánh cột rỗng (L.4), (L.8) ngoài phạm vi và được ghi trong cơ sở tính toán. Hai lực F1 = k(V − Nμ)/(nμ) theo (L.6) và F0 = F + F1/k theo (L.7) được hiển thị để ghi lực siết trên bản vẽ. | Test F1, F0, φb. |
| NEO-07 | Đã sửa | Chân cột được tìm ở **cả hai đầu** cột, lấy đầu nằm trên gối có khoá chuyển vị, đầu thấp hơn nếu cả hai đều là gối. Chân cột là ngàm khi gối có khoá xoay **và** đầu thanh không giải phóng cả M2 lẫn M3. Ngược lại là khớp, và nhãn vị trí ghi rõ "có giải phóng mô men đầu thanh". Gối đàn hồi (lò xo) chỉ là khoá một phần nên không được coi là chân cột. Liên kết nửa cứng và chân đế nhiều nhánh được ghi là ngoài phạm vi. Phần cơ sở tính toán liệt kê các nội dung chưa kiểm tra: đường hàn, sườn, chốt, giật đứt bê tông, móng. | Test trên XML mẫu. |

## 4. Phản hồi GEM – mục E2 và F

| Mục | Trạng thái | Nội dung xử lý hoặc giải trình |
|---|---|---|
| E2.1 | Đã sửa | Trùng với T03 ở trên. Điều kiện c ≥ 1,2d cũng chặn được trường hợp An1 ≤ 0. |
| E2.2 | Đã sửa | Với "M3 và M2 đồng thời", bảng kết quả tại các vị trí trong Excel và PDF có thêm cột M2, và cột M được đổi tên thành M3. |
| E2.3 | Đã sửa một phần | Bảng cấu tạo có cột "Đơn vị" riêng: mm, không đơn vị (φb), hoặc để trống (cấp độ bền). Giá trị lẻ hiện 2 chữ số thập phân. Bảng Excel độc lập `tools/bolt-xlsx/build.py` vẫn chưa đồng bộ, xem mục 6. |
| CC-A1 | Đã sửa | Bản đế được kiểm tra theo 8.6.2 (100) với Mmax là lớn nhất của các mô men sau: (1) công xôn phương L, M1 = q·xm(c − xm/2) với xm = min(xq; c), bằng 0,5qc² khi vùng nén phủ hết công xôn; (2) công xôn phương bs, 0,5q·cB² (bổ sung theo GEM); (3) ô bản giữa hai cánh. Ô bản là kê ba cạnh (103) cho cột chữ I, với α3 nội suy Bảng E.2 theo a1/d1, và a1/d1 < 0,5 tính như công xôn dài a1. Với cột hộp, ô bản là kê bốn cạnh (102), α1 theo b/a. Mô men (2) và (3) chỉ tính khi vùng nén xq vào tới mặt cột. q là phản lực theo cùng mô hình với bê tông: Rb,loc khi có lực kéo, Nc/(bs·xq) khi không có. γc của bản đế = γc(cột) × γc mục 9 Bảng 1 (1,20 / 1,15 / 1,10 theo chiều dày, khi fy ≤ 390 MPa và tải tĩnh), theo Chú thích 3. Kiểm tra uốn do lực kéo bu lông được giữ làm kiểm tra bổ sung, ghi rõ là ngoài 8.6. Bu lông chịu kéo nằm trong phạm vi tiết diện cột thì nhóm ghi ngoài phạm vi. |
| CC-A2 | Đã sửa | Trùng với NEO-05. |
| CC-A3 | Đã sửa | Trùng với NEO-01. Bê tông vùng nén được kiểm tra x ≤ ξR·h0 khi bu lông chịu kéo, với ξR = 0,8/(1 + fba/(Es·0,0035)). Khi bu lông không chịu kéo, ứng dụng kiểm tra q = Nc/[bs(L − 2e0)] ≤ Rb,loc. P, x và chiều dài vùng nén liên tục qua ranh giới. **Tỉ số K bê tông thì có bước nhảy.** Trong ví dụ của GEM, K là 0,988 tại M = 190 kN·m và 0,638 tại M = 194 kN·m. Bước nhảy này không làm giảm an toàn. Tại ranh giới, bê tông đã đạt Rb,loc theo đúng giả thiết khối nén dẻo của L.4.7. Mô men tăng thêm được bu lông chịu, thể hiện ở K1. Từ đó tiêu chí còn lại của bê tông là chiều cao vùng nén. Bên lập trình đã cân nhắc dùng thêm tỉ số q/Rb,loc ở nhánh có lực kéo, nhưng tỉ số đó luôn bằng 1 nên không mang thông tin. |
| CC-A4 | Đã sửa | Đã bỏ cấp 5.6 và 8.8 khỏi thép bu lông neo. Mục 6.5 và Bảng C.3 dùng cho thép cán (S235… và thép tương đương). Thép ngoài danh sách gây lỗi số liệu. Ghi chú thêm: GEM trích ftb = 210/400 MPa. Bảng C.4 cho 225/448 MPa. Chênh lệch này không còn ảnh hưởng vì đã bỏ hai cấp đó. |
| CC-A5 | Đã sửa | Trùng với NEO-06. (L.9) chỉ tính khi còn vùng nén. Đã thêm F1 theo (L.6), với n = tổng số bu lông và k tĩnh/động theo Bảng L.1, và F0 theo (L.7). |
| CC-A6 | Đã sửa | Trùng với NEO-02. Mô men hai phương nay chặn kết luận. Ghi chú hiện trong cột "Ghi chú", dòng "Kết luận chung" của Excel và đoạn kết luận của PDF. |
| CC-B1 | Đã sửa | Phần cấu tạo kiểm tra thêm: 1 ≤ φb ≤ 2,5; a ≥ 1,5d (Bảng 43); (n − 1)·s + 2a ≤ bs; L ≥ hc; bs ≥ bc. Kích thước L ≤ 2a gây lỗi số liệu, nên không còn trường hợp y1 ≤ 0. Hệ số ψ không áp dụng, lý do ở NEO-06. |
| CC-B2 | Đã sửa | Trùng với NEO-07. Phương mô men khi đề xuất lấy theo mô men lớn hơn nên cột xoay 90° tự chọn M2. Kích thước cột theo phương mô men đổi theo lựa chọn M2/M3. |
| CC-B3 | Đã sửa | Khi đề xuất, ứng dụng thử thêm phương án nới bản đế +100/200/400 mm theo cả hai phương. Các mức nới được xét trước khi tăng số bu lông hoặc đường kính. |
| CC-B4 | Đã sửa | Đã thêm M16 (157 mm², Bảng C.6) và bê tông B12,5. Bu lông tháo được có bản neo (cột 3 Bảng L.1) vẫn ngoài phạm vi. Hướng dẫn ở ô nhập và phần cơ sở tính toán đều ghi rõ điều này. |

## 5. Ảnh hưởng tới mô hình mẫu

Trong XML mẫu, hai nhóm chân cột ngàm có M2 khoảng 16% M3 (ví dụ M3 = 121,6 kN·m, M2 = 19,5 kN·m), vượt ngưỡng 10%. Vì vậy cả hai nhóm nay là "Ngoài phạm vi sơ đồ". Các kiểm tra theo phương chính vẫn đạt: K = 0,99 và 0,88. Đây là hệ quả đúng của NEO-02 và CC-A6, vì Phụ lục L chỉ cho sơ đồ uốn một phương (L.4.7).

Muốn kết luận cho các chân cột này, cần thêm sơ đồ uốn hai phương. Phụ lục L không có công thức cho trường hợp đó. Một cách thiên về an toàn là cộng lực kéo ở bu lông góc do M2 theo phân phối đàn hồi (dạng (L.3)) vào kết quả (L.5) theo M3. Cách này là giả thiết của người thiết kế, cần hai bên rà soát đồng ý trước khi đưa vào ứng dụng.

## 6. Việc còn lại

- Bảng tính Excel độc lập (`tools/bolt-xlsx/build.py`) chưa cập nhật theo `e9e8327` và `a80161c`. Không nên dùng bảng đó làm bản đối chiếu cho các ca mới.
- Uốn hai phương ở chân cột: chờ thống nhất phương pháp như mục 5.
- Chưa kiểm tra: chốt chống cắt, đường hàn và sườn chân cột, giật đứt bê tông, móng. Ứng dụng ghi "chưa kết luận" hoặc nêu trong phạm vi.
