# Thiết kế Database — Hệ thống Đặt vé Xem phim
## Tài liệu kỹ thuật đầy đủ — Đã cập nhật các fix theo review

> **Dành cho người đọc không quen kỹ thuật:** Mỗi bảng (table) trong database giống như một tờ bảng tính Excel — có các cột (thuộc tính) và các dòng (dữ liệu). Tài liệu này giải thích từng cột làm gì, tại sao cần nó, và các quyết định thiết kế quan trọng.

---

## Mục lục

1. [Nhóm Users & Xác thực](#1-nhóm-users--xác-thực)
2. [Nhóm Cinema — Cụm rạp, Phòng, Ghế](#2-nhóm-cinema--cụm-rạp-phòng-ghế)
3. [Nhóm Phim & Nội dung](#3-nhóm-phim--nội-dung)
4. [Nhóm Suất chiếu & Giá ghế](#4-nhóm-suất-chiếu--giá-ghế)
5. [Nhóm Booking, Ticket, Thanh toán](#5-nhóm-booking-ticket-thanh-toán)
6. [Nhóm F&B — Đồ ăn & Nước uống](#6-nhóm-fb--đồ-ăn--nước-uống)
7. [Nhóm Khuyến mãi & Tích điểm](#7-nhóm-khuyến-mãi--tích-điểm)
8. [Nhóm Quản trị & Hỗ trợ](#8-nhóm-quản-trị--hỗ-trợ)
9. [Redis Keys — Lưu trữ tạm thời](#9-redis-keys--lưu-trữ-tạm-thời)
10. [Sơ đồ quan hệ tóm tắt](#10-sơ-đồ-quan-hệ-tóm-tắt)

--- 

## 1. Nhóm Users & Xác thực

### Bảng `users` — Người dùng

> **Mục đích:** Lưu thông tin tài khoản của tất cả mọi người dùng hệ thống: khách hàng, nhân viên, quản trị viên. Đây là bảng trung tâm nhất, hầu hết bảng khác đều tham chiếu về đây.

```sql
CREATE TABLE users (
  -- ① Khóa chính — định danh duy nhất cho mỗi người dùng
  id              INT AUTO_INCREMENT PRIMARY KEY,
  -- Giải thích: AUTO_INCREMENT nghĩa là DB tự đánh số 1, 2, 3... không cần
  -- ta tự nhập. INT vì số người dùng không bao giờ vượt ~2 tỷ.

  -- ② Thông tin liên lạc — cả hai đều UNIQUE (không ai trùng)
  email           VARCHAR(255) UNIQUE,
  -- Giải thích: VARCHAR(255) = chuỗi ký tự tối đa 255 ký tự.
  -- UNIQUE = không cho phép 2 người có cùng email.
  -- Cho phép NULL vì người dùng có thể đăng ký bằng số điện thoại, không cần email.

  phone           VARCHAR(15) UNIQUE,
  -- Giải thích: VARCHAR(15) đủ cho số VN (+84912345678 = 12 ký tự).
  -- Tương tự email, có thể NULL nếu đăng ký bằng email.
  -- ⚠️ Ràng buộc nghiệp vụ: phải có ít nhất 1 trong 2 (email HOẶC phone).
  --    Kiểm tra ở tầng ứng dụng (backend), không phải ở DB.

  full_name       VARCHAR(100) NOT NULL,
  -- Giải thích: NOT NULL = bắt buộc phải có tên. Tối đa 100 ký tự là quá đủ.

  -- ③ Xác thực mật khẩu
  password_hash   VARCHAR(255),
  -- Giải thích: KHÔNG lưu mật khẩu thật! Lưu chuỗi đã mã hóa (bcrypt hash).
  -- Ví dụ mật khẩu "abc123" → "$2b$10$N9qo8uLOickgx2ZMRZoM..." (60 ký tự).
  -- Cho phép NULL vì người đăng nhập bằng Google/Facebook không có mật khẩu.

  -- ④ Phân quyền — vai trò của người dùng
  role            ENUM('customer','member','staff','cluster_manager','admin') DEFAULT 'customer',
  -- Giải thích: ENUM giới hạn chỉ được nhập 5 giá trị này, không nhập tùy tiện.
  -- customer         = khách vãng lai đã đăng ký (chưa có thẻ thành viên)
  -- member           = thành viên tích điểm (silver / gold / platinum)
  -- staff            = nhân viên rạp (chỉ làm việc tại cụm rạp được phân công)
  -- cluster_manager  = quản lý 1 hoặc nhiều cụm rạp cụ thể
  -- admin            = quản trị viên toàn hệ thống
  -- DEFAULT 'customer' = khi tạo tài khoản mới, mặc định là khách hàng

  -- ⑤ Đăng nhập bằng mạng xã hội (OAuth)
  oauth_provider  ENUM('google','facebook') NULL,
  -- Giải thích: Nếu người dùng bấm "Đăng nhập với Google", lưu 'google' vào đây.
  -- NULL = người dùng này đăng nhập bằng email/password thông thường.

  oauth_id        VARCHAR(255) NULL,
  -- Giải thích: ID duy nhất do Google/Facebook cấp cho người dùng đó.
  -- Ví dụ Google trả về: "1234567890" — ta lưu chuỗi này để lần sau
  -- Google gửi về cùng ID → biết đây là cùng 1 người.

  -- ⑥ Trạng thái tài khoản
  is_active       BOOLEAN DEFAULT TRUE,
  -- Giải thích: TRUE = tài khoản hoạt động bình thường.
  -- Admin có thể set FALSE để khóa tài khoản vi phạm mà không cần xóa.
  -- Xóa hẳn sẽ mất dữ liệu lịch sử booking.

  is_verified     BOOLEAN DEFAULT FALSE,
  -- Giải thích: TRUE = email/phone đã xác minh bằng OTP.
  -- Người dùng chưa xác minh không được đặt vé.

  -- ⑦ Thông tin cá nhân bổ sung
  avatar_url      VARCHAR(512),
  -- Giải thích: Link ảnh đại diện (lưu trên Cloudinary/S3).
  -- VARCHAR(512) vì URL ảnh cloud thường dài hơn 255 ký tự.

  date_of_birth   DATE NULL,
  gender          ENUM('male','female','other') NULL,
  -- Giải thích: Thu thập để phân tích khách hàng, không bắt buộc (NULL).

  -- ⑧ Timestamps — theo dõi thời gian
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  -- Giải thích: Tự động ghi thời điểm tạo tài khoản. Không cần lập trình viên nhập.

  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Giải thích: Tự động cập nhật mỗi khi sửa bất kỳ thông tin nào.
  -- Dùng để phát hiện tài khoản vừa bị sửa đổi bất thường.

  -- ⑨ Ràng buộc duy nhất cho OAuth
  UNIQUE KEY uq_oauth (oauth_provider, oauth_id)
  -- Giải thích: Cặp (provider + id) phải duy nhất.
  -- Tránh 1 tài khoản Google bị gán cho 2 user khác nhau.
);
```

---

### Bảng `refresh_tokens` — Phiên đăng nhập

> **Mục đích:** Quản lý trạng thái đăng nhập trên nhiều thiết bị. Khi user đăng nhập, hệ thống cấp 2 token: `accessToken` (tồn tại 15 phút, dùng để gọi API) và `refreshToken` (tồn tại 30 ngày, dùng để lấy accessToken mới mà không cần đăng nhập lại). Bảng này lưu refreshToken.

```sql
CREATE TABLE refresh_tokens (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  user_id         INT NOT NULL,
  -- Giải thích: Token này thuộc về user nào. FK đến users.id.

  token_hash      VARCHAR(255) NOT NULL,
  -- Giải thích: KHÔNG lưu refresh token thật (vì nếu DB bị hack, kẻ tấn công
  -- không dùng được token). Lưu SHA-256 hash của token.
  -- Khi user gửi token lên, ta hash lại rồi so sánh với cột này.

  device_info     VARCHAR(500),
  -- Giải thích: Thông tin thiết bị (User-Agent string từ trình duyệt).
  -- Ví dụ: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0...)"
  -- Hiển thị ở trang "Quản lý thiết bị đang đăng nhập" cho user tự logout.

  ip_address      VARCHAR(45),
  -- Giải thích: VARCHAR(45) đủ cho cả IPv4 (15 ký tự) và IPv6 (39 ký tự).
  -- Dùng để phát hiện đăng nhập bất thường từ quốc gia lạ.

  expires_at      TIMESTAMP NOT NULL,
  -- Giải thích: Thời điểm token hết hạn (30 ngày từ lúc cấp).
  -- Khi user gửi token đã quá expires_at → buộc đăng nhập lại.

  revoked_at      TIMESTAMP NULL,
  -- Giải thích: Thời điểm token bị thu hồi chủ động (logout).
  -- NULL = token vẫn còn hiệu lực.
  -- Không xóa record để giữ audit trail — biết thiết bị nào đã logout khi nào.

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_token (token_hash),
  -- Giải thích: Index tăng tốc query "tìm token theo hash".
  -- Không có index, mỗi request gọi API phải scan toàn bộ bảng.

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  -- Giải thích: ON DELETE CASCADE = xóa user → tự động xóa hết token của họ.
);
```

---

### Bảng `otp_tokens` — Mã xác thực OTP

> **Mục đích:** Lưu các mã xác thực 1 lần (One-Time Password) dùng cho đăng ký, đăng nhập, đặt lại mật khẩu. Mã này được gửi qua email hoặc SMS.

```sql
CREATE TABLE otp_tokens (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  identifier      VARCHAR(255) NOT NULL,
  -- Giải thích: Email hoặc số điện thoại cần xác minh.
  -- ✅ FIX: Thiết kế cũ dùng user_id (FK đến users), nhưng khi đăng ký mới,
  --    user chưa tồn tại trong DB nên không có user_id. Dùng identifier
  --    (email/phone) cho phép tạo OTP trước khi tạo tài khoản.

  token           VARCHAR(10) NOT NULL,
  -- Giải thích: Mã OTP thực tế, ví dụ "482951". VARCHAR(10) đủ dùng.
  -- Lưu dạng plain text ở đây được vì: TTL rất ngắn (5 phút) và mỗi
  -- OTP chỉ dùng được 1 lần. Rủi ro thấp hơn so với password.

  purpose         ENUM('register','login','reset_password','phone_verify','email_verify'),
  -- Giải thích: OTP dùng để làm gì? Ngăn dùng OTP đăng ký để reset mật khẩu.

  channel         ENUM('email','sms'),
  -- Giải thích: Gửi qua kênh nào để biết cần gọi service nào (SendGrid vs Twilio).

  attempts        INT DEFAULT 0,
  -- Giải thích: Đếm số lần nhập sai. Khi attempts >= 5 → khóa OTP.
  -- Ngăn kẻ tấn công brute-force mã 6 chữ số (chỉ có 1 triệu khả năng).

  is_used         BOOLEAN DEFAULT FALSE,
  -- Giải thích: TRUE = mã đã được dùng thành công → không dùng được nữa.
  -- Đảm bảo "One-Time" — mỗi mã chỉ dùng 1 lần.

  expires_at      TIMESTAMP NOT NULL,
  -- Giải thích: Thời điểm mã hết hạn (thường 5 phút sau khi gửi).
  -- Sau thời điểm này, dù nhập đúng cũng bị từ chối.

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_identifier_purpose (identifier, purpose)
  -- Giải thích: Tăng tốc query "tìm OTP mới nhất của email X cho mục đích Y".
);
```

---

### Bảng `members` — Thành viên tích điểm

> **Mục đích:** Lưu hồ sơ tích điểm cho các khách hàng **đã hoàn thành ít nhất 1 giao dịch mua vé thành công**. Thiết kế tách ra bảng riêng (thay vì thêm cột vào `users`) vì thông tin tích điểm có thể mở rộng nhiều cột mà không làm bảng `users` phình to.
>
> **⚠️ Nghiệp vụ quan trọng:** Giống CGV thực tế, **đăng ký tài khoản ≠ tự động là thành viên**. Bản ghi `members` chỉ được tạo sau khi booking đầu tiên được xác nhận thành công (payment confirmed). Đây là thời điểm hệ thống tự động:
> 1. `INSERT INTO members` với hạng silver mặc định
> 2. `UPDATE users SET role = 'member'` từ 'customer'
>
> **Lý do thiết kế này:**
> - Tránh bảng `members` phình to vô ích với hàng triệu tài khoản không bao giờ mua vé
> - Điều kiện `is_member_only` trong khuyến mãi mới có nghĩa thực sự
> - Phản ánh đúng nghiệp vụ các rạp thực tế (CGV, Lotte, Galaxy)

```sql
CREATE TABLE members (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  user_id         INT NOT NULL UNIQUE,
  -- Giải thích: UNIQUE đảm bảo 1 user chỉ có 1 hồ sơ member.
  -- Quan hệ 1-1 với users.
  -- ✅ NGHIỆP VỤ CHUẨN: Bản ghi members chỉ được tạo sau khi booking
  --    đầu tiên của user được xác nhận thanh toán thành công.
  --    - Đăng ký tài khoản → role vẫn là 'customer'
  --    - Thanh toán vé lần đầu thành công → INSERT INTO members
  --      + UPDATE users SET role='member'
  --    Không tạo tự động khi đăng nhập (tránh phình bảng vô ích).

  points          INT DEFAULT 0,
  -- Giải thích: Số điểm tích lũy hiện tại. Tăng sau mỗi booking thành công.
  -- Công thức ví dụ: 1 điểm = 1.000 VNĐ chi tiêu.

  tier            ENUM('silver','gold','platinum') DEFAULT 'silver',
  -- Giải thích: Hạng thành viên, ảnh hưởng đến ưu đãi nhận được.
  -- ✅ Hạng được xét dựa trên current_year_spent (chi tiêu TRONG NĂM),
  --    không phải tổng chi tiêu tích lũy mọi thời gian.
  -- silver   = mặc định (mới gia nhập hoặc chi tiêu < 5 triệu/năm)
  -- gold     = chi tiêu >= 5 triệu VNĐ trong năm hiện tại
  -- platinum = chi tiêu >= 15 triệu VNĐ trong năm hiện tại

  total_spent     DECIMAL(15,2) DEFAULT 0,
  -- Giải thích: Tổng số tiền đã chi tiêu từ khi trở thành member đến nay (tích lũy vĩnh viễn).
  -- DECIMAL(15,2) = tối đa 15 chữ số, 2 chữ số sau dấu phẩy.
  -- Dùng DECIMAL thay INT/FLOAT để tránh lỗi làm tròn số tiền.
  -- ⚠️ Cột này CHỈ dùng cho thống kê lịch sử, KHÔNG dùng để xét hạng.

  current_year_spent DECIMAL(15,2) DEFAULT 0,
  -- ✅ FIX MỚI: Chi tiêu trong năm dương lịch hiện tại (01/01 → 31/12).
  -- Đây là cột quyết định hạng: gold nếu >= 5tr, platinum nếu >= 15tr.
  -- Cron job 0h00 ngày 01/01 hàng năm sẽ RESET cột này về 0 cho toàn bộ members.
  -- Phản ánh đúng nghiệp vụ CGV: hạng tính theo năm hiện tại, không cộng dồn mọi năm.
  -- Ví dụ: User chi 20tr năm 2024 (Platinum) → 01/01/2025 reset về 0 → Silver.
  --        Phải mua lại >= 5tr trong 2025 mới lên Gold trở lại.

  tier_updated_at DATE NULL,
  -- Ngày lần cuối hạng được cập nhật (tăng hoặc giảm).
  -- Dùng để audit: biết user lên hạng khi nào.

  tier_expires_at DATE NULL,
  -- Giải thích: Hạng membership hết hạn ngày nào.
  -- Thường là 31/12 của năm hiện tại.
  -- NULL = silver mặc định (không có hạn).
  -- Nếu không duy trì chi tiêu → cron job 01/01 hạ hạng về silver.

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

**Logic cron job reset hạng đầu năm:**
```javascript
// jobs/tierReset.js — chạy lúc 00:00 ngày 01/01 hàng năm
async function resetAnnualTier() {
  await db.transaction(async (trx) => {
    // 1. Hạ hạng tất cả member không đạt ngưỡng năm vừa rồi
    await trx('members')
      .where('tier', 'platinum')
      .where('current_year_spent', '<', 15000000)
      .update({ tier: 'gold', tier_updated_at: db.fn.now() });

    await trx('members')
      .where('tier', 'gold')
      .where('current_year_spent', '<', 5000000)
      .update({ tier: 'silver', tier_updated_at: db.fn.now() });

    // 2. Reset chi tiêu năm về 0
    await trx('members').update({
      current_year_spent: 0,
      tier_expires_at: `${new Date().getFullYear()}-12-31`
    });

    // 3. Đồng bộ role trong bảng users (silver → role về customer nếu muốn)
    // (tuỳ chọn, tùy chính sách từng hệ thống)
  });
}
```

---

### Bảng `staff_assignments` — Phân công nhân viên

> **Mục đích:** Quy định nhân viên nào làm việc tại cụm rạp nào. Đây là bảng then chốt cho bài toán phân quyền — nhân viên rạp A không được scan vé của rạp B.

```sql
CREATE TABLE staff_assignments (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  user_id         INT NOT NULL,
  -- Giải thích: Nhân viên được phân công (user có role='staff').

  cluster_id      INT NOT NULL,
  -- Giải thích: Cụm rạp được phân công làm việc.

  assigned_by     INT NOT NULL,
  -- Giải thích: Admin nào đã thực hiện phân công. Dùng cho audit — biết
  -- ai chịu trách nhiệm nếu có sự cố.

  is_active       BOOLEAN DEFAULT TRUE,
  -- Giải thích: FALSE = nhân viên nghỉ việc hoặc chuyển rạp.
  -- Không xóa record để giữ lịch sử làm việc.

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_staff_cluster (user_id, cluster_id),
  -- Giải thích: 1 nhân viên chỉ được phân công 1 lần vào mỗi rạp.
  -- Tránh duplicate assignment.

  FOREIGN KEY (user_id)    REFERENCES users(id),
  FOREIGN KEY (cluster_id) REFERENCES cinema_clusters(id),
  FOREIGN KEY (assigned_by) REFERENCES users(id)
);
```

---

## 2. Nhóm Cinema — Cụm rạp, Phòng, Ghế

### Bảng `cinema_clusters` — Cụm rạp (Chi nhánh)

> **Mục đích:** Lưu thông tin các chi nhánh rạp. Hệ thống thiết kế dạng chuỗi (chain) — 1 công ty quản lý nhiều rạp ở nhiều địa điểm.

```sql
CREATE TABLE cinema_clusters (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  name            VARCHAR(200) NOT NULL,
  -- Ví dụ: "CGV Vincom Center Quận 1", "Galaxy Nguyễn Du"

  slug            VARCHAR(200) UNIQUE,
  -- Giải thích: Phiên bản URL-friendly của tên. Ví dụ: "cgv-vincom-quan-1".
  -- Dùng cho URL đẹp: /rap/cgv-vincom-quan-1 thay vì /rap/1.
  -- SEO tốt hơn vì Google đọc được từ khóa trong URL.

  address         TEXT NOT NULL,
  district        VARCHAR(100),
  city            VARCHAR(100) DEFAULT 'Hồ Chí Minh',
  hotline         VARCHAR(20),
  -- Giải thích: Thông tin liên hệ cơ bản. TEXT cho address vì địa chỉ
  -- có thể dài hơn 255 ký tự (tên đường + quận + thành phố...).

  image_url       VARCHAR(512),
  -- Ảnh đại diện chính của rạp

  images          JSON,
  -- Giải thích: Mảng các ảnh bổ sung. Lưu JSON thay vì tạo bảng riêng
  -- vì ảnh chỉ dùng để hiển thị, không cần query lọc.
  -- Ví dụ: ["https://cdn.../hall1.jpg", "https://cdn.../exterior.jpg"]

  lat             DECIMAL(10,7),
  lng             DECIMAL(10,7),
  -- Giải thích: Tọa độ GPS để hiển thị bản đồ và tính khoảng cách.
  -- DECIMAL(10,7) cho phép độ chính xác đến 1.1 cm — quá đủ.

  amenities       JSON,
  -- Giải thích: Tiện ích của rạp. Lưu JSON array.
  -- Ví dụ: ["parking", "food_court", "atm", "wheelchair_access"]
  -- Dùng JSON vì danh sách tiện ích thay đổi linh hoạt theo từng rạp.

  is_active       BOOLEAN DEFAULT TRUE,
  -- FALSE = tạm đóng cửa hoặc ngừng hoạt động

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

---

### Bảng `rooms` — Phòng chiếu

> **Mục đích:** Mỗi cụm rạp có nhiều phòng chiếu với công nghệ khác nhau. Bảng này quản lý danh sách phòng.

```sql
CREATE TABLE rooms (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  cluster_id      INT NOT NULL,
  -- Giải thích: Phòng này thuộc cụm rạp nào.

  name            VARCHAR(50) NOT NULL,
  -- Ví dụ: "Phòng 1", "Phòng IMAX", "Phòng 4DX"

  type            ENUM('2D','3D','IMAX','4DX','ScreenX') DEFAULT '2D',
  -- Giải thích: Công nghệ chiếu phim. Ảnh hưởng đến giá vé.
  -- 2D     = màn hình thông thường
  -- 3D     = kính 3D
  -- IMAX   = màn hình cong lớn, âm thanh siêu sống động
  -- 4DX    = ghế rung lắc, phun nước, mùi hương
  -- ScreenX = 3 màn hình bao quanh 270 độ

  total_rows      INT NOT NULL,
  total_cols      INT NOT NULL,
  -- Giải thích: Số hàng và số cột ghế. Dùng để validate sơ đồ ghế.
  -- Ví dụ: total_rows=10, total_cols=15 → tối đa 150 ghế.

  description     VARCHAR(500),
  is_active       BOOLEAN DEFAULT TRUE,

  FOREIGN KEY (cluster_id) REFERENCES cinema_clusters(id)
);
```

---

### Bảng `seats` — Ghế ngồi

> **Mục đích:** Lưu từng chiếc ghế trong phòng. Đây là bảng "tĩnh" — ghế không thay đổi thường xuyên. Trạng thái động (available/booked) được tính toán ở runtime từ bảng `tickets` và Redis.

```sql
CREATE TABLE seats (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  room_id         INT NOT NULL,

  row_label       CHAR(2) NOT NULL,
  -- Giải thích: Ký hiệu hàng. Ví dụ: 'A', 'B', ..., 'K', 'AA', 'AB'...
  -- CHAR(2) vì hàng có thể là 2 ký tự (AA, AB) cho rạp lớn.

  col_number      INT NOT NULL,
  -- Giải thích: Số thứ tự cột. Ví dụ: 1, 2, 3, ..., 15.
  -- Kết hợp row_label + col_number → tên ghế đầy đủ: "G7", "A12"

  seat_type       ENUM('standard','vip','sweetbox','disabled') DEFAULT 'standard',
  -- standard  = ghế thường
  -- vip       = ghế rộng hơn, thường ở hàng giữa tốt nhất
  -- sweetbox  = ghế đôi dành cho cặp đôi (2 ghế liền nhau có thể kéo thành giường)
  -- disabled  = ghế dành cho người khuyết tật (cạnh lối đi, không có ghế bên trái)

  price_modifier  DECIMAL(5,2) DEFAULT 1.00,
  -- Giải thích: Hệ số nhân giá so với giá gốc của suất chiếu.
  -- standard = 1.00 (giá gốc)
  -- vip      = 1.30 (đắt hơn 30%)
  -- sweetbox = 1.80 (đắt hơn 80%, tính cho 1 ghế trong cặp)
  -- ✅ Lý do dùng modifier thay vì giá cứng: khi admin đổi giá suất chiếu,
  --    tất cả ghế tự động cập nhật theo tỉ lệ, không cần sửa từng ghế.

  is_active       BOOLEAN DEFAULT TRUE,
  -- FALSE = ghế bị hỏng, đang bảo trì — ẩn khỏi sơ đồ đặt vé

  UNIQUE KEY uq_seat (room_id, row_label, col_number),
  -- Giải thích: Không thể có 2 ghế cùng vị trí trong cùng 1 phòng.

  FOREIGN KEY (room_id) REFERENCES rooms(id)
);
```

---

## 3. Nhóm Phim & Nội dung

### Bảng `movies` — Phim

> **Mục đích:** Lưu toàn bộ thông tin về phim — cả phim đang chiếu lẫn sắp chiếu.

```sql
CREATE TABLE movies (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  title           VARCHAR(255) NOT NULL,
  -- Tên phim tiếng Việt. Ví dụ: "Avengers: Hội Tụ Siêu Anh Hùng"

  title_en        VARCHAR(255),
  -- Tên phim tiếng Anh gốc. Ví dụ: "Avengers: Doomsday"

  slug            VARCHAR(255) UNIQUE,
  -- URL-friendly. Ví dụ: "avengers-hoi-tu-sieu-anh-hung"

  genre           VARCHAR(100),
  -- Thể loại chính. Ví dụ: "Hành động", "Kinh dị", "Hài"

  sub_genre       VARCHAR(100),
  -- Thể loại phụ. Ví dụ: "Phiêu lưu", "Siêu anh hùng"

  duration_min    INT NOT NULL,
  -- Thời lượng phim tính bằng phút. Dùng để tính thời gian kết thúc suất chiếu.
  -- end_time = start_time + duration_min + 15 phút (dọn rạp)

  description     TEXT,
  -- Nội dung tóm tắt phim. TEXT không giới hạn độ dài.

  director        VARCHAR(200),
  actors          TEXT,
  -- Diễn viên, lưu dạng chuỗi ngăn cách bằng dấu phẩy.
  -- Ví dụ: "Robert Downey Jr., Chris Evans, Scarlett Johansson"
  -- Giải thích: Không tạo bảng actors riêng vì không cần query lọc phức tạp.

  country         VARCHAR(100),
  -- Quốc gia sản xuất. Ví dụ: "Mỹ", "Hàn Quốc"

  language        VARCHAR(50) DEFAULT 'Tiếng Việt',
  -- Ngôn ngữ lồng tiếng. Ví dụ: "Tiếng Việt", "Tiếng Anh"

  subtitle        VARCHAR(50),
  -- Phụ đề. Ví dụ: "Việt", "Anh", NULL (không có phụ đề)

  age_limit       INT DEFAULT 0,
  -- Giới hạn độ tuổi theo tiêu chuẩn Việt Nam:
  -- 0  = P (Phổ cập — mọi lứa tuổi)
  -- 13 = C13 (từ 13 tuổi trở lên)
  -- 16 = C16 (từ 16 tuổi trở lên)
  -- 18 = C18 (từ 18 tuổi trở lên)

  trailer_url     VARCHAR(512),
  -- Link YouTube trailer. Ví dụ: "https://youtube.com/watch?v=..."

  poster_url      VARCHAR(512),
  -- Link ảnh poster chính (hiển thị ở trang danh sách phim)

  banner_url      VARCHAR(512),
  -- Link ảnh banner ngang (hiển thị ở trang chi tiết phim, trang chủ)

  imdb_rating     DECIMAL(3,1),
  -- Điểm IMDb gốc. Ví dụ: 8.5. Lấy từ IMDb API hoặc nhập thủ công.
  -- DECIMAL(3,1) = tối đa 3 chữ số, 1 chữ số sau dấu phẩy (0.0 đến 99.9)

  avg_rating      DECIMAL(3,1) DEFAULT 0,
  -- Điểm đánh giá trung bình từ người dùng trong hệ thống.
  -- Được tính lại mỗi khi có review mới được duyệt.

  review_count    INT DEFAULT 0,
  -- Số lượng đánh giá đã duyệt. Hiển thị "8.2 ⭐ (142 đánh giá)"

  status          ENUM('draft','coming_soon','now_showing','ended') DEFAULT 'draft',
  -- draft       = admin đang nhập liệu, chưa public
  -- coming_soon = sắp chiếu, hiển thị trang web nhưng chưa bán vé
  -- now_showing = đang chiếu, mở bán vé
  -- ended       = đã kết thúc, lưu lịch sử

  release_date    DATE,
  end_date        DATE,
  -- Ngày khởi chiếu và ngày kết thúc chiếu.

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_status_release (status, release_date)
  -- Giải thích: Tăng tốc query thường dùng nhất:
  -- "Lấy tất cả phim đang chiếu, sắp xếp theo ngày ra mắt"
);
```

---

### Bảng `reviews` — Đánh giá phim

> **Mục đích:** Cho phép khách hàng đánh giá phim sau khi xem. Có cơ chế kiểm soát chất lượng: chỉ người có vé mới được đánh giá, và admin duyệt trước khi hiển thị.

```sql
CREATE TABLE reviews (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  user_id         INT NOT NULL,
  movie_id        INT NOT NULL,

  booking_id      INT NOT NULL,
  -- Giải thích: FK đến bookings — chỉ người đã mua vé và xem phim
  -- mới được đánh giá. Chống spam review từ người chưa xem.

  rating          TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  -- TINYINT = số nguyên nhỏ (1 byte, từ -128 đến 127).
  -- CHECK = ràng buộc tầng DB, không cho nhập giá trị ngoài 1-5.

  comment         TEXT,
  -- Nội dung nhận xét. Cho phép NULL (chỉ chấm điểm, không cần viết).

  is_spoiler      BOOLEAN DEFAULT FALSE,
  -- TRUE = review này tiết lộ nội dung phim → hiển thị cảnh báo trước khi đọc

  is_approved     BOOLEAN DEFAULT FALSE,
  -- FALSE = đang chờ admin duyệt.
  -- TRUE  = đã duyệt, hiển thị trên trang phim.
  -- Mục đích: lọc nội dung không phù hợp, ngôn từ thô tục.

  helpful_count   INT DEFAULT 0,
  -- Số người bấm "Đánh giá này hữu ích". Dùng để sort review tốt lên đầu.

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_review (user_id, movie_id),
  -- Mỗi user chỉ được đánh giá 1 phim 1 lần.

  FOREIGN KEY (user_id)    REFERENCES users(id),
  FOREIGN KEY (movie_id)   REFERENCES movies(id),
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
```

---

### Bảng `banners` — Banner trang chủ

> **Mục đích:** Quản lý hình ảnh quảng cáo/banner trên trang chủ website. Admin có thể lên lịch bật/tắt tự động.

```sql
CREATE TABLE banners (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  title           VARCHAR(200),
  -- Tiêu đề banner (hiển thị nội bộ cho admin nhận biết, không nhất thiết hiện trên web)

  image_url       VARCHAR(512) NOT NULL,
  mobile_image_url VARCHAR(512),
  -- Giải thích: Lưu 2 ảnh riêng — desktop và mobile — vì tỷ lệ khung hình khác nhau.
  -- Desktop: ảnh ngang 1920x600. Mobile: ảnh vuông hoặc dọc 800x600.

  link_url        VARCHAR(512),
  -- URL khi người dùng click vào banner. Ví dụ: "/phim/avengers" hoặc "/khuyen-mai/he2024"

  link_target     ENUM('movie','promotion','external') DEFAULT 'external',
  -- movie     = link đến trang phim cụ thể
  -- promotion = link đến trang khuyến mãi
  -- external  = link ra ngoài hệ thống

  link_ref_id     INT NULL,
  -- Giải thích: ID của đối tượng được link đến.
  -- Nếu link_target='movie', link_ref_id=5 → link đến movies.id=5
  -- Nếu link_target='external', link_ref_id=NULL

  position        INT DEFAULT 0,
  -- Thứ tự hiển thị. 0 = đầu tiên, 1 = thứ hai... Admin kéo thả để sắp xếp.

  is_active       BOOLEAN DEFAULT TRUE,

  start_at        TIMESTAMP NULL,
  end_at          TIMESTAMP NULL,
  -- Giải thích: Lên lịch hiển thị tự động.
  -- Ví dụ: banner sale Tết chỉ hiện từ 20/1 đến 5/2.
  -- NULL = không giới hạn thời gian.

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 4. Nhóm Suất chiếu & Giá ghế

### Bảng `screenings` — Suất chiếu

> **Mục đích:** Mỗi record là 1 suất chiếu cụ thể — phim X, chiếu tại phòng Y, lúc Z giờ ngày D. Đây là bảng trung tâm của toàn bộ quy trình đặt vé.

```sql
CREATE TABLE screenings (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  movie_id        INT NOT NULL,
  room_id         INT NOT NULL,

  start_time      DATETIME NOT NULL,
  -- Giờ bắt đầu chiếu. Ví dụ: "2024-05-28 19:30:00"

  end_time        DATETIME NOT NULL,
  -- Giờ kết thúc = start_time + movie.duration_min + 15 phút.
  -- 15 phút là thời gian dọn rạp và khán giả ra vào.
  -- Lưu vào DB thay vì tính runtime để query nhanh hơn
  -- (không cần JOIN movies mỗi lần cần end_time).

  base_price      DECIMAL(10,2) NOT NULL,
  -- Giá vé cơ bản (cho ghế standard). Ví dụ: 85000.00 (VNĐ)
  -- Giá thực tế = base_price × seat.price_modifier
  -- Ví dụ: ghế VIP = 85000 × 1.30 = 110500 VNĐ

  -- ── Tính năng Last-Minute Deal ──────────────────────────────────────
  is_last_minute_deal BOOLEAN DEFAULT FALSE,
  -- TRUE = suất chiếu này đang áp dụng giảm giá giờ chót

  deal_price      DECIMAL(10,2) NULL,
  -- Giá sau khi giảm. NULL khi chưa kích hoạt deal.

  deal_threshold_pct INT DEFAULT 50,
  -- Ngưỡng % ghế trống để kích hoạt deal.
  -- Mặc định: khi còn trống > 50% ghế thì kích hoạt giảm giá.

  deal_window_min INT DEFAULT 60,
  -- Khoảng thời gian trước suất chiếu để check deal.
  -- Mặc định: nếu còn < 60 phút nữa là chiếu VÀ đủ ghế trống → kích hoạt.
  -- ──────────────────────────────────────────────────────────────────────

  status          ENUM('scheduled','on_sale','full','cancelled','completed') DEFAULT 'scheduled',
  -- scheduled = đã lên lịch, chưa mở bán
  -- on_sale   = đang mở bán vé
  -- full      = hết ghế
  -- cancelled = hủy suất chiếu (sự cố kỹ thuật, thiên tai...)
  -- completed = đã chiếu xong

  cancelled_reason VARCHAR(500) NULL,
  -- Lý do hủy (nếu status='cancelled'). Hiển thị cho khách hàng biết.

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (movie_id) REFERENCES movies(id),
  FOREIGN KEY (room_id)  REFERENCES rooms(id),

  INDEX idx_movie_time   (movie_id, start_time),
  INDEX idx_room_time    (room_id, start_time),
  INDEX idx_start_status (start_time, status)
  -- Giải thích 3 index: mỗi cái tối ưu 1 loại query phổ biến:
  -- (1) "Tìm tất cả suất chiếu của phim X từ ngày Y"
  -- (2) "Kiểm tra phòng Z có suất chiếu nào trùng giờ không" (chống double booking)
  -- (3) "Tìm suất chiếu on_sale trong 2 tiếng tới" (cho Last-Minute Deal cron job)
);
```

---

### Bảng `screening_seat_prices` — Giá ghế theo suất chiếu

> **Mục đích:** Override giá từng loại ghế cho một suất chiếu cụ thể. Ví dụ: IMAX cuối tuần ghế VIP tăng thêm 50 ngàn so với ngày thường.
> 
> **Tại sao cần bảng này?** Bảng `seats` có `price_modifier` nhưng đó là hệ số cố định. Rạp cần linh hoạt hơn: cùng 1 phòng, ghế VIP ngày thường giá khác ngày lễ.

```sql
CREATE TABLE screening_seat_prices (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  screening_id    INT NOT NULL,

  seat_type       ENUM('standard','vip','sweetbox','disabled'),
  -- Loại ghế được override giá

  price           DECIMAL(10,2) NOT NULL,
  -- Giá tuyệt đối cho loại ghế này trong suất chiếu này.
  -- Nếu record tồn tại → dùng giá này thay vì base_price × modifier.
  -- Nếu không tồn tại → fallback về base_price × seat.price_modifier.

  UNIQUE KEY uq_screening_type (screening_id, seat_type),
  -- Mỗi suất chiếu chỉ có 1 giá cho mỗi loại ghế.

  FOREIGN KEY (screening_id) REFERENCES screenings(id) ON DELETE CASCADE
  -- ON DELETE CASCADE: xóa suất chiếu → tự xóa override giá (dọn DB sạch)
);
```

---

## 5. Nhóm Booking, Ticket, Thanh toán

### Bảng `bookings` — Đơn đặt vé

> **Mục đích:** Mỗi lần người dùng hoàn tất quy trình chọn ghế và nhấn "Thanh toán" → tạo 1 booking. Booking là "hợp đồng" giữa khách và rạp.

```sql
CREATE TABLE bookings (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  booking_code    VARCHAR(20) UNIQUE,
  -- Mã đơn hàng hiển thị cho khách. Ví dụ: "BK20240528001"
  -- Dễ đọc, dễ tra cứu qua điện thoại hotline.
  -- Tách biệt với id (số tự tăng) để không lộ số lượng đơn hàng.

  user_id         INT NOT NULL,
  screening_id    INT NOT NULL,

  status          ENUM('pending','confirmed','cancelled','expired') DEFAULT 'pending',
  -- pending   = vừa tạo, chờ thanh toán (tối đa 15 phút)
  -- confirmed = đã thanh toán thành công
  -- cancelled = đã hủy (bởi user hoặc admin)
  -- expired   = hết 15 phút chưa thanh toán → tự hủy

  seats_count     INT NOT NULL,
  -- Số ghế đã đặt. Lưu thẳng vào đây để query nhanh (không cần COUNT tickets).

  tickets_amount  DECIMAL(12,2) NOT NULL,
  -- Tổng tiền vé trước khi giảm giá.

  fnb_amount      DECIMAL(12,2) DEFAULT 0,
  -- Tổng tiền đồ ăn/nước.

  discount_amount DECIMAL(12,2) DEFAULT 0,
  -- Số tiền được giảm từ khuyến mãi.

  final_amount    DECIMAL(12,2) NOT NULL,
  -- Số tiền thực tế phải trả = tickets_amount + fnb_amount - discount_amount
  -- Lưu snapshot để báo cáo tài chính không bị ảnh hưởng khi đổi giá sau này.

  qr_master       TEXT,
  -- QR Code tổng cho toàn bộ đơn hàng (đại diện nhóm dùng).
  -- TEXT vì chuỗi base64 QR có thể rất dài.

  cancel_reason   VARCHAR(500) NULL,
  cancelled_by    INT NULL,
  -- Ai hủy (user_id). NULL nếu hết hạn tự động.

  booked_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at      TIMESTAMP NOT NULL,
  -- Thời điểm hết hạn thanh toán. = booked_at + 15 phút.
  -- ✅ FIX: Redis seat_hold TTL phải được EXPIREAT khớp với giá trị này.
  -- (xem giải thích ở phần Redis Keys)

  cancel_deadline TIMESTAMP NULL,
  -- ✅ FIX MỚI: Thời hạn cuối để user được phép yêu cầu hoàn vé.
  -- Tính tự động khi booking confirmed:
  --   cancel_deadline = screenings.start_time - 30 phút
  -- Ví dụ: suất chiếu lúc 19:30 → cancel_deadline = 19:00.
  -- Nếu user gửi yêu cầu hoàn vé sau mốc này → backend tự động REJECT,
  -- không cần admin duyệt thủ công.
  -- NULL cho trạng thái pending/expired (chưa có giá trị).
  -- Phản ánh đúng chính sách Lotte Cinema (hủy trước 30 phút) và
  -- thực tế phổ biến tại các rạp Việt Nam.

  confirmed_at    TIMESTAMP NULL,
  -- Thời điểm thanh toán thành công. NULL khi chưa thanh toán.

  cancelled_at    TIMESTAMP NULL,

  FOREIGN KEY (user_id)      REFERENCES users(id),
  FOREIGN KEY (screening_id) REFERENCES screenings(id),
  FOREIGN KEY (cancelled_by) REFERENCES users(id),

  INDEX idx_user_status  (user_id, status),
  -- Tối ưu: "Lấy tất cả booking confirmed của user X" (trang lịch sử)

  INDEX idx_screening    (screening_id),
  -- Tối ưu: "Đếm vé đã bán cho suất chiếu Y" (trang admin)

  INDEX idx_code         (booking_code),
  -- Tối ưu: tra cứu booking bằng mã (staff scan QR)

  INDEX idx_expires      (expires_at, status),
  -- Tối ưu: cron job tìm booking pending đã quá hạn

  INDEX idx_cancel_deadline (cancel_deadline, status)
  -- Tối ưu: backend check "booking này còn trong thời hạn hoàn vé không?"
);
```

**Logic backend khi user gửi yêu cầu hoàn vé:**
```javascript
// refundService.js
async function requestRefund(userId, bookingId, reason) {
  const booking = await db('bookings').where('id', bookingId).first();

  // Kiểm tra booking thuộc về user này
  if (booking.user_id !== userId) throw new AppError('FORBIDDEN', 'Không có quyền hủy booking này');

  // Kiểm tra trạng thái
  if (booking.status !== 'confirmed') throw new AppError('INVALID_STATUS', 'Chỉ hủy được booking đã thanh toán');

  // ✅ Tự động reject nếu quá cancel_deadline (không cần admin xem xét)
  if (booking.cancel_deadline && new Date() > new Date(booking.cancel_deadline)) {
    throw new AppError('PAST_CANCEL_DEADLINE',
      `Đã quá thời hạn hủy vé (${booking.cancel_deadline.toLocaleString('vi-VN')}). ` +
      'Vé đã thanh toán không thể hoàn trả sau 30 phút trước suất chiếu.');
  }

  // Còn trong hạn → tạo yêu cầu hoàn tiền cho admin duyệt
  await db('refunds').insert({
    booking_id: bookingId,
    payment_id: booking.payment_id,
    amount: booking.final_amount,
    reason,
    status: 'pending'
  });
}
```

---

### Bảng `tickets` — Vé từng ghế

> **Mục đích:** Mỗi ghế trong 1 booking → 1 ticket. Đây là đơn vị nhỏ nhất của hệ thống vé. Tính năng Smart Ticket Splitting hoạt động dựa trên bảng này — mỗi ticket có QR riêng.

```sql
CREATE TABLE tickets (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  booking_id      INT NOT NULL,
  seat_id         INT NOT NULL,

  seat_label      VARCHAR(10) NOT NULL,
  -- Snapshot tên ghế tại thời điểm đặt. Ví dụ: "G7"
  -- ⚠️ Tại sao lưu snapshot thay vì tính từ seats.row_label + col_number?
  --    Phòng trường hợp admin đổi cấu hình ghế sau khi bán vé.
  --    Vé in ra phải hiện đúng ghế khách đã chọn lúc mua.

  seat_type       ENUM('standard','vip','sweetbox') NOT NULL,
  -- Snapshot loại ghế tại thời điểm mua. Lý do tương tự seat_label.

  price           DECIMAL(10,2) NOT NULL,
  -- Giá vé thực tế của ghế này. Snapshot — không thay đổi dù giá sau này tăng.

  qr_code         TEXT,
  -- Nội dung QR đã ký HMAC-SHA256 (dạng base64url).
  -- Cấu trúc payload: { v:1, tid, bid, sid, seat, ts, sig }
  --   v   = version schema (để sau nâng cấp)
  --   tid = ticket id
  --   bid = booking id
  --   sid = screening id
  --   seat = tên ghế
  --   ts  = timestamp tạo QR (ms)
  --   sig = chữ ký HMAC-SHA256 (chống giả mạo)

  qr_image_url    VARCHAR(512),
  -- URL ảnh QR đã render (lưu trên S3/Cloudinary).
  -- Khách xem ảnh này để đưa cho nhân viên quét.

  share_token     VARCHAR(128) UNIQUE,
  -- Token 32 ký tự hex ngẫu nhiên. Ví dụ: "a3f9c2d1e8b7..."
  -- Dùng để tạo link chia sẻ: yourcinema.vn/ve/{share_token}
  -- Người nhận link có thể xem vé mà không cần đăng nhập.
  -- UNIQUE đảm bảo mỗi vé có link riêng biệt.

  status          ENUM('valid','used','cancelled') DEFAULT 'valid',
  -- valid     = vé hợp lệ, chưa sử dụng
  -- used      = đã quét check-in
  -- cancelled = đã hủy (hoàn tiền)

  is_checked_in   BOOLEAN DEFAULT FALSE,
  checked_in_by   INT NULL,
  -- Nhân viên nào đã scan vé này.

  checked_in_at   TIMESTAMP NULL,
  -- Thời điểm check-in. Dùng để hiển thị "Đã quét lúc 19:22" khi scan lại.

  UNIQUE KEY uq_booking_seat (booking_id, seat_id),
  -- Không thể có 2 vé cho cùng 1 ghế trong cùng 1 booking.

  FOREIGN KEY (booking_id)    REFERENCES bookings(id),
  FOREIGN KEY (seat_id)       REFERENCES seats(id),
  FOREIGN KEY (checked_in_by) REFERENCES users(id),

  INDEX idx_share_token (share_token),
  INDEX idx_booking     (booking_id)
);
```

---

### Bảng `payments` — Thanh toán

> **Mục đích:** Lưu thông tin giao dịch thanh toán với các cổng như VNPay, MoMo. Giữ toàn bộ dữ liệu raw từ cổng thanh toán để đối soát khi có tranh chấp.

```sql
CREATE TABLE payments (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  booking_id      INT NOT NULL UNIQUE,
  -- UNIQUE = mỗi booking chỉ có 1 payment record.
  -- Tránh tạo nhiều giao dịch cho cùng 1 đơn hàng.

  gateway         ENUM('vnpay','momo','zalopay','credit_card') NOT NULL,
  -- Cổng thanh toán được dùng.

  transaction_id  VARCHAR(255) UNIQUE,
  -- Mã giao dịch do ta tự sinh hoặc do cổng cấp.
  -- UNIQUE để idempotency — nếu cổng gọi webhook 2 lần với cùng transaction_id,
  -- ta nhận ra và bỏ qua lần 2 (không xử lý trùng).

  gateway_order_id VARCHAR(255),
  -- Mã đơn hàng phía cổng thanh toán. Dùng khi cần liên hệ VNPay/MoMo
  -- để tra cứu giao dịch cụ thể.

  amount          DECIMAL(12,2) NOT NULL,
  -- Số tiền giao dịch. Phải khớp với booking.final_amount.

  currency        CHAR(3) DEFAULT 'VND',
  -- Tiền tệ. CHAR(3) theo chuẩn ISO 4217.

  status          ENUM('pending','success','failed','refunded','partial_refunded') DEFAULT 'pending',
  -- pending          = đã tạo URL thanh toán, chờ user thao tác
  -- success          = thanh toán thành công
  -- failed           = thất bại (sai OTP, hết tiền, hủy giữa chừng)
  -- refunded         = đã hoàn tiền toàn bộ
  -- partial_refunded = hoàn tiền một phần (hiếm)

  gateway_status  VARCHAR(100),
  -- Raw status code từ cổng. Ví dụ: VNPay trả "00" = thành công.
  -- Lưu để debug nếu có lỗi lạ.

  payload_request  JSON,
  payload_response JSON,
  -- Toàn bộ dữ liệu gửi đi và nhận về từ cổng.
  -- Cực kỳ quan trọng để đối soát khi khách claim "tôi đã trả tiền nhưng
  -- không có vé" — ta có bằng chứng giao dịch đầy đủ.

  paid_at         TIMESTAMP NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  INDEX idx_transaction (transaction_id)
);
```

---

### Bảng `refunds` — Hoàn tiền

> **Mục đích:** Quản lý quy trình hoàn tiền. Mỗi yêu cầu hoàn tiền cần được admin duyệt trước khi thực thi (trừ trường hợp hủy suất chiếu — tự động).

```sql
CREATE TABLE refunds (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  booking_id      INT NOT NULL,
  payment_id      INT NOT NULL,

  amount          DECIMAL(12,2) NOT NULL,
  -- Số tiền hoàn lại. Có thể < payment.amount nếu có phí hủy.

  reason          VARCHAR(500),
  -- Lý do hoàn tiền. Ví dụ: "Khách hủy trước 24 giờ", "Rạp hủy suất chiếu"

  status          ENUM('pending','approved','processed','rejected') DEFAULT 'pending',
  -- pending   = đang chờ admin xét duyệt
  -- approved  = admin đã duyệt, đang chờ xử lý kỹ thuật
  -- processed = đã hoàn tiền thành công vào tài khoản khách
  -- rejected  = từ chối (không đủ điều kiện hoàn tiền)

  gateway_refund_id VARCHAR(255),
  -- Mã hoàn tiền từ VNPay/MoMo. Lưu để đối soát.

  processed_by    INT NULL,
  -- Admin nào đã duyệt. NULL = tự động (chưa duyệt hoặc auto-refund).

  requested_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_at    TIMESTAMP NULL,

  FOREIGN KEY (booking_id)   REFERENCES bookings(id),
  FOREIGN KEY (payment_id)   REFERENCES payments(id),
  FOREIGN KEY (processed_by) REFERENCES users(id)
);
```

---

## 6. Nhóm F&B — Đồ ăn & Nước uống

### Bảng `fnb_categories` — Danh mục F&B

```sql
CREATE TABLE fnb_categories (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(100) NOT NULL,
  -- Ví dụ: "Bắp rang", "Nước uống", "Combo"

  icon_url        VARCHAR(512),
  -- Icon hiển thị trên menu. Ví dụ: icon cái ly, icon bắp ngô.

  sort_order      INT DEFAULT 0
  -- Thứ tự hiển thị. "Combo" thường đặt đầu để tối ưu doanh thu.
);
```

---

### Bảng `fnb_items` — Sản phẩm F&B

> **Mục đích:** Danh sách đồ ăn, nước uống bán tại rạp. Hỗ trợ tính năng Context-aware Suggestion — gợi ý combo phù hợp với số lượng người.

```sql
CREATE TABLE fnb_items (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  category_id     INT NOT NULL,

  name            VARCHAR(200) NOT NULL,
  -- Ví dụ: "Bắp rang bơ lớn", "Pepsi 500ml", "Combo Couple"

  description     TEXT,
  -- Mô tả chi tiết. Ví dụ: "1 bắp rang bơ lớn + 2 Pepsi 500ml"

  price           DECIMAL(10,2) NOT NULL,

  image_url       VARCHAR(512),

  -- ── Hỗ trợ Context-aware F&B Suggestion ────────────────────────────
  min_seats       INT DEFAULT 1,
  max_seats       INT DEFAULT 99,
  -- Giải thích: Sản phẩm này phù hợp khi khách chọn bao nhiêu vé?
  -- Ví dụ Combo Solo:   min_seats=1, max_seats=1
  --        Combo Couple: min_seats=2, max_seats=2
  --        Combo Nhóm:  min_seats=3, max_seats=99
  -- Khi khách chọn 2 ghế → hệ thống tự gợi ý Combo Couple lên đầu.
  -- ────────────────────────────────────────────────────────────────────

  is_combo        BOOLEAN DEFAULT FALSE,
  -- TRUE = sản phẩm này là combo (chứa nhiều món).
  -- FALSE = sản phẩm đơn lẻ.

  -- ✅ FIX: Bỏ cột combo_items JSON. Thay bằng bảng fnb_combo_details.
  -- Lý do: JSON [{name,qty}] không có FK → không thể cascade update/delete,
  -- không thể query "combo nào đang dùng món X".

  is_featured     BOOLEAN DEFAULT FALSE,
  -- TRUE = được highlight, hiển thị đầu tiên trong danh sách.

  is_active       BOOLEAN DEFAULT TRUE,
  sort_order      INT DEFAULT 0,

  FOREIGN KEY (category_id) REFERENCES fnb_categories(id)
);
```

---

### Bảng `fnb_combo_details` — Thành phần combo

> **Mục đích:** ✅ Bảng mới thay thế `combo_items JSON`. Lưu mối quan hệ nhiều-nhiều giữa combo và các món thành phần.
>
> **Ví dụ:** "Combo Couple" (id=5) gồm: 1 "Bắp rang bơ lớn" (id=2) + 2 "Pepsi 500ml" (id=7)
> → 2 rows trong bảng này:
> - combo_id=5, item_id=2, quantity=1
> - combo_id=5, item_id=7, quantity=2

```sql
CREATE TABLE fnb_combo_details (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  combo_id        INT NOT NULL,
  -- FK đến fnb_items.id WHERE is_combo=1

  item_id         INT NOT NULL,
  -- FK đến fnb_items.id WHERE is_combo=0 (món đơn lẻ)

  quantity        INT NOT NULL DEFAULT 1,
  -- Số lượng của món này trong combo.

  UNIQUE KEY uq_combo_item (combo_id, item_id),
  -- Mỗi món chỉ xuất hiện 1 lần trong combo (dùng quantity để điều chỉnh số lượng)

  FOREIGN KEY (combo_id) REFERENCES fnb_items(id) ON DELETE CASCADE,
  -- ON DELETE CASCADE: xóa combo → tự xóa danh sách thành phần.

  FOREIGN KEY (item_id)  REFERENCES fnb_items(id) ON DELETE RESTRICT
  -- ON DELETE RESTRICT: KHÔNG cho xóa món đơn lẻ nếu đang được dùng trong combo.
  -- Tránh combo bị "mất thành phần" mà không ai biết.
  -- Admin phải xóa combo trước, rồi mới được xóa món.
);
```

---

### Bảng `booking_fnb` — F&B trong đơn hàng

```sql
CREATE TABLE booking_fnb (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  booking_id      INT NOT NULL,
  fnb_id          INT NOT NULL,
  quantity        INT NOT NULL DEFAULT 1,

  unit_price      DECIMAL(10,2) NOT NULL,
  -- Snapshot giá tại thời điểm mua. Dù sau này giá thay đổi,
  -- hóa đơn cũ vẫn hiển thị đúng giá đã trả.

  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (fnb_id)     REFERENCES fnb_items(id)
);
```

---

## 7. Nhóm Khuyến mãi & Tích điểm

### Bảng `promotions` — Chương trình khuyến mãi

> **Mục đích:** Quản lý các mã giảm giá, voucher. Có nhiều loại điều kiện áp dụng linh hoạt.

```sql
CREATE TABLE promotions (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  code            VARCHAR(50) UNIQUE NOT NULL,
  -- Mã khuyến mãi. Ví dụ: "HAPPY3", "SUMMER20", "VIP50K"
  -- UNIQUE = không thể có 2 chương trình cùng mã.

  name            VARCHAR(200) NOT NULL,
  -- Tên hiển thị. Ví dụ: "Thứ 3 Vui Vẻ - Giảm 20%"

  description     TEXT,

  type            ENUM('percent','fixed','free_ticket','free_fnb') NOT NULL,
  -- percent     = giảm theo %, ví dụ giảm 20%
  -- fixed       = giảm số tiền cố định, ví dụ giảm 50.000 VNĐ
  -- free_ticket = tặng 1 vé miễn phí (thường là vé thường)
  -- free_fnb    = tặng 1 sản phẩm F&B

  value           DECIMAL(10,2) NOT NULL,
  -- Giá trị giảm. Nếu type='percent' thì value=20 nghĩa là giảm 20%.
  -- Nếu type='fixed' thì value=50000 nghĩa là giảm 50.000 VNĐ.

  min_seats       INT DEFAULT 1,
  -- Áp dụng khi đặt tối thiểu bao nhiêu vé.
  -- Ví dụ: min_seats=2 → mã chỉ dùng được khi mua >= 2 vé.

  min_booking_amount DECIMAL(12,2) DEFAULT 0,
  -- Áp dụng khi đơn hàng >= bao nhiêu tiền.

  applicable_weekday TINYINT NULL,
  -- Chỉ áp dụng vào ngày nào trong tuần?
  -- 0=Chủ nhật, 1=Thứ 2, ..., 6=Thứ 7
  -- NULL = áp dụng mọi ngày trong tuần.
  -- Ví dụ: applicable_weekday=2 → chỉ dùng được ngày Thứ 3.

  applicable_movie_id INT NULL,
  -- Chỉ áp dụng cho phim nào? NULL = mọi phim.

  max_discount    DECIMAL(12,2) NULL,
  -- Giới hạn số tiền giảm tối đa khi dùng type='percent'.
  -- Ví dụ: giảm 20% nhưng tối đa 100.000 VNĐ.
  -- NULL = không giới hạn.

  max_uses        INT NULL,
  -- Tổng số lượt dùng tối đa toàn hệ thống. NULL = không giới hạn.

  max_uses_per_user INT DEFAULT 1,
  -- Mỗi user dùng được tối đa bao nhiêu lần. Mặc định 1 lần.

  used_count      INT DEFAULT 0,
  -- Đếm số lượt đã dùng. Được tăng bằng ATOMIC UPDATE trong transaction
  -- thanh toán để tránh race condition.
  -- ✅ FIX: Không dùng SELECT rồi UPDATE, mà dùng:
  --    UPDATE promotions SET used_count=used_count+1
  --    WHERE id=? AND used_count < max_uses
  --    Rồi kiểm tra affectedRows. Nếu = 0 → mã đã hết → ROLLBACK.

  is_member_only  BOOLEAN DEFAULT FALSE,
  -- TRUE = chỉ thành viên (role='member') mới dùng được.

  is_active       BOOLEAN DEFAULT TRUE,
  valid_from      DATETIME NOT NULL,
  valid_to        DATETIME NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_code_active (code, is_active),
  FOREIGN KEY (applicable_movie_id) REFERENCES movies(id)
);
```

---

### Bảng `booking_promotions` — Khuyến mãi đã áp dụng

```sql
CREATE TABLE booking_promotions (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  booking_id      INT NOT NULL UNIQUE,
  -- UNIQUE: mỗi booking chỉ dùng được 1 mã khuyến mãi.
  -- Nếu muốn cho phép nhiều mã → bỏ UNIQUE, thêm logic tính tổng discount.

  promotion_id    INT NOT NULL,
  discount_amount DECIMAL(10,2) NOT NULL,
  -- Snapshot số tiền đã được giảm. Lưu để báo cáo chính xác dù sau
  -- này thay đổi logic tính khuyến mãi.

  FOREIGN KEY (booking_id)   REFERENCES bookings(id),
  FOREIGN KEY (promotion_id) REFERENCES promotions(id)
);
```

---

### Bảng `promotion_usages` — Lịch sử dùng mã

> **Mục đích:** Kiểm tra xem user đã dùng mã này chưa (enforce `max_uses_per_user`).

```sql
CREATE TABLE promotion_usages (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  promotion_id    INT NOT NULL,
  user_id         INT NOT NULL,
  booking_id      INT NOT NULL,
  used_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_user_promo (promotion_id, user_id),
  -- Nếu max_uses_per_user=1: UNIQUE này đảm bảo không thể insert
  -- cùng cặp (promotion, user) 2 lần.
  -- Nếu max_uses_per_user>1: bỏ UNIQUE, dùng COUNT để kiểm tra.

  FOREIGN KEY (promotion_id) REFERENCES promotions(id),
  FOREIGN KEY (user_id)      REFERENCES users(id)
);
```

---

### Bảng `point_transactions` — Giao dịch điểm tích lũy

> **Mục đích:** Mọi thay đổi điểm đều được ghi log. Giống như sao kê ngân hàng — có thể audit toàn bộ lịch sử điểm của user.

```sql
CREATE TABLE point_transactions (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  user_id         INT NOT NULL,
  booking_id      INT NULL,
  -- NULL khi điểm bị trừ do hết hạn hoặc admin điều chỉnh thủ công.

  points_delta    INT NOT NULL,
  -- Số điểm thay đổi. Dương (+) = tích điểm. Âm (-) = tiêu điểm.
  -- Ví dụ: +150 khi mua vé 150.000 VNĐ. -100 khi đổi voucher.

  balance_after   INT NOT NULL,
  -- Số dư điểm SAU giao dịch. Lưu để tránh tính lại từ đầu mỗi lần xem.

  reason          ENUM('booking_reward','tier_bonus','redeem','manual_adjust','expired'),
  -- booking_reward = tích điểm từ mua vé
  -- tier_bonus     = thưởng khi lên hạng
  -- redeem         = tiêu điểm đổi voucher
  -- manual_adjust  = admin điều chỉnh thủ công
  -- expired        = điểm hết hạn (ví dụ điểm có hiệu lực 1 năm)

  note            VARCHAR(500),
  -- Ghi chú thêm. Ví dụ: "Tích điểm từ booking BK20240528001"

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id)    REFERENCES users(id),
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  INDEX idx_user_time (user_id, created_at)
);
```

---

## 8. Nhóm Quản trị & Hỗ trợ

### Bảng `notifications` — Thông báo

```sql
CREATE TABLE notifications (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL,

  type            ENUM('booking_confirmed','booking_cancelled','payment_success',
                       'payment_failed','reminder','promotion','system') NOT NULL,

  title           VARCHAR(200) NOT NULL,
  -- Tiêu đề ngắn. Ví dụ: "Đặt vé thành công!"

  body            TEXT NOT NULL,
  -- Nội dung chi tiết.

  data            JSON,
  -- Dữ liệu phụ để deep link. Ví dụ: {"bookingId": 101}
  -- Frontend đọc data này để biết click vào thông báo → navigate đến đâu.

  is_read         BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_read (user_id, is_read)
);
```

---

### Bảng `audit_logs` — Nhật ký thao tác

> **Mục đích:** Ghi lại mọi thao tác quan trọng của admin/staff. Nếu có sự cố (xóa nhầm phim, đổi giá sai...) có thể truy vết ngay.

```sql
CREATE TABLE audit_logs (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  -- BIGINT thay INT vì log có thể rất nhiều (hàng triệu records theo thời gian)

  user_id         INT NOT NULL,
  -- Ai thực hiện hành động?

  action          VARCHAR(100) NOT NULL,
  -- Tên hành động. Ví dụ: 'UPDATE_MOVIE_PRICE', 'DELETE_SCREENING', 'CANCEL_BOOKING'

  target_table    VARCHAR(100),
  target_id       INT,
  -- Thao tác trên bảng nào, record nào?
  -- Ví dụ: target_table='movies', target_id=5

  old_values      JSON,
  new_values      JSON,
  -- Giá trị trước và sau khi thay đổi.
  -- Ví dụ old_values={"base_price":85000}, new_values={"base_price":100000}
  -- → Biết ngay ai đã đổi giá từ bao nhiêu lên bao nhiêu.

  ip_address      VARCHAR(45),
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_user_action (user_id, action),
  INDEX idx_target      (target_table, target_id),
  INDEX idx_created     (created_at)
);
```

---

### Bảng `revenue_daily_snapshots` — Snapshot doanh thu

> **Mục đích:** Cache dữ liệu doanh thu theo ngày. Thay vì mỗi lần admin xem báo cáo phải SUM hàng trăm nghìn records, cron job chạy 1 lần/ngày lúc 0h00 để "chốt sổ" dữ liệu vào bảng này.
>
> Đây là kỹ thuật OLTP/OLAP separation: bảng giao dịch (OLTP) cho phép ghi nhanh, bảng snapshot (OLAP) cho phép đọc nhanh.

```sql
CREATE TABLE revenue_daily_snapshots (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  snapshot_date   DATE NOT NULL,
  -- Ngày của snapshot. Ví dụ: "2024-05-28"

  cluster_id      INT NULL,
  -- NULL = snapshot toàn hệ thống.
  -- Có giá trị = snapshot riêng cho cụm rạp đó.

  movie_id        INT NULL,
  -- NULL = gộp tất cả phim.
  -- Có giá trị = doanh thu riêng cho phim đó.

  total_bookings  INT DEFAULT 0,
  total_tickets   INT DEFAULT 0,
  ticket_revenue  DECIMAL(15,2) DEFAULT 0,
  fnb_revenue     DECIMAL(15,2) DEFAULT 0,
  discount_total  DECIMAL(15,2) DEFAULT 0,
  net_revenue     DECIMAL(15,2) DEFAULT 0,
  -- net = ticket_revenue + fnb_revenue - discount_total

  UNIQUE KEY uq_snapshot (snapshot_date, cluster_id, movie_id),
  -- Mỗi (ngày, rạp, phim) chỉ có 1 snapshot. Tránh duplicate.

  INDEX idx_date (snapshot_date)
);
```

---

### Bảng `user_favorites` — Phim yêu thích

```sql
CREATE TABLE user_favorites (
  user_id         INT NOT NULL,
  movie_id        INT NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id),
  -- Composite primary key: mỗi cặp (user, movie) chỉ xuất hiện 1 lần.
  FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE
);
```

---

## 9. Redis Keys — Lưu trữ tạm thời

> **Giải thích Redis cho người chưa biết:** Redis là cơ sở dữ liệu lưu trong RAM (bộ nhớ), đọc/ghi cực nhanh (~microseconds) so với MySQL (~milliseconds). Dùng cho dữ liệu cần tốc độ cao và có thể mất (không cần lưu vĩnh viễn).

```
Key pattern                          TTL        Giá trị         Mục đích
─────────────────────────────────────────────────────────────────────────────
seat_hold:{screeningId}:{seatId}     900s*      userId          Giữ ghế tạm thời
                                                                khi đang thanh toán.
                                                                *900s = 15 phút,
                                                                khớp với booking.expires_at
                                                                (✅ FIX từ 600s cũ)

booking_lock:{bookingId}             30s        "locked"        Chống double-submit:
                                                                user nhấn "Thanh toán"
                                                                2 lần liên tiếp.

checkin_rate:{staffId}               60s        counter         Rate limit: tối đa
                                                                60 lần quét/phút.
                                                                Chống bot scan tự động.

payment_idempotency:{transactionId}  3600s      bookingId       Chống xử lý trùng
                                                                webhook từ cổng thanh
                                                                toán (VNPay/MoMo có
                                                                thể gọi lại nhiều lần).
```

**✅ Fix quan trọng về TTL:**
Thiết kế cũ dùng `EX 600` (10 phút cố định) cho `seat_hold`. Sau khi tạo booking, ta cần gọi `EXPIREAT` để set TTL khớp chính xác với `booking.expires_at`:

```javascript
// Sau khi INSERT bookings thành công:
const expiresAtUnix = Math.floor(booking.expires_at.getTime() / 1000);
for (const seatId of seatIds) {
  await redis.expireat(`seat_hold:${screeningId}:${seatId}`, expiresAtUnix);
}
// Bây giờ Redis key và DB booking cùng hết hạn 1 lúc.
```

**✅ FIX MỚI — Edge case: Payment callback đến sau khi seat_hold hết hạn**

Tình huống thực tế: Lock Redis của ghế hết hạn ở phút thứ 15, nhưng VNPay/MoMo gọi webhook confirm payment ở phút thứ 16 (do mạng chậm, hoặc user thanh toán gần cuối giờ). Lúc này User B có thể đã chiếm lock ghế đó rồi.

```javascript
// paymentWebhookService.js — xử lý callback từ cổng thanh toán
async function handlePaymentCallback(transactionId, gatewayStatus, payload) {

  // 1. Chống duplicate webhook (idempotency)
  const alreadyProcessed = await redis.get(`payment_idempotency:${transactionId}`);
  if (alreadyProcessed) {
    console.log(`[IDEMPOTENT] Transaction ${transactionId} đã xử lý rồi, bỏ qua.`);
    return { status: 'already_processed' };
  }

  await db.transaction(async (trx) => {
    // 2. Lock row booking để tránh concurrent webhook
    const booking = await trx('bookings')
      .where('id', bookingId)
      .forUpdate()  // SELECT FOR UPDATE — lock ở tầng DB
      .first();

    // 3. ✅ Kiểm tra booking còn hợp lệ không
    if (booking.status !== 'pending') {
      // Booking đã expired/cancelled (hết 15 phút) → hoàn tiền tự động
      if (gatewayStatus === 'success') {
        await autoRefund(trx, booking, payload,
          'Booking đã hết hạn khi payment về — hoàn tiền tự động');
      }
      return;
    }

    if (gatewayStatus !== 'success') {
      // Payment thất bại → đánh dấu booking expired
      await trx('bookings').where('id', booking.id)
        .update({ status: 'expired' });
      // Giải phóng ghế (nếu seat_hold Redis chưa hết hạn)
      await releaseSeatsInRedis(booking.screening_id, booking.seats);
      return;
    }

    // 4. Payment thành công + booking còn pending → confirm bình thường
    const cancelDeadline = await trx('screenings')
      .where('id', booking.screening_id)
      .select(db.raw('DATE_SUB(start_time, INTERVAL 30 MINUTE) as deadline'))
      .first();

    await trx('bookings').where('id', booking.id).update({
      status:          'confirmed',
      confirmed_at:    db.fn.now(),
      cancel_deadline: cancelDeadline.deadline,
    });

    // 5. Sau lần confirm đầu tiên → nâng user lên member nếu chưa có
    await upgradeToMemberIfFirst(trx, booking.user_id, booking.final_amount);
  });

  // 6. Đánh dấu đã xử lý (idempotency)
  await redis.setex(`payment_idempotency:${transactionId}`, 3600, bookingId.toString());
}

// Hàm nâng lên member sau giao dịch đầu tiên
async function upgradeToMemberIfFirst(trx, userId, amount) {
  const existingMember = await trx('members').where('user_id', userId).first();
  if (existingMember) {
    // Đã là member → chỉ cộng chi tiêu
    await trx('members').where('user_id', userId).update({
      total_spent:        db.raw('total_spent + ?', [amount]),
      current_year_spent: db.raw('current_year_spent + ?', [amount]),
    });
    // Xét nâng hạng dựa trên current_year_spent
    await recheckTier(trx, userId);
  } else {
    // Lần mua đầu tiên → tạo member mới
    await trx('members').insert({
      user_id:            userId,
      tier:               'silver',
      total_spent:        amount,
      current_year_spent: amount,
      tier_expires_at:    `${new Date().getFullYear()}-12-31`,
    });
    await trx('users').where('id', userId).update({ role: 'member' });
  }
}
```

---

## 10. Sơ đồ quan hệ tóm tắt

```
users ──────────────────┬──── members (1-1)
  │                     ├──── refresh_tokens (1-N)
  │                     ├──── otp_tokens (1-N)
  │                     ├──── staff_assignments (N-N với cinema_clusters)
  │                     ├──── bookings (1-N)
  │                     ├──── notifications (1-N)
  │                     ├──── point_transactions (1-N)
  │                     └──── user_favorites (N-N với movies)
  │
cinema_clusters ────────┬──── rooms (1-N)
  │                     └──── staff_assignments
  │
rooms ──────────────────┬──── seats (1-N)
  │                     └──── screenings (1-N)
  │
movies ─────────────────┬──── screenings (1-N)
  │                     └──── reviews (1-N)
  │
screenings ─────────────┬──── bookings (1-N)
  │                     └──── screening_seat_prices (1-N)
  │
bookings ───────────────┬──── tickets (1-N)  ←── Smart Ticket Splitting
  │                     ├──── payments (1-1)
  │                     ├──── booking_fnb (1-N)
  │                     ├──── booking_promotions (1-1)
  │                     └──── refunds (1-N)
  │
fnb_items ──────────────┬──── fnb_combo_details (1-N) ✅ Thay thế JSON
  │                     └──── booking_fnb (1-N)
  │
promotions ─────────────┬──── booking_promotions (1-N)
                        └──── promotion_usages (1-N)
```

---

## Tổng kết các điểm đã fix

| # | Vấn đề gốc | Giải pháp | Bảng/Field liên quan |
|---|---|---|---|
| 1 | Redis TTL 10 phút, booking pending 15 phút → ghế bị thả sớm | `EXPIREAT` khớp với `expires_at` + seatmap query check cả pending bookings | `seat_hold` Redis key, `bookings.expires_at` |
| 2 | Race condition mã khuyến mãi khi 2 user thanh toán cùng lúc | Atomic `UPDATE ... WHERE used_count < max_uses` + kiểm tra `affectedRows` trong transaction | `promotions.used_count` |
| 3 | `fnb_items.combo_items` dạng JSON mất referential integrity | Bảng trung gian `fnb_combo_details` với FK thực sự | Bảng `fnb_combo_details` mới |
| 4 | `otp_tokens.user_id` không hỗ trợ OTP cho user chưa tồn tại | Đổi thành `identifier` (email/phone) | `otp_tokens.identifier` |
| 5 | **[MỚI]** Đăng nhập = member ngay → bảng members phình vô ích | Member chỉ tạo sau booking đầu tiên confirmed | `members`, `users.role`, `paymentWebhookService` |
| 6 | **[MỚI]** Hoàn vé không có deadline → mọi quyết định đổ về admin | Thêm `cancel_deadline` tự động tính khi confirm; backend tự reject quá hạn | `bookings.cancel_deadline` |
| 7 | **[MỚI]** `total_spent` tích lũy mãi → user không cần mua thêm vẫn giữ Platinum | Tách `current_year_spent` xét hạng theo năm; cron job reset đầu năm | `members.current_year_spent`, cron `tierReset.js` |
| 8 | **[MỚI]** Payment callback đến sau khi seat_hold hết hạn → conflict ghế | DB transaction `SELECT FOR UPDATE` + auto-refund nếu booking expired | `paymentWebhookService`, `payment_idempotency` Redis key |
| 9 | **[MỚI]** Không giới hạn ghế deal/user → scalper gom hết deal | Thêm `deal_max_seats_per_user` (mặc định 2); backend kiểm tra trước khi áp giá deal | `screenings.deal_max_seats_per_user` |

---

## PHẦN BỔ SUNG — 3 vấn đề mới

---

## Vấn đề 1 — Phân cấp quyền chiếu phim

### Kiến trúc phân quyền 3 tầng

```
Admin tổng
  │  ① Thêm phim vào hệ thống
  │  ② Cấp phép phim → cụm rạp nào được chiếu (movie_distribution)
  ▼
Quản lý cụm rạp (cluster_manager)
  │  ③ Chỉ thấy phim đã được admin cấp phép cho cụm mình
  │  ④ Tạo suất chiếu với những phim đó
  │  ⑤ Cấu hình giá ghế, quản lý phòng chiếu
  ▼
Nhân viên (staff)
       ⑥ Chỉ thao tác tại cụm được phân công
       ⑦ Quét QR, hỗ trợ khách
```

### Thay đổi bảng `users` — thêm role mới

```sql
-- ✅ role 'cluster_manager' đã được tích hợp vào định nghĩa CREATE TABLE users ngay từ đầu.
-- Dòng ALTER dưới đây chỉ cần chạy nếu bạn đang nâng cấp từ schema cũ (chưa có cluster_manager).
-- ALTER TABLE users
--   MODIFY role ENUM('customer','member','staff','cluster_manager','admin')
--               DEFAULT 'customer';

-- Giải thích:
-- cluster_manager = người quản lý 1 hoặc nhiều cụm rạp cụ thể.
--   Khác admin tổng ở chỗ: chỉ thấy dữ liệu thuộc cụm rạp của mình.
--   Khác staff ở chỗ: có quyền tạo suất chiếu, cấu hình giá, xem doanh thu.
```

### Bảng mới `cluster_manager_assignments` — Phân công quản lý cụm rạp

> **Mục đích:** Giống `staff_assignments` nhưng dành cho cluster_manager. Cho phép 1 người quản lý nhiều cụm rạp (ví dụ: quản lý khu vực).

```sql
CREATE TABLE cluster_manager_assignments (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  user_id         INT NOT NULL,
  -- Người được phân công (role='cluster_manager')

  cluster_id      INT NOT NULL,
  -- Cụm rạp được phân công quản lý

  assigned_by     INT NOT NULL,
  -- Admin tổng nào đã phân công

  permissions     JSON,
  -- Quyền chi tiết của manager này tại cụm rạp đó.
  -- Ví dụ: {"create_screening": true, "edit_price": true,
  --          "view_revenue": true, "manage_staff": false}
  -- Dùng JSON để linh hoạt — không cần tạo thêm cột mỗi khi có quyền mới.

  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_mgr_cluster (user_id, cluster_id),
  FOREIGN KEY (user_id)    REFERENCES users(id),
  FOREIGN KEY (cluster_id) REFERENCES cinema_clusters(id),
  FOREIGN KEY (assigned_by) REFERENCES users(id)
);
```

### Bảng mới `movie_distribution` — Phân phối phim đến cụm rạp

> **Mục đích:** Admin tổng "cấp phép" cho cụm rạp nào được chiếu phim nào, trong khoảng thời gian nào. Cluster manager chỉ thấy và tạo suất chiếu với những phim trong danh sách này.

```sql
CREATE TABLE movie_distribution (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  movie_id        INT NOT NULL,
  -- Phim được phân phối

  cluster_id      INT NOT NULL,
  -- Cụm rạp được phép chiếu phim này

  granted_by      INT NOT NULL,
  -- Admin tổng nào đã cấp phép. Dùng cho audit.

  valid_from      DATE NOT NULL,
  -- Ngày bắt đầu được phép chiếu. Thường = ngày khởi chiếu toàn quốc.

  valid_to        DATE NULL,
  -- Ngày hết hạn quyền chiếu. NULL = không giới hạn.
  -- Admin có thể thu hồi bằng cách set valid_to = ngày hôm nay.

  max_screenings_per_day INT NULL,
  -- Giới hạn số suất chiếu mỗi ngày (nếu có thỏa thuận với nhà phân phối).
  -- NULL = không giới hạn.

  revenue_share_pct DECIMAL(5,2) DEFAULT 0,
  -- % doanh thu chia cho nhà phân phối phim (nếu cần theo dõi).
  -- Ví dụ: 20.00 = rạp giữ 80%, nộp 20% cho nhà phân phối.
  -- 0 = không áp dụng hoặc đã thanh toán lump-sum.

  notes           TEXT,
  -- Ghi chú thỏa thuận. Ví dụ: "Chiếu tối thiểu 3 buổi/ngày trong 2 tuần đầu"

  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_movie_cluster (movie_id, cluster_id),
  -- Mỗi phim chỉ được cấp phép 1 lần cho mỗi cụm rạp.
  -- Nếu cần cấp lại → UPDATE record cũ thay vì INSERT mới.

  FOREIGN KEY (movie_id)   REFERENCES movies(id),
  FOREIGN KEY (cluster_id) REFERENCES cinema_clusters(id),
  FOREIGN KEY (granted_by) REFERENCES users(id),

  INDEX idx_cluster_active (cluster_id, is_active, valid_to)
  -- Tối ưu query: "Cụm rạp X đang được phép chiếu những phim nào?"
);
```

### Logic backend khi cluster_manager tạo suất chiếu

```javascript
// screeningService.js
async function createScreening(clusterManagerUserId, data) {
  const { movieId, roomId, startTime, basePrice } = data;

  // 1. Xác minh cluster_manager có quyền tại room này
  const assignment = await db('cluster_manager_assignments as cma')
    .join('rooms r', 'r.cluster_id', 'cma.cluster_id')
    .where('cma.user_id', clusterManagerUserId)
    .where('r.id', roomId)
    .where('cma.is_active', true)
    .first();
  if (!assignment) throw new AppError('FORBIDDEN', 'Phòng không thuộc cụm rạp của bạn');

  // 2. Kiểm tra phim đã được admin phân phối cho cụm này chưa
  const distribution = await db('movie_distribution')
    .where('movie_id', movieId)
    .where('cluster_id', assignment.cluster_id)
    .where('is_active', true)
    .whereRaw('valid_from <= CURDATE()')
    .whereRaw('(valid_to IS NULL OR valid_to >= CURDATE())')
    .first();
  if (!distribution) {
    throw new AppError('MOVIE_NOT_DISTRIBUTED',
      'Phim này chưa được Admin cấp phép chiếu tại cụm rạp của bạn');
  }

  // 3. Kiểm tra max_screenings_per_day (nếu có)
  if (distribution.max_screenings_per_day) {
    const date = startTime.toISOString().split('T')[0];
    const count = await db('screenings as s')
      .join('rooms r', 'r.id', 's.room_id')
      .where('r.cluster_id', assignment.cluster_id)
      .where('s.movie_id', movieId)
      .whereRaw('DATE(s.start_time) = ?', [date])
      .whereNot('s.status', 'cancelled')
      .count('s.id as cnt')
      .first();
    if (count.cnt >= distribution.max_screenings_per_day) {
      throw new AppError('MAX_SCREENINGS_REACHED',
        `Đã đạt giới hạn ${distribution.max_screenings_per_day} suất/ngày cho phim này`);
    }
  }

  // 4. Kiểm tra phòng không bị trùng giờ
  const conflict = await db('screenings')
    .where('room_id', roomId)
    .whereNot('status', 'cancelled')
    .whereRaw('? BETWEEN start_time AND end_time', [startTime])
    .first();
  if (conflict) throw new AppError('ROOM_CONFLICT', 'Phòng đã có suất chiếu trong khung giờ này');

  // 5. Tạo suất chiếu
  const movie = await db('movies').where('id', movieId).first();
  const endTime = new Date(startTime.getTime() + (movie.duration_min + 15) * 60000);

  const [screeningId] = await db('screenings').insert({
    movie_id: movieId,
    room_id: roomId,
    start_time: startTime,
    end_time: endTime,
    base_price: basePrice,
    status: 'scheduled'
  });

  return screeningId;
}
```

---

## Vấn đề 2 — Trailer tự host (không dùng YouTube)

### Lý do không dùng YouTube

YouTube cấm nhúng video thương mại vào app bên thứ ba mà không có thỏa thuận. Ngoài ra, YouTube có thể gỡ video bất cứ lúc nào, gây gián đoạn trải nghiệm người dùng.

### Giải pháp: Tự host video trên Cloudflare Stream hoặc AWS S3 + CloudFront

Thêm các cột sau vào bảng `movies`:

```sql
ALTER TABLE movies
  ADD COLUMN trailer_type     ENUM('self_hosted','youtube','none') DEFAULT 'none'
                              AFTER trailer_url,
  -- Giải thích:
  -- self_hosted = video do rạp tự upload và host (khuyến nghị)
  -- youtube     = link YouTube (chỉ dùng tạm thời hoặc khi không có bản quyền tự host)
  -- none        = chưa có trailer

  ADD COLUMN trailer_file_url VARCHAR(512) NULL
                              AFTER trailer_type,
  -- URL video tự host. Ví dụ: "https://stream.cloudflare.com/abc123/manifest/video.m3u8"
  -- Lưu dạng HLS (m3u8) để stream adaptive bitrate thay vì download toàn bộ.
  -- NULL nếu trailer_type='youtube' hoặc 'none'.

  ADD COLUMN trailer_thumbnail_url VARCHAR(512) NULL
                              AFTER trailer_file_url,
  -- Ảnh thumbnail cho video player (hiển thị trước khi play).

  ADD COLUMN trailer_duration_sec INT NULL
                              AFTER trailer_thumbnail_url;
  -- Thời lượng trailer tính bằng giây. Dùng để hiển thị "2:34" trên player.
```

### Bảng mới `movie_media` — Quản lý nhiều file media cho phim

> **Mục đích:** 1 phim có thể có nhiều clip: trailer chính, teaser, clip hậu trường, trailer Việt Nam, trailer quốc tế. Bảng này quản lý tất cả.

```sql
CREATE TABLE movie_media (
  id              INT AUTO_INCREMENT PRIMARY KEY,

  movie_id        INT NOT NULL,

  media_type      ENUM('trailer','teaser','behind_scenes','clip','poster','banner') NOT NULL,
  -- Loại media. trailer/teaser/clip = video. poster/banner = ảnh.

  title           VARCHAR(200),
  -- Tiêu đề. Ví dụ: "Trailer chính thức #2 - Tiếng Việt"

  file_url        VARCHAR(512) NOT NULL,
  -- URL file trên storage của chúng ta.
  -- Video: HLS manifest URL (m3u8) để adaptive streaming.
  -- Ảnh: URL trực tiếp (jpg/webp).

  thumbnail_url   VARCHAR(512),
  -- Ảnh đại diện cho video clip.

  duration_sec    INT,
  -- Thời lượng (giây). Chỉ áp dụng cho video.

  file_size_mb    DECIMAL(8,2),
  -- Dung lượng file (MB). Dùng để theo dõi storage usage.

  is_primary      BOOLEAN DEFAULT FALSE,
  -- TRUE = đây là trailer chính, hiển thị đầu tiên trên trang phim.
  -- Mỗi movie chỉ nên có 1 primary trailer.

  sort_order      INT DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  uploaded_by     INT NOT NULL,
  -- Admin nào đã upload file này.

  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (movie_id)    REFERENCES movies(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES users(id),
  INDEX idx_movie_type (movie_id, media_type)
);
```

### Quy trình upload trailer (Admin)

```
1. Admin chọn file video (MP4, MOV, MKV)
2. Backend upload lên Cloudflare Stream hoặc S3
3. Cloudflare/FFmpeg tự encode thành nhiều bitrate (480p, 720p, 1080p)
4. Tạo HLS manifest (.m3u8) để stream adaptive
5. INSERT vào movie_media với file_url = HLS URL
6. Frontend dùng hls.js để phát video tại URL này
```

---

## Vấn đề 3 — Last-Minute Deal: tránh khách khôn lỗi chờ giảm giá

### Phân tích vấn đề

Nếu áp dụng giảm giá tự động cho mọi suất chiếu gần giờ, khách hàng sẽ học được pattern và cố tình chờ để mua rẻ. Điều này ảnh hưởng đến doanh thu các suất chiếu đông khách.

### Giải pháp: Cơ chế 4 tầng kiểm soát

**Tầng 1 — Admin kiểm soát từng phim:** Không phải phim nào cũng được áp dụng Last-Minute Deal.

**Tầng 2 — Giới hạn số ghế deal:** Chỉ giảm giá một số lượng ghế nhất định (ví dụ 20 ghế), không phải toàn bộ rạp còn trống.

**Tầng 3 — Không hiển thị countdown:** Không bao giờ hiển thị "Còn X phút là có deal" — khách phải tự vào xem.

**Tầng 4 — Giảm deal không đều:** Tỉ lệ % giảm ngẫu nhiên trong khoảng (10%-25%) mỗi suất chiếu, khách không đoán được mức giảm.

### Thay đổi bảng `movies` — cờ kiểm soát deal

```sql
ALTER TABLE movies
  ADD COLUMN allow_last_minute_deal BOOLEAN DEFAULT FALSE
                                    AFTER status;
  -- FALSE (mặc định) = phim này KHÔNG bao giờ áp dụng Last-Minute Deal.
  -- Admin chủ động bật cho từng phim khi muốn (ví dụ phim đã chiếu lâu,
  -- ít khách, cần kích cầu).
  -- Phim bom tấn mới ra: luôn để FALSE vì không cần giảm giá.
```

### Thay đổi bảng `screenings` — kiểm soát deal chi tiết hơn

```sql
ALTER TABLE screenings
  ADD COLUMN deal_max_seats          INT DEFAULT 20 AFTER deal_window_min,
  -- Số ghế tối đa được hưởng giá deal trong suất chiếu này.
  -- Ví dụ: 20 → chỉ 20 khách đầu tiên mua được giá deal,
  -- sau đó giá trở về bình thường dù suất chiếu vẫn còn trống.
  -- Hiệu ứng tâm lý: tạo cảm giác khan hiếm, kích thích mua nhanh.

  ADD COLUMN deal_seats_sold         INT DEFAULT 0  AFTER deal_max_seats,
  -- Đếm số ghế đã bán với giá deal. Khi >= deal_max_seats → tắt deal.

  ADD COLUMN deal_discount_pct       INT NULL       AFTER deal_seats_sold,
  -- % giảm giá thực tế (sinh ngẫu nhiên khi kích hoạt deal).
  -- Ví dụ: 15 → giảm 15%, deal_price = base_price × 0.85
  -- NULL = chưa kích hoạt.

  ADD COLUMN deal_max_seats_per_user INT DEFAULT 2  AFTER deal_discount_pct;
  -- ✅ FIX MỚI: Số ghế deal tối đa 1 user được mua trong suất chiếu này.
  -- Mặc định 2 ghế/user/suất chiếu.
  -- Ngăn scalper gom hết ghế deal để bán lại (scalper problem).
  -- Ví dụ: deal_max_seats=20, deal_max_seats_per_user=2
  --   → tối đa 10 user được hưởng deal, mỗi user tối đa 2 ghế.
  -- Backend kiểm tra bằng query:
  --   SELECT COUNT(*) FROM tickets t
  --   JOIN bookings b ON b.id = t.booking_id
  --   WHERE b.screening_id = ? AND b.user_id = ? AND t.is_deal_price = TRUE
  -- Nếu count >= deal_max_seats_per_user → từ chối giá deal, áp base_price.
```

### Logic cron job Last-Minute Deal (cập nhật)

```javascript
// jobs/lastMinuteDeal.js — chạy mỗi 5 phút
async function updateLastMinuteDeals() {
  // Chỉ xét phim có allow_last_minute_deal = TRUE
  const candidates = await db('screenings as s')
    .join('movies m',   'm.id', 's.movie_id')
    .join('rooms r',    'r.id', 's.room_id')
    .where('s.status', 'on_sale')
    .where('m.allow_last_minute_deal', true)  // ← chỉ phim được phép
    .where('s.is_last_minute_deal', false)    // chưa kích hoạt
    .whereRaw(`
      s.start_time BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL s.deal_window_min MINUTE)
    `)
    .select(
      's.id', 's.base_price', 's.deal_threshold_pct', 's.deal_max_seats', 's.room_id',
      db.raw('(SELECT COUNT(*) FROM seats WHERE room_id = r.id AND is_active=1) as total_seats'),
      db.raw(`(SELECT COUNT(*) FROM tickets t
               JOIN bookings b ON b.id = t.booking_id
               WHERE b.screening_id = s.id AND b.status = 'confirmed') as booked_seats`)
    );

  for (const sc of candidates) {
    const emptyPct = ((sc.total_seats - sc.booked_seats) / sc.total_seats) * 100;

    if (emptyPct < sc.deal_threshold_pct) continue; // không đủ điều kiện

    // Tạo % giảm ngẫu nhiên 10-25% (khách không đoán được)
    const discountPct = Math.floor(Math.random() * 16) + 10; // 10..25
    const dealPrice   = Math.round(sc.base_price * (1 - discountPct / 100) / 1000) * 1000;
    // Làm tròn về bội số 1000 VNĐ cho đẹp. Ví dụ: 85000 × 0.85 = 72250 → 72000

    await db('screenings').where('id', sc.id).update({
      is_last_minute_deal: true,
      deal_price:         dealPrice,
      deal_discount_pct:  discountPct,
      deal_seats_sold:    0,
    });
  }

  // Tắt deal khi đã bán đủ ghế hoặc đã qua giờ chiếu
  await db('screenings')
    .where('is_last_minute_deal', true)
    .where(function() {
      this.whereRaw('deal_seats_sold >= deal_max_seats')
          .orWhere('start_time', '<=', db.fn.now());
    })
    .update({ is_last_minute_deal: false, deal_price: null, deal_discount_pct: null });
}
```

### Tóm tắt 5 tầng bảo vệ doanh thu

```
Tầng 1 — movies.allow_last_minute_deal = FALSE (mặc định)
         Admin chỉ bật cho phim cần kích cầu. Phim hot: không bao giờ deal.

Tầng 2 — screenings.deal_threshold_pct (mặc định 50%)
         Chỉ kích hoạt khi còn trống > 50% ghế.
         Rạp đang đông khách: không bao giờ trigger.

Tầng 3 — screenings.deal_max_seats (mặc định 20 ghế)
         Chỉ 20 ghế đầu tiên được giá deal. Sau đó giá về bình thường.
         Khách chờ quá lâu: hết deal rồi, mất cơ hội.

Tầng 4 — deal_discount_pct ngẫu nhiên 10-25%
         Khách không biết mức giảm chính xác. Không thể tính toán
         "chờ thêm X phút sẽ giảm Y%".

Tầng 5 — screenings.deal_max_seats_per_user (mặc định 2 ghế/user) ✅ MỚI
         Mỗi user chỉ mua tối đa 2 ghế deal/suất chiếu.
         Ngăn scalper gom hết ghế deal để bán lại.
         Tối đa 10 user khác nhau được hưởng deal (20 ghế ÷ 2 ghế/user).
```

---

## Tổng kết thay đổi schema sau các vấn đề nghiệp vụ

| Bảng | Loại thay đổi | Nội dung |
|---|---|---|
| `users.role` | ALTER | Thêm `'cluster_manager'` vào ENUM |
| `cluster_manager_assignments` | CREATE | Phân công cluster_manager vào cụm rạp |
| `movie_distribution` | CREATE | Admin cấp phép phim → cụm rạp |
| `movies` (trailer) | ALTER | Thêm `trailer_type`, `trailer_file_url`, `trailer_thumbnail_url`, `trailer_duration_sec` |
| `movies` (deal) | ALTER | Thêm `allow_last_minute_deal` |
| `movie_media` | CREATE | Quản lý nhiều file media (trailer, teaser, poster...) |
| `screenings` (deal) | ALTER | Thêm `deal_max_seats`, `deal_seats_sold`, `deal_discount_pct`, **`deal_max_seats_per_user`** ✅ |
| `bookings` | ALTER | Thêm **`cancel_deadline`** — thời hạn hoàn vé tự tính (start_time - 30 phút) ✅ |
| `members` | ALTER | Thêm **`current_year_spent`** xét hạng theo năm + **`tier_updated_at`** ✅ |
| Logic tạo member | THAY ĐỔI | Member chỉ tạo sau **booking đầu tiên confirmed** (không phải khi đăng nhập) ✅ |
| Redis `payment_idempotency` | MỚI | Chống duplicate webhook + xử lý edge case payment về sau khi hold hết hạn ✅ |
