# AGENTS.md — Quy Tắc Phát Triển Dự Án *Tuyết Trung Hãn Đao Hành* (v107.0+)

Tài liệu này là nguồn quy chuẩn bắt buộc cho mọi AI Agent làm việc trên mã nguồn dự án trong Google Antigravity IDE.

## 1. Kiến Trúc & Bản Sắc Trò Chơi

* **Thể loại:** Đại chiến lược (Grand Strategy) + Bố trận tiền chiến (Pre-Battle Deployment) + Giao chiến tự động (Tactical Auto-Battler) theo chuẩn *Total War: Three Kingdoms*, đóng gói Electron Desktop (`com.tuyettrung.handaohanh.tw3k`).
* **Kiến trúc Zero-Build:** Toàn bộ trò chơi chạy bằng HTML/CSS/JS thuần, không dùng bundler (Webpack/Vite).
* **Thư mục chính:**
  * `index.html`: Điểm vào duy nhất của ứng dụng Electron, khai báo toàn bộ CSS và JS (`<script defer src="./...">`).
  * `data/` (8 module): Dữ liệu tướng (201 nhân vật), bảo vật (120), 24 tinh binh, sự kiện, thế lực.
  * `engine/` (60 module, từ `01_` đến `60_`): Logic chiến dịch, chiến trường, WebGL2 3D, âm thanh 5 kênh, ngoại giao, lưu/tải và quản lý trạng thái UI.
  * `ui/` (9 module): Giao diện các sảnh chức năng (Triều Đình, Ngoại Giao, Bách Khoa, Đấu Tướng...).
  * `styles/`: Toàn bộ CSS; hai tệp điều phối giao diện mới nhất là `tw3k_menus_state_v106.css` và `tw3k_clean_hud_v107.css`.
  * `assets/`: Toàn bộ tài nguyên cục bộ đã xác thực (chân dung bán thân/toàn thân 2K, bảo vật, thẻ tinh binh, 12 tranh sự kiện 16:9, 7 chiến trường 2K, 30 giọng Việt, 7 nhạc nền, 20 SFX, 4 âm thanh môi trường).
  * `tests/`: Bộ kiểm thử tự động Node QA, Balance Audit 300 lượt và Chromium E2E.

## 2. Quy Tắc Bất Biến (Hard Rules — Không Được Vi Phạm)

1. **Tuyệt đối 0-Micro (`MICRO_ALLOWED = false`):**
   * Mọi module mới trong `engine/` bắt buộc khai báo `const MICRO_ALLOWED = false;` và xuất ra public API.
   * Tuyệt đối không thêm bất kỳ cơ chế điều khiển di chuyển/tung chiêu thủ công cho tướng hoặc đơn vị trong lúc giao chiến đang diễn ra. Mọi thiết lập đội hình và mệnh lệnh đứng sẵn chỉ được phép chỉnh ở giai đoạn **Tiền Chiến** và khóa cứng (`LOCKED_0_MICRO`) khi trận đấu bắt đầu.
2. **Tách bạch 4 màn hình (`UIStateMachine` — `engine/59_ui_state_menus_v106.js`):**
   * Mọi thành phần giao diện phải tuân theo thuộc tính `document.body.dataset.uiScreen` với đúng 4 trạng thái: `MENU_CHINH`, `CHON_PHE`, `CHIEN_DICH`, `CHIEN_TRUONG`.
   * Không bao giờ để HUD chiến dịch/chiến trường đè lên `MENU_CHINH` hoặc `CHON_PHE`; không để điều khiển chiến trường rò rỉ ra `CHIEN_DICH`.
   * Không gắn cứng tên, ấn tín, lãnh chúa hay cố vấn của Bắc Lương — luôn đồng bộ động theo `Campaign.playerFaction` và `Campaign.eraId`.
3. **Giao diện thuần Việt 100% & không rác lập trình viên:**
   * Không để sót tiếng Anh trên UI người chơi (dùng *Diễn Nghĩa*, *Chính Sử*, *Giao Chiến Tự Do*, *Tự Cân Bằng Điều Khoản*, *Sinh Lực / Công / Thủ*, *Ngân Khố*).
   * Tuyệt đối không in nhãn phiên bản nội bộ (`v58`, `v70`, `v107`...) hay gắn thanh debug âm thanh/đồ họa cố định lên màn hình chính (mọi công cụ cấu hình đặt trong hộp thoại **Cài Đặt** `#tw3kSettingsModalV107`).
4. **Chuẩn hiển thị laptop 1280×720 & 1920×1080:**
   * Mọi thay đổi giao diện phải bảo đảm **0 chồng lấp, 0 cắt chữ** ở cả `1280×720` (cỡ cửa sổ Electron mặc định) lẫn `1920×1080`.
5. **Môi trường chạy & kiểm thử bắt buộc (KHÔNG mở trực tiếp `file://index.html`):**
   * **Cấm** kiểm thử hoặc chạy thử bằng cách mở trực tiếp `index.html` qua giao thức `file://` trên trình duyệt thường (vì chính sách CORS của Chrome/Edge sẽ chặn `fetch()` JSON/Mod, texture WebGL2 và âm thanh cục bộ, gây mất tài nguyên và sai lệch hoàn toàn với bản thật).
   * Luôn chạy kiểm thử tự động trực tiếp bằng **Node.js** (`npm run qa`, `npm run audit:balance`, `npm run test:e2e`) và chạy kiểm tra giao diện thật bằng **Electron (`npm start`)** hoặc **máy chủ HTTP cục bộ** (`npx http-server -p 8080` / `python -m http.server 8080` rồi truy cập `http://127.0.0.1:8080`).

## 3. Quy Trình Thêm Tính Năng Mới

1. **Ưu tiên mở rộng theo module:** Tạo tệp mới theo số thứ tự kế tiếp (`engine/61_<ten_tinh_nang>.js`, `styles/<ten_tinh_nang>.css`) và móc nối qua hook thay vì chỉnh sửa tràn lan các tệp lõi lớn (`engine/03_tactical_app.js`, `engine/04_campaign_engine.js`).
2. **Đồng bộ `index.html`:** Mọi tệp JS mới trong `data/`, `engine/`, `ui/` bắt buộc phải có thẻ `<script defer src="./...">` tương ứng trong `index.html` (nếu thiếu, cổng tĩnh `G1` sẽ báo lỗi).
3. **Kiểm tra đường dẫn tài nguyên:** Mọi đường dẫn trỏ tới `assets/*` phải khớp chính xác tên tệp thật trên ổ đĩa (cổng tĩnh `G2` kiểm tra 100% đường dẫn).
4. **Thêm bài test cho tính năng mới:** Bổ sung ít nhất 1 mục `check(...)` mới vào `tests/01_qa_suite.js`.

## 4. Cổng Kiểm Định Bắt Buộc Trước Khi Hoàn Thành

Sau mọi lần chỉnh sửa mã nguồn, Agent phải chạy trực tiếp qua **Node.js** và xác nhận **100% PASS** các lệnh sau:

```bash
npm run qa              # Kiểm tra 3 cổng tĩnh (G1 đồng bộ JS, G2 toàn vẹn assets, G3 tĩnh 0-Micro) + toàn bộ runtime QA trên Node
npm run audit:balance   # Kiểm định cân bằng 300 lượt cho 6 thế lực (3 seeds, 0 NaN) trên Node
npm run test:e2e        # Kiểm thử E2E trình duyệt thực trên Chromium (0 lỗi JS, 0 tài nguyên thiếu)
```

Hoặc chạy gộp toàn bộ bằng một lệnh:

```bash
npm run release:gold
```

Để kiểm tra trực quan giao diện, khởi chạy bằng **Electron (`npm start`)** hoặc máy chủ HTTP cục bộ (`http://127.0.0.1:8080`) ở đúng khung **1280×720** — không báo hoàn thành nếu bất kỳ cổng kiểm thử nào thất bại hoặc còn lỗi hiển thị.