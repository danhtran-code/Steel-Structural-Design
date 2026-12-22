# Phản hồi COD (R01–R06) và GEM (mục G) – commit `8854081`

| Nội dung | Phạm vi |
|---|---|
| Ngày | 18/12/2026 |
| Phiên bản đã sửa | `8854081` (sau `a80161c`) |
| Trả lời cho | [COD – Phản hồi tái kiểm `a80161c`](COD_PHAN_HOI_TAI_KIEM_BULONG_CHAN_COT_A80161C.md) · [GEM – mục G](GEM_GOP_Y_BULONG_TCVN_5575_2024.md) |
| Phản hồi lần trước | [Phản hồi tái kiểm bu lông và chân cột](PHAN_HOI_TAI_KIEM_BULONG_CHAN_COT.md) |

## 1. Tóm tắt

Các lỗi COD và GEM báo đều đúng và đã được sửa. Lỗi nặng nhất là R01, trùng với G2.1 của GEM: ở `a80161c`, kiểm tra ma sát (L.9) cho tỉ số âm nên chân cột vẫn ra kết luận đạt. Bên lập trình đã làm mất điều kiện mẫu số dương khi đổi nhánh sang MA > 0.

Một thay đổi đáng chú ý ở R02. Lần trước ứng dụng dùng dung sai ước lượng vì cho rằng XML không có vị trí vùng cứng. Thực ra XML có bảng `Frame Assignments - End Length Offsets`. Ứng dụng nay đọc bảng này và so trạm nội lực với đúng mặt vùng cứng.

Bên lập trình đã chạy lại:

- `npm test`: **43/43 đạt**, gồm test mới cho R01–R05, G2.1 và G3.
- Ca R01 của COD (nhổ 100 kN, M3 = 25 kN·m, V2 = 500 kN) và ca G2.1 của GEM (N = +200 kN, M3 = 200 kN·m, V2 = 50 kN): K3 = 99, không đạt. Ca mẫu số bằng 0 (N = +50,49 kN): K3 = 99. Ca V = 0 có mẫu số âm: K3 = 0.
- XML mẫu:
  - 2470/2470 bộ nội lực khớp mặt vùng cứng trong bảng End Length Offsets.
  - Liên kết bu lông: 17 nhóm, K không đổi; LK12 vẫn không đạt cấu tạo.
  - Chân cột: 2 nhóm vẫn ngoài phạm vi do uốn hai phương.
  - Không nhóm nào bị chặn vì mô men xoắn.
- Excel xuất ra được tính lại bằng thư viện `formulas`:
  - 0 lỗi trên 9319 ô (liên kết) và 1163 ô (chân cột);
  - K khớp ứng dụng.
- Excel ghi đúng công thức mà ứng dụng dùng để tính (hàm `evalF` tính chính chuỗi công thức Excel). Vì vậy ca R01 ra K3 = 99 trên cả ứng dụng lẫn Excel. Bên lập trình chưa mở riêng tệp Excel của ca R01.
- Giao diện chạy thử không có lỗi console. Dòng tổng hợp tách riêng số nhóm "chưa kết luận".

## 2. Các mục COD yêu cầu phản hồi

| Mục | Trạng thái | Nội dung xử lý | Kiểm thử |
|---|---|---|---|
| R01 | Đã sửa | Thêm dòng "Sức kháng trượt do ma sát" Rfr = μ(n·Asa·fba/4 + N), bằng 0 khi MA ≤ 0. K3 = V/Rfr khi Rfr > 0. Khi Rfr ≤ 0, K3 = 99 nếu V > 0 và 0 nếu V = 0, nên không còn chia cho 0 hay K âm. Dòng F1, F0 chỉ hiện khi lực trượt chịu bằng ma sát. Ghi chú của F1 nói rõ là chỉ có nghĩa khi K3 ≤ 1. | Ca COD, ca GEM, mẫu số = 0 và V = 0. |
| R02 | Đã sửa | (1) Mỗi bước kết quả (Max, Min, Step…) của mỗi tổ hợp được xét riêng. Bước nào không có trạm tại đầu thanh thì được ghi thiếu nội lực, kèm tên bước. Nhóm không thể ra "Đạt" khi còn một bước như vậy. (2) Ứng dụng đọc bảng `End Length Offsets`. Trạm đầu phải trùng mặt vùng cứng (Offset I, hoặc L − Offset J), dung sai max(25 mm; 1% L). Với ca của COD, trạm 599 mm trên thanh không có vùng cứng bị loại. (3) Tệp XML không có bảng này: ứng dụng giữ dung sai ước lượng và thêm lưu ý "chưa xác minh được đây là mặt vùng cứng" vào vị trí đó. | Ca Max/Min của COD: thiếu 1 cặp. Trạm 599 mm với vùng cứng 0: bị loại. XML mẫu: 0 bị loại. |
| R03 | Đã sửa | Khi chọn "phương lực thay đổi theo tổ hợp", γb2 lấy min(a; c) làm khoảng cách mép dọc lực. Phần cấu tạo kiểm tra thêm c theo yêu cầu mép dọc lực (1,5d hoặc 2,5d). | Ca 2 × 2 M16, c = 22 mm: không đạt cấu tạo, γb2 < 1. |
| R04 | Đã sửa | Chân cột: mô men xoắn \|T\| > 1 kN·m thì ghi ngoài phạm vi. Nhóm bu lông: \|T\| > max(1 kN·m; 10% M) thì ghi ngoài phạm vi. T được hiện thành một dòng trong thuyết minh chân cột. | Ca T = 200 kN·m: ngoài phạm vi. |
| R05 | Đã sửa | COD chỉ ra đúng lỗi. Khi đổi I/J cho cột vẽ từ trên xuống, ứng dụng nay đổi đồng bộ cả giải phóng mô men (relI/relJ), vùng cứng (Offset I/J) và trạm nội lực (x → L − x). Lỗi này cũng ảnh hưởng tới kiểm tra cấu kiện, không riêng chân cột. Hướng trục địa phương vẫn giữ theo ETABS. Ứng dụng chỉ dùng trị tuyệt đối khi so phương trục, nên không phụ thuộc chiều trục 1. | Test mới: đảo đầu I/J của một cột chân trong XML mẫu, kèm trạm và vùng cứng như ETABS xuất. Các nhóm chân cột và liên kết cho cùng K và cùng số cặp thiếu. Nếu bỏ phần đổi trạm, test này hỏng. Phần đổi giải phóng chưa có test riêng vì XML mẫu không có cột nào giải phóng ở chân. |
| R06 | Đã sửa thuyết minh | Phần cơ sở tính toán nay liệt kê các phần bản được mô hình hoá: hai dải công xôn ngoài mặt cột (phương L trên toàn bề rộng, kể cả góc; phương bs ở cạnh cột) và một ô giữa cột. Ứng dụng chưa có dầm đế hay sườn, nên không có ô kê bốn cạnh hay hai cạnh hợp góc nào khác. Phần góc nằm ngoài hình chiếu cột theo cả hai phương thuộc dải công xôn phương L. Ô chỉ chịu tải một phần vẫn lấy q trên toàn ô (thiên về an toàn). Ô hộp lấy Ma vì α1 ≥ α2 ở mọi tỉ số b/a của Bảng E.2. Khi xoay sang M2, kích thước theo phương mô men đổi theo, nhưng ô giữa hai cánh không đổi. Về φb và ψ: đồng ý với COD. Người dùng phải ghi căn cứ diện tích nén cục bộ khi nhập φb > 1. | — |

## 3. Các ghi chú khác của COD

| Mục | Trả lời |
|---|---|
| T03, cột 4 cho n > 4 | Đồng ý với COD: xu hướng trong bảng không đủ làm căn cứ. Ứng dụng đổi sang ghi "ngoài phạm vi" khi thép góc một hàng có hơn 4 bu lông. Khi đề xuất, ứng dụng bỏ qua phương án ngoài phạm vi, nên sẽ chọn ≤ 4 bu lông hoặc tăng đường kính. |
| BL-06, tải động | Với tải động, 14.3.11 cho dùng An, không có hệ số 1,18. Ứng dụng tính toàn bộ lực dọc trên An, nghĩa là bỏ hẳn phần lợi do ma sát. Kết quả vì thế nằm về phía an toàn ở cả hai trường hợp. Bên lập trình không có tài liệu diễn giải chính thức nào khác ngoài lời văn của điều 14.3.11. Giải trình này được giữ nguyên trong thuyết minh. |
| BL-08, thuyết minh | Đã sửa câu "lấy lớn hơn giữa hai phương" thành công thức đường chéo. |
| NEO-03, lực siết | Khi lực trượt giao cho chốt, ứng dụng không hiện F1 và F0 theo (L.6), (L.7) nữa, chỉ còn lực siết F theo L.4.1. |
| NEO-05, lắp bằng rung | Dữ liệu ETABS không có thông tin về cách lắp. Dòng cấu tạo ghi rõ yêu cầu "lắp bằng rung, H ≥ 20d". Người thiết kế xác nhận điều này trong hồ sơ. |
| NEO-07, nửa cứng và nhiều nhánh | Vẫn ngoài phạm vi, như đã ghi trong cơ sở tính toán. |

## 4. Phản hồi GEM – mục G

| Mục | Trạng thái | Nội dung |
|---|---|---|
| G2.1 | Đã sửa | Trùng với R01. Ca `P = 200, M3 = 200, V2 = 50` cho K3 = 99 và đã có test. |
| G3.1 | Đã sửa | F0 = max[F1; F + F1/k]. Khi P = 0, lực siết không còn nhỏ hơn F1. Với chốt chống cắt, không hiện F1 và F0. |
| G3.2 | Đã sửa | Điều kiện 7.1.1.3 nay dựa vào lb > 0, không dựa vào γc1 > 0, nên ca c ≤ d0/2 cũng bị chặn. |
| G3.3 | Đã sửa | (1) Thuyết minh L của 14.2.10 theo đường chéo. (2) Ô bản chỉ được tạo khi h > 2tf và bf > tw (chữ I) hoặc bf > 2tw (hộp), nên không còn chia cho 0. (3) Bảng vị trí đặt cột M2 trước cột K, và tiêu đề trộn đủ 7 cột. |

## 5. Uốn hai phương ở chân cột

Hai bên rà soát cùng đề nghị giữ trạng thái ngoài phạm vi. Bên lập trình đồng ý và **chưa triển khai** cách cộng ΔP đã nêu lần trước. GEM chỉ ra đúng: cách đó bỏ sót việc vùng nén dồn về một góc, làm tăng ứng suất bê tông và mô men bản đế ở góc.

Nếu triển khai sau này, bên lập trình đề nghị theo hướng 1 của GEM: giải cân bằng N–M2–M3 với khối nén Rb,loc dưới trục trung hoà nghiêng và các bu lông rời rạc. Bộ thử sẽ gồm các ca COD đề xuất: đối xứng, xoay 90°, một mô men bằng 0, kéo – uốn mất tiếp xúc.

Hướng này phải giải lặp, nên không ghi thành công thức Excel sống như các phép kiểm tra hiện có được. Thuyết minh Excel sẽ ghi kết quả số kèm các bước cân bằng để kiểm tra lại. Việc này cần thống nhất trước khi làm.

## 6. Việc còn lại

- Bảng tính Excel độc lập (`tools/bolt-xlsx/build.py`) **đã đồng bộ** ở commit `bc17934`. Bảng tính gồm phương lực chủ đạo, L theo đường chéo, fud/1,3, công thức (5) với Bảng 6, mặt bích đối xứng và M3 + M2, các kiểm tra cấu tạo mới, cột Ghi chú / Lưu ý / Kết luận ("CHƯA KẾT LUẬN"), và hướng dẫn lấy nội lực tại mặt vùng cứng. Bảng tính được tính lại bằng thư viện `formulas`: 0 lỗi trên 10 484 ô. 7 dòng ví dụ cho K trùng ứng dụng web đến 6 chữ số. Các ca ngoài phạm vi (thép góc c = 45 mm, 5 bu lông một hàng, mặt bích một phía có mô men ngược chiều, xoắn, lực cắt phương không chọn) đều ra "CHƯA KẾT LUẬN". Bảng tính không tự kiểm tra trạm nội lực và cặp thiếu tổ hợp vì người dùng tự dán nội lực; trang Hướng dẫn nêu cách lấy đúng dòng.
- Uốn hai phương ở chân cột: chờ thống nhất như mục 5.
- Chưa kiểm tra: chốt chống cắt, đường hàn và sườn chân cột, giật đứt bê tông, móng, liên kết nửa cứng.
