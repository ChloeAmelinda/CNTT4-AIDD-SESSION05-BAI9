# Bàn giao — Chức năng đổi phòng giữ nguyên giờ (`starter-booking-app`)

## 1. Mục tiêu
Bổ sung tính năng **Đổi phòng (giữ nguyên ngày và khung giờ)** cho ứng dụng đặt phòng họp (`starter-booking-app`), phục vụ tình huống Phòng Mai sửa máy chiếu cần chuyển lịch sang phòng khác. Phiên 1 đã hoàn thành giao diện (chưa lưu); phiên 2 sẽ hoàn thiện API lưu dữ liệu, nối giao diện với API và kiểm chứng đầy đủ bằng dữ liệu.

## 2. Đã xong (và đã thử gì)
### Code đã thực hiện
- [src/MyBookings.jsx](file:///c:/Users/Thu%20Trang/Downloads/homework-session-05-bank/starter-booking-app/src/MyBookings.jsx):
  - Tải thêm danh sách phòng từ `GET /api/rooms` trong `useEffect` (kèm state `rooms` và `roomsError`).
  - Thêm nút **`Đổi phòng`** trên mỗi thẻ lịch cạnh **`Đổi giờ`** và **`Hủy lịch`**.
  - Xử lý độc quyền trạng thái trên từng thẻ: mở **Đổi phòng** sẽ tự đóng **Đổi giờ** và hộp xác nhận **Hủy lịch** (và ngược lại).
  - Dựng form inline **Đổi phòng** (`.booking-edit-form`) hiển thị khung giờ được giữ nguyên + phòng hiện tại, `<select>` chọn phòng đích (lọc bỏ chính phòng hiện tại, hiển thị tên phòng và sức chứa), vùng hiển thị lỗi (`roomError`), vùng thông báo tạm (`roomNotice`) và hai nút **`Lưu phòng`** / **`Đóng`**.
  - Handler `saveRoomChange` hiện mới validate chọn phòng khác phòng hiện tại và hiển thị thông báo tạm chưa kết nối lưu (đã gắn comment `TODO (Hội thoại 2)` tại điểm nối API; có sẵn state `savingRoomId` để khóa nút khi gọi API).
- [src/styles.css](file:///c:/Users/Thu%20Trang/Downloads/homework-session-05-bank/starter-booking-app/src/styles.css):
  - Thêm `flex-wrap: wrap` cho `.booking-actions` để 3 nút tự xuống dòng gọn trên màn hình hẹp.
  - Bổ sung `.booking-room-context` và `.booking-edit-notice`.
- **Chưa đụng vào `server/index.js` và `server/db.js`** (chưa lưu đổi phòng xuống DB).

### Đã thử gì (bằng chứng kiểm chứng ở Hội thoại 1)
1. **Cài đặt phụ thuộc:** Chạy `npm.cmd ci` trong `starter-booking-app` → thành công (`added 65 packages`, exit code `0`).
2. **Kiểm tra biên dịch:** Chạy `npm.cmd run build` → thành công (`vite build`, 31 modules transformed, `dist/` built trong `1.17s`, 0 lỗi JSX/CSS).
3. **Kiểm tra khởi chạy server & dev server:** Chạy thử `node server/index.js` (`API: http://localhost:5191`) và `npm.cmd run dev` (`vite --port 5190 --strictPort`) → cả hai khởi chạy sạch, không lỗi runtime (đã tắt sau khi thử để giải phóng cổng).
4. **Kiểm tra dữ liệu DB:** Chạy `npm.cmd run show:bookings` → xác nhận bảng `bookings` giữ nguyên 3 dòng mẫu ban đầu (`id=1` Phòng Sen `09:00–10:00`, `id=2` Phòng Mai `14:00–15:30`, `id=3` Phòng Trúc `13:30–14:30`, tất cả `cancelled_at = null`), không có thay đổi dữ liệu.
5. **Giới hạn chưa thử được ở Hội thoại 1:** Kiểm thử trình duyệt tự động qua Chrome DevTools chưa kết nối được do Chrome trên máy chưa bật remote debugging (`DevToolsActivePort` không tồn tại). Hội thoại 2 cần kiểm tra trực tiếp thao tác UI (hoặc kiểm tra cả API lẫn UI trên `http://localhost:5190`).

## 3. Còn lại
- **Backend (`server/index.js`):** Thêm endpoint `PATCH /api/bookings/:id/room` thực hiện đổi phòng theo đúng quy tắc ở mục 4.
- **Frontend (`src/MyBookings.jsx`):**
  - Hoàn thiện `saveRoomChange` (tại vị trí `TODO (Hội thoại 2)`): gọi `PATCH /api/bookings/${booking.id}/room` với body `{ roomId: Number(targetRoomId) }`.
  - Quản lý `setSavingRoomId(booking.id)` / `finally { setSavingRoomId(null); }`.
  - Khi `!response.ok`: hiển thị `result.error || 'Không thể đổi phòng'` vào `roomError` và **giữ nguyên danh sách + mở form** để người dùng chọn phòng khác.
  - Khi thành công (`200`): thay thế phần tử `item.id === booking.id` trong `bookings` bằng `result.booking` mới (có `id` mới và `roomId`/`roomName` mới), sắp xếp lại theo `date`, `startTime` và đóng form (`cancelChangingRoom()`). Bỏ thông báo tạm `roomNotice` khi đã nối lưu thật.

## 4. Quyết định đã chốt (Quy tắc nghiệp vụ)
1. **Đổi phòng không sửa dòng cũ:**
   - Đánh dấu hủy mềm dòng cũ: `UPDATE bookings SET cancelled_at = ? WHERE id = ? AND cancelled_at IS NULL` với `new Date().toISOString()`.
   - Tạo dòng lịch mới: `INSERT INTO bookings (room_id, owner, title, date, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)` với `room_id` là phòng đích mới, giữ nguyên `owner`, `title`, `date`, `start_time`, `end_time` của dòng cũ (`cancelled_at` mặc định `NULL`).
2. **Phòng đích đã có người trong giờ đó thì báo lỗi, lịch cũ giữ nguyên:**
   - Kiểm tra trùng khung giờ tại **phòng đích** trước khi thay đổi dữ liệu:
     `SELECT id FROM bookings WHERE room_id = ? AND date = ? AND cancelled_at IS NULL AND start_time < ? AND end_time > ?` (truyền `targetRoomId, existing.date, existing.end_time, existing.start_time`).
   - Nếu trùng: trả HTTP `409` với `{ error: 'Phòng đã có người đặt trong giờ này' }`. **Lịch cũ giữ nguyên (`cancelled_at` vẫn `NULL`) và không tạo dòng mới.**
3. **Tính toàn vẹn giao dịch (atomic):**
   - Bọc cặp thao tác `UPDATE` hủy dòng cũ + `INSERT` dòng mới trong `BEGIN` / `COMMIT` / `ROLLBACK` trên `db` (tương tự `PATCH /api/bookings/:id/reschedule` tại `server/index.js` dòng 91–111).
4. **Hợp đồng API `PATCH /api/bookings/:id/room`:**
   - Body: `{ "roomId": <number> }`.
   - `400` `{ error: 'Thông tin chưa hợp lệ' }` nếu JSON không hợp lệ, thiếu `roomId`, `roomId` không tồn tại trong bảng `rooms`, hoặc `Number(roomId) === existing.room_id` (chọn trùng phòng hiện tại).
   - `404` `{ error: 'Không tìm thấy' }` nếu booking `id` không tồn tại hoặc đã bị hủy (`cancelled_at IS NOT NULL`).
   - `409` `{ error: 'Phòng đã có người đặt trong giờ này' }` nếu phòng đích đã có lịch hiệu lực trùng giờ.
   - `200` `{ ok: true, booking }` với `booking` là **dòng mới vừa tạo** truy vấn theo `BOOKING_SELECT WHERE b.id = newId`.

## 5. Bước tiếp
1. Thêm route `PATCH /api/bookings/:id/room` vào `server/index.js` theo đúng mục 4.
2. Nối hàm `saveRoomChange` trong `src/MyBookings.jsx` gọi `PATCH /api/bookings/:id/room` và cập nhật state `bookings` theo `result.booking` mới.
3. Chạy `npm.cmd run build` và thực hiện đầy đủ các kịch bản kiểm chứng ở mục 6 (trường hợp thành công + trường hợp trùng + xuất dữ liệu `npm.cmd run show:bookings`).

## 6. Cách kiểm
*(Trên Windows PowerShell dùng `npm.cmd run show:bookings` nếu `npm` bị chặn bởi `ExecutionPolicy`.)*

1. **Chuẩn bị:** Chạy `npm.cmd run show:bookings` ghi nhận trạng thái ban đầu (3 dòng: `id=1` Phòng Sen `2026-12-14 09:00–10:00`, `id=2` Phòng Mai `2026-12-15 14:00–15:30`, `id=3` Phòng Trúc `2026-12-14 13:30–14:30`).
2. **Trường hợp 1 — Đổi phòng thành công (phòng đích trống):**
   - Chuyển lịch `id=2` (*Demo cho khách*, Phòng Mai, `2026-12-15 14:00–15:30`) sang Phòng Trúc (`roomId: 2`) qua `PATCH /api/bookings/2/room` (hoặc trên UI màn hình *Lịch của tôi*).
   - Kỳ vọng API: HTTP `200`, `booking.id` là `id` mới (`4`), `roomId: 2`, `roomName: 'Phòng Trúc'`, giữ nguyên `2026-12-15 14:00–15:30`.
   - Kiểm dữ liệu bằng `npm.cmd run show:bookings`:
     - Số dòng tăng từ **3 → 4**.
     - Dòng cũ `id=2` vẫn giữ `room_id = 3` (Phòng Mai) và có timestamp ISO 8601 trong `cancelled_at`.
     - Dòng mới `id=4` có `room_id = 2` (Phòng Trúc), `14:00–15:30`, `cancelled_at = null`.
   - Kiểm `GET /api/bookings?owner=Nam`: chỉ hiện `id=1` và `id=4` (không hiện `id=2`).
   - Kiểm phòng cũ đã được giải phóng: `POST /api/bookings` đặt lại Phòng Mai `2026-12-15 14:00–15:30` trả `201` (nếu muốn kiểm thêm).
3. **Trường hợp 2 — Đổi sang phòng đích bị trùng giờ (bắt buộc):**
   - Chuẩn bị tình huống trùng: tạo 1 lịch ở Phòng Trúc (`roomId: 2`) ngày `2026-12-14` khung `09:00–10:00` (trùng giờ với `id=1` đang ở Phòng Sen `2026-12-14 09:00–10:00`).
   - Gọi `PATCH /api/bookings/1/room` với `{ "roomId": 2 }` (hoặc thao tác trên UI chọn Phòng Trúc cho lịch *Họp nhóm tuần*).
   - Kỳ vọng API: HTTP `409` `{ error: 'Phòng đã có người đặt trong giờ này' }` (UI hiển thị lỗi trong `.booking-edit-error`).
   - Kiểm dữ liệu bằng `npm.cmd run show:bookings`:
     - **Số dòng không tăng** so với trước khi gọi đổi phòng.
     - **Dòng `id=1` vẫn giữ `room_id = 1` (Phòng Sen) và `cancelled_at = null`** (không bị hủy oan).
4. **Kiểm build:** Chạy `npm.cmd run build` thành công không lỗi.

