# Phản hồi góp ý rà soát liên kết bu lông theo TCVN 5575:2024

| Thông tin | Nội dung |
|---|---|
| Dự án | Steel Structural Design |
| Ngày phản hồi | 18/12/2026 |
| Góp ý được phản hồi | `GEM_GOP_Y_BULONG_TCVN_5575_2024.md` (GEM, 12 mục) và `COD_BAO_CAO_RA_SOAT_LIEN_KET_BU_LONG_TCVN_5575_2024.md` (COD, 8 mục), cùng rà soát bản `9d5d4a8` |
| Bản đã sửa | commit `e9e8327` |
| Kiểm thử | `npm test`: 42/42 đạt, gồm một bài kiểm thử mới chạy lại các ca của hai báo cáo |

## 1. Kết luận chung

Tất cả 20 mục đã được đối chiếu lại với bản TCVN 5575:2024 trong `ref/`: 5.2.2.2, Bảng 1, 7.1.1, Bảng 6, Bảng 43–45, 14.2.5, 14.2.10–14.2.14, 14.3.6, 14.3.7, 14.3.11, 15.9.7.

- **Đồng ý và đã sửa toàn bộ:** 17 mục.
- **Đồng ý một phần:** 3 mục (GEM A5 / COD BL-05, COD BL-03 phần δ, GEM C3). Phần chưa làm có giải trình ở mục 3.
- **Không có mục nào sai** về điều khoản.

Các mục trùng nhau giữa hai báo cáo:

| Nội dung | GEM | COD |
|---|---|---|
| Cấp độ bền cho liên kết ma sát và mặt bích | A4 | BL-03 |
| Mặt bích một phương, dấu mô men | A5 | BL-05 |
| Tiết diện thực | A1, A7 | BL-06 |
| Kết luận Excel bỏ qua cấu tạo | B1 | BL-02 (một phần) |
| Cấp chính xác và δ; Bảng 44 với cấu tạo | B2, B3 | BL-07 |
| Chiều dài mối nối dài | A3 | BL-08 |

**Thay đổi về cách kết luận.** Một nhóm nút chỉ được kết luận **"Đạt"** khi đồng thời thỏa bốn điều kiện:
1. K ≤ 1;
2. đạt cấu tạo;
3. có nội lực ETABS ở mọi cặp vị trí – tổ hợp "Chịu lực";
4. không có tổ hợp nào ra ngoài phạm vi sơ đồ tính.

Các trạng thái khác: "Không đạt", "Không đạt cấu tạo", "Thiếu nội lực", "Ngoài phạm vi sơ đồ", "Lỗi số liệu". Kết luận này dùng chung cho giao diện, Excel và PDF. Trong Excel, cột kết luận là công thức và trả "CHƯA KẾT LUẬN" khi có ghi chú ngoài phạm vi hoặc thiếu nội lực.

**Ảnh hưởng trên tệp ETABS mẫu (17 nhóm nút):**
- 10 nhóm dầm – cột và 1 nhóm nối xà có mô men M2 đáng kể. Nay chúng được đề xuất xét "M3 và M2 đồng thời", nên K tăng; ví dụ một nhóm từ 0,16 lên 0,62. Tất cả vẫn có K ≤ 1 (lớn nhất 0,91). 2 nhóm nối cột mặc định xét M3 và M2.
- Nhóm LK12 (cánh cột dày 6 mm, không đạt khoảng cách tối đa) trước đây ghi "ĐẠT" ở bảng tổng hợp Excel. Nay ghi "KHÔNG ĐẠT".

## 2. Phản hồi theo bảng của COD

| Mục | Trạng thái | Giải trình hoặc nội dung sửa | Commit và kiểm thử |
|---|---|---|---|
| BL-01 | Đồng ý, đã sửa | Nhóm một bu lông có mô men trong mặt phẳng nhóm được đánh dấu "Ngoài phạm vi sơ đồ" (14.2.11), không còn K = 0 đạt. Cảnh báo và trạng thái này được gom từ **mọi** tổ hợp của từng vị trí, không chỉ tổ hợp có K lớn nhất. Vị trí có trạng thái ngoài phạm vi được xếp lên đầu danh sách. | `e9e8327`. Ca tái hiện: `out` có nội dung, kết luận "Ngoài phạm vi sơ đồ". |
| BL-02 | Đồng ý, đã sửa | Thiếu nội lực được đếm theo từng cặp vị trí – tổ hợp "Chịu lực", có danh sách cặp thiếu trên giao diện, Excel (cột Ghi chú) và PDF. Nhóm có cặp thiếu được kết luận "Thiếu nội lực". Nhóm đã bật kiểm tra mà không có nội lực nào vẫn xuất hiện trong bảng tổng hợp. Kết luận tổng hợp Excel xét cả cấu tạo. | `e9e8327`. Ca tái hiện: "Thiếu nội lực", 3 cặp thiếu. Tệp mẫu: 0 cặp thiếu trên 2 470 cặp. |
| BL-03 | Đồng ý; phần δ đồng ý một phần | **Cấp bền:** cấp 5.6, 5.8 cho liên kết ma sát và mặt bích bị báo không đạt cấu tạo (5.2.2.2, 14.3.2). Khi đổi sang kiểu này, cấp bền tự chuyển 8.8. **Bảng 45, tải động, δ = 2 mm:** bảng không có cột này. App lấy cột "động và δ = 3÷6" (γh = 1,35 hoặc 1,70), là trị lớn hơn nên thiên về an toàn, và ghi rõ giả thiết ngay trong dòng tính γh. Không chặn kết luận vì δ = 2 mm nằm giữa hai cột của bảng và trị đã chọn bất lợi hơn. δ = 0 (cấp A) lấy cột δ = 1. | `e9e8327`. Kiểm thử: cấp 5.6 không đạt cấu tạo; γh = 1,70 ở ca tải động δ = 2. |
| BL-04 | Đồng ý, đã sửa | 14.3.6: khi Nt ≥ Pb và lực gây trượt dương, K = 99 (không đạt); khi lực trượt bằng 0 thì K = 0. Công thức giống nhau trên app và Excel. | `e9e8327`. Ca tái hiện cho K > 1. |
| BL-05 | Đồng ý một phần | **Đã sửa:** (1) Thêm lựa chọn "M3 và M2 đồng thời" cho mặt bích, cộng thêm M2·xmax/Σxi², tức phân phối đàn hồi theo khoảng cách ngang. App tự chọn lựa chọn này khi nội lực của nhóm có M2 đáng kể. (2) Mặt bích một phía có thêm ô "dấu mô men gây kéo phía có bu lông". Tổ hợp ngược dấu bị báo ngoài phạm vi. (3) Mô men ngoài phương đã chọn vượt max(1 kN·m; 10 %) thì mặt bích bị báo ngoài phạm vi. Nhóm chịu cắt chỉ được cảnh báo, vì sơ đồ chỉ xét mô men trong mặt phẳng nhóm. **Chưa làm, đã ghi trong phạm vi thuyết minh:** tính không gian đầy đủ theo 15.9.7, lực bẩy do bản mặt bích cong dạng nắm, bản mặt bích chịu uốn, vùng cánh và bụng cột (15.9.8 c, 15.9.9). Cách phân phối tuyến tính là phương pháp gần đúng mà 15.9.7 cho phép. Thuyết minh ghi rõ kết luận chỉ áp dụng cho nhóm bu lông. | `e9e8327`. Kiểm thử: M3 âm và M2 ngoài phương cho `out`; M3 + M2 cho K lớn hơn M3 riêng. |
| BL-06 | Đồng ý, đã sửa | An ≤ 0 khi đã nhập kích thước: báo "Lỗi số liệu", không bỏ qua K4. fy > 440 MPa: dùng fud/γu, γu = 1,3 (7.1.1.1). Thêm công thức (5) cho thép góc đơn (xem GEM A1). **Về 14.3.11:** app đã dùng A (khi An ≥ 0,85A) hoặc Aef = 1,18An khi tải tĩnh, và An khi tải động. Đây chính là cách 14.3.11 kể đến việc một nửa nội lực trong thân mỗi bu lông truyền bằng ma sát. Vì vậy không giảm thêm lực dọc tại tiết diện giảm yếu. | `e9e8327`. Kiểm thử: lỗi An ≤ 0; fdn = fud/1,3 với S450. |
| BL-07 | Đồng ý, đã sửa | Cấp chính xác và δ được kiểm tra cùng nhau: A thì δ = 0, B thì δ = 1÷3 mm. Đổi A sang B thì δ tự lấy 2. Thêm ô "phương lực chủ đạo" cho nhóm chịu cắt; mặc định dọc trục thanh với thanh giằng, vuông góc với dầm gối khớp. s của Bảng 44 lấy dọc phương lực. Mặt bích lấy theo khoảng cách hàng (phương lực cắt). Cấu tạo theo Chú thích 4 Bảng 43: với fy < 540 MPa, a ≥ 1,5d và s dọc phương lực ≥ 2d, vì ép mặt đã nhân γb2 nội suy theo Bảng 44. Phương ngang vẫn giữ 2,5d. | `e9e8327`. Kiểm thử: cấp B, δ = 0 không đạt; a = 1,83d đạt. |
| BL-08 | Đồng ý, đã sửa | L = max[(nc − 1)px; (nr − 1)py], tức lấy phương lớn hơn của lưới, thiên về an toàn khi chưa biết phương trượt. β dùng db (đường kính thân), là trị cho β nhỏ hơn so với dùng đường kính lỗ. Chưa áp dụng ngoại lệ "lực tác dụng trên toàn bộ chiều dài liên kết" (thiên về an toàn). Ba quy ước này ghi trong cơ sở tính toán. | `e9e8327`. Kiểm thử: 1 cột × 6 hàng, py = 80, M20: L = 400 mm, β = 0,98. |

## 3. Phản hồi các mục của GEM

### A. Sai lệch quan trọng

**A1 – Công thức (5), thép góc đơn: đồng ý, đã sửa.**
- Thêm ô "bề rộng cánh thép góc được liên kết b". Khi nhóm là thép góc đơn (giằng chữ L lấy tự động), một hàng bu lông và fy ≤ 380 MPa, app tính thêm:
  - An1 = t(c − d/2);
  - α1, α2, β theo Bảng 6, nhiều hơn 4 bu lông lấy cột 4;
  - γc1 = (α1·An1/An + α2)·β;
  - K5 = N·γu/(An·fud·γc1).
- Một bu lông: β lấy theo bậc 0,65 / 0,85 / 1,00 của a, không nội suy. Bảng không cho nội suy nên chọn trị thiên về an toàn.
- Ví dụ của GEM (L75×6, 2 M16) cho N5 = 124,8 kN, khớp tính tay.
- Chưa áp dụng giảm 10 % γc1 cho cột đường dây tải điện, vì ngoài phạm vi nhà.

**A2 – Mặt bích đối xứng chồng hàng: đồng ý, đã sửa.**
- `layout()` chỉ giữ hàng có y ≥ (h − tf)/2 + 1,25d (làm tròn 5 mm).
- Thêm ô h − tf. `detailing()` kiểm tra 2·ymin − (h − tf) ≥ 2,5d (hoặc 2d theo Chú thích 4).
- Ví dụ h = 400: bố trí cũ có khoảng cách 26 mm, nay bị báo không đạt. Bố trí mới chỉ còn 3 hàng.
- Trường hợp người dùng nhập hàng xuống quá trục giữa mà vẫn để "đối xứng": phép kiểm tra trên cho trị âm hoặc nhỏ nên bị báo không đạt.

**A3 – β mối nối dài: đồng ý, đã sửa.** Xem COD BL-08.

**A4 – Cấp 5.6, 5.8 trong ma sát và mặt bích: đồng ý, đã sửa.** Xem COD BL-03.

**A5 – Mô men M2 ở mặt bích: đồng ý một phần.**
- Xem COD BL-05.
- Nối cột mặc định "M3 và M2 đồng thời". Nút dầm – cột tự chuyển sang lựa chọn này khi M2 đáng kể.

**A6 – γc và γm: đồng ý, đã sửa.**
- **γc:** theo Chú thích 4 Bảng 1, chỉ hệ số của cấu kiện mục 1 và 2 được kể khi tính liên kết. App lấy γc của nhóm cấu kiện khi trị đó là 0,95; 0,90 hoặc 0,87; các trị khác lấy 1.
- **γm:** lấy γm của nhóm cấu kiện khi thép bản cùng mác với cấu kiện. Ví dụ thép hậu tố EN nhận 1,10 từ `gradeGm`.
- Thêm ô chọn γm (theo Bảng 3 / 1,05 / 1,10 / 1,00) cho cả liên kết bu lông và bản đế chân cột.

**A7 – Tiết diện thực: đồng ý, đã sửa.**
- K4 dùng |N|, vì (4) áp dụng cả khi chịu nén.
- fy > 440 MPa dùng fud/γu.
- Xem thêm COD BL-06.

### B. Báo cáo, giao diện, cấu tạo

**B1 – Kết luận Excel: đồng ý, đã sửa.**
- Bảng tổng hợp có thêm cột "Ghi chú". Cột "Kết luận" là công thức xét K, cấu tạo và ghi chú.
- Mỗi bảng chi tiết có thêm dòng "Kết luận chung".

**B2 – Đổi A → B giữ δ = 0: đồng ý, đã sửa.** Xem COD BL-07.

**B3 – Chú thích 4 và mục 2d Bảng 43: đồng ý, đã sửa.**
- Ép mặt, fy < 540 MPa: a ≥ 1,5d, s dọc phương lực ≥ 2d.
- Liên kết ma sát: khoảng cách đến mép ≥ 1,3d theo mọi phương. Khoảng cách giữa các bu lông vẫn là 2,5d, vì Chú thích 4 gắn với γb của 14.2.9 (ép mặt).

**B4 – Mặt bích tiết diện hộp, ống: đồng ý, đã sửa.**
- Với BOX và PIPE, mọi hàng bu lông đặt ngoài cánh, g = max(3d; 0,6b).
- Mặt bích vòng của ống vẫn được quy về sơ đồ hàng song song. Đây là giả thiết gần đúng, người dùng cần sửa `ys`, `g` theo bản vẽ.

### C. Ghi chú

- **Nhãn 14.3.7: đã sửa** thành "Tổng chiều dày các cấu kiện cùng trượt về một phía Σt ≤ 4db". Trị dùng trong phép kiểm tra vốn đã là Σt cùng trượt về một phía.
- **14.2.5: đã thêm** lưu ý vào cơ sở tính toán: vị trí ren bu lông chịu cắt phải ghi trên bản vẽ.
- **Danh sách γc: đồng ý một phần.**
  - Đã thêm 0,87 (cột hộp nhà > 150 m) và 1,05 (cột nhà công nghiệp một tầng có cầu trục).
  - Chưa thêm 1,10 của mục 6. Hệ số này chỉ dùng cho kiểm tra tiết diện thực của cấu kiện chịu tải tĩnh có fy ≤ 440 MPa, không dùng cho bu lông. App hiện chưa biết tính chất tải của liên kết chịu cắt, nên lấy 1 cho cả tiết diện thực, thiên về an toàn.

## 4. Việc còn lại

- **Bảng tính Excel độc lập:** `Bang tinh lien ket bu long TCVN 5575-2024.xlsx`, dựng bằng `tools/bolt-xlsx/build.py`, chưa được cập nhật theo các sửa trên. Các mục áp dụng cho bảng tính này: A3/BL-08, A4/BL-03, BL-04, B1, B2/BL-07, B3. Sẽ cập nhật ở bước sau nếu được yêu cầu.
- **Ngoài phạm vi, đã ghi trong thuyết minh:** bản mặt bích chịu uốn và lực bẩy, vùng nút cột, đường hàn, cắt khối và ổn định bản mã, mỏi.
