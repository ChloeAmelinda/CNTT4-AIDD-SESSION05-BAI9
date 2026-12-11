# Báo cáo kiểm chứng & Giải thích — Đổi phòng giữ nguyên giờ (`starter-booking-app`)

## 1. Tóm tắt kết quả kiểm thử

| STT | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Đổi phòng thành công (`id=2` Phòng Mai → Phòng Trúc, `2026-12-15 14:00–15:30`) | HTTP `200`, số dòng tăng `3 → 4`, dòng cũ `id=2` còn nguyên Phòng Mai + có `cancelled_at`, dòng mới `id=4` sang Phòng Trúc + `cancelled_at = null`, `GET /api/bookings` không hiện `id=2`. | HTTP `200` (`booking.id = 4`), `show:bookings` tăng `3 → 4`, `id=2` có `cancelled_at = '2026-12-11T08:49:34.625Z'`, `id=4` ở `room_id = 2`, `GET /api/bookings?owner=Nam` chỉ trả `id=1` và `id=4`. | Đạt |
| 2 | Đổi sang phòng đích bị trùng giờ (`id=1` Phòng Sen → Phòng Trúc, trùng `id=5` `2026-12-14 09:00–10:00`) | HTTP `409` `{ error: 'Phòng đã có người đặt trong giờ này' }`, số dòng **không tăng**, dòng `id=1` giữ nguyên `room_id = 1` và `cancelled_at = null`. | HTTP `409` đúng thông báo lỗi; `show:bookings` trước và sau không tăng dòng, `id=1` giữ nguyên `room_id = 1` và `cancelled_at = null`. | Đạt |
| 3 | Giải phóng khung giờ phòng cũ (`POST /api/bookings` lại Phòng Mai `2026-12-15 14:00–15:30`) | HTTP `201` (vì dòng `id=2` đã bị đánh dấu `cancelled_at`). | HTTP `201` `{ ok: true }` (tạo `id=6`). | Đạt |
| 4 | Kiểm thử biên API (`400` / `404`) | JSON lỗi / thiếu `roomId` / `roomId=999` / trùng phòng hiện tại → `400`; `id=999` hoặc `id=2` đã hủy → `404`. | Đều trả đúng mã lỗi `400` / `404` như hợp đồng trong `docs/handoff.md`. | Đạt |
| 5 | Biên dịch giao diện (`npm.cmd run build`) | Build sạch không lỗi JSX/CSS. | `vite build` thành công (`31 modules transformed`, `1.24s`, 0 lỗi). | Đạt |

---

## 2. Bằng chứng dữ liệu Trước – Sau (`npm.cmd run show:bookings`)

### A. Trạng thái ban đầu (sau Hội thoại 1 — chỉ có giao diện, chưa lưu)
Tổng số dòng: **3 dòng**, tất cả đều có `cancelled_at = null`.

```text
┌─────────┬────┬─────────┬───────┬──────────────────┬──────────────┬────────────┬──────────┬──────────────┐
│ (index) │ id │ room_id │ owner │ title            │ date         │ start_time │ end_time │ cancelled_at │
├─────────┼────┼─────────┼───────┼──────────────────┼──────────────┼────────────┼──────────┼──────────────┤
│ 0       │ 1  │ 1       │ 'Nam' │ 'Họp nhóm tuần'  │ '2026-12-14' │ '09:00'    │ '10:00'  │ null         │
│ 1       │ 2  │ 3       │ 'Nam' │ 'Demo cho khách' │ '2026-12-15' │ '14:00'    │ '15:30'  │ null         │
│ 2       │ 3  │ 2       │ 'Hà'  │ 'Phỏng vấn'      │ '2026-12-14' │ '13:30'    │ '14:30'  │ null         │
└─────────┴────┴─────────┴───────┴──────────────────┴──────────────┴────────────┴──────────┴──────────────┘
```

### B. Trường hợp 1 — Đổi phòng thành công (`PATCH /api/bookings/2/room` với `{"roomId": 2}`)
- **Phản hồi API:** `HTTP 200`
  ```json
  {"ok":true,"booking":{"id":4,"roomId":2,"roomName":"Phòng Trúc","owner":"Nam","title":"Demo cho khách","date":"2026-12-15","startTime":"14:00","endTime":"15:30"}}
  ```
- **Kiểm tra danh sách hiển thị (`GET /api/bookings?owner=Nam`):**
  ```json
  [
    {"id":1,"roomId":1,"roomName":"Phòng Sen","owner":"Nam","title":"Họp nhóm tuần","date":"2026-12-14","startTime":"09:00","endTime":"10:00"},
    {"id":4,"roomId":2,"roomName":"Phòng Trúc","owner":"Nam","title":"Demo cho khách","date":"2026-12-15","startTime":"14:00","endTime":"15:30"}
  ]
  ```
  → Lịch cũ `id=2` (Phòng Mai) không còn xuất hiện trên danh sách lịch đang hiệu lực; chỉ hiện lịch mới `id=4` (Phòng Trúc).

### C. Trường hợp 2 — Đổi sang phòng đích bị trùng giờ (`PATCH /api/bookings/1/room` với `{"roomId": 2}`)
- **Chuẩn bị:** Tạo lịch `id=5` ở Phòng Trúc (`room_id = 2`), ngày `2026-12-14`, `09:00–10:00` (trùng khung giờ với `id=1` ở Phòng Sen).
- **Gọi đổi phòng:** `PATCH /api/bookings/1/room` với `{"roomId": 2}`.
- **Phản hồi API:** `HTTP 409`
  ```json
  {"error":"Phòng đã có người đặt trong giờ này"}
  ```
- **Bảng dữ liệu `npm.cmd run show:bookings` sau khi hoàn tất cả 2 kịch bản (và kiểm đặt lại phòng cũ `id=6`):**

```text
┌─────────┬────┬─────────┬────────┬──────────────────────┬──────────────┬────────────┬──────────┬────────────────────────────┐
│ (index) │ id │ room_id │ owner  │ title                │ date         │ start_time │ end_time │ cancelled_at               │
├─────────┼────┼─────────┼────────┼──────────────────────┼──────────────┼────────────┼──────────┼────────────────────────────┤
│ 0       │ 1  │ 1       │ 'Nam'  │ 'Họp nhóm tuần'      │ '2026-12-14' │ '09:00'    │ '10:00'  │ null                       │
│ 1       │ 2  │ 3       │ 'Nam'  │ 'Demo cho khách'     │ '2026-12-15' │ '14:00'    │ '15:30'  │ '2026-12-11T08:49:34.625Z' │
│ 2       │ 3  │ 2       │ 'Hà'   │ 'Phỏng vấn'          │ '2026-12-14' │ '13:30'    │ '14:30'  │ null                       │
│ 3       │ 4  │ 2       │ 'Nam'  │ 'Demo cho khách'     │ '2026-12-15' │ '14:00'    │ '15:30'  │ null                       │
│ 4       │ 5  │ 2       │ 'Hà'   │ 'Họp dự án'          │ '2026-12-14' │ '09:00'    │ '10:00'  │ null                       │
│ 5       │ 6  │ 3       │ 'Minh' │ 'Kiểm tra máy chiếu' │ '2026-12-15' │ '14:00'    │ '15:30'  │ null                       │
└─────────┴────┴─────────┴────────┴──────────────────────┴──────────────┴────────────┴──────────┴────────────────────────────┘
```

**Đối chiếu trực tiếp trên bảng:**
- Dòng `id=2` (lịch cũ ở Phòng Mai) **không bị sửa đè và không bị xóa**, vẫn giữ `room_id = 3` và có `cancelled_at = '2026-12-11T08:49:34.625Z'`.
- Dòng `id=4` được tạo mới sang Phòng Trúc (`room_id = 2`), giữ nguyên ngày giờ `2026-12-15 14:00–15:30`, `cancelled_at = null`.
- Dòng `id=1` sau khi bị từ chối `409` do trùng với `id=5` **vẫn giữ nguyên `room_id = 1` và `cancelled_at = null`** (không bị hủy oan và không sinh dòng thừa).
- Dòng `id=6` chứng minh khung giờ cũ ở Phòng Mai (`2026-12-15 14:00–15:30`) đã đặt lại được bình thường.

---

## 3. Phần giải thích bằng lời

### Vì sao chia tính năng làm 2 phiên và nối bằng `docs/handoff.md`?
- Ở **Hội thoại 1**, mình tập trung vào trải nghiệm người dùng trước: thêm nút **Đổi phòng** ngay trên thẻ lịch của màn hình *Lịch của tôi*, hiển thị rõ khung giờ sẽ được giữ nguyên và lọc bỏ chính phòng hiện tại trong danh sách chọn phòng. Việc chưa viết phần lưu ngay giúp chốt giao diện gọn gàng mà không làm xáo trộn cơ sở dữ liệu.
- Bản bàn giao [docs/handoff.md](file:///c:/Users/Thu%20Trang/Downloads/homework-session-05-bank/starter-booking-app/docs/handoff.md) đóng vai trò "cầu nối" thay cho trí nhớ hội thoại: nó ghi rõ giao diện nào đã dựng, đã kiểm tra những gì (và giới hạn nào chưa thử được), điểm nối `TODO` ở đâu, hợp đồng API (`PATCH /api/bookings/:id/room`), cùng toàn bộ quy tắc nghiệp vụ đã chốt và kịch bản kiểm chứng. Nhờ vậy, ở **Hội thoại 2**, agent mới chỉ cần đọc đúng tệp `docs/handoff.md` mà không cần mình nhắc lại quy tắc vẫn cài đặt đúng ngay từ lần đầu.

### Cách đảm bảo hai quy tắc nghiệp vụ cốt lõi
1. **Không sửa đè dòng cũ (bảo toàn lịch sử):** Thay vì chạy `UPDATE bookings SET room_id = ? WHERE id = ?` (sẽ làm mất dấu lịch từng đặt ở Phòng Mai), backend đánh dấu hủy mềm dòng cũ bằng cách ghi thời điểm hiện tại vào `cancelled_at` và chèn một dòng mới với `room_id` đích, giữ nguyên `owner`, `title`, `date`, `start_time`, `end_time`. Khi kiểm tra bằng `npm.cmd run show:bookings`, cả lịch sử cũ lẫn lịch hiện hành đều tra cứu được rõ ràng.
2. **Bảo vệ lịch cũ khi phòng đích bị trùng:** Trước khi đụng vào dữ liệu, backend kiểm tra xem phòng đích có lịch nào đang hiệu lực (`cancelled_at IS NULL`) giao khung giờ (`start_time < existing.end_time AND end_time > existing.start_time`) hay không. Nếu trùng thì dừng ngay và trả về `409`; đồng thời cặp lệnh hủy dòng cũ + tạo dòng mới được bọc trong transaction SQLite (`BEGIN` / `COMMIT` / `ROLLBACK`) để không bao giờ xảy ra cảnh lịch cũ bị hủy nhưng lịch mới không tạo được.
3. **Đồng bộ giao diện sau khi đổi phòng:** Vì tạo dòng mới sẽ sinh ra `id` mới (ví dụ `id=2` → `id=4`), API trả về đối tượng `booking` mới nhất để `MyBookings.jsx` thay thế trực tiếp trong state. Nhờ đó người dùng có thể đổi giờ hoặc hủy ngay lịch vừa chuyển phòng mà không cần tải lại trang.

