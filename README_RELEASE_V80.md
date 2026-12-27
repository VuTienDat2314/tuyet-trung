# Tuyết Trung Hãn Đao Hành — TW:3K Commercial Desktop Edition (v80.0)

Phiên bản phát hành thương mại đầy đủ (Giai đoạn 1 – 80) đạt kiểm định **306/306 QA PASS**, **0 NaN**, và **Kiểm toán cân bằng 100 lượt (6 Đại Thế Lực)**.

## Quy Tắc Cốt Lõi
- **Grand Strategy + Pre-Battle Deployment + Tactical Auto-Battler** (`MICRO_ALLOWED = false` trên toàn bộ engine và Mod Loader).

## Hướng Dẫn Chạy & Đóng Gói Thương Mại (`electron-builder`)
1. Cài đặt phụ thuộc:
   ```bash
   npm install
   ```
2. Chạy kiểm định tổng (306 QA + Kiểm toán cân bằng 300 lượt / 3 seed):
   ```bash
   npm run release:check
   ```
3. Chạy trực tiếp ứng dụng Desktop:
   ```bash
   npm start
   ```
4. Đóng gói bản cài đặt thương mại (`dist_release/`):
   - Windows (`.exe` NSIS & Portable): `npm run dist:win`
   - Linux (`.AppImage` & `.deb`): `npm run dist:linux`
   - macOS (`.dmg`): `npm run dist:mac`

## Thư Mục Mod JSON (`mods/`)
- Thư mục `mods/` được tự động giải nén (`asarUnpack` + `extraResources`) cạnh tệp thực thi.
- Đặt các tệp `*.json` hợp lệ (`microAllowed: false`) vào `mods/` để nạp trực tiếp trong game qua cửa sổ **Biên Niên Sử & Mod**.
