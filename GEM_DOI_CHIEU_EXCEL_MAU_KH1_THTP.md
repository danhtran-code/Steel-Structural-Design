# Báo cáo đối chiếu bảng tính Excel mẫu `Tinh ket cau thep KH1-THTP.xls` với ứng dụng (`Steel Structural Design`)

**Ngày đối chiếu:** 18/12/2026  
**Tệp mẫu đối chiếu:** `ref/Tinh ket cau thep KH1-THTP.xls` (tạo 06/2006, lưu gần nhất 17/12/2026; 9 sheet: `Sheet2`, `CSMD`, `GT`, `Dam thep G.A`, ` Dam thep G.B`, `TM`, `Ban de`, `chan cot`, `dau cot`)  
**Phiên bản ứng dụng đối chiếu:** commit `bc17934` (`js/tcvn.js`, `js/section.js`, `js/base.js`)  
**Tiêu chuẩn chuẩn mực:** TCVN 5575:2024 & TCVN 5574:2018

---

## 1. Kết luận tổng quát

1. **Khác biệt nền tiêu chuẩn:** Bảng tính Excel mẫu được lập theo tiêu chuẩn cũ **TCXDVN 338:2005 / TCVN 5575:2012** (đơn vị `kG/cm²`, `T`, `Tm`, thép `CT3` có $R = 2100\text{ kG/cm}^2$, $R_c = 1200\text{ kG/cm}^2$, bê tông `#250` có $R_n = 1150\text{ T/m}^2$). Ứng dụng tính theo **TCVN 5575:2024** (hệ SI `N, mm, MPa`, đường cong ổn định `a/b/c`, bảng tra mới Bảng D, E, F, Phụ lục L).
2. **Khớp các công thức nền:** Khi quy về cùng cường độ $R = 210\text{ MPa}$ (để tách riêng sai lệch công thức với sai lệch mác thép), các đại lượng hình học ($A, I_x, I_y, W_x, W_y, S_c$), độ bền uốn thuần túy ($M/W_x$), độ bền cắt ($QS/(I_x t_w)$), độ mảnh quy ước ($\bar{\lambda}_x, \bar{\lambda}_y, \bar{\lambda}_w$) và độ lệch tâm $m_x$ **khớp 100%** giữa Excel và ứng dụng.
3. **Các sai lệch lớn (thậm chí ngược kết luận ĐẠT / KHÔNG ĐẠT) đều xuất phát từ LỖI CÔNG THỨC NGHIÊM TRỌNG trong chính bảng tính Excel mẫu**, không phải lỗi của ứng dụng:
   - Sheet dầm (`CSMD`, `GT`, `Dam thep G.A`, ` Dam thep G.B`): tính sai $W_{cn}$ lớn gấp **2,5 lần** $W_x$, sai công thức miễn ổn định tổng thể, thiếu hệ số `3` trong ứng suất tương đương $\sqrt{\sigma^2 + 3\tau^2}$.
   - Sheet `chan cot`: bỏ quên hoàn toàn mô men $M_x = 34{,}53\text{ Tm}, M_y = 2{,}04\text{ Tm}$ trong kiểm tra độ bền và ổn định tổng thể (Excel báo `K = 0,116` ĐẠT, thực tế `K = 3,59–3,90` KHÔNG ĐẠT!).
   - Sheet `Ban de`: lấy lực dọc từ `chan cot` nhưng bỏ qua mô men $34{,}53\text{ Tm}$, diện tích bản đế chọn lớn hơn diện tích móng ($0{,}22 > 0{,}20\text{ m}^2$), nhập sai phần vươn công xôn (`110 mm` thay vì `167 mm`), không tính bu lông neo.
4. **Một nội dung bảng Excel có nhưng ứng dụng chưa có:** Mục 8 của các sheet dầm (tính chiều cao đường hàn cánh–bụng dầm tổ hợp hàn).

---

## 2. Đối chiếu chi tiết phần Dầm tổ hợp hàn (`CSMD`, `GT`, `Dam thep G.A`, ` Dam thep G.B`)

### 2.1. Bảng so sánh kết quả (tỉ số sử dụng $K = \text{VT}/\text{VP}$)

> Cột **App ($R=210$)** chạy cùng $R = 210\text{ MPa}$ (với quy đổi $1\text{ T} = 10\text{ kN}$) để so thuần công thức; cột **App (`S235`)** chạy theo TCVN 5575:2024 ($f_{yd} = 235/1{,}05 = 223{,}8\text{ MPa}$, $1\text{ T} = 9{,}80665\text{ kN}$).

| Sheet (Tiết diện, Nội lực, $l_0$) | Hạng mục kiểm tra | Excel mẫu | App ($R=210$) | App (`S235`) | Đánh giá sai lệch |
|---|---|---:|---:|---:|---|
| **`CSMD`** (`300×150×8×10`, $M=1{,}877\text{ Tm}$, $Q=1{,}288\text{ T}$, $l_0=7{,}45\text{ m}$) | Độ bền uốn | `0,172` | `0,172` | `0,159` | Khớp 100% |
| | Độ bền cắt | `0,051` | `0,050` | `0,046` | Khớp (chênh 1,7% do $R_c=1200$ vs $0{,}58\times 2100 = 1218$) |
| | Ứng suất tương đương | `0,142` | `0,144` | `0,132` | Excel thiếu hệ số `3` trước $\tau^2$ |
| | **Ổn định tổng thể** | **`0,138`** ($\varphi_b=0{,}543$) | **`0,298`** ($\varphi_b=0{,}578$) | **`0,293`** ($\varphi_b=0{,}543$) | **Excel sai $W_{cn}$ gấp 2,42 lần $W_x$!** |
| | Ổn định cục bộ cánh | `0,453` | `0,188` | `0,186` | App kể hệ số $\sqrt{f_{yd}/\sigma_c}$ theo 8.5.18 |
| **`GT`** (`300×150×8×10`, $M=0{,}863\text{ Tm}$, $Q=0{,}576\text{ T}$, $l_0=7{,}45\text{ m}$) | Độ bền uốn | `0,079` | `0,079` | `0,073` | Khớp 100% |
| | **Ổn định tổng thể** | **`0,064`** | **`0,137`** | **`0,134`** | **Excel sai $W_{cn}$** |
| **`Dam thep G.A`** (`500×200×8×10`, $M=26{,}3\text{ Tm}$, $Q=8{,}4\text{ T}$, $l_0=7{,}45\text{ m}$) | Độ bền uốn | `0,998` | `0,998` | `0,918` | Khớp 100% |
| | Độ bền cắt | `0,201` | `0,198` | `0,182` | Khớp |
| | **Ổn định tổng thể** | **`0,805` (Đạt)** | **`1,746` (KHÔNG ĐẠT)** | **`1,712` (KHÔNG ĐẠT)** | **NGƯỢC KẾT LUẬN! Excel sai $W_{cn}$ gấp 2,50 lần!** |
| | Ổn định cục bộ cánh | `0,613` | `0,612` | `0,606` | Khớp (do $\sigma_c \approx f_{yd}$) |
| **` Dam thep G.B`** (`200×200×8×10`, $M=8{,}176\text{ Tm}$, $Q=1{,}96\text{ T}$, $l_0=7{,}45\text{ m}$) | Độ bền uốn | `0,973` | `0,973` | `0,895` | Khớp 100% |
| | Giới hạn miễn ÔĐTT $[l_0/b]$ | `37,86` (**Miễn**) | `28,36` (**Phải kiểm**) | `27,47` (**Phải kiểm**) | **Excel gõ sai công thức Bảng 12!** |
| | **Ổn định tổng thể** | **`0,460` (Đạt)** | **`1,045` (KHÔNG ĐẠT)** | **`0,978`** | **Excel sai $W_{cn}$ gấp 2,17 lần!** |

### 2.2. Các lỗi cụ thể trong 4 sheet dầm của Excel mẫu

1. **Sai $W_{cn}$ trong kiểm tra ổn định tổng thể (ô `H73`, `H74`, `D139`):**
   - Excel tính `Icn = Ix + A * ((hb + dc)/2)^2` (dời trục quán tính về tim cánh nén), rồi `Wcn = Icn / hd * 2`, làm $W_{cn}$ lớn gấp **2,17 – 2,50 lần** mô men chống uốn thực $W_x$!
   - Theo TCVN 5575:2024 công thức **(68)** (và cả tiêu chuẩn cũ), $W_{cx}$ đối với tiết diện chữ I đối xứng **chính là $W_x$**. Lỗi này làm dầm `Dam thep G.A` bị đánh giá sai hoàn toàn (`K = 0,805` ĐẠT trong khi thực tế `K = 1,71–1,75` KHÔNG ĐẠT).
2. **Gõ sai công thức điều kiện miễn kiểm tra ổn định tổng thể (ô `D119`):**
   - Excel viết `0,41 + 0,0032*(bc/dc) + (0,73 - 0,16*bc)*(bc/hc)` — gõ nhầm **`0,16*bc`** thay vì **`0,016*(bc/dc)`** theo Bảng 12 (8.4.4 b). Với `Dam thep G.B` ($b_c/d_c = 20$), số hạng đúng là $0{,}73 - 0{,}016\times 20 = 0{,}41$, còn Excel tính $0{,}73 - 0{,}16\times 0{,}2 = 0{,}698$, đẩy giới hạn $[l_0/b]$ lên `37,86` (báo sai là miễn kiểm tra, trong khi đúng chỉ là `28,36`).
3. **Thiếu hệ số `3` trong ứng suất tương đương (ô `D99`):**
   - Excel viết `SQRT(sigma^2 + tau^2)` thay vì công thức **(43a)** $\sqrt{\sigma_1^2 + 3\tau_1^2} \le 1{,}15 f_{yd}\gamma_c$ (và dùng mô men tĩnh nửa tiết diện `Sc` thay vì riêng cánh `Sf` cho $\tau_1$ tại mép bụng).
4. **Cố định công thức $\psi = 2{,}25 + 0{,}07\alpha$ (ô `D148`) và nhân cứng $0{,}95$ ở vế phải `D140`:**
   - Công thức $\psi$ trong Excel chỉ áp dụng cho 1 dạng tải cố định; ứng dụng tính theo Bảng F.1 TCVN 5575:2024 theo sơ đồ tải và điều kiện liên kết.
5. **Ổn định cục bộ cánh (ô `D178`):** Excel giữ cứng $\bar{\lambda}_{uf} = 0{,}5$, không xét hệ số nâng $\sqrt{f_{yd}/\sigma_c}$ theo 8.5.18 / (96) khi dầm làm việc dưới tải nhỏ (thiên về an toàn).
6. **Hạng mục bổ sung ở Excel:** Mục 8 (`R216–R226`) tính chiều cao đường hàn cánh–bụng dầm tổ hợp hàn; ứng dụng hiện chưa có phần tính đường hàn liên kết cánh–bụng.

---

## 3. Đối chiếu chi tiết phần Cột thép (`chan cot`, `dau cot`)

> Lưu ý lỗi nhập tiết diện trong Excel ở cả hai sheet (`C14:C17`): Excel đặt cánh dày `dc = 8 mm` mỏng hơn bụng `db = 10 mm`, và ô `C16` viết `hb = 0,3 - 2*C17` (trừ `2*db` thay vì `2*dc`), khiến chiều cao thực của tiết diện là **`296 mm`** (`chan cot`) và **`596 mm`** (`dau cot`) thay vì 300 / 600 mm.

### 3.1. Bảng so sánh kết quả

| Sheet (Tiết diện thực, Nội lực) | Kiểm tra | Excel mẫu | App ($R=210$) | App (`S235`) | Đánh giá sai lệch |
|---|---|---:|---:|---:|---|
| **`chan cot`** (`296×200×10×8`, $L_x=4{,}2\text{ m}, L_y=3{,}0\text{ m}$, $N=14{,}61\text{ T}, M_x=34{,}53\text{ Tm}, M_y=2{,}04\text{ Tm}$) | Độ mảnh $\bar{\lambda}_x / \bar{\lambda}_y$ | `1,129 / 2,269` | `1,129 / 2,269` | `1,165 / 2,342` | Khớp 100% |
| | Độ lệch tâm $m_x$ / $m_{ef}$ | `24,79 / 31,06` | `24,79 / 31,44` | `24,79 / 31,44` | Khớp (Excel nhập tay $\eta=1{,}253$) |
| | **Độ bền** | **`0,116` (Đạt)** | **`3,899` (KHÔNG ĐẠT)** | **`3,588` (KHÔNG ĐẠT)** | **LỖI LỚN! Excel chỉ tính $N/A$, bỏ quên $M_x, M_y$!** |
| | **Ổn định tổng thể** | **`0,151` (Đạt)** | **`3,899` (KHÔNG ĐẠT)** | **`3,588` (KHÔNG ĐẠT)** | **LỖI LỚN! Excel chỉ tính nén đúng tâm $N/(\varphi A)$!** |
| **`dau cot`** (`596×200×10×8`, $L_x=4{,}2\text{ m}, L_y=3{,}0\text{ m}$, $N=11{,}08\text{ T}, M_x=23{,}4\text{ Tm}, M_y=0$) | Độ mảnh $\bar{\lambda}_x / \bar{\lambda}_y$ | `0,607 / 2,776` | `0,607 / 2,776` | `0,627 / 2,866` | Khớp 100% |
| | Độ bền | `0,697` (dẻo) | `0,815` (đàn hồi) | `0,750` (đàn hồi) | App kiểm đàn hồi (105) thiên về an toàn hơn dẻo (106); Excel copy nhầm $c_x=1{,}1075$ |
| | Ổn định trong MP uốn (108) | `0,698` ($\varphi_e=0{,}084$) | `0,604` ($\varphi_e=0{,}097$) | `0,557` | Excel copy tay $\eta=1{,}253$ từ `chan cot` và tra bảng cũ |
| | Ổn định ngoài MP uốn (110) | *Bỏ qua* | `0,324` | `0,307` | Excel ghi chú bỏ qua; App tính đủ |
| | **Ổn định cục bộ bụng** | **`58 / 31,32` (KHÔNG ĐẠT)** | **`1,852 / 4,669` (Đạt)** | **Đạt** | **Excel dùng nhầm công thức cột nén đúng tâm** cho cột $m_x=12{,}9$ |
| | Ổn định cục bộ cánh | `0,862` (`11,88/13,78`) | `0,840` | `0,844` | Gần khớp (nhưng ô `D109` của Excel tham chiếu nhầm `D107` thay vì `D110`!) |

### 3.2. Tóm tắt sai lệch ở 2 sheet cột

1. **Sheet `chan cot` bỏ quên toàn bộ mô men khi kiểm tra bền & ổn định (`C62`, `D86`):** Mặc dù có $M_x = 34{,}53\text{ Tm}$ và $M_y = 2{,}04\text{ Tm}$, ô `C62` chỉ tính `N/A` và ô `D86` chỉ tính `N/(φmin·A)`, nên báo "Thỏa mãn" trong khi ứng suất thực vượt cường độ gần **4 lần** (`K = 3,59–3,90`).
2. **Sheet `dau cot` bỏ qua ổn định ngoài mặt phẳng uốn (110)** (dòng 86 ghi rõ không xét), copy cứng $c_x = 1{,}1075$ và $\eta = 1{,}253$ từ `chan cot` sang dù $A_f/A_w = 0{,}276$ khác hẳn, dùng công thức ổn định cục bộ bản bụng của **nén đúng tâm** cho cột nén lệch tâm lớn ($m_x = 12{,}90$, phải nội suy về dầm theo 9.4.3 TCVN 5575:2024), và gõ nhầm tham chiếu ô `D107` ($b_0$) thay vì `D110` ($\bar{\lambda}'$) trong công thức cánh `D109`.
3. **Điểm khác biệt về triết lý tính bền ở `dau cot`:** Excel tính độ bền cột nén uốn có xét biến dạng dẻo (dạng công thức 106 với $c_x, c_y, n$), còn ứng dụng tính theo **đàn hồi (105)** (thiên về an toàn hơn ~17%, đồng nhất với phạm vi ứng dụng đã nêu trong thuyết minh).

---

## 4. Đối chiếu chi tiết phần Bản đế chân cột (`Ban de` & `TM`)

| Nội dung | Excel mẫu (`Ban de`) | Ứng dụng (`js/base.js` – TCVN 5575:2024) | Đánh giá |
|---|---|---|---|
| **Nội lực chân cột** | Link `N = 14,61 T` từ `chan cot`, **bỏ qua hoàn toàn $M_x = 34{,}53\text{ Tm}, M_y = 2{,}04\text{ Tm}$** | Lấy đầy đủ $(P, V_2, V_3, M_2, M_3)$ cho mọi tổ hợp ULS từ ETABS | Excel tính như chân khớp dù cột đang chịu mô men chân rất lớn (nếu có $M_3 = 345{,}3\text{ kN}\cdot\text{m}$, bản đế `630×350×30` + 4 M36 vẫn không đạt: `K1 = 2,46`, `K4 = 4,95`) |
| **Nén cục bộ bê tông** | Chọn `Abd = 0,22 m² > Am = 0,20 m²` (bản đế to hơn cổ móng!), `mcb = (Am/Abd)^(1/3) = 0,969` nhưng vẫn dùng `mcb = 1,1` | Kiểm tra theo TCVN 5574:2018 ($1 \le \varphi_b \le 2{,}5$), xét vùng nén lệch tâm $x \le \xi_R h_0$ | Excel mâu thuẫn hình học và dùng công thức $m_{cb}$ cũ |
| **Chiều dày bản đế** (nếu cùng chân khớp $N = 146{,}1\text{ kN}, M = 0$, bản `630×350`, cột `296×200`) | `tp = 12,09 mm` (nhập phần vươn công xôn `h = 110 mm`, rộng cột `250 mm`, $\gamma_c = 1{,}1$, $R = 210$) | `tp = 14,37 mm` theo **Mục 8.6 (100)–(103)**, phần vươn thực $c = (630 - 296)/2 = 167\text{ mm}$, kiểm thêm công xôn phương $B$ & ô bản 3 cạnh, `S235`, $\gamma_c = 1{,}20$ (Bảng 1 mục 9) | Excel nhập nhầm phần vươn công xôn (`110` vs thực tế `167 mm`) nên ra bản đế mỏng hơn thực tế |
| **Bu lông neo** | **Không tính toán** (chỉ ghi chú cấu tạo 2–4 Ø20–25) | Tính đủ theo **Phụ lục L**: kéo (L.1, L.3, L.5), trượt ma sát (L.9), mỏi (L.2), lực siết (L.6–L.7), chiều sâu ngàm (L.10, L.5.1), cấu tạo (Bảng L.1, L.2, L.5.3) | Ứng dụng đầy đủ và chặt chẽ hơn hẳn |
| **Cấu tạo dầm đế & sườn** | Sheet `TM` mô tả thuyết minh chữ cho chân cột có dầm đế và sườn (không có phép tính số) | Chưa kiểm tra sườn/dầm đế, đã ghi rõ trong phạm vi | Tương đồng phạm vi chưa tính số cho sườn |

---

## 5. Tổng kết khuyến nghị

- **Không nên dùng `ref/Tinh ket cau thep KH1-THTP.xls` làm chuẩn đối chiếu nghiệm thu cho ứng dụng**, vì tệp Excel này vừa theo tiêu chuẩn cũ (TCXDVN 338:2005) vừa chứa **nhiều lỗi công thức nghiêm trọng gây thiếu an toàn** (`Wcn` gấp 2,5 lần ở dầm, sai công thức Bảng 12, bỏ quên mô men ở `chan cot` và `Ban de`, thiếu hệ số `3` trong (43a), gõ sai ô tham chiếu ở `dau cot`).
- **Ứng dụng `Steel Structural Design` đang tính đúng và chặt chẽ hơn rõ rệt** theo TCVN 5575:2024 trên tất cả các nội dung trùng phạm vi (dầm, cột, bản đế, bu lông neo).
- **Điểm có thể cân nhắc bổ sung vào ứng dụng trong tương lai (nếu cần):** tính chiều cao đường hàn cánh–bụng của dầm tổ hợp hàn (hạng mục duy nhất ở sheet dầm của Excel mẫu mà ứng dụng chưa có).
