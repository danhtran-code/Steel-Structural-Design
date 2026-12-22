# Báo cáo rà soát tính toán liên kết bu lông theo TCVN 5575:2024

**Dự án:** `Steel Structural Design`  
**Phiên bản đối chiếu ban đầu:** commit `9d5d4a8`  
**Cập nhật gần nhất (18/12/2026):** commit `a80161c` (tái kiểm phản hồi `PHAN_HOI_TAI_KIEM_BULONG_CHAN_COT.md` sau các sửa đổi ở `js/base.js`, `js/bolt.js`, `js/report-bolt.js`, `js/conn-ui.js`)  
**Tài liệu đối chiếu:** TCVN 5575:2024 – *Thiết kế kết cấu thép* (`ref/TCVN5575_2024_921459.pdf`: Bảng 1, 5.2.2, 6.4, 6.5, 7.1.1.3, 8.6, 14.2, 14.3, 15.9, 15.10, Phụ lục C, Phụ lục E, Phụ lục L) và TCVN 5574:2018  
**Các tệp đã rà soát:** `js/bolt.js`, `js/base.js`, `js/conn-ui.js`, `js/report-bolt.js`, `tests/core.test.mjs`, `tools/bolt-xlsx/build.py`

---

## Tóm tắt nhanh

Phần lõi công thức tính một bu lông và các bảng tra (`BCLS`, `BDIA`, `SURF`, công thức (186)–(192), 14.3.6, Bảng 44–45) được cài đặt chuẩn xác, kiến trúc dùng chung công thức Excel (`evalF`) giữa trình duyệt và tệp Excel rất sạch sẽ.

Tuy nhiên, quá trình đối chiếu chi tiết với TCVN 5575:2024 phát hiện **7 sai lệch quan trọng / có thể thiên về không an toàn**, **4 lỗi logic báo cáo – giao diện – cấu tạo**, và **1 nhóm ghi chú nhỏ**.

| Mức độ | Số lượng | Trọng tâm chính |
|---|---:|---|
| **A. Quan trọng / có thể không an toàn** | 7 | Công thức (5) thép góc đơn chịu kéo (7.1.1.3); chồng hàng bu lông mặt bích đối xứng (`sym`); hệ số $\beta$ mối nối dài phương `y` (14.2.10); cấp 5.6/5.8 trong ma sát & mặt bích; mô men `M2` ở nối cột `cc`; kế thừa $\gamma_c, \gamma_m$; tiết diện thực $f_y > 440$ và lực nén |
| **B. Lỗi báo cáo, giao diện, cấu tạo** | 4 | Excel `Tong hop` kết luận `ĐẠT` khi cấu tạo sai; đổi cấp `A → B` giữ `δ = 0`; mâu thuẫn Bảng 44 & `detailing()` + thiếu mục 2d Bảng 43; `layout()` mặt bích cho hộp/ống kín |
| **C. Chi tiết nhỏ / ghi chú** | 1 | Nhãn 14.3.7 ($\Sigma t \le 4 d_b$); lưu ý ren chịu cắt 14.2.5; danh sách chọn $\gamma_c$ |

---

## A. Sai lệch quan trọng / có thể thiên về KHÔNG an toàn

### A1. Thanh giằng thép góc đơn (`L`) chịu kéo liên kết một cánh thiếu kiểm tra công thức (5) (Điều 7.1.1.3, Bảng 6)
- **Vị trí:** `js/bolt.js:141`, `js/bolt.js:193`
- **Hiện trạng trong code:**
  - `baseSol` thiết lập `bp = A/t`, `tp = t`, `n2 = 1` để `K4` kiểm tra công thức (4): $\dfrac{N}{A_n f_{yd} \gamma_c} \le 1$.
  - Chưa kiểm tra công thức (5) khi thép góc đơn chịu kéo được liên kết theo một cánh bằng một hàng bu lông (`nc = 1..6, nr = 1`).
- **Quy định TCVN 5575:2024 (Điều 7.1.1.3 trang 28, Bảng 6 trang 29):**
  - Với thép góc đơn chịu kéo làm bằng thép có $f_y \le 380\text{ MPa}$, liên kết theo một cánh bằng một hàng bu lông (trục lỗ cách sống $\ge 0{,}5b$ và cách mép $\ge 1{,}2d$), ngoài công thức (4) phải kiểm tra thêm:
    $$\frac{N}{A_n f_{ud}} \cdot \frac{\gamma_u}{\gamma_{c1}} \le 1 \qquad (5)$$
    trong đó $\gamma_u = 1{,}3$, $\gamma_{c1} = \left(\alpha_1 \dfrac{A_{n1}}{A_n} + \alpha_2\right)\beta$, với $A_{n1}$ là diện tích phần tiết diện nằm giữa mép lỗ bu lông và mép ngoài cánh được liên kết, và $\alpha_1, \alpha_2, \beta$ tra theo Bảng 6 phụ thuộc số bu lông trong hàng (1, 2, 3, $\ge 4$) và khoảng cách $a, s$.
- **Ví dụ số:** Thanh giằng `L75×6` ($A = 864\text{ mm}^2$), thép `SS400` ($f_{yd} = 222{,}7\text{ MPa}$, $f_{ud} = 363{,}6\text{ MPa}$), 2 bu lông `M16` ($d = 18\text{ mm}$) đặt giữa cánh ($37{,}5\text{ mm}$):
  - $A_n = 756\text{ mm}^2$, $A_{n1} = (37{,}5 - 9)\times 6 = 171\text{ mm}^2 \implies A_{n1}/A_n = 0{,}226$.
  - Bảng 6 (2 bu lông, $a \ge 1{,}5d, s \ge 2d$): $\alpha_1 = 1{,}77$, $\alpha_2 = 0{,}19$, $\beta = 1{,}00 \implies \gamma_{c1} = 0{,}590$.
  - Sức chịu kéo theo (5): $N_5 = 756 \times 363{,}6 \times 0{,}590 / 1{,}3 = \mathbf{124{,}8\text{ kN}}$.
  - Sức chịu kéo theo `K4` (công thức 4, $\gamma_c = 1$): $N_4 = 756 \times 222{,}7 = \mathbf{168{,}4\text{ kN}}$ (**cao hơn tiêu chuẩn +35%**; với 1 bu lông có thể lệch $> 100\%$).
- **Đề xuất sửa:** Khi `j.kind === 'brace'`, `shape === 'L'` và `nr === 1` ($f_y \le 380\text{ MPa}$), bổ sung kiểm tra công thức (5) với $\alpha_1, \alpha_2, \beta$ theo Bảng 6 (tính $A_{n1} = (c - d/2) t$, dùng khoảng cách mép $c$ đã nhập).

---

### A2. Mặt bích bố trí đối xứng (`sym = true`): có thể sinh hàng bu lông chồng nhau và `detailing()` không kiểm tra khoảng cách giữa hai nửa
- **Vị trí:** `js/bolt.js:148`, `js/bolt.js:205-206`
- **Hiện trạng trong code:**
  - `layout()` lọc các hàng chịu kéo theo điều kiện `y > g.h / 3`, trong khi `sym = true` là mặc định cho mọi mặt bích (`bc`, `bb`, `cc`) và phản xạ đối xứng các hàng sang phía cánh nén (tâm đối xứng tại $y = (h - t_f)/2$).
  - `detailing()` chỉ kiểm tra khoảng cách giữa các phần tử liền kề trong `ys`, **không kiểm tra** khoảng cách giữa hàng trong cùng `min(ys)` với hàng đối xứng phía bên kia: $\Delta y_{\text{giữa}} = 2\,y_{\min} - (h - t_f)$.
- **Ví dụ số:** Dầm chữ I $h = 400, t_f = 12\text{ mm}$, `M20` ($d_0 = 22\text{ mm}$), 4 hàng (`_rows = 4`):
  - `layout()` tạo `ys = [429, 347, 277, 207]` (đều $> 400/3 = 133$).
  - Trục giữa tiết diện nằm ở $y = (400 - 12)/2 = 194\text{ mm}$, nên hàng 4 ($207\text{ mm}$) và hàng đối xứng của nó ($181\text{ mm}$) chỉ cách nhau **$26\text{ mm}$** (< $2{,}5 d_0 = 55\text{ mm}$). Nếu $y < 194\text{ mm}$, hai nửa còn **vượt qua và đè lên nhau**. Tuy vậy `detailing()` vẫn báo **Đạt**.
  - Trường hợp người dùng tự nhập toàn bộ các hàng từ cánh trên xuống cánh dưới (ví dụ `560; 470; 330; 210; 90`) nhưng quên đổi `sym` về `Không`, tổng số bu lông bị nhân đôi `n = 2·m·k`, làm lực cắt `Nv` và lực kéo `N/n` nhỏ đi một nửa mà không có cảnh báo.
- **Đề xuất sửa:**
  - Khi `sym = true`, trong `layout()` chỉ giữ các hàng thỏa $y \ge (h - t_f)/2 + \text{c5}(1{,}25 d_0)$ (hoặc $y > h/2 + 1{,}25 d_0$).
  - Trong `detailing()` (khi `isEP && s.sym`), kiểm tra thêm điều kiện khoảng cách giữa hai nửa đối xứng $2\,y_{\min} - (h - t_f) \ge k_{\min}$ (lưu chiều cao trục cánh $h_0 = h - t_f$ vào `s`, hoặc cảnh báo nếu $y_{\min} \le h_0 / 2$).

---

### A3. Chiều dài mối nối dài $L$ và hệ số giảm $\beta$ (Điều 14.2.10) bỏ sót liên kết chịu cắt theo phương `y` (`bcp`)
- **Vị trí:** `js/bolt.js:94`
- **Hiện trạng trong code:**
  ```js
  add('Lj', 'Chiều dài mối nối dọc phương lực', 'L', 'mm', '14.2.10', { f: '({nc}-1)*{px}', t: '(nc − 1)·px' });
  ```
- **Quy định TCVN 5575:2024 (Điều 14.2.10, trang 108):** Khoảng cách $L$ được đo **dọc theo phương lực trượt**; khi $L > 16d$ thì giảm khả năng chịu lực theo $\beta = 1 - 0{,}005(L/d - 16) \ge 0{,}75$.
- **Hậu quả:** Với liên kết khớp dầm–cột (`bcp`) có `nc = 1` (1 cột đứng) và `nr = 6..8` hàng đứng chịu lực cắt thẳng đứng `V`, code luôn tính `Lj = (1 - 1) * px = 0` và `beta = 1`.  
  *Ví dụ:* `nr = 8, py = 70 mm, M16`: $L = 7 \times 70 = 490\text{ mm} = 30{,}6 d_b \implies \beta = \mathbf{0{,}927}$, code bỏ qua (chênh +7,9% thiên về không an toàn).
- **Đề xuất sửa:** Xác định $L$ theo phương của lực trượt chủ đạo (hoặc tổng quát, an toàn hơn: `MAX(({nc}-1)*{px}, ({nr}-1)*{py})`, hoặc theo phương tương ứng với lực chi phối giữa $|N|$ và $V$).

---

### A4. Cho phép chọn bu lông cấp `5.6`, `5.8` cho liên kết ma sát và liên kết mặt bích
- **Vị trí:** `js/bolt.js:146-155`, `js/bolt.js:249`
- **Hiện trạng trong code:** Danh sách `cls` luôn mở cả `5.6` và `5.8` cho mọi kiểu liên kết (`slip`, `ep`, `epf`); không có kiểm tra ràng buộc trong `detailing()` hay `steps()`.
- **Quy định TCVN 5575:2024 (5.2.2.2 trang 24; 14.3.2 trang 109; 15.9.11 trang 122):**
  - **5.2.2.2:** *"Đối với liên kết ma sát và liên kết mặt bích cần sử dụng bu lông cấp độ bền **8.8, 10.9 và 12.9**."*
- **Đề xuất sửa:** Lọc danh sách `cls` chỉ còn `8.8, 10.9, 12.9` khi `type` là `slip`, `ep`, `epf` (hoặc đưa vào kiểm tra không đạt / cảnh báo bắt buộc trong `detailing()`).

---

### A5. Mặt bích nối cột (`cc`) và nút khung (`bc`) chỉ xét một phương mô men `M3`, bỏ qua `M2`
- **Vị trí:** `js/bolt.js:122`, `js/bolt.js:195`
- **Hiện trạng trong code:** Với nối cột (`cc`), lực cắt đã hợp hai phương `vsel = 'V23'` ($\sqrt{V_2^2 + V_3^2}$), nhưng mô men vẫn chỉ chọn một phương `msel = 'M3'` (bỏ qua hoàn toàn `M2`).
- **Hậu quả:** Trong khung không gian 3D, cột và dầm có thể chịu đồng thời $M_3$ và $M_2$; khi $M_2$ đáng kể, một hàng bu lông trên mặt bích chịu thêm lực kéo do uốn quanh trục yếu $\Delta N_t = M_2 / (n_c \cdot g \dots)$ bị bỏ sót hoàn toàn.
- **Đề xuất sửa:** Tối thiểu nên thêm lựa chọn xét đồng thời `M3 + M2` (hoặc cảnh báo rõ khi $|M_2|$ tại nút vượt ngưỡng, ví dụ $|M_2| > 0{,}05 |M_3|$ hoặc gây ứng suất kéo đáng kể).

---

### A6. Không kế thừa $\gamma_c$ và $\gamma_m$ từ cấu kiện (Bảng 1 Chú thích 4, Bảng 3) và không cho chỉnh $\gamma_m$ trên giao diện
- **Vị trí:** `js/bolt-ui.js:14, 18`, `js/bolt.js:54, 271`
- **Quy định TCVN 5575:2024:**
  - **Bảng 1 Chú thích 4 (trang 22):** Các hệ số điều kiện làm việc $\gamma_c$ của cấu kiện mục 1 và 2 (ví dụ $0{,}95$ với cột nhà nhiều tầng, $0{,}90$ với dầm sàn gian lớn) **cần được kể đến khi tính toán liên kết của chúng**. Hiện `bolt-ui.js:18` gọi `propose(j, ..., grade0(j))` nên luôn mặc định `gc = 1`, bỏ qua `g.p.gc` / `S().x.gc`.
  - **Bảng 3 (trang 25):** Nếu cấu kiện dùng thép nước ngoài EN (`S355JR`…), `design.js` đã gán `g.p.gm = 1,10`, nhưng `bolt.js:54` lại lấy `gr.gm = 1,05` vì `s.gm = null`, và bảng nhập `FIELDS` không có ô để người dùng sửa `gm` (ví dụ sang `1,10` cho thép nước ngoài hoặc `1,00` cho công trình tạm cấp C1).
- **Đề xuất sửa:** Truyền mặc định `g.p.gc` (khi $\gamma_c < 1$ của cột/dầm) và `g.p.gm` từ nhóm cấu kiện sang `propose()` / `baseSol()`, đồng thời bổ sung ô chọn `gm` (`1,05 / 1,10 / 1,00`) vào `FIELDS`.

---

### A7. Kiểm tra tiết diện thực `K4` (công thức 4) thiếu điều kiện $f_{ud}/1{,}3$ khi $f_y > 440\text{ MPa}$ và bỏ qua lực nén
- **Vị trí:** `js/bolt.js:141`
- **Hiện trạng trong code:**
  ```js
  if (B.V.Aef > 0) k('K4', 'Bền tiết diện thực của bản thép chịu kéo', 'MAX({N},0)*1000/({Aef}*{fyd}*{gc})', 'max(N; 0)/(A·fyd·γc) ≤ 1', '(4)');
  ```
- **Quy định TCVN 5575:2024 (Điều 7.1.1.1, trang 27):**
  - Khi bản thép có $f_y > 440\text{ MPa}$ (`S450`, `WS570`, `SM570` đều chọn được ở ô `grade`), công thức (4) phải thay $f_{yd}$ bằng $f_{ud}/\gamma_u$ ($\gamma_u = 1{,}3$).
  - Công thức (4) áp dụng cho cả cấu kiện chịu kéo và **chịu nén** đúng tâm; trong liên kết chịu cắt dùng bu lông cấp B (lỗ rộng hơn thân bu lông $1 \div 3\text{ mm}$), bản mã / thanh giằng chịu nén vẫn bị giảm yếu bởi lỗ bu lông nên không nên triệt tiêu `N < 0` bằng `MAX(N, 0)`.
- **Đề xuất sửa:** Dùng `ABS({N})` cho `K4` (hoặc ít nhất với liên kết chịu cắt lỗ rộng) và khi `V.fy > 440` thay `{fyd}` bằng `{fud}/1.3`.

---

## B. Lỗi logic báo cáo, giao diện và cấu tạo

### B1. Bảng tổng hợp Excel (`Tong hop`) kết luận `ĐẠT` ngay cả khi cấu tạo `Không đạt`
- **Vị trí:** `js/report-bolt.js:56`
- **Hiện trạng:** Cột `Kết luận` dùng công thức `IF(I<=1,"ĐẠT","KHÔNG ĐẠT")`, bỏ qua cột `Cấu tạo` (`J`), không khớp với giao diện web (`js/bolt-ui.js:24`) và bản PDF (`js/report-bolt.js:81`).
- **Đề xuất sửa:** Đổi công thức thành `IF(AND(I${r}<=1,J${r}="Đạt"),"ĐẠT","KHÔNG ĐẠT")` (và cập nhật conditional formatting tương ứng).

### B2. Chuyển cấp chính xác `A → B` trên giao diện giữ nguyên `δ = 0` không hợp lệ
- **Vị trí:** `js/bolt-ui.js:74`, `js/bolt.js:146-155`
- **Hiện trạng:** Khi chuyển sang `acc = 'A'`, code tự gán `dl = 0`, nhưng khi chuyển ngược từ `A` sang `B` lại giữ `dl = 0` (trái Bảng 43 Chú thích 1: cấp B phải có $\delta \in \{1; 2; 3\}\text{ mm}$), và `detailing()` cũng không kiểm tra sự nhất quán giữa `acc` và `dl`.
- **Đề xuất sửa:** Trong `bolt-ui.js:74`, thêm `if (k === 'acc' && s.acc === 'B' && s.dl === 0) s.dl = 2;` và kiểm tra điều kiện này trong `detailing()` (đồng thời đảm bảo cấp `A` luôn có $\delta = 0$).

### B3. Mâu thuẫn giữa Bảng 44 ($\gamma_{b2}$) và `detailing()` (Bảng 43 Chú thích 4) + thiếu mục 2d Bảng 43 cho liên kết ma sát
- **Vị trí:** `js/bolt.js:91`, `js/bolt.js:148-152`
- **Hiện trạng:**
  - Bảng 43 Chú thích 4 (trang 106) cho phép giảm khoảng cách mép $a \in [1{,}5d;\, 2d)$ và bước lỗ $s \in [2d;\, 2{,}5d)$ đối với thép $f_y \le 540\text{ MPa}$ khi đã giảm $\gamma_b$ theo Bảng 44. Hiện code tính đúng nội suy $\gamma_{b2}$ ở dòng 91 nhưng `detailing()` vẫn đánh `Không đạt` cho vùng này.
  - Với liên kết ma sát (`slip`, `epf`), Bảng 43 điểm 2d (trang 106) cho phép khoảng cách mép tối thiểu **$1{,}3d$** theo mọi phương, nhưng `detailing()` vẫn yêu cầu `a ≥ 2d` và `c ≥ 1,5d`.
- **Đề xuất sửa:** Cho phép `detailing()` chấp nhận $a \ge 1{,}5d$ và $s \ge 2d$ (kèm ghi chú *"đã giảm $\gamma_{b2}$ theo Bảng 44"*) khi $f_y \le 540\text{ MPa}$ (và chỉ báo lỗi nếu dưới $1{,}5d$ / $2d$); áp dụng giới hạn $1{,}3d$ theo Bảng 43 điểm 2d cho liên kết ma sát.

### B4. `layout()` mặt bích cho tiết diện hộp (`BOX`) và ống tròn (`PIPE`) đặt hàng bu lông bên trong lòng tiết diện
- **Vị trí:** `js/bolt.js:204-206`
- **Hiện trạng:** `ys = [g.h - g.tf/2 + pe, g.h - 1.5*g.tf - pe]` và `gg = max(3d0, g.tw + 3d0)` giả thiết tiết diện là chữ I mở; khi áp dụng cho nối cột / nút dầm tiết diện hộp hoặc ống tròn, hàng bu lông thứ hai trở đi nằm bên trong lòng tiết diện kín không thể lắp đặt hay siết đai ốc.
- **Đề xuất sửa:** Với `BOX` / `PIPE`, bố trí bu lông bên ngoài chu vi tiết diện (hoặc cảnh báo người dùng tự nhập lại `ys`, `g` phù hợp mặt bích vòng/ngoài).

---

## C. Chi tiết nhỏ / ghi chú hoàn thiện

- **Nhãn kiểm tra 14.3.7 (`js/bolt.js:153`):** Đổi *"Tổng chiều dày các bản trong liên kết ma sát"* thành *"Tổng chiều dày các cấu kiện cùng trượt về một phía ($\Sigma t \le 4 d_b$)"* cho đúng nguyên văn 14.3.7, tránh nhầm thành tổng chiều dày cả mối nối.
- **Yêu cầu ren bu lông chịu cắt (Điều 14.2.5, trang 107):** Công thức (186) dùng diện tích nguyên $A_b$, nên bổ sung lưu ý trong `boltBasis()` rằng ren bu lông chịu cắt phải nằm ngoài tập cấu kiện khi $t_{\text{ngoài}} \le 8\text{ mm}$ và không ăn sâu quá $\min(0{,}5 t_{\text{ngoài}},\, 5\text{ mm})$.
- **Danh sách chọn $\gamma_c$ (`js/bolt.js:271`):** Nên bổ sung thêm `1,05` (cột nhà công nghiệp có cầu trục, Bảng 1 điểm 3), `0,87` (cột hộp > 150 m, Bảng 1 điểm 2) và `1,10` (chỉ cho kiểm tra tiết diện thực lỗ bu lông tải tĩnh, Bảng 1 điểm 6).

---

## D. Các nội dung đã đối chiếu ĐÚNG theo TCVN 5575:2024

1. **Bảng tra cường độ & diện tích bu lông:** Toàn bộ `BCLS` (Bảng 5 & Bảng C.4, xử lý hợp lý độ lệch cấp `5.8` lấy $\min(210;\,205) = 205\text{ MPa}$), `BDIA` (Bảng C.6, loại trừ hợp lý M18/M22/M27 theo Chú thích 2), `SURF` (Bảng 45 gồm hệ số $0{,}9$ khi siết theo góc quay đai ốc).
2. **Cường độ ép mặt $f_{cb}$:** Tính đúng theo Bảng 5 ($1{,}60 f_{ud}$ cấp A, $1{,}35 f_{ud}$ cấp B) theo $\gamma_m$ thực tế (và đã chú thích rõ độ lệch $\gamma_m \approx 1{,}025$ của Bảng C.5).
3. **Khả năng chịu lực một bu lông:** Đúng các công thức (186) cắt, (187) ép mặt, (188) kéo, (190) đồng thời cắt và kéo, (191)–(192) liên kết ma sát (dùng đúng $f_{tb}$ theo TCVN 5575:2024), 14.3.6 giảm khả năng trượt $(1 - N_t/P_b)$ với $P_b = f_{tb} A_{bn}$, 14.3.4 ($\gamma_b = 0{,}8/0{,}9/1{,}0$), 14.3.11 ($A_{ef}$ liên kết ma sát), và Bảng 44 ($\gamma_{b1}\cdot\gamma_{b2} \le 1$, nội suy tuyến tính).
4. **Phân phối lực trong nhóm bu lông chịu cắt (14.2.10–14.2.12):** Công thức $\sum r_i^2$ cho lưới đều $n_c \times n_r$, phân phối mô men $M + V\cdot e$ tỉ lệ khoảng cách đến trọng tâm và kiểm tra hợp lực $\sqrt{F_x^2 + F_y^2}$ đều đúng.
5. **Hệ số tầm quan trọng $\gamma_n$ & đồng bộ Excel:** Nội lực đầu thanh từ ETABS được nhân đầy đủ $\gamma_n$; công thức tính trong JS dùng chung trực tiếp với tệp Excel thuyết minh (`evalF`).

---

## E. Cập nhật sau phản hồi giải trình liên kết bu lông (18/12/2026 – commit `e9e8327`)

Đã đối chiếu toàn bộ nội dung [PHAN_HOI_GOP_Y_BULONG_GEM_COD.md](PHAN_HOI_GOP_Y_BULONG_GEM_COD.md) với mã nguồn thực tế sau sửa đổi (`js/bolt.js`, `js/conn-ui.js`, `js/report-bolt.js`, `tests/core.test.mjs`) và chạy kiểm thử `npm test` (**42/42 test đạt**).

### E1. Bảng theo dõi trạng thái các mục A1–A7, B1–B4, C

| Mã | Nội dung góp ý ban đầu | Trạng thái sau `e9e8327` | Xác nhận trên mã nguồn |
|---|---|---|---|
| **A1** | Thép góc đơn chịu kéo thiếu công thức (5), 7.1.1.3, Bảng 6 | **Đã sửa phần lớn (còn 1 điều kiện nhỏ)** | Đã thêm `K5`, $\alpha_1, \alpha_2, \beta$ và test `L75×6` tại `js/bolt.js:117-125, 159`, `tests/core.test.mjs:154`. Tuy nhiên biến `lb` mới hiển thị chứ chưa kiểm tra điều kiện áp dụng $b - c \ge 0{,}5b$ (xem E2.1). |
| **A2** | Mặt bích đối xứng (`sym`): chồng hàng trong cùng & thiếu kiểm tra khoảng cách hai nửa | **Đạt – Đóng** | Sửa `layout()` tại `js/bolt.js:236` (`ymin = hf/2 + c5(1.25*d0)`) và kiểm tra trong `detailing()` tại `js/bolt.js:175` (`2*so[0] - s.hf >= kmf`). |
| **A3** | Chiều dài mối nối dài $L$ và $\beta$ (14.2.10) bỏ sót phương `y` (`bcp`) | **Đạt – Đóng** | Đã thêm `fdir` (`x`/`y`) cho `s`, $\gamma_{b2}$ (`js/bolt.js:87, 90, 177`) và lấy `Lj = MAX((nc-1)*px, (nr-1)*py)` thiên về an toàn (`js/bolt.js:97`). |
| **A4** | Cho phép cấp `5.6`/`5.8` trong liên kết ma sát và mặt bích (5.2.2.2) | **Đạt – Đóng** | Chặn bằng `detailing()` (`js/bolt.js:170`) và tự đổi lên `8.8` khi chuyển kiểu liên kết trong `KIT.fix` (`js/bolt.js:356`). |
| **A5** | Mặt bích bỏ qua `M2` và đổi chiều mô men khi bố trí một phía | **Đạt – Đóng (còn 1 lỗi hiển thị báo cáo)** | Đã thêm `M23` (`js/bolt.js:78, 141, 143`), báo `out` khi có mô men ngoài phương (`js/bolt.js:139`) hoặc ngược dấu `msgn` ở bố trí một phía (`js/bolt.js:140`). Cần bổ sung hiển thị `M2` ở bảng tổng hợp vị trí (xem E2.2). |
| **A6** | Kế thừa $\gamma_c, \gamma_m$ từ cấu kiện và cho phép chỉnh $\gamma_m$ trên UI | **Đạt – Đóng** | `js/conn-ui.js` truyền `gc` (mục 1, 2 Bảng 1) và `gm` từ nhóm cấu kiện; `FIELDS` đã có ô chọn `gm` (`js/bolt.js:322`). |
| **A7** | Tiết diện thực `K4` thiếu $f_{ud}/1{,}3$ khi $f_y > 440\text{ MPa}$ và bỏ lực nén | **Đạt – Đóng** | Đã đổi sang `ABS({N})` (`js/bolt.js:158`) và `fdn = fud/1.3` khi `fy > 440` (`js/bolt.js:116`), đúng 7.1.1.1. |
| **B1** | Excel `Tong hop` kết luận `ĐẠT` khi cấu tạo sai (hoặc `out`/thiếu nội lực) | **Đạt – Đóng** | Thống nhất qua `statusOf()` (`js/bolt.js:282-290`); Excel dùng công thức `IF(LEN(note)>0,"CHƯA KẾT LUẬN",IF(AND(K<=1,Cấu tạo="Đạt"),"ĐẠT","KHÔNG ĐẠT"))` (`js/report-bolt.js:55, 67`). |
| **B2** | Đổi cấp `A → B` giữ `δ = 0` và thiếu kiểm tra nhất quán cấp chính xác – $\delta$ | **Đạt – Đóng** | Đã sửa trong `KIT.fix` (`js/bolt.js:355`) và kiểm tra trong `detailing()` (`js/bolt.js:171`). |
| **B3** | Mâu thuẫn Bảng 44 với `detailing()` (Chú thích 4 Bảng 43) và mục 2d Bảng 43 cho ma sát | **Đạt – Đóng** | Ma sát dùng `1,3d` theo mục 2d (`js/bolt.js:178`); ép mặt thép $f_y < 540\text{ MPa}$ chấp nhận `a ≥ 1,5d`, `s ≥ 2d` kèm ghi chú Chú thích 4 (`js/bolt.js:167, 174-179`). |
| **B4** | `layout()` mặt bích cho hộp/ống (`BOX`, `PIPE`) đặt bu lông bên trong tiết diện | **Đạt – Đóng** | Đã tách nhánh `open = !['BOX','PIPE'].includes(g.shape)` đưa mọi hàng ra ngoài cánh (`js/bolt.js:234-236`), có test kiểm chứng (`tests/core.test.mjs:161`). |
| **C** | Nhãn 14.3.7, lưu ý ren 14.2.5, danh sách $\gamma_c$, $\gamma_h$ Bảng 45 tải động $\delta = 2$ | **Đạt – Đóng** | Đã cập nhật đầy đủ tại `js/bolt.js:102-104, 181, 323, 342`. |

### E2. Các điểm nhỏ còn tồn đọng ở phần liên kết bu lông

1. **Điều kiện áp dụng 7.1.1.3 cho thép góc đơn (`js/bolt.js:117-120`):** Biến `lb` đã được thêm vào bảng tính (`add('lb', ...)`) nhưng **không được dùng trong bất kỳ công thức hay kiểm tra nào**. Theo 7.1.1.3 (trang 28), công thức (5) chỉ áp dụng khi trục hàng bu lông cách sống thép góc $\ge 0{,}5b$ (tức $b - c \ge 0{,}5b \iff c \le 0{,}5b$) và cách mép cánh $\ge 1{,}2d$. Cần kiểm tra điều kiện này (và chặn `c <= d0/2` làm `An1 <= 0`).
2. **Hiển thị mô men ở bảng "Kết quả tại các vị trí" khi `msel = 'M23'` (`js/report-bolt.js:10`):** Hàm `forceCols` chỉ trả về `Math.abs(r.F.M3)` khi `msel === 'M23'`, bỏ sót `M2` trên cột `M (kN·m)` của Excel và PDF.
3. **Đồng bộ tệp phụ trợ & nhãn cột cấu tạo:** Theo mục 4 của phản hồi, `tools/bolt-xlsx/build.py` chưa được đồng bộ các sửa đổi của `e9e8327` (không nên dùng làm bản tham chiếu cho các trường hợp mới). Ngoài ra, tiêu đề bảng cấu tạo trong `js/report-bolt.js:52, 112` ghi cứng `(mm)` nên dòng kiểm tra cấp độ bền (`5.6`, `8.8`) hiển thị dưới đơn vị `(mm)`.

---

## F. Rà soát bổ sung: Chân cột – Bu lông neo (`js/base.js`, commit `e74a578` / `e9e8327`)

### Tóm tắt nhanh

Mô-đun `js/base.js` được tổ chức gọn gàng, kế thừa tốt khung công thức Excel `evalF` và các bảng tra gốc đều **khớp chuẩn** (`ANC` – Bảng L.1, `ADIA` – Bảng C.6 & ISO 898-1, `K0` – L.4.2, `CONC` – Bảng 7 TCVN 5574:2018, giới hạn mép móng – L.5.3).

Tuy nhiên, đối chiếu trực tiếp với **TCVN 5575:2024** (Bảng 1 điểm 9, 5.2.2.3, 6.5, **8.6**, 15.10, Bảng C.3, Bảng E.2, **Phụ lục L**) và **TCVN 5574:2018** phát hiện **6 sai lệch nghiêm trọng / quan trọng (CC-A1 đến CC-A6)** và **4 thiếu sót về cấu tạo – mô hình – đề xuất (CC-B1 đến CC-B4)**:

| Mức độ | Số lượng | Trọng tâm chính |
|---|---:|---|
| **CC-A. Sai lệch tiêu chuẩn / lỗi cơ học – toán học** | 6 | Khẳng định sai về bản đế (bỏ qua Mục 8.6, Bảng E.2, Bảng 1 điểm 9 & bỏ sót công xôn phương $B$); sai hệ số $m_1$ trong (L.10) cho bu lông lắp sau $d \ge 24\text{ mm}$; rẽ nhánh sai theo `Nc > 0` làm bỏ qua ép mặt & bản đế khi $N \le 0$ kèm nhảy vọt `K2`; áp $f_{ba} = 0{,}8 f_y$ cho cấp `5.6`/`8.8` vượt Bảng C.4; áp (L.9) khi cột chịu kéo & bỏ qua lực siết (L.6)–(L.7); uốn 2 phương chỉ `warn` không chặn `Đạt` |
| **CC-B. Thiếu sót cấu tạo, đầu vào, nhận diện mô hình** | 4 | Chưa chặn `phib` ($1 \le \varphi_b \le 2{,}5$) & hình học bản đế (`ab`, hàng bu lông tràn `B`); `findBases()` chỉ xét đầu `I` và bỏ qua `relI`; `proposeBase()` không tăng `L, B` khi `K2 > 1`; phạm vi Bảng L.1/C.6 |

---

### CC-A. Sai lệch tiêu chuẩn / lỗi cơ học – toán học cần sửa

#### CC-A1. Khẳng định sai về quy định bản đế trong TCVN 5575:2024, bỏ qua Mục 8.6 (công thức 100–103) + Bảng 1 điểm 9, và bỏ sót kiểm tra uốn bản đế theo phương bề rộng $B$
- **Vị trí:** `js/base.js:53`, `js/base.js:84-89`, `js/base.js:154`, `js/base.js:174`
- **Hiện trạng trong code:**
  - `BFIELDS` (dòng 154) và `baseBasis()` (dòng 174) khẳng định: *"TCVN 5575:2024 không có công thức riêng cho bản đế"*.
  - `K4` chỉ kiểm tra phần bản công xôn theo phương chiều dài $L$: $c = (L - h_c)/2$, **không kiểm tra** công xôn theo phương bề rộng $B$: $c_B = (B - b_f)/2$ và ô bản kê 3 cạnh giữa bụng và hai cánh cột chữ I.
  - Phía chịu nén (`js/base.js:85-86`) dùng `xm = MIN(IF(P>0, x, Nc*1000/(Rbl*B)), c)` và `Mc = Rbl * xm * (c - xm/2)`.
- **Quy định TCVN 5575:2024 (Mục 8.6 trang 62, Bảng E.2 trang 168, Bảng 1 điểm 9 & Chú thích 3 trang 21–22):**
  - **8.6.2 (công thức 100–103):** TCVN 5575:2024 quy định rõ chiều dày bản đế:
    $$t = \sqrt{\frac{6 M_{\max}}{f_{yd} \gamma_c}} \qquad (100)$$
    với $M_{\max}$ là mô men uốn lớn nhất trên dải đơn vị của **các phần khác nhau** của bản đế: phần công xôn $M_1 = 0{,}5 q c^2$ **(101)**, bản kê 4 cạnh $M_a = \alpha_1 q a^2$, $M_b = \alpha_2 q a^2$ **(102)**, bản kê 3 cạnh $M_3 = \alpha_3 q d_1^2$ **(103)** (tra $\alpha_1, \alpha_2, \alpha_3$ theo **Bảng E.2**).
  - **Bảng 1 điểm 9 & Chú thích 3:** Bản đế thép có $f_y \le 390\text{ MPa}$ chịu tải trọng tĩnh có hệ số điều kiện làm việc riêng: $\gamma_c = 1{,}20$ ($t \le 40\text{ mm}$), $1{,}15$ ($40 < t \le 60\text{ mm}$), $1{,}10$ ($60 < t \le 80\text{ mm}$), và **được kể đồng thời với $\gamma_c$ của cột (điểm 2 và điểm 3)**.
- **Hệ quả kỹ thuật:**
  1. **Thiếu an toàn khi bỏ qua công xôn phương $B$ và bản kê 3 cạnh:** Với cột `H300×200` ($b_f = 200\text{ mm}$), chân khớp hoặc cột chịu nén lớn bố trí `nt = 3` bu lông M30 chữ L (`sb = 180, ab = 60`), `baseLayout()` cho `B = 480 mm`, tức phần nhô ngang $c_B = (480 - 200)/2 = \mathbf{140\text{ mm}}$, trong khi $c = 50\text{ mm}$ theo phương $L$. Mô men uốn công xôn theo phương $B$ lớn gấp $(140/50)^2 = \mathbf{7{,}84\text{ lần}}$ phương $L$ nhưng hoàn toàn không được kiểm tra!
  2. **Mâu thuẫn mô hình áp suất ở `Mc` khi $P = 0$:** Khi cột chịu nén đúng tâm ($M = 0$, ví dụ $N_c = 500\text{ kN}$, $L = 400, B = 300, c = 50$, B20 có $R_{bl} = 11{,}5\text{ MPa}$), áp suất thực chỉ là $q = 4{,}17\text{ MPa} \implies M_1 = 0{,}5 \times 4{,}17 \times 50^2 = 5\,208\text{ N}\cdot\text{mm/mm}$, nhưng dòng 85–86 lại lấy áp suất cực hạn $R_{bl} = 11{,}5\text{ MPa}$ ép sát mép công xôn cho ra $M_c = 14\,375\text{ N}\cdot\text{mm/mm}$ (gấp 2,76 lần thực tế và mâu thuẫn với phân bố $q = \frac{N_c}{B(L - 2e_0)}$ mà dòng 82 dùng cho `K2`).
  3. **Bỏ sót uốn phía kéo khi $m = 0$:** Khi bu lông nằm sát hoặc trong phạm vi chiều cao cột ($c \le a_b \implies m = 0$, phổ biến ở chân khớp chịu nhổ), dòng 88 cho `Mt = 0` nên không kiểm tra bản đế chịu uốn do lực nhổ.
- **Đề xuất sửa:**
  - Sửa thuyết minh dẫn chiếu đúng **Mục 8.6 (100)–(103)**, **Bảng E.2**, và áp dụng đúng **Bảng 1 điểm 9 + Chú thích 3** (hoặc ghi rõ nếu giữ thiên về an toàn không nhân điểm 9).
  - Kiểm tra uốn bản đế cho đủ các vùng: công xôn phương $L$ ($c_L$), công xôn phương $B$ ($c_B = (B - w_c)/2$), và ô bản kê 3 cạnh giữa hai cánh cột chữ I (103); dùng áp suất thực $q$ nhất quán với `K2` khi $P = 0$.

---

#### CC-A2. Sai hệ số $m_1$ trong công thức (L.10) cho bu lông lắp đặt sau vào lỗ khoan đường kính $d_b \ge 24\text{ mm}$ (thiếu an toàn)
- **Vị trí:** `js/base.js:95`, `js/base.js:128`
- **Hiện trạng trong code:**
  ```js
  const m1 = 0.66 / CONC[s.conc][1], m2 = V.fba / (0.8 * gradeFy(S235, d)), H0 = a[1] * d * m1 * m2;
  ```
- **Quy định TCVN 5575:2024 (L.5.1 trang 233 & L.2 trang 229):**
  - **L.5.1:** *"Đối với bu lông có đường kính **24 mm và lớn hơn** được lắp đặt vào lỗ khoan của móng đã hoàn thành, hệ số $m_1$ được lấy bằng **1**."*
  - **L.2:** Không cho phép dùng bu lông lắp sau vào lỗ khoan cho cột chịu lực của nhà có cầu trục, nhà cao tầng và công trình cao chịu tải trọng gió là chính (trừ bu lông đầu côn lắp đặt bằng phương pháp rung với $H \ge 20d$).
- **Hậu quả:** Với bu lông thẳng (`straight`) hoặc đầu côn (`cone`) đường kính $\ge 24\text{ mm}$ trong bê tông B30 ($R_{bt} = 1{,}15$) hoặc B40 ($R_{bt} = 1{,}40$), code giảm chiều sâu ngàm $H_0$ đi **43% đến 53%** so với yêu cầu bắt buộc của tiêu chuẩn. Ngoài ra, khi người dùng chọn `load = 'w'` hoặc `'d'` cùng `anc = 'straight'`/`'cone'`, `detailing()` không kiểm tra chặn theo L.2.
- **Đề xuất sửa:**
  - Đặt `const post = s.anc === 'straight' || s.anc === 'cone'; const m1 = post && d >= 24 ? 1 : 0.66 / CONC[s.conc][1];` trong cả `detailing()` và `baseLayout()`.
  - Trong `detailing()`, khi `s.load !== 's'` và `post`: báo không đạt cho `straight`, và yêu cầu $H \ge \max(H_0,\, 20d)$ (kèm ghi chú lắp bằng rung) cho `cone` theo L.2.

---

#### CC-A3. Rẽ nhánh sai theo `Nc > 0` thay vì $M_A > 0$, và hàm `K2` nhảy vọt nghịch lý tại ranh giới $P = 0$ (thiếu an toàn)
- **Vị trí:** `js/base.js:74-82`, `js/base.js:85`
- **Hiện trạng trong code:**
  - `x`, `P`, `K2`, `xm` đều rẽ nhánh theo điều kiện `IF({Nc}>0, ...)`.
  - Khi `Nc > 0` và `P > 0`, `K2 = 2*{Q}*1e6 / ({Rbl}*{B}*{h0}^2)`.
  - Khi `Nc <= 0`, code đặt `x = 0`, `K2 = 0`, `xm = 0`, `Mc = 0` và tính `P` theo công thức (L.3).
- **Hai lỗi cơ học – toán học nghiêm trọng:**
  1. **Bỏ hoàn toàn kiểm tra ép mặt bê tông và uốn bản đế phía nén khi uốn thuần túy ($N = 0$) hoặc kéo lệch tâm lớn ($N > 0$, $M > N \cdot y_1$):**
     - Thực tế, ngay cả khi cột chịu kéo nhẹ ($N = +10\text{ kN}$) hoặc $N = 0$ kèm mô men lớn ($M = 300\text{ kN}\cdot\text{m}$), hợp lực rơi ra ngoài hàng bu lông chịu kéo ($M_A = M + N_c y_1 > 0$), phía đối diện của bản đế vẫn ép rất mạnh xuống bê tông ($C \approx 600\text{ kN}$).
     - Chỉ vì `Nc <= 0`, code nhảy thẳng về `K2 = 0` và `Mc = 0`, đồng thời áp (L.3) (vốn dùng cho neo thiết bị có bu lông chịu cả kéo lẫn nén theo L.4.5, không phải chân cột thép tựa lên bê tông). Chỉ khi $M_A = M + N_c y_1 \le 0$ (kéo lệch tâm bé, hợp lực nằm giữa hai hàng bu lông) thì bản đế mới tách hở hoàn toàn để $x = 0, K_2 = 0$ và dùng (L.3).
  2. **`K2` không liên tục, giảm ngược khi mô men tăng, và bỏ qua giới hạn vùng nén $\xi_R h_0$ của TCVN 5574:2018:**
     - **Ví dụ số** (cấu hình trong `tests/core.test.mjs:107`: $L = 600, B = 400, a = 60 \implies h_0 = 540, y_1 = 240$, B20 $R_{bl} = 11{,}5\text{ MPa}$, $N_c = 1000\text{ kN}$):
       - Với $M = 190\text{ kN}\cdot\text{m}$ ($P = 0$): `K2` $= \dfrac{1000\times 10^3}{11{,}5\times 400\times(600 - 380)} = \mathbf{0{,}988}$.
       - Tăng mô men lên $M = 195\text{ kN}\cdot\text{m}$ ($P = 5{,}75\text{ kN} > 0$): `K2` $= \dfrac{2 \times 435\times 10^6}{11{,}5\times 400\times 540^2} = \mathbf{0{,}649}$ — **tải tăng nhưng hệ số sử dụng rơi mạnh 35%!**
     - Nguyên nhân: nhánh $P > 0$ cho phép vùng nén chạy tới tận trục bu lông kéo ($x = h_0$, $\alpha_m = 0{,}50$), thay vì giới hạn vùng nén lệch tâm lớn $x \le \xi_R h_0$ theo TCVN 5574:2018 (mà L.4.7 dẫn chiếu trực tiếp), với $\alpha_R = \xi_R(1 - 0{,}5\xi_R) \approx 0{,}39 \div 0{,}43$ (lệch ~15–25% về phía thiếu an toàn).
- **Đề xuất sửa:**
  - Rẽ nhánh theo điều kiện vật lý **`{Q} > 0`** ($M_A > 0$) thay vì `{Nc} > 0`: khi $M_A > 0$ giải vùng nén $x$ và (L.5) (áp dụng cho cả nén, $N = 0$, và kéo lệch tâm lớn); chỉ khi $M_A \le 0$ (kéo lệch tâm bé) mới chuyển sang (L.3) và $x = 0, K_2 = 0$.
  - Kiểm tra điều kiện vùng nén bê tông theo giới hạn $x \le \xi_R h_0$ (tức $M_A \le \alpha_R R_{b,\text{loc}} B h_0^2$, hoặc kiểm tra trực tiếp $x / (\xi_R h_0) \le 1$) theo TCVN 5574:2018 và đảm bảo liên tục giữa nhánh $P = 0$ và $P > 0$.

---

#### CC-A4. Áp công thức $f_{ba} = 0{,}8 f_y$ (mục 6.5) cho bu lông cấp độ bền `5.6` và `8.8` làm cường độ kéo vượt xa Bảng C.4 (thiếu an toàn)
- **Vị trí:** `js/base.js:22`, `js/base.js:40`
- **Hiện trạng trong code:**
  - `c56` ($f_{yb} = 300\text{ MPa}$) $\implies f_{ba} = 0{,}8 \times 300 = \mathbf{240\text{ MPa}}$.
  - `c88` ($f_{yb} = 660\text{ MPa}$) $\implies f_{ba} = 0{,}8 \times 660 = \mathbf{528\text{ MPa}}$.
- **Quy định TCVN 5575:2024 (5.2.2.3 trang 24, 6.5 trang 25, Bảng C.3 trang 152, Bảng C.4 trang 153):**
  - Công thức (1) mục 6.5 ($f_{ba} = 0{,}8 f_y$) áp dụng cho **thép thanh làm bu lông neo/móng** theo Bảng C.3 (S235B/C hoặc thép kết cấu tương đương có tỉ số $f_y/f_u$ thấp).
  - So với cường độ chịu kéo tính toán $f_{tb}$ của chính bu lông cấp `5.6` và `8.8` trong **Bảng C.4**:
    - Cấp `5.6`: $f_{tb} = 210\text{ MPa}$ $\implies$ code cao hơn **+14,3%**.
    - Cấp `8.8`: $f_{tb} = 400\text{ MPa}$ $\implies$ code cao hơn **+32,0%**!
  - Ngoài ra: ISO 898-1 chỉ định nghĩa bu lông cấp 8.8 đến **M39** (app cho chọn tới M72), và bu lông nhiệt luyện cấp 8.8 không được uốn nguội thành móc chữ L (`anc = 'L'`).
- **Đề xuất sửa:**
  - Nếu giữ tùy chọn `c56`, `c88`, cần khống chế cường độ kéo không vượt $f_{tb}$ Bảng C.4 ($210\text{ MPa}$ và $400\text{ MPa}$, hoặc $\min(0{,}8 f_{yb};\, f_{tb})$), giới hạn đường kính `c88` theo tiêu chuẩn sản phẩm, và cảnh báo/chặn chọn `anc = 'L'` cho `c88`.

---

#### CC-A5. Áp dụng công thức (L.9) khi cột chịu kéo và chưa đồng bộ lực siết tối thiểu theo (L.6)–(L.7)
- **Vị trí:** `js/base.js:78`, `js/base.js:83`
- **Hiện trạng trong code:**
  - `F0` (dòng 78) chỉ tính $0{,}75 P$ (tĩnh) hoặc $1{,}1 P$ (động) theo L.4.1.
  - `K3` (dòng 83) luôn cộng `+{nt}*{Abn}*{fba}/4` cho cả khi cột chịu kéo (`Nc < 0`) và khi lực siết `F0` rất nhỏ.
- **Quy định TCVN 5575:2024 (L.4.8–L.4.10, trang 232):**
  - Trong **(L.9)**: $n$ là *"số bu lông chịu nén nằm ở một phía chân đế cột tiết diện đặc"*. Khi chân khớp chịu kéo (hoặc kéo lệch tâm bé $M_A \le 0$), **toàn bộ bản đế bị kéo tách khỏi móng, không có bu lông phía chịu nén** ($n = 0$).
  - Ví dụ: chân khớp 4 M30 S235 (`nt = 2`, `nt*Asa*fba/4 = 50,5 kN`), chịu nhổ `N = +40 kN` (`Nc = -40 kN`): lực siết theo L.4.1 chỉ $0{,}75 \times 10 = 7{,}5\text{ kN/bu lông}$ (tổng 4 bu lông là $30\text{ kN} < 40\text{ kN}$, bản đế đã tách hở hoàn toàn, ma sát thực tế = 0), nhưng dòng 83 vẫn cho dư $10{,}5\text{ kN}$ lực ép và cho `K3` đạt!
  - Ngay cả khi `Nc ≥ 0`, nếu $V > \mu N_c$ (tận dụng ma sát từ lực siết bu lông trong `K3`), nhưng $P \approx 0$ thì `F0 = 0,75 P ≈ 0` không đủ tạo lực ma sát; tiêu chuẩn quy định rõ lực siết chống trượt $F_1 = k\frac{V - N\mu}{n\mu}$ **(L.6)** (với hệ số ổn định lực siết $k$ tra Bảng L.1 mục 7) và tổng lực siết $F_0 = F + F_1/k$ **(L.7)**.
- **Đề xuất sửa:**
  - Khi bản đế tách hở hoàn toàn ($M_A \le 0$, không có vùng nén), không được tính lực ma sát theo (L.9) (số bu lông chịu nén = 0 $\implies$ bắt buộc dùng chốt chống cắt nếu $V > 0$).
  - Khi `vtrans === 'fr'` và $V > 0{,}25 N_c$, bổ sung tính và hiển thị lực siết yêu cầu theo **(L.6)–(L.7)** (để ghi lên bản vẽ thi công, bảo đảm lực siết thực tế tạo đủ ma sát đã tính ở `K3`).

---

#### CC-A6. Uốn hai phương trên chân cột chỉ cảnh báo `warn`, không chặn kết luận "Đạt" (và không hiển thị trong Excel)
- **Vị trí:** `js/base.js:67-68`, `js/report-bolt.js:54-55`
- **Hiện trạng:** Khác với `js/bolt.js:139` (đã gán `out` để chặn kết luận "Đạt" khi mặt bích có mô men ngoài phương), `js/base.js:68` chỉ thêm `warn` nên chân cột chịu uốn hai phương mạnh vẫn kết luận **"Đạt"** — và khi xuất Excel, `report-bolt.js` chỉ ghi `note` từ `statusOf(j)` (vốn không chứa `warn`) nên toàn bộ cảnh báo bị mất trắng. Ngoài ra, khi `msel === 'none'` (chân khớp) mà mô hình ETABS vẫn có mô men đáng kể, dòng 67 đặt `Mo = 0` nên không có cả cảnh báo.
- **Đề xuất sửa:** Nhất quán với `js/bolt.js`: gán `out` (ra trạng thái *"Ngoài phạm vi sơ đồ"* / *"CHƯA KẾT LUẬN"*) khi `Mo > 1 && Mo > 0.1 * Mv`, và khi `msel === 'none'` vẫn kiểm tra $\max(|M_2|, |M_3|) > 1\text{ kN}\cdot\text{m}$ để cảnh báo chân khớp thực tế có mô men.

---

### CC-B. Các thiếu sót về cấu tạo, đầu vào và nhận diện mô hình

1. **CC-B1 — Thiếu kiểm tra giới hạn $\varphi_b$ và hình học bản đế (`js/base.js:46, 93-102`):**
   - Tooltip ghi `1 ≤ φb ≤ 2,5` nhưng `steps()`/`detailing()` không chặn khi người dùng nhập ngoài đoạn `[1; 2,5]` (lưu ý thêm: theo TCVN 5574:2018 mục 8.1.5.2, khi ứng suất nén cục bộ phân bố không đều phải nhân thêm hệ số $\psi = 0{,}75$ vào $R_{b,\text{loc}}$).
   - `detailing()` chưa kiểm tra: khoảng cách từ trục bu lông đến mép **bản đế** `ab` (có thể nhập rất nhỏ vẫn "Đạt"); điều kiện hàng bu lông nằm gọn trong bề rộng bản đế `(nt - 1)*sb + 2*ab <= B`; điều kiện `L > hc`, `B > wc` và `ab < L/2` (tránh `y1 <= 0` gây chia cho 0 khi $M_A \le 0$).
2. **CC-B2 — `findBases()` chỉ kiểm tra đầu `I` và chưa xét giải phóng mô men `relI` (`js/base.js:108-109`):**
   - Cột vẽ từ trên xuống trong ETABS (gối tựa ở đầu `J`) sẽ bị bỏ sót hoàn toàn; nên kiểm tra cả hai đầu hoặc chọn đầu có gối tựa.
   - Cột đặt trên gối ngàm (`j.fix[3]`/`[4]`) nhưng có giải phóng mô men đầu thanh (`f.relI`) vẫn bị xếp vào `fix` (ngàm).
   - Gối ngàm một phương trên cột xoay 90° có thể chịu uốn chính theo `M2`, trong khi `baseSol` luôn mặc định `msel = 'M3'`.
3. **CC-B3 — Thuật toán `proposeBase()` không tăng kích thước bản đế `L, B` khi `K2 > 1` (`js/base.js:132-139`):**
   - Khi chân cột nén lớn (ép mặt bê tông không đạt `K2 > 1`) nhưng lực kéo nhỏ, `proposeBase` chỉ tăng đường kính bu lông `d` lên tới M48 để `baseLayout` gián tiếp kéo `L, B` lớn theo — dễ đề xuất bu lông quá cỡ không cần thiết.
4. **CC-B4 — Phạm vi Bảng L.1 / C.6 (ghi chú):**
   - Chưa bao gồm bu lông tháo được có bản neo (cột 3 Bảng L.1: $d_b = 56 \div 125$, $H = 30d_b$, $k_0 = 1{,}15$ tải động), đường kính `M16` ($157\text{ mm}^2$ trong Bảng C.6) và bê tông `B12,5`; nên nêu rõ trong `baseBasis()` nếu cố ý loại khỏi phạm vi.

---

### CC-D. Các nội dung trong `js/base.js` đã đối chiếu ĐÚNG theo TCVN 5575:2024

1. **Bảng `ANC` (`js/base.js:9-14`):** Khớp hoàn toàn với **Bảng L.1** (trang 230) cho cả 4 dạng bu lông (`L`, `plate`, `straight`, `cone`) về $H/d_b$, khoảng cách giữa các bu lông, khoảng cách đến mép móng và dải đường kính $d_b$.
2. **Bảng `ADIA` (`js/base.js:16`):** Khớp 100% **Bảng C.6** (trang 154) từ M20 đến M48 và chuẩn ISO 898-1 cho M56, M64, M72.
3. **Hệ số `K0` (`js/base.js:26`) & công thức (L.1) (`js/base.js:81`):** Khớp **L.4.2** (trang 229): $k_0 = 1{,}05$ (tĩnh), $1{,}35$ (động), $1{,}18$ (công trình cao chịu gió là chính); $A_{sa} \ge k_0 P / f_{ba}$.
4. **Cấp bê tông `CONC` (`js/base.js:25`):** Khớp 100% $R_b, R_{bt}$ của Bảng 7 TCVN 5574:2018 (từ B15 đến B40 và $R_{bt} = 0{,}66\text{ MPa}$ cho B12,5).
5. **Giới hạn mép móng tuyệt đối (`js/base.js:100`):** Khớp **L.5.3** (trang 233): $\ge 100\text{ mm}$ ($d \le 30$), $\ge 150\text{ mm}$ ($30 < d \le 48$), $\ge 200\text{ mm}$ ($d > 48$).
6. **Cân bằng mô men (L.5) khi nén lệch tâm lớn (`js/base.js:74-77`):** Phương trình cân bằng quanh trục bu lông chịu kéo $M_A = M + N_c(h_0 - L/2) = R_{bl} B x (h_0 - x/2)$ và $P = (R_{bl} B x - N_c)/n_t$ đúng khi $N_c > 0$ và $x \le \xi_R h_0$.

---

## G. Cập nhật tái kiểm sau phản hồi chân cột & bu lông (18/12/2026 – commit `a80161c`)

Đã kiểm tra toàn bộ nội dung [PHAN_HOI_TAI_KIEM_BULONG_CHAN_COT.md](PHAN_HOI_TAI_KIEM_BULONG_CHAN_COT.md) đối chiếu trực tiếp với mã nguồn commit `a80161c` (`js/base.js`, `js/bolt.js`, `js/report-bolt.js`, `js/conn-ui.js`, `tests/core.test.mjs`), chạy kiểm thử `npm test` (**42/42 test đạt**) và đối chiếu lại các bảng của TCVN 5575:2024.

### G1. Bảng theo dõi trạng thái các mục E2 và F sau `a80161c`

| Mã | Nội dung góp ý | Trạng thái sau `a80161c` | Xác nhận trên mã nguồn |
|---|---|---|---|
| **E2.1 / T03** | Điều kiện 7.1.1.3 ($1{,}2d \le c \le 0{,}5b$) cho thép góc đơn | **Đạt (còn 1 ca biên nhỏ)** | Đã thêm kiểm tra `out` ở `js/bolt.js:144`. Lưu ý nhỏ: nên dùng `B.V.lb > 0` thay cho `B.V.gc1 > 0` (xem G3.2). |
| **E2.2** | Thiếu cột `M2` khi `msel = 'M23'` ở bảng vị trí Excel/PDF | **Đạt – Đóng** | Đã bổ sung cột `M2` và đổi tên `M3` trong `js/report-bolt.js:10, 58-59, 115`. |
| **E2.3** | Cột đơn vị bảng cấu tạo & `tools/bolt-xlsx/build.py` | **Đạt phần app (giữ ghi chú tệp phụ)** | Đã tách cột `Đơn vị` trong UI, Excel và PDF (`js/conn-ui.js:55`, `js/report-bolt.js:53-54, 114`). `tools/bolt-xlsx/build.py` chưa đồng bộ như đã ghi nhận ở mục 6 phản hồi. |
| **CC-A1** | Bản đế theo 8.6 (100)–(103), Bảng E.2, Bảng 1 mục 9, công xôn phương $B$ & ô bản | **Đạt – Đóng** | Đã sửa đầy đủ ở `js/base.js:63-82, 120-128`; các trị số $\alpha_1, \alpha_3$ khớp 100% Bảng E.2, $\gamma_{c9}$ và $\gamma_c\cdot\gamma_{c9}$ khớp Bảng 1 mục 9 & Chú thích 3; đã đính chính thuyết minh. |
| **CC-A2 / NEO-05** | Hệ số $m_1 = 1$ cho bu lông lắp sau $d \ge 24\text{ mm}$ (L.5.1) & hạn chế L.2 | **Đạt – Đóng** | `m1Of` (`js/base.js:34`) và kiểm tra L.2 (`js/base.js:137-138, 176`) khớp hoàn toàn L.5.1 và L.2. |
| **CC-A3 / NEO-01** | Rẽ nhánh theo $M_A > 0$, giới hạn vùng nén $x \le \xi_R h_0$ | **Đạt – Đóng** | Đã sửa liên tục qua $N = 0$ và $M_A = 0$ (`js/base.js:56, 101-107, 115`). Giải trình bước nhảy `K2` tại ranh giới $P = 0$ hợp lý và đã nêu rõ trong `baseBasis()`. |
| **CC-A4** | Loại `c56`, `c88` khỏi thép bu lông neo (5.2.2.3, 6.5, Bảng C.3) | **Đạt – Đóng** | Đã bỏ `c56`, `c88` (`js/base.js:23, 41`). **Đính chính của GEM:** bên lập trình tra đúng Bảng C.4 TCVN 5575:2024 (trang 153) là $f_{tb} = 225 / 448\text{ MPa}$ (số `210 / 400 MPa` ở mục F là trích nhầm từ $f_{vb}$ / TCVN 5575:2012); kết luận kỹ thuật không đổi. |
| **CC-A5 / NEO-06** | Ma sát (L.9) khi cột chịu kéo & lực siết (L.6)–(L.7) | **Phát sinh lỗi hồi quy (cần sửa)** | Đã thêm `F1`, `Fs` theo (L.6)–(L.7) và điều kiện `Q > 0`, **nhưng làm mất kiểm tra mẫu số dương ở `K3` (`js/base.js:117`)**, gây `K3 < 0` (ĐẠT sai) hoặc `#DIV/0!` khi cột chịu kéo + mô men lớn (xem G2). |
| **CC-A6 / NEO-02** | Uốn hai phương, chân khớp có mô men, lực cắt phương không chọn | **Đạt – Đóng** | Đã chuyển sang `out` (chặn kết luận "Đạt", Excel ghi `CHƯA KẾT LUẬN`) tại `js/base.js:90-95`. |
| **CC-B1** | Ràng buộc $1 \le \varphi_b \le 2{,}5$ và hình học bản đế | **Đạt – Đóng** | Đã bổ sung kiểm tra đầy đủ ở `js/base.js:42, 142-145`. Đồng ý giữ giải trình về hệ số $\psi$ (khối nén đều L.4.7). |
| **CC-B2 / NEO-07** | Nhận diện chân cột cả hai đầu `I`/`J`, xét `rel`, tự chọn `M2`/`M3` | **Đạt – Đóng** | Đã sửa ở `js/base.js:154-160, 184`. |
| **CC-B3** | Thuật toán `proposeBase` nới kích thước bản đế `L, B` | **Đạt – Đóng** | Đã thêm `grow` (+100/200/400 mm) trước khi tăng số/đường kính bu lông (`js/base.js:174-175, 185`). |
| **CC-B4** | Thêm `M16`, `B12,5` và ghi rõ phạm vi | **Đạt – Đóng** | Đã thêm ở `js/base.js:16, 25, 195, 232`. |
| **NEO-03, NEO-04** | Chốt chống cắt ghi chưa kết luận; kiểm tra mỏi (L.2) khi tải động | **Đạt – Đóng** | Khớp 100% (L.2) và Bảng L.1–L.3 (`js/base.js:9-20, 116, 118-119`). |
| **BL-06** | Giữ nguyên lực dọc với `A` / `1,18 An` / `An` (14.3.11) | **Đồng ý giải trình – Đóng** | Đồng ý không trừ thêm lực ma sát vào lực dọc để tránh kể hai lần. |

---

### G2. Lỗi hồi quy NGHIÊM TRỌNG mới phát sinh ở `a80161c` (cần sửa ngay)

#### G2.1. `K3` (ma sát chân cột theo L.9) cho giá trị ÂM (`≤ 1`, kết luận ĐẠT sai) hoặc `#DIV/0!` khi cột chịu kéo kèm mô men lớn ($M_A > 0$)
- **Vị trí:** `js/base.js:117`
- **Hiện trạng trong code:**
  ```js
  else k('K3', 'Lực trượt chịu bằng ma sát', 'IF({Q}>0,{V}*1000/(0.25*({nt}*{Abn}*{fba}/4+{Nc}*1000)),IF({V}>0,99,0))', ...);
  ```
- **Nguyên nhân:** Khi chuyển điều kiện từ `IF({nt}*{Abn}*{fba}/4+{Nc}*1000>0, ...)` (ở `e9e8327`) sang `IF({Q}>0, ...)`, điều kiện kiểm tra mẫu số dương đã bị bỏ mất.
- **Ví dụ số tái hiện:** Cấu hình test (`L = 600, B = 400, a = 60` $\Rightarrow y_1 = 240\text{ mm}$, 4 M30 S235 có $\frac{n A_{sa} f_{ba}}{4} = 50{,}49\text{ kN}$), tổ hợp gió nhổ kèm mô men lớn: $N = +200\text{ kN}$ ($N_c = -200\text{ kN}$), $M = 200\text{ kN}\cdot\text{m}$, $V = 50\text{ kN}$:
  - $M_A = Q = 200 + (-200)\times 0{,}24 = \mathbf{+152\text{ kN}\cdot\text{m} > 0}$ $\implies$ đi vào nhánh chia trực tiếp.
  - Mẫu số $= 0{,}25 \times (50\,490 - 200\,000) = \mathbf{-37\,377{,}5\text{ N} < 0}$.
  - Kết quả: **`K3 = -1,338 ≤ 1` $\implies$ coi là ĐẠT!** (Nếu $N_c = -50{,}49\text{ kN}$ thì chia cho 0, gây `Infinity` / `#DIV/0!` trong Excel.)
- **Đề xuất sửa:**
  ```excel
  IF(AND({Q}>0,{nt}*{Abn}*{fba}/4+{Nc}*1000>0),{V}*1000/(0.25*({nt}*{Abn}*{fba}/4+{Nc}*1000)),IF({V}>0,99,0))
  ```
  và bổ sung test đơn vị cho ca biên `P = 200, M3 = 200, V2 = 50` (phải cho `K3 = 99`).

---

### G3. Chi tiết nhỏ đề xuất hoàn thiện

1. **Lực siết yêu cầu `Fs` theo (L.6)–(L.7) khi $P = 0$ (`js/base.js:110-111`):** Khi $P = 0 \implies F = 0$ nhưng $V > 0{,}25 N_c$, công thức `F0 + F1/k = F1/k` bị mất hệ số ổn định lực siết $k$ của (L.6) (nhỏ hơn $F_1$ yêu cầu bởi L.4.8). Nên lấy `MAX({F1}, {F0}+{F1}/{kst})` (và bằng `F0` khi chọn chốt chống cắt `vtrans === 'key'`).
2. **Ca biên 7.1.1.3 khi `nc = 1` và `c <= d0/2` (`js/bolt.js:144`):** Nếu `nc = 1` và người dùng nhập `c` quá nhỏ làm `An1 < 0` dẫn tới `gc1 < 0`, điều kiện `B.V.gc1 > 0` sẽ thành `false` và không gán `out`. Đổi sang `B.V.lb > 0` để chặn triệt để mọi trường hợp.
3. **Đồng bộ thuyết minh & chặn chia 0 khi nhập sai kích thước tiết diện:**
   - `js/bolt.js:346` (`boltBasis`): vẫn ghi *"L lấy lớn hơn giữa hai phương của lưới"*, cần sửa lại thành *"đường chéo / hình chiếu lớn nhất theo mọi phương"* cho khớp BL-08 (`js/bolt.js:98`).
   - `js/base.js:74-81`: thêm điều kiện `s.ch > 2*s.ctf && s.cb > s.ctw` trước khi tạo `al3`, `al1` để tránh `#DIV/0!` nếu người dùng nhập sai chiều dày cánh/bụng.
   - `js/report-bolt.js:58`: khi `m23(j)`, cột `M2 (kN·m)` đang xếp sau cột `K` và thanh tiêu đề mục chỉ merge `N = 6` cột (chỉnh mỹ quan nhỏ).

---

### G4. Ý kiến về đề xuất uốn hai phương cho chân cột (Mục 5 của phản hồi)

Phương án gần đúng được nêu ở Mục 5 (*cộng lực kéo bu lông góc do $M_2$ theo dạng (L.3) vào kết quả (L.5) theo $M_3$*) **chưa đủ an toàn nếu chỉ cộng vào bu lông ($K_1$)**, vì khi uốn hai phương vùng nén bê tông tập trung vào **một góc bản đế** (dạng tam giác/hình thang), làm tăng mạnh áp suất ép mặt bê tông ($K_2$) và mô men công xôn góc bản đế ($K_4$).

**Đề xuất hai hướng triển khai để thống nhất:**
1. **Hướng 1 (ưu tiên — đầy đủ và chính xác cho mọi tỉ lệ $M_2/M_3$):** Giải cân bằng mặt cắt chân đế uốn xiên hai phương (khối ứng suất đều $R_{b,\text{loc}}$ trên miền bị cắt bởi trục trung hòa nghiêng + $2 n_t$ bu lông neo rời rạc, cân bằng đồng thời $(N, M_3, M_2)$) để kiểm tra đồng thời $K_1, K_2$ và áp lực góc cho $K_4$.
2. **Hướng 2 (gần đúng giữ công thức Excel thuần, không lặp):** Chỉ mở dưới dạng tùy chọn *"Uốn hai phương (gần đúng, ngoài Phụ lục L)"* với giới hạn áp dụng (ví dụ $M_{\text{phụ}} \le 0{,}3 M_{\text{chính}}$) và **phải kiểm tra thêm bê tông hai phương** (không nhổ: diện tích hiệu dụng $(L - 2e_L)(B - 2e_B)$; có nhổ: điều kiện tương tác $\dfrac{x_3}{\xi_R h_{0,3}} + \dfrac{x_2}{\xi_R h_{0,2}} \le 1$ hoặc $\dfrac{M_3}{M_{u,3}} + \dfrac{M_2}{M_{u,2}} \le 1$), kèm ghi chú kiểm tra riêng uốn bản đế ở góc.
