# 🎬 TÀI LIỆU PHÂN TÍCH TOÀN BỘ SOURCE CODE & LUỒNG HOẠT ĐỘNG HỆ THỐNG CINEMA APP (VIECINEMA)

---

## 📌 MỤC LỤC
1. [Tổng Quan Kiến Trúc & Công Nghệ](#1-tổng-quan-kiến-trúc--công-nghệ)
2. [Mô Hình Dữ Liệu & Database Schema (39 Models)](#2-mô-hình-dữ-liệu--database-schema-39-models)
3. [Hệ Thống Phân Quyền 6 Vai Trò (RBAC Architecture)](#3-hệ-thống-phân-quyền-6-vai-trò-rbac-architecture)
4. [Kiến Trúc Concurrency & Redis Real-time Flow](#4-kiến-trúc-concurrency--redis-real-time-flow)
5. [Phân Tích Chi Tiết 8 Luồng Hoạt Động End-to-End (BE ↔ FE)](#5-phân-tích-chi-tiết-8-luồng-hoạt-động-end-to-end-be--fe)
   - [Luồng 1: Xác Thực & Quản Lý Tài Khoản (Auth & OTP Flow)](#luồng-1-xác-thực--quản-lý-tài-khoản-auth--otp-flow)
   - [Luồng 2: Phân Phối Phim & Quản Lý Lịch Chiếu (Distribution & Scheduling Flow)](#luồng-2-phân-phối-phim--quản-lý-lịch-chiếu-distribution--scheduling-flow)
   - [Luồng 3: Đặt Vé Khách Hàng Online (Customer Booking Flow)](#luồng-3-đặt-vé-khách-hàng-online-customer-booking-flow)
   - [Luồng 4: Thanh Toán & Tích Lũy Điểm Thành Viên (Payment & Loyalty Flow)](#luồng-4-thanh-toán--tích-lũy-điểm-thành-viên-payment--loyalty-flow)
   - [Luồng 5: Bán Vé & Phục Vụ Tại Quầy (Walk-in Staff Booking Flow)](#luồng-5-bán-vé--phục-vụ-tại-quầy-walk-in-staff-booking-flow)
   - [Luồng 6: Soát Vé & Check-in QR Code (Ticket Check-in Flow)](#luồng-6-soát-vé--check-in-qr-code-ticket-check-in-flow)
   - [Luồng 7: Hủy Vé & Đền Bù Sự Cố Tự Động (Cancellation & Compensation Flow)](#luồng-7-hủy-vé--đền-bù-sự-cố-tự-động-cancellation--compensation-flow)
   - [Luồng 8: Background Cron Jobs & Đồng Bộ Doanh Thu](#luồng-8-background-cron-jobs--đồng-bộ-doanh-thu)
6. [Cấu Trúc Frontend & Quản Lý State (React + Zustand + Query)](#6-cấu-trúc-frontend--quản-lý-state-react--zustand--query)
7. [Bảng Tra Cứu Toàn Bộ API Endpoints](#7-bảng-tra-cứu-toàn-bộ-api-endpoints)
8. [Đánh Giá Chuyên Sâu Về Dự Án](#8-đánh-giá-chuyên-sâu-về-dự-án)

---

## 1. TỔNG QUAN KIẾN TRÚC & CÔNG NGHỆ

Hệ thống **VieCinema** là nền tảng quản lý và đặt vé xem phim đa cụm rạp hoàn chỉnh, hỗ trợ vận hành chuỗi rạp chiếu phim từ khâu quản trị vĩ mô, nhà đầu tư, điều phối phân phối phim, lập lịch chiếu, quản lý kho bắp nước (F&B), bán vé tại quầy, check-in quét QR đến trải nghiệm khách hàng đặt vé trực tuyến thời gian thực.

### 🛠️ Tech Stack Chi Tiết:
*   **Backend**:
    *   **Runtime & Framework**: Node.js, Express.js (RESTful API).
    *   **Database (RDBMS)**: MySQL quản lý qua ORM **Sequelize** (Transactions, Hooks, Associations, Migrations & Seeders).
    *   **In-Memory Database & Caching**: **Redis** (ioredis) – chịu trách nhiệm: Lock phân tán (Distributed Locks), Giữ ghế nguyên tử (Atomic Seat Holds qua Redis Lua Script), Caching sơ đồ ghế, Session thanh toán, Chống duplicate callback.
    *   **Realtime Communication**: **Socket.io** (Room-based broadcasting trạng thái ghế `screening_{id}`).
    *   **Authentication & Security**: JWT (Access Token 15m + Refresh Token Rotation 30 ngày lưu DB), Bcrypt (12 rounds), Passport (Google OAuth 2.0), Helmet, Rate Limiter (Login/OTP Limiter).
    *   **Payment Gateways**: VNPay (Checksum SHA512), MoMo (HMAC SHA256 IPN Signature), Tiền mặt (Cash).
    *   **Mailing & Assets**: Nodemailer (Gửi mã OTP, Gửi vé điện tử HTML kèm Poster & QR), Cloudinary (Lưu trữ ảnh Poster phim, Banner, Avatar, Ảnh F&B).
    *   **Automated Jobs**: `node-cron` (Quét hết hạn booking 2 phút/lần, cập nhật trạng thái phim 1 tiếng/lần).
*   **Frontend**:
    *   **Core**: React 18, TypeScript, Vite.
    *   **Routing**: React Router DOM v6 (Nested Routes, Protected Route theo vai trò, Dynamic Layouts).
    *   **State Management**: Zustand với `persist` middleware (lưu `sessionStorage` cho token & role).
    *   **Data Fetching & Cache**: TanStack React Query v5 (Quản lý server state, auto refetch, retry).
    *   **Real-time Client**: `socket.io-client`.
    *   **Design & UI**: Custom CSS Design System (Cinema Dark Aesthetic, Glassmorphism, CSS Variables, Responsive), Lucide Icons, React Hot Toast.

```
                  ┌────────────────────────────────────────────────────────┐
                  │              FRONTEND (React + TS + Vite)             │
                  │  - Public Portal: Đặt vé, Phim, Lịch chiếu, Hồ sơ     │
                  │  - Dashboard Portal: Dev, Investor, Cluster, Cinema, Staff │
                  └───────────────────────────┬────────────────────────────┘
                                              │ HTTP / WebSocket (Socket.io)
                                              ▼
                  ┌────────────────────────────────────────────────────────┐
                  │                 BACKEND (Express.js API)               │
                  │  Middlewares: Auth JWT, RBAC, RateLimit, Multer/Upload │
                  └───────┬───────────────────┬────────────────────┬───────┘
                          │                   │                    │
                          ▼                   ▼                    ▼
               ┌─────────────────────┐ ┌─────────────┐ ┌──────────────────────┐
               │    MySQL Database   │ │ Redis Cache │ │ 3rd Party Services   │
               │ (Sequelize 39 Models│ │ & Lock      │ │ - VNPay & MoMo API   │
               │  ACID Transactions) │ │ (Lua Script)│ │ - Cloudinary, Gmail  │
               └─────────────────────┘ └─────────────┘ └──────────────────────┘
```

---

## 2. MÔ HÌNH DỮ LIỆU & DATABASE SCHEMA (39 MODELS)

Hệ thống được tổ chức thành 39 Models Sequelize với các mối quan hệ chặt chẽ (1-1, 1-N, N-N):

### 1. Nhóm Người Dùng & Phân Quyền
*   `User`: Thông tin người dùng (`email`, `phone`, `full_name`, `password_hash`, `role`: dev/investor/cluster_manager/cinema_manager/cinema_staff/customer, `oauth_provider`, `is_verified`, `is_active`).
*   `Member`: Hồ sơ thành viên tích điểm (`user_id`, `points`, `tier`: silver/gold/platinum, `total_spent`, `current_year_spent`).
*   `RefreshToken`: Token xoay vòng (`user_id`, `token_hash`, `device_info`, `ip_address`, `expires_at`, `revoked_at`).
*   `OtpToken`: Mã xác thực OTP qua Email (`identifier`, `token_hash`, `purpose`: register/forgot_password, `channel`, `attempts`, `expires_at`, `is_used`).
*   `AuditLog`: Nhật ký thao tác hệ thống.
*   `Notification`: Thông báo in-app (`user_id`, `title`, `body`, `type`, `is_read`).
*   `ClusterManagerAssignment`: Gán User làm Quản lý Cụm (`user_id`, `cluster_id`, `is_active`).
*   `CinemaManagerAssignment`: Gán User làm Quản lý Rạp (`user_id`, `cinema_id`, `is_active`).
*   `StaffAssignment`: Gán Nhân viên vào Rạp (`user_id`, `cinema_id`, `cluster_id`, `assigned_by`, `is_active`).

### 2. Nhóm Cơ Sở Hạ Tầng Cụm Rạp - Rạp - Phòng Chiếu - Ghế
*   `CinemaCluster`: Cụm rạp lớn cấp tỉnh/thành (`name`, `slug`, `address`, `city`, `hotline`, `amenities`, `image_url`).
*   `Cinema`: Rạp chiếu con thuộc cụm (`cluster_id`, `name`, `slug`, `address`, `district`, `city`, `hotline`, `total_screens`, `is_active`).
*   `Room`: Phòng chiếu thuộc rạp (`cinema_id`, `name`, `type`: 2D/3D/IMAX/4DX, `total_rows`, `total_cols`, `is_active`).
*   `Seat`: Ghế ngồi vật lý (`room_id`, `row_label`, `col_number`, `seat_type`: standard/vip/couple, `price_modifier`, `is_active`).
*   `ScreeningSeatPrice`: Bảng giá tùy chỉnh theo loại ghế cho từng suất chiếu (`screening_id`, `seat_type`, `price`).

### 3. Nhóm Phim & Phân Phối
*   `Movie`: Danh mục phim (`title`, `slug`, `director`, `cast`, `duration_min`, `release_date`, `end_date`, `genre`, `age_limit`, `trailer_url`, `poster_url`, `banner_url`, `status`: coming_soon/now_showing/ended).
*   `MovieMedia`: Ảnh/video phụ của phim.
*   `MovieDistribution`: Phân phối phim đến cụm rạp (`movie_id`, `cluster_id`, `cinema_id`, `distributed_by`, `valid_from`, `valid_to`, `max_screenings_per_day`, `revenue_share_pct`, `status`: active/suspended).
*   `Review`: Đánh giá & bình luận phim (`user_id`, `movie_id`, `rating`, `comment`, `is_approved`).
*   `UserFavorite`: Phim yêu thích của khách hàng (`user_id`, `movie_id`).
*   `Banner`: Banner quảng cáo trang chủ (`title`, `image_url`, `link_url`, `display_order`, `is_active`).

### 4. Nhóm Suất Chiếu, Đặt Vé, Vé & Khuyến Mãi
*   `Screening`: Suất chiếu cụ thể (`movie_id`, `room_id`, `start_time`, `end_time`, `base_price`, `format`, `language`, `subtitle`, `status`: scheduled/ongoing/finished/cancelled, `is_hidden`).
*   `Booking`: Đơn đặt vé (`booking_code`, `user_id`, `guest_name`, `guest_email`, `screening_id`, `status`: pending/confirmed/cancelled/expired/refunded, `seats_count`, `tickets_amount`, `fnb_amount`, `discount_amount`, `final_amount`, `booking_channel`: online/counter, `expires_at`, `booked_at`, `confirmed_at`, `cancelled_at`).
*   `Ticket` / `BookingSeat`: Vé chi tiết cho từng ghế (`booking_id`, `seat_id`, `seat_label`, `seat_type`, `price`, `status`: active/used/cancelled, `is_checked_in`, `checked_in_by`, `checked_in_at`).
*   `BookingFnb`: Bắp nước đính kèm trong booking (`booking_id`, `fnb_id`, `quantity`).
*   `BookingPromotion`: Chiết khấu voucher cho booking (`booking_id`, `promotion_id`, `discount_amount`).
*   `Promotion`: Mã giảm giá (`code`, `title`, `discount_type`: percent/fixed, `discount_value`, `min_order_amount`, `max_discount_amount`, `valid_from`, `valid_to`, `usage_limit`, `used_count`, `is_member_only`, `cluster_id`).
*   `PromotionCinema`: Phạm vi áp dụng của khuyến mãi theo rạp (`promotion_id`, `cinema_id`).
*   `PromotionUsage`: Lịch sử sử dụng khuyến mãi của từng user.
*   `PointTransaction`: Lịch sử cộng/trừ điểm tích lũy (`user_id`, `booking_id`, `points_delta`, `balance_after`, `reason`: booking_reward/promo_redeem/admin_adjust, `note`).

### 5. Nhóm Bắp Nước (F&B) & Kho
*   `FnbCategory`: Danh mục F&B (`name`).
*   `FnbItem`: Sản phẩm bắp nước/combo (`category_id`, `name`, `description`, `price`, `image_url`, `is_active`).
*   `FnbComboDetail`: Chi tiết các món trong Combo.
*   `CinemaFnbStock`: Tồn kho F&B tại từng rạp (`cinema_id`, `fnb_item_id`, `stock_quantity`, `min_stock_alert`).

### 6. Nhóm Thanh Toán, Hoàn Tiền & Doanh Thu
*   `Payment`: Giao dịch thanh toán (`booking_id`, `gateway`: vnpay/momo/cash, `amount`, `transaction_id`, `status`: pending/success/failed, `paid_at`).
*   `Refund`: Bản ghi hoàn tiền (`booking_id`, `payment_id`, `amount`, `reason`, `status`: pending/processed/failed, `requested_at`, `processed_at`, `processed_by`).
*   `RevenueDailySnapshot`: Snapshot doanh thu theo ngày (`snapshot_date`, `cluster_id`, `cinema_id`, `movie_id`, `total_bookings`, `total_tickets`, `ticket_revenue`, `fnb_revenue`, `discount_total`, `net_revenue`).
*   `ClusterRevenueReport`: Báo cáo doanh thu do Quản lý Cụm gửi lên (`cluster_id`, `reported_by`, `period`, `start_date`, `end_date`, `total_revenue`, `note`, `status`).

---

## 3. HỆ THỐNG PHÂN QUYỀN 6 VAI TRÒ (RBAC ARCHITECTURE)

Hệ thống triển khai ma trận phân quyền phân cấp đa tầng (Hierarchical RBAC) với 6 vai trò tách biệt rõ ràng qua middleware `authenticate` và `authorize`:

| Vai Trò (Role) | Cấp Quản Lý | Phạm Vi Quyền Hạn Chính | Giao Diện / Menu Dashboard |
| :--- | :--- | :--- | :--- |
| **`dev`** (Developer / Super Admin) | Toàn hệ thống | Toàn quyền CRUD trên toàn bộ database. Quản lý users, cấp quyền, tạo Cụm rạp, duyệt Phim, quản lý Banner, xem báo cáo doanh thu toàn hệ thống. | `/dashboard/dev`, `/dashboard/users`, `/dashboard/movies`, `/dashboard/clusters`, `/dashboard/banners`, `/dashboard/revenue` |
| **`investor`** (Nhà Đầu Tư / Ban Giám Đốc) | Toàn hệ thống (Read-Only) | Xem phân tích doanh thu toàn diện (theo cụm, rạp, phim, mốc thời gian: ngày/tuần/tháng/quý/năm), xem các chỉ số KPI tài chính. | `/dashboard/investor`, `/dashboard/revenue` |
| **`cluster_manager`** (Quản Lý Cụm Rạp) | Theo Cụm Rạp (`cluster_id`) | Quản lý các Rạp con (Cinema) và Phòng chiếu (Room), Phân phối phim từ tổng về Cụm (`MovieDistribution`), thiết lập giới hạn suất chiếu/ngày, tạo tài khoản Quản lý Rạp, quản lý thực đơn F&B, tạo Voucher/Khuyến mãi theo cụm, gửi báo cáo doanh thu. | `/dashboard/cluster`, `/dashboard/cinemas-mgmt`, `/dashboard/distribution`, `/dashboard/fnb-mgmt`, `/dashboard/promotions`, `/dashboard/cluster-revenue`, `/dashboard/bookings` |
| **`cinema_manager`** (Quản Lý Rạp Chi Tiết) | Theo Rạp Con (`cinema_id`) | Lập lịch & điều phối Suất chiếu (`Screening`) dựa trên phim đã phân phối, kiểm tra xung đột phòng chiếu, quản lý phân công Nhân viên rạp (`StaffAssignment`), kiểm soát kho tồn F&B tại rạp (`CinemaFnbStock`), hủy suất chiếu đền bù hoàn điểm tự động (`forceCancelAndCompensate`). | `/dashboard/cinema-manager`, `/dashboard/screenings`, `/dashboard/cinemas-mgmt` (Room), `/dashboard/my-staff`, `/dashboard/fnb-stock`, `/dashboard/cluster-revenue` (Cinema Revenue), `/dashboard/bookings` |
| **`cinema_staff`** (Nhân Viên Rạp / Quầy) | Theo Rạp Con (`cinema_id`) | Quét mã QR/mã đặt vé để Check-in vào phòng chiếu (chỉ check-in được vé thuộc rạp mình), Đặt vé trực tiếp tại quầy (Walk-in Booking tiền mặt / VNPay), tra cứu khách hàng hội viên để tích/tiêu điểm, xem lịch chiếu trong ngày. | `/dashboard/staff`, `/dashboard/checkin`, `/dashboard/walk-in`, `/dashboard/bookings` |
| **`customer` & `member`** (Khách Hàng & Hội Viên) | Khách hàng | Xem phim, chọn suất chiếu, giữ ghế realtime, chọn combo bắp nước, áp dụng voucher, tích/tiêu điểm thưởng (Silver 5%, Gold 7%, Platinum 10%), thanh toán trực tuyến qua VNPay/MoMo, xem lịch sử vé, hủy vé trực tuyến trước 2h. | Toàn bộ Public Portal (`/`, `/phim`, `/rap`, `/dat-ve/:id`, `/tai-khoan`, `/lich-su-dat-ve`) |

---

## 4. KIẾN TRÚC CONCURRENCY & REDIS REAL-TIME FLOW

Một trong những module phức tạp và quan trọng nhất của hệ thống là **Giải quyết tranh chấp giữ ghế đồng thời (Seat Concurrency & Double Booking)**.

```
Khách Hàng A (Click Ghế A1)                 Khách Hàng B (Click Ghế A1 cùng lúc)
      │                                                     │
      ▼                                                     ▼
POST /api/bookings/hold                              POST /api/bookings/hold
      │                                                     │
      └───────────────────► [REDIS LUA SCRIPT] ◄────────────┘
                                   │
              ┌────────────────────┴────────────────────┐
              ▼                                         ▼
   Redis SETNX Thành Công                    Redis SETNX Thất Bại (Key Exists)
   - Lưu key seat_hold:5:A1 (TTL 5p)         - Return 409 Conflict
   - Invalidate cache seat_status:5          - Báo lỗi: "Ghế đang được người khác giữ"
   - Socket.io broadcast tới room:
     `screening_5` -> `seat_status_changed`
              │
              ▼
   Tất cả Client trong phòng chiếu tự động
   cập nhật ghế A1 sang màu vàng (Held)
```

### 📋 Danh Sách Redis Keys & TTL:
1.  `seat_hold:{screeningId}:{seatId}`:
    *   **TTL**: 300s (5 phút khi Soft Hold ở bước chọn ghế) -> 900s (15 phút khi tạo Booking Hard Hold).
    *   **Cơ chế**: Dùng Lua Script nguyên tử `holdScript` kiểm tra nếu key chưa có hoặc owner trùng thì SET với TTL, nếu đã bị người khác giữ thì trả về 0.
2.  `user_holds:{clientSessionId}`:
    *   **TTL**: 300s.
    *   **Mục đích**: Lưu Redis Set danh sách các ghế đang giữ bởi 1 Session, giới hạn tối đa 8 ghế/người để tránh spam giữ hết phòng.
3.  `booking_lock:{userId}`:
    *   **TTL**: 30s.
    *   **Mục đích**: Khóa chống double-submit khi bấm nút "Xác nhận đặt vé".
4.  `seat_status:{screeningId}`:
    *   **TTL**: 60s.
    *   **Mục đích**: Cache toàn bộ sơ đồ ghế đã merge giữa MySQL (ghế active/used) và Redis (ghế đang held). Cache bị xóa (`del`) ngay lập tức khi có bất kỳ thay đổi nào (chọn ghế, nhả ghế, hủy vé, thanh toán thành công).
5.  `booking_session:{bookingId}`:
    *   **TTL**: 900s (15 phút).
    *   **Mục đích**: Lưu trữ thông tin metadata của booking (danh sách ghế, điểm đã yêu cầu tiêu `points_used`, email khách) trong lúc chờ thanh toán qua cổng trung gian.
6.  `payment_cb:{gateway}:{txnRef}`:
    *   **TTL**: 86400s (24 giờ).
    *   **Mục đích**: Idempotency Key chống việc Cổng thanh toán (VNPay / MoMo) gọi callback/IPN webhook lặp lại nhiều lần.

---

## 5. PHÂN TÍCH CHI TIẾT 8 LUỒNG HOẠT ĐỘNG END-TO-END (BE ↔ FE)

---

### Luồng 1: Xác Thực & Quản Lý Tài Khoản (Auth & OTP Flow)

```
[FE: RegisterPage] ──► POST /api/auth/register
                          │
                          ├─► Tạo User (password_hash bcrypt, is_verified: false)
                          ├─► Tạo OtpToken (hash SHA256, TTL 10 phút)
                          ├─► Gửi Email mã OTP qua Nodemailer
                          └─► Trả về { requires_otp: true }
                                     │
[FE: Modal Nhập OTP] ──► POST /api/auth/otp/verify
                          │
                          ├─► Khớp mã OTP token -> Cập nhật is_verified: true
                          └─► Chuyển hướng sang LoginPage
                                     │
[FE: LoginPage] ──────► POST /api/auth/login
                          │
                          ├─► So khớp mật khẩu bcrypt.compare
                          ├─► Kiểm tra user.is_active && user.is_verified
                          ├─► Tạo Access Token JWT (15 phút)
                          ├─► Tạo Refresh Token ngẫu nhiên (30 ngày), băm SHA256 lưu bảng `refresh_tokens`
                          └─► Trả về { user, access_token, refresh_token }
                                     │
                              [FE: authStore]
                                     ├─► Lưu token vào sessionStorage
                                     └─► Điều hướng theo role qua `getDashboardPath()`:
                                         - dev -> /dashboard/dev
                                         - investor -> /dashboard/investor
                                         - cluster_manager -> /dashboard/cluster
                                         - cinema_manager -> /dashboard/cinema-manager
                                         - cinema_staff -> /dashboard/staff
                                         - customer -> /
```

*   **Cơ chế Token Rotation**: Khi Access Token hết hạn (401), Axios Interceptor trên Frontend tự động gọi `POST /api/auth/refresh` với `refresh_token`. Backend thu hồi token cũ (`revoked_at = now`) và phát hành một cặp token mới hoàn toàn.
*   **Google OAuth 2.0**: Người dùng chọn Đăng nhập Google -> Điều hướng sang `GET /api/auth/google` -> Google Passport Callback -> Tìm hoặc tạo User mới -> Cấp token và chuyển hướng về URL Frontend `/auth/callback?access_token=...&refresh_token=...`.

---

### Luồng 2: Phân Phối Phim & Quản Lý Lịch Chiếu (Distribution & Scheduling Flow)

```
1. Dev / Cluster Manager tạo phim:
   POST /api/cluster/movies (Kèm Upload Poster + Banner lên Cloudinary)
   └── Lưu bảng `movies` (status: 'coming_soon' hoặc 'now_showing')

2. Cluster Manager phân phối phim về Cụm rạp của mình:
   POST /api/cluster/:clusterId/distributions
   ├── Thiết lập `valid_from`, `valid_to`
   ├── Giới hạn `max_screenings_per_day` (ví dụ: tối đa 10 suất/ngày trong cụm)
   └── Thiết lập `revenue_share_pct`

3. Cinema Manager tạo Suất Chiếu (Screening):
   POST /api/cinema-manager/screenings
   ├── Kiểm tra phim đã phân phối đến Cụm và còn hạn (`MovieDistribution.status === 'active'`)
   ├── Kiểm tra số lượng suất chiếu trong ngày chưa vượt quá `max_screenings_per_day`
   ├── Tính toán `end_time` = `start_time` + `duration_min` + 15~30 phút dọn phòng
   ├── Kiểm tra xung đột lịch chiếu trong phòng (`status IN ['scheduled', 'ongoing']`)
   └── Tạo bản ghi `screenings` và khởi tạo bảng giá theo loại ghế `ScreeningSeatPrice`
```

---

### Luồng 3: Đặt Vé Khách Hàng Online (Customer Booking Flow)

Luồng đặt vé trên giao diện `BookingPage.tsx` bao gồm 4 bước liên kết chặt chẽ:

```
[BƯỚC 1: CHỌN GHẾ]
1. FE mount: Gọi GET /api/screenings/:id/seats & Kết nối Socket.io `join_screening`
2. Khách click chọn ghế A1, A2:
   └── Gọi POST /api/bookings/hold { screening_id, seat_ids: [101, 102], client_session_id }
       ├── Redis Lua Script: Lock Soft Hold 5 phút
       ├── Invalidate Redis cache `seat_status:{id}`
       └── Socket.io emit `seat_status_changed` -> Các khách khác thấy ghế đổi màu xám/vàng
3. Bắt đầu đếm ngược 5 phút trên FE (Countdown timer)

[BƯỚC 2: CHỌN BẮP NƯỚC (F&B)]
1. Hiển thị danh mục F&B: Popcorn, Nước ngọt, Combo từ GET /api/fnb
2. Khách chọn số lượng combo, cập nhật tổng tiền tạm tính

[BƯỚC 3: ƯU ĐÃI & THÀNH VIÊN]
1. Chiết khấu Hạng Thành Viên: Tự động giảm 10% F&B nếu là Gold, 20% F&B nếu là Platinum
2. Nhập Voucher Khuyến Mãi (Promotion Code):
   └── Kiểm tra hạn dùng, min_order, min_seats, phim áp dụng, rạp áp dụng
3. Sử Dụng Điểm Tích Lũy (Loyalty Points):
   └── Nếu tick "Dùng điểm", hệ thống lấy `points_used = min(member.points, remaining_amount)`

[BƯỚC 4: TẠO ĐƠN HÀNG & CHỌN CỔNG THANH TOÁN]
1. Khách bấm "Xác nhận đặt vé":
   └── Gọi POST /api/bookings
       ├── Backend lấy Khóa Chống Double Submit: `acquireBookingLock(userId)`
       ├── Gia hạn Redis Seat Hold từ 5 phút lên Hard Hold 15 phút
       ├── MySQL ACID Transaction:
       │   ├── Tạo bản ghi `bookings` (status: 'pending', expires_at: now + 15p)
       │   ├── Bulk create `tickets` (trạng thái: 'active', snapshot giá vé)
       │   ├── Bulk create `booking_fnbs` (nếu có chọn bắp nước)
       │   └── Ghi nhận `booking_promotions` & tăng `used_count` voucher
       ├── Lưu `booking_session:{id}` vào Redis (chứa points_used, userId)
       └── Trả về `booking_id`, `booking_code`, `final_amount`
```

---

### Luồng 4: Thanh Toán & Tích Lũy Điểm Thành Viên (Payment & Loyalty Flow)

```
1. Khởi tạo thanh toán:
   Khách chọn VNPay -> POST /api/payments/vnpay { booking_id }
   Khách chọn MoMo  -> POST /api/payments/momo  { booking_id }
   Backend tạo URL thanh toán kèm chữ ký bảo mật (Checksum Hash) -> Redirect khách sang cổng thanh toán.

2. Xử lý Callback / Webhook sau thanh toán:
   - VNPay Callback: GET /api/payments/vnpay/callback
   - MoMo IPN: POST /api/payments/momo/ipn
   
   Xử lý tại Backend (`confirmBooking`):
   ├── Kiểm tra chữ ký bảo mật (Verify Signature)
   ├── Kiểm tra Idempotency Redis: `payment_cb:{txnRef}` (chống xử lý lặp lại)
   ├── Bắt đầu MySQL Transaction:
   │   ├── Cập nhật Booking: `status = 'confirmed'`, `confirmed_at = now`
   │   ├── Tạo bản ghi `payments` (gateway, transaction_id, status: 'success')
   │   ├── Trừ tồn kho F&B: Giảm `stock_quantity` tại `cinema_fnb_stocks` tương ứng rạp
   │   └── Xử lý Điểm Thưởng Hội Viên:
   │       ├── Trừ điểm đã tiêu (nếu `points_used > 0`) -> Ghi log `point_transactions`
   │       ├── Tính điểm tích lũy mới: 5% (Silver), 7% (Gold), 10% (Platinum)
   │       ├── Cộng điểm vào `members.points` và tăng `total_spent`, `current_year_spent`
   │       └── Nâng hạng tự động: >= 5.000.000đ -> Gold, >= 15.000.000đ -> Platinum
   ├── Commit Transaction
   ├── Giải phóng Redis Hold, xóa `booking_session` và cache sơ đồ ghế
   └── Gửi Email Vé Tự Động (Mailer Service): Gửi HTML chứa Poster, Mã vé, QR Code, Suất chiếu, Phòng, Ghế.
```

---

### Luồng 5: Bán Vé & Phục Vụ Tại Quầy (Walk-in Staff Booking Flow)

Dành riêng cho Nhân viên rạp thao tác trên giao diện `/dashboard/walk-in`:

```
1. Nhân viên tìm kiếm khách hàng:
   GET /api/staff/bookings/users/lookup?search=0987654321 (hoặc email)
   └── Nếu khách là thành viên: Hiển thị tên, hạng, số điểm hiện có để giảm giá/tiêu điểm.
   └── Nếu là khách vãng lai: Nhập tên + SĐT trực tiếp.

2. Chọn Suất Chiếu -> Chọn Ghế -> Chọn Bắp Nước F&B.

3. Chọn Phương Thức Thanh Toán:
   - TIỀN MẶT (Cash):
     POST /api/staff/bookings/walk-in { payment_method: 'cash' }
     └── Hệ thống tạo Booking xác nhận ngay `confirmed`, tạo Ticket, tạo Payment `cash`, trừ kho F&B, tích điểm cho hội viên ngay lập tức.
   - VNPAY QR TẠI QUẦY:
     POST /api/staff/bookings/walk-in { payment_method: 'vnpay' }
     └── Tạo Booking pending -> Tạo URL VNPay QR code -> Khách quét mã thanh toán -> Tự động kích hoạt khi có callback.
```

---

### Luồng 6: Soát Vé & Check-in QR Code (Ticket Check-in Flow)

Thực hiện tại giao diện `/dashboard/checkin`:

```
1. Nhân viên quét Camera QR Code hoặc nhập mã `booking_code`.
2. Gửi request POST /api/staff/check-in { booking_code, ticket_id? }:
   ├── Backend kiểm tra Staff có thuộc đúng Rạp của suất chiếu này không (`StaffAssignment`)
   ├── Kiểm tra thời gian check-in: Chỉ cho phép check-in trước giờ chiếu tối đa 30 phút và trong khi chiếu
   ├── Kiểm tra trạng thái vé: Bỏ qua các vé đã `is_checked_in: true` hoặc `cancelled`
   └── Cập nhật các vé hợp lệ:
       ├── `is_checked_in = true`
       ├── `checked_in_by = staff.id`
       ├── `checked_in_at = now`
       └── `status = 'used'`
3. Trả về kết quả hiển thị Popup thành công: Tên phim, Phòng chiếu, Danh sách ghế, Số lượng vé đã soát.
```

---

### Luồng 7: Hủy Vé & Đền Bù Sự Cố Tự Động (Cancellation & Compensation Flow)

Hệ thống có 2 cơ chế hủy vé:

1.  **Khách Hàng Tự Hủy Vé Trực Tuyến**:
    *   Endpoint: `DELETE /api/bookings/:id/cancel`
    *   Điều kiện: Suất chiếu phải còn cách thời điểm hiện tại **ít nhất 2 tiếng**.
    *   Xử lý: Chuyển Booking sang `refunded`, tạo bản ghi `refunds`, chuyển Tickets sang `cancelled`, giải phóng ghế trên Redis và broadcast Socket.io.
2.  **Quản Lý Rạp Hủy Suất Chiếu & Đền Bù Tự Động (Force Cancel & Compensate)**:
    *   Endpoint: `POST /api/admin/screenings/:id/cancel-compensate` (Cinema Manager / Dev)
    *   Tình huống: Phòng chiếu gặp sự cố kỹ thuật (mất điện, hỏng máy chiếu).
    *   Xử lý trong 1 Transaction nguyên tử:
        *   Tìm tất cả các Booking `confirmed` của suất chiếu đó.
        *   **Hoàn tiền 100% thành Điểm Tích Lũy**: Cộng trực tiếp số điểm tương ứng `final_amount` vào ví của từng khách hàng (`Member.points`).
        *   Ghi nhật ký điểm `PointTransaction` (lý do: `admin_adjust` - Hoàn tiền sự cố hủy suất chiếu).
        *   Tạo thông báo in-app `Notification` gửi vào tài khoản của khách.
        *   Đổi trạng thái Booking sang `refunded` (lý do: Sự cố rạp), Tickets sang `cancelled`, ẩn Suất chiếu `is_hidden = true`.

---

### Luồng 8: Background Cron Jobs & Đồng Bộ Doanh Thu

1.  **Job Quét Booking Hết Hạn (`expireBookings.job.js`)**:
    *   Tần suất: Chạy mỗi **2 phút/lần** (`*/2 * * * *`).
    *   Nhiệm vụ: Quét các Booking có `status = 'pending'` và `expires_at < now`.
    *   Hành động: Xóa các key giữ ghế trong Redis (`seat_hold`), xóa session thanh toán, xóa cache sơ đồ ghế, cập nhật Booking sang `cancelled`, Tickets sang `cancelled`.
2.  **Job Cập Nhật Trạng Thái Phim (`updateMovieStatus.job.js`)**:
    *   Tần suất: Chạy 1 lần khi khởi động và định kỳ **1 tiếng/lần** (`0 * * * *`).
    *   Nhiệm vụ:
        *   Chuyển phim từ `coming_soon` -> `now_showing` nếu `release_date <= today`.
        *   Chuyển phim từ `now_showing` -> `ended` nếu `end_date < today`.
3.  **Hệ Thống Snapshot Doanh Thu Tự Động (`syncRevenueSnapshots`)**:
    *   Tự động gom nhóm toàn bộ các Booking `confirmed` theo ngày (`snapshot_date`), cụm rạp (`cluster_id`), rạp (`cinema_id`), phim (`movie_id`) để tổng hợp số vé, doanh thu vé, doanh thu F&B, giảm giá, doanh thu thuần vào bảng `revenue_daily_snapshots`.
    *   Giúp các truy vấn biểu đồ doanh thu của Dev, Investor, Cluster Manager đạt tốc độ tức thì (O(1)) mà không phải aggregate trên hàng triệu bản ghi booking.

---

## 6. CẤU TRÚC FRONTEND & QUẢN LÝ STATE (REACT + ZUSTAND + QUERY)

```
frontend/src/
├── App.tsx                      # Toàn bộ cấu hình Route, Role Guards & React Query Provider
├── main.tsx                     # Entry point Vite
├── index.css                    # Design System Tokens, Dark Mode, Typography, Components CSS
│
├── layouts/
│   ├── PublicLayout.tsx         # Header, Mega Menu Phim, Rạp, Khuyến Mãi, User Profile, Footer
│   └── DashboardLayout.tsx      # Sidebar điều hướng động theo Role, User Profile Menu, Collapsible
│
├── stores/
│   └── authStore.ts             # Zustand Store: User Info, Tokens, Role Checkers (isDev, isClusterManager...), getDashboardPath()
│
├── services/
│   └── api.ts                   # Axios Instance: BaseURL, Interceptor đính kèm JWT & Tự Động Refresh Token khi gặp lỗi 401
│
├── components/
│   └── ProtectedRoute.tsx       # Component bảo vệ route theo vai trò (allowedRoles), redirect Unauthorized
│
└── pages/
    ├── auth/                    # LoginPage, RegisterPage, ForgotPasswordPage, UnauthorizedPage
    ├── public/                  # HomePage, MovieListPage, MovieDetailPage, BookingPage (4 Steps), BookingHistoryPage, CinemaListPage, ProfilePage, PaymentResultPage, PromotionsPage
    ├── dashboard/               # DevDashboard, InvestorDashboard, ClusterDashboard, CinemaManagerDashboard, StaffDashboard
    ├── admin/                   # UsersManagement, MoviesManagement, ClustersManagement, BannersManagement, RevenuePage
    ├── cluster-manager/         # CinemaManagementPage, MovieDistributionPage, ClusterRevenuePage, FnbManagementPage, PromotionsPage
    ├── cinema-manager/          # StaffManagementPage, FnbStockManagementPage
    └── staff/                   # CheckInPage (Camera QR Scanner), WalkInBooking (Bán vé tại quầy), ScreeningManagement, BookingsPage
```

---

## 7. BẢNG TRA CỨU TOÀN BỘ API ENDPOINTS

### 🔐 1. Authentication & User (`/api/auth`, `/api/user`)
*   `POST /api/auth/register`: Đăng ký tài khoản khách hàng.
*   `POST /api/auth/login`: Đăng nhập cấp Access Token & Refresh Token.
*   `POST /api/auth/refresh`: Cấp mới Access Token bằng Refresh Token (Token Rotation).
*   `POST /api/auth/logout`: Đăng xuất, thu hồi Refresh Token.
*   `POST /api/auth/otp/send`: Gửi mã OTP xác thực Email.
*   `POST /api/auth/otp/verify`: Xác thực mã OTP.
*   `POST /api/auth/forgot-password`: Yêu cầu OTP đặt lại mật khẩu.
*   `POST /api/auth/reset-password`: Đổi mật khẩu mới kèm OTP.
*   `GET /api/auth/me`: Lấy thông tin user hiện tại kèm quyền và cụm/rạp được gán.
*   `GET /api/auth/google` & `GET /api/auth/google/callback`: Đăng nhập bằng tài khoản Google.
*   `GET /api/user/profile` & `PUT /api/user/profile`: Xem & cập nhật thông tin cá nhân.
*   `PUT /api/user/change-password`: Đổi mật khẩu.
*   `GET /api/user/points/history`: Xem lịch sử biến động điểm thưởng tích lũy.

### 🎥 2. Movies & Banners (`/api/movies`, `/api/banners`, `/api/admin/movies`)
*   `GET /api/movies`: Danh sách phim (filter: `now_showing`, `coming_soon`, thể loại, tìm kiếm).
*   `GET /api/movies/:slug`: Chi tiết phim kèm danh sách suất chiếu.
*   `POST /api/admin/movies`: Tạo phim mới kèm upload poster & banner Cloudinary (Dev/Manager).
*   `PUT /api/admin/movies/:id` & `DELETE /api/admin/movies/:id`: Sửa / Xóa phim.
*   `GET /api/banners`: Danh sách banner trang chủ đang hoạt động.

### 🏢 3. Cinemas, Clusters & Rooms (`/api/cinemas`, `/api/admin/cinemas`, `/api/cluster`)
*   `GET /api/cinemas`: Danh sách cụm rạp & rạp theo tỉnh thành.
*   `GET /api/cinemas/:slug`: Chi tiết cụm rạp kèm danh sách phòng chiếu.
*   `GET /api/cinemas/:id/screenings`: Xem lịch chiếu tại rạp theo ngày.
*   `POST /api/admin/cinemas`: Tạo cụm rạp mới (Dev).
*   `POST /api/cluster/cinemas`: Tạo rạp con trong cụm (Cluster Manager).
*   `POST /api/cluster/cinemas/:cinemaId/rooms`: Tạo phòng chiếu & tự động tạo layout ghế (Cluster/Cinema Manager).

### 🕒 4. Screenings & Seats (`/api/screenings`, `/api/admin/screenings`)
*   `GET /api/screenings/:id`: Chi tiết suất chiếu, phòng chiếu, rạp và cụm.
*   `GET /api/screenings/:id/seats`: Sơ đồ ghế thời gian thực (kết hợp Redis Hold + MySQL Booked + Cache 60s).
*   `POST /api/admin/screenings`: Tạo suất chiếu (kiểm tra phân phối và xung đột phòng chiếu).
*   `PUT /api/admin/screenings/:id` & `DELETE /api/admin/screenings/:id`: Chỉnh sửa / Hủy suất chiếu.
*   `POST /api/admin/screenings/:id/cancel-compensate`: Hủy suất chiếu sự cố và hoàn 100% điểm thưởng cho khách.

### 🍿 5. F&B & Promotions (`/api/fnb`, `/api/promotions`, `/api/cluster/promotions`)
*   `GET /api/fnb`: Danh mục bắp nước & combo kèm giá.
*   `POST /api/admin/fnb` & `PUT /api/admin/fnb/:id`: Quản lý thực đơn F&B.
*   `GET /api/promotions`: Danh sách voucher khuyến mãi khả dụng.
*   `POST /api/cluster/promotions`: Tạo mã giảm giá theo cụm rạp.
*   `POST /api/cluster/promotions/:id/distribute`: Phân phối khuyến mãi đến các rạp con.

### 🎟️ 6. Bookings & Real-time Seat Hold (`/api/bookings`, `/api/staff/bookings`)
*   `POST /api/bookings/hold`: Giữ ghế tạm thời (Soft Hold 5 phút qua Redis Lua Script).
*   `POST /api/bookings/release`: Bỏ chọn ghế, giải phóng lock Redis.
*   `POST /api/bookings`: Đặt vé trực tuyến khách hàng (Hard Hold 15 phút, tính giảm giá thành viên, voucher, điểm).
*   `GET /api/bookings/:id`: Chi tiết đơn đặt vé và thời gian còn lại (`remaining_seconds`).
*   `GET /api/bookings/history`: Lịch sử đặt vé của khách hàng hiện tại.
*   `DELETE /api/bookings/:id/cancel`: Hủy vé đã đặt (hoàn tiền nếu trước 2 tiếng).
*   `POST /api/staff/bookings/walk-in`: Bán vé tại quầy (tiền mặt / VNPay QR).
*   `GET /api/staff/bookings/users/lookup`: Tra cứu hội viên tại quầy theo SĐT/Email.
*   `GET /api/staff/bookings/cluster`: Lịch sử booking theo cụm/rạp phục vụ quản lý & đối soát.

### 💳 7. Payments (`/api/payments`)
*   `POST /api/payments/vnpay`: Khởi tạo thanh toán VNPay.
*   `GET /api/payments/vnpay/callback`: Callback điều hướng từ cổng VNPay về frontend.
*   `POST /api/payments/momo`: Khởi tạo thanh toán MoMo.
*   `POST /api/payments/momo/ipn`: Webhook IPN nhận kết quả thanh toán từ MoMo Server.
*   `GET /api/payments/:bookingId`: Kiểm tra trạng thái thanh toán của đơn hàng.

### 🎫 8. Staff Check-in (`/api/staff/checkin`)
*   `POST /api/staff/checkin`: Quét mã QR / Booking Code soát vé vào rạp.
*   `GET /api/staff/checkin/lookup`: Tra cứu thông tin vé trước khi soát.
*   `GET /api/staff/screenings/today`: Danh sách các suất chiếu trong ngày tại rạp của nhân viên.

### 📊 9. Revenue & Distribution (`/api/admin/revenue`, `/api/cluster/:id/distributions`)
*   `GET /api/admin/revenue/system`: Doanh thu toàn hệ thống theo period (Dev, Investor).
*   `GET /api/admin/revenue/clusters/:id`: Doanh thu theo từng cụm rạp.
*   `GET /api/admin/revenue/cinemas/:id`: Doanh thu theo từng rạp con.
*   `GET /api/admin/revenue/movies`: Doanh thu theo từng bộ phim.
*   `POST /api/cluster/:clusterId/distributions`: Phân phối phim về cụm rạp.
*   `PATCH /api/cluster/:clusterId/distributions/:id/suspend`: Đình chỉ phim trong cụm (tự động hủy các suất chiếu chưa diễn ra).
*   `PATCH /api/cluster/:clusterId/distributions/:id/reactivate`: Kích hoạt lại phim bị đình chỉ.

---

## 8. ĐÁNH GIÁ CHUYÊN SÂU VỀ DỰ ÁN

### 🌟 Điểm Mạnh Nổi Bật:
1.  **Kiến Trúc Concurrency Rất Chuẩn Xác**: Việc kết hợp **Redis Lua Script** để khóa nguyên tử, chia 2 giai đoạn **Soft Hold (5p)** và **Hard Hold (15p)**, cùng với **Socket.io Real-time Broadcast** và **Cron Job Tự Phục Hồi (Auto-release)** giải quyết triệt để bài toán tranh chấp ghế và nghẽn mạng khi mở bán phim hot.
2.  **Mô Hình Phân Quyền Thực Tế & Chặt Chẽ (6 Roles)**: Thiết kế chuẩn mô hình doanh nghiệp rạp chiếu phim ngoài đời thực (Dev -> Investor -> Quản lý Cụm -> Quản lý Rạp -> Nhân viên quầy -> Khách hàng). Mỗi role có không gian làm việc và dashboard riêng biệt.
3.  **Hệ Thống Thành Viên & Loyalty Toàn Diện**: Tự động tích lũy điểm theo % chi tiêu (5% - 10%), nâng hạng tự động (Silver -> Gold -> Platinum), chiết khấu F&B theo hạng, và hỗ trợ tiêu điểm thưởng trực tiếp để trừ tiền vé.
4.  **Cơ Chế Đền Bù Sự Cố (Force Cancel & Compensate)**: Tính năng hiếm có ở các đồ án thông thường – khi rạp gặp sự cố hủy suất chiếu, hệ thống tự động hoàn 100% tiền vé thành Điểm Tích Lũy vào ví khách hàng và gửi thông báo in-app.
5.  **Tích Hợp Thanh Toán Thực Tế**: Hỗ trợ đầy đủ VNPay (Checksum SHA512) và MoMo (HMAC SHA256 IPN) có cơ chế chống trùng lặp Callback (Idempotency Key).

### 💡 Khuyến Nghị Mở Rộng / Scale-up:
*   Bổ sung thêm Webhook SMS Brandname khi khách đặt vé thành công.
*   Đưa thêm Redis Cluster hoặc Redis Sentinel nếu lượng người truy cập tăng đột biến lên hàng trăm nghìn CCU.
