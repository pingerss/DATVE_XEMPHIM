# CHƯƠNG 3: THIẾT KẾ HỆ THỐNG

## 3.1 Mô hình dữ liệu

Hệ thống đặt vé xem phim trực tuyến VieCinema được thiết kế cơ sở dữ liệu quan hệ (RDBMS) trên hệ quản trị cơ sở dữ liệu **MySQL**, đáp ứng chuẩn hóa từ dạng chuẩn 1 (1NF) đến dạng chuẩn 3 (3NF), đảm bảo tính toàn vẹn dữ liệu (ACID) cho toàn bộ các giao dịch tài chính và đặt chỗ.

---

### 3.1.1 Mô hình dữ liệu mức ý niệm (Conceptual Data Model)

Mô hình dữ liệu mức ý niệm xác định toàn bộ 35 thực thể kinh doanh (Entities) trong hệ thống VieCinema và các mối quan hệ (Relationships) bản chất giữa chúng. Mỗi thực thể được trình bày với khóa chính (PK), khóa ngoại (FK) và thuộc tính cốt lõi:

#### Danh mục 35 thực thể chính (Nhóm theo 10 phân hệ nghiệp vụ):

##### NHÓM A: QUẢN LÝ NGƯỜI DÙNG & XÁC THỰC (5 thực thể)
1. **User (Người dùng):** Thông tin tài khoản (Khách hàng, Nhân viên, Quản lý rạp, Admin).
2. **Member (Thành viên):** Thông tin hạng thành viên, tích lũy điểm thưởng và chi tiêu.
3. **RefreshToken (Token phiên):** Lưu trữ token JWT làm mới phiên làm việc.
4. **OtpToken (Mã OTP):** Mã OTP xác thực email/SĐT khi đăng ký và quên mật khẩu.
5. **UserFavorite (Phim yêu thích):** Danh sách phim yêu thích do người dùng lưu.

##### NHÓM B: PHIM & MEDIA (2 thực thể)
6. **Movie (Phim):** Thông tin chi tiết bộ phim (tên, đạo diễn, diễn viên, thể loại, thời lượng, giới hạn độ tuổi).
7. **MovieMedia (Tài nguyên Phim):** Hình ảnh, poster, banner và video trailer của bộ phim.

##### NHÓM C: CƠ SỞ HẠ TẦNG RẠP CHIẾU (4 thực thể)
8. **CinemaCluster (Cụm rạp):** Thông tin chi nhánh cụm rạp chiếu phim (địa chỉ, thành phố, hotline, vị trí).
9. **Cinema (Rạp chiếu):** Các rạp chiếu phim con trực thuộc cụm rạp.
10. **Room (Phòng chiếu):** Phòng chiếu thuộc rạp (2D, 3D, IMAX, 4DX, ScreenX).
11. **Seat (Ghế ngồi):** Vị trí ghế vật lý xếp theo hàng/cột trong phòng chiếu (Standard, VIP, Couple, Disabled).

##### NHÓM D: LỊCH CHIẾU & PHÂN PHỐI (3 thực thể)
12. **Screening (Suất chiếu):** Lịch chiếu của bộ phim tại phòng chiếu vào khung giờ nhất định.
13. **ScreeningSeatPrice (Giá vé suất chiếu):** Thiết lập giá vé tùy chỉnh theo từng loại ghế của suất chiếu.
14. **MovieDistribution (Phân phối phim):** Quyền và lịch phân phối phim cho các cụm rạp.

##### NHÓM E: ĐẶT VÉ & THANH TOÁN (4 thực thể)
15. **Booking (Đơn đặt vé):** Giao dịch đặt vé trực tuyến hoặc trực tiếp tại quầy.
16. **Ticket (Vé điện tử):** Chi tiết chiếc vé cho từng vị trí ghế kèm mã vé (Booking Code) để soát vé.
17. **Payment (Thanh toán):** Lịch sử giao dịch thanh toán qua cổng VNPay/Tiền mặt.
18. **Refund (Hoàn tiền):** Lịch sử yêu cầu và xử lý hoàn tiền hóa đơn.

##### NHÓM F: ĐỒ ĂN THỨC UỐNG F&B (5 thực thể)
19. **FnbCategory (Danh mục F&B):** Phân loại các nhóm đồ ăn thức uống (Bắp, Nước, Combo).
20. **FnbItem (Món F&B):** Chi tiết món ăn, thức uống hoặc gói combo bắp nước.
21. **FnbComboDetail (Chi tiết Combo):** Danh sách các món thành phần cấu tạo nên gói combo.
22. **BookingFnb (F&B đặt kèm):** Số lượng các món F&B được chọn trong đơn hàng.
23. **CinemaFnbStock (Tồn kho F&B):** Số lượng tồn kho và trạng thái bán F&B tại từng rạp.

##### NHÓM G: KHUYẾN MÃI & ĐIỂM THƯỞNG (4 thực thể)
24. **Promotion (Mã khuyến mãi):** Các chương trình mã giảm giá và ưu đãi.
25. **BookingPromotion (KM áp dụng đơn):** Mã khuyến mãi gắn liền với hóa đơn đặt vé.
26. **PromotionUsage (Lịch sử sử dụng KM):** Ghi nhận lượt sử dụng mã giảm giá của từng khách hàng.
27. **PointTransaction (Giao dịch điểm):** Nhật ký cộng/trừ điểm thưởng của thành viên.

##### NHÓM H: PHÂN QUYỀN & NHÂN SỰ (3 thực thể)
28. **ClusterManagerAssignment (Phân công QL Cụm):** Phân quyền người dùng quản lý cụm rạp.
29. **CinemaManagerAssignment (Phân công QL Rạp):** Phân quyền quản lý rạp chiếu phim con.
30. **StaffAssignment (Phân công Nhân viên):** Phân công nhân viên làm việc tại rạp.

##### NHÓM I: ĐÁNH GIÁ & THÔNG BÁO (2 thực thể)
31. **Review (Đánh giá phim):** Điểm chấm và nhận xét bộ phim từ người xem.
32. **Notification (Thông báo):** Thông báo đẩy hệ thống gửi đến người dùng.

##### NHÓM J: BANNER & BÁO CÁO & LOG (3 thực thể)
33. **Banner (Banner quảng cáo):** Banner trình chiếu trên ứng dụng.
34. **RevenueDailySnapshot (Doanh thu hàng ngày):** Dữ liệu ảnh chụp báo cáo doanh thu theo ngày.
35. **AuditLog (Nhật ký hệ thống):** Thao tác ghi vết lịch sử biến động dữ liệu.

---

##### HƯỚNG DẪN VẼ SƠ ĐỒ MÔ HÌNH Ý NIỆM (Copy toàn bộ mã PlantUML dán vào draw.io hoặc Claude Web):

```plantuml
@startuml
skinparam linetype ortho
skinparam classAttributeIconSize 0
hide methods

entity "User" {
  PK  id : INT UNSIGNED
  --
      email : VARCHAR(255)
      phone : VARCHAR(20)
      full_name : VARCHAR(100)
      password_hash : VARCHAR(255)
      role : ENUM
      oauth_provider : ENUM
      oauth_id : VARCHAR(255)
      is_active : BOOLEAN
      is_verified : BOOLEAN
      avatar_url : VARCHAR(500)
      date_of_birth : DATE
      gender : ENUM
      created_at : DATETIME
      updated_at : DATETIME
}

entity "Member" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  --
      points : INT
      tier : ENUM
      total_spent : DECIMAL(15,0)
      current_year_spent : DECIMAL(15,0)
      tier_updated_at : DATE
      tier_expires_at : DATE
}

entity "RefreshToken" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  --
      token_hash : VARCHAR(255)
      device_info : VARCHAR(255)
      ip_address : VARCHAR(45)
      expires_at : DATETIME
      revoked_at : DATETIME
      created_at : DATETIME
}

entity "OtpToken" {
  PK  id : INT UNSIGNED
  --
      identifier : VARCHAR(255)
      token : VARCHAR(10)
      purpose : ENUM
      channel : ENUM
      attempts : INT
      is_used : BOOLEAN
      expires_at : DATETIME
      created_at : DATETIME
}

entity "UserFavorite" {
  PK,FK user_id : INT UNSIGNED
  PK,FK movie_id : INT UNSIGNED
  --
      created_at : DATETIME
}

entity "Movie" {
  PK  id : INT UNSIGNED
  --
      title : VARCHAR(200)
      title_en : VARCHAR(200)
      slug : VARCHAR(250)
      genre : VARCHAR(100)
      sub_genre : VARCHAR(100)
      duration_min : INT
      description : TEXT
      director : VARCHAR(200)
      actors : TEXT
      country : VARCHAR(100)
      language : VARCHAR(50)
      age_limit : INT
      trailer_url : VARCHAR(500)
      poster_url : VARCHAR(500)
      banner_url : VARCHAR(500)
      imdb_rating : DECIMAL(3,1)
      avg_rating : DECIMAL(3,2)
      review_count : INT
      status : ENUM
      release_date : DATE
      end_date : DATE
      created_at : DATETIME
      updated_at : DATETIME
}

entity "MovieMedia" {
  PK  id : INT UNSIGNED
  FK  movie_id : INT UNSIGNED
  --
      media_type : ENUM
      url : VARCHAR(500)
      title : VARCHAR(200)
      is_primary : BOOLEAN
      sort_order : INT
      created_at : DATETIME
}

entity "CinemaCluster" {
  PK  id : INT UNSIGNED
  --
      name : VARCHAR(100)
      slug : VARCHAR(150)
      address : TEXT
      district : VARCHAR(100)
      city : VARCHAR(100)
      hotline : VARCHAR(20)
      image_url : VARCHAR(500)
      images : JSON
      lat : DECIMAL(10,8)
      lng : DECIMAL(11,8)
      amenities : JSON
      is_active : BOOLEAN
      created_at : DATETIME
      updated_at : DATETIME
}

entity "Cinema" {
  PK  id : INT UNSIGNED
  FK  cluster_id : INT UNSIGNED
  --
      name : VARCHAR(150)
      slug : VARCHAR(200)
      address : TEXT
      district : VARCHAR(100)
      city : VARCHAR(100)
      hotline : VARCHAR(20)
      image_url : VARCHAR(500)
      total_screens : INT
      is_active : BOOLEAN
      created_at : DATETIME
      updated_at : DATETIME
}

entity "Room" {
  PK  id : INT UNSIGNED
  FK  cinema_id : INT UNSIGNED
  --
      name : VARCHAR(50)
      type : ENUM
      total_rows : INT
      total_cols : INT
      description : VARCHAR(255)
      is_active : BOOLEAN
}

entity "Seat" {
  PK  id : INT UNSIGNED
  FK  room_id : INT UNSIGNED
  --
      row_label : CHAR(2)
      col_number : INT
      seat_type : ENUM
      price_modifier : DECIMAL(4,2)
      is_active : BOOLEAN
}

entity "Screening" {
  PK  id : INT UNSIGNED
  FK  movie_id : INT UNSIGNED
  FK  room_id : INT UNSIGNED
  --
      start_time : DATETIME
      end_time : DATETIME
      base_price : DECIMAL(12,0)
      is_last_minute_deal : BOOLEAN
      deal_price : DECIMAL(12,0)
      status : ENUM
      created_by : INT UNSIGNED
      created_at : DATETIME
      updated_at : DATETIME
}

entity "ScreeningSeatPrice" {
  PK  id : INT UNSIGNED
  FK  screening_id : INT UNSIGNED
  --
      seat_type : ENUM
      price : DECIMAL(12,0)
}

entity "MovieDistribution" {
  PK  id : INT UNSIGNED
  FK  movie_id : INT UNSIGNED
  FK  cluster_id : INT UNSIGNED
  FK  cinema_id : INT UNSIGNED
  --
      distributed_by : INT UNSIGNED
      valid_from : DATE
      valid_to : DATE
      max_screenings_per_day : INT
      revenue_share_pct : DECIMAL(5,2)
      status : ENUM
      created_at : DATETIME
}

entity "Booking" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  FK  screening_id : INT UNSIGNED
  --
      booking_code : VARCHAR(20)
      status : ENUM
      seats_count : INT
      tickets_amount : DECIMAL(15,0)
      fnb_amount : DECIMAL(15,0)
      discount_amount : DECIMAL(15,0)
      final_amount : DECIMAL(15,0)
      qr_master : TEXT
      booking_channel : ENUM
      customer_name : VARCHAR(100)
      customer_phone : VARCHAR(20)
      booked_by : INT UNSIGNED
      booked_at : DATETIME
      expires_at : DATETIME
      confirmed_at : DATETIME
      cancelled_at : DATETIME
      cancel_reason : VARCHAR(255)
}

entity "Ticket" {
  PK  id : INT UNSIGNED
  FK  booking_id : INT UNSIGNED
  FK  seat_id : INT UNSIGNED
  --
      seat_label : VARCHAR(10)
      seat_type : ENUM
      price : DECIMAL(12,0)
      qr_code : TEXT
      qr_image_url : VARCHAR(500)
      share_token : VARCHAR(100)
      status : ENUM
      is_checked_in : BOOLEAN
      checked_in_by : INT UNSIGNED
      checked_in_at : DATETIME
}

entity "Payment" {
  PK  id : INT UNSIGNED
  FK  booking_id : INT UNSIGNED
  --
      gateway : ENUM
      transaction_id : VARCHAR(100)
      gateway_order_id : VARCHAR(100)
      amount : DECIMAL(15,0)
      currency : CHAR(3)
      status : ENUM
      gateway_status : VARCHAR(50)
      paid_at : DATETIME
      created_at : DATETIME
}

entity "Refund" {
  PK  id : INT UNSIGNED
  FK  booking_id : INT UNSIGNED
  FK  payment_id : INT UNSIGNED
  --
      amount : DECIMAL(15,0)
      reason : VARCHAR(500)
      status : ENUM
      gateway_refund_id : VARCHAR(100)
      processed_by : INT UNSIGNED
      requested_at : DATETIME
      processed_at : DATETIME
}

entity "FnbCategory" {
  PK  id : INT UNSIGNED
  --
      name : VARCHAR(100)
      icon_url : VARCHAR(500)
      sort_order : INT
}

entity "FnbItem" {
  PK  id : INT UNSIGNED
  FK  category_id : INT UNSIGNED
  --
      name : VARCHAR(150)
      description : TEXT
      price : DECIMAL(12,0)
      image_url : VARCHAR(500)
      min_seats : INT
      is_combo : BOOLEAN
      is_featured : BOOLEAN
      is_active : BOOLEAN
      sort_order : INT
}

entity "FnbComboDetail" {
  PK  id : INT UNSIGNED
  FK  combo_id : INT UNSIGNED
  FK  item_id : INT UNSIGNED
  --
      quantity : INT
}

entity "BookingFnb" {
  PK  id : INT UNSIGNED
  FK  booking_id : INT UNSIGNED
  FK  fnb_id : INT UNSIGNED
  --
      quantity : INT
      unit_price : DECIMAL(12,0)
}

entity "CinemaFnbStock" {
  PK  id : INT UNSIGNED
  FK  cinema_id : INT UNSIGNED
  FK  fnb_item_id : INT UNSIGNED
  --
      stock_quantity : INT
      is_active : BOOLEAN
      created_at : DATETIME
}

entity "Promotion" {
  PK  id : INT UNSIGNED
  FK  applicable_movie_id : INT UNSIGNED
  --
      code : VARCHAR(50)
      name : VARCHAR(200)
      description : TEXT
      type : ENUM
      value : DECIMAL(10,2)
      min_seats : INT
      min_booking_amount : DECIMAL(15,0)
      max_discount : DECIMAL(15,0)
      is_member_only : BOOLEAN
      is_active : BOOLEAN
      valid_from : DATETIME
      valid_to : DATETIME
}

entity "BookingPromotion" {
  PK  id : INT UNSIGNED
  FK  booking_id : INT UNSIGNED
  FK  promotion_id : INT UNSIGNED
  --
      discount_amount : DECIMAL(15,0)
}

entity "PromotionUsage" {
  PK  id : INT UNSIGNED
  FK  promotion_id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  FK  booking_id : INT UNSIGNED
  --
      used_at : DATETIME
}

entity "PointTransaction" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  FK  booking_id : INT UNSIGNED
  --
      points_delta : INT
      balance_after : INT
      reason : ENUM
      note : VARCHAR(255)
      created_at : DATETIME
}

entity "ClusterManagerAssignment" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  FK  cluster_id : INT UNSIGNED
  --
      permissions : JSON
      created_at : DATETIME
}

entity "CinemaManagerAssignment" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  FK  cinema_id : INT UNSIGNED
  --
      is_active : BOOLEAN
      assigned_by : INT UNSIGNED
      created_at : DATETIME
}

entity "StaffAssignment" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  FK  cinema_id : INT UNSIGNED
  --
      assigned_by : INT UNSIGNED
      is_active : BOOLEAN
      created_at : DATETIME
}

entity "Review" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  FK  movie_id : INT UNSIGNED
  FK  booking_id : INT UNSIGNED
  --
      rating : TINYINT UNSIGNED
      comment : TEXT
      is_spoiler : BOOLEAN
      is_approved : BOOLEAN
      helpful_count : INT
      created_at : DATETIME
}

entity "Notification" {
  PK  id : INT UNSIGNED
  FK  user_id : INT UNSIGNED
  --
      type : ENUM
      title : VARCHAR(200)
      body : TEXT
      data : JSON
      is_read : BOOLEAN
      created_at : DATETIME
}

entity "Banner" {
  PK  id : INT UNSIGNED
  --
      title : VARCHAR(200)
      image_url : VARCHAR(500)
      mobile_image_url : VARCHAR(500)
      link_url : VARCHAR(500)
      position : INT
      is_active : BOOLEAN
      start_at : DATETIME
      end_at : DATETIME
}

entity "RevenueDailySnapshot" {
  PK  id : INT UNSIGNED
  FK  cluster_id : INT UNSIGNED
  FK  cinema_id : INT UNSIGNED
  FK  movie_id : INT UNSIGNED
  --
      snapshot_date : DATE
      total_bookings : INT
      total_tickets : INT
      ticket_revenue : DECIMAL(15,0)
      fnb_revenue : DECIMAL(15,0)
      net_revenue : DECIMAL(15,0)
}

entity "AuditLog" {
  PK  id : BIGINT UNSIGNED
  FK  user_id : INT UNSIGNED
  --
      action : VARCHAR(100)
      target_table : VARCHAR(50)
      target_id : INT
      old_values : JSON
      new_values : JSON
      ip_address : VARCHAR(45)
      created_at : DATETIME
}

' --- Relationships ---
User ||--o| Member
User ||--o{ RefreshToken
User ||--o{ OtpToken
User ||--o{ UserFavorite
Movie ||--o{ UserFavorite
Movie ||--o{ MovieMedia
CinemaCluster ||--o{ Cinema
Cinema ||--o{ Room
Room ||--o{ Seat
Room ||--o{ Screening
Movie ||--o{ Screening
Screening ||--o{ ScreeningSeatPrice
Movie ||--o{ MovieDistribution
CinemaCluster ||--o{ MovieDistribution
Cinema ||--o{ MovieDistribution
User ||--o{ Booking
Screening ||--o{ Booking
Booking ||--o{ Ticket
Seat ||--o{ Ticket
Booking ||--|| Payment
Booking ||--o{ Refund
Payment ||--o{ Refund
FnbCategory ||--o{ FnbItem
FnbItem ||--o{ FnbComboDetail
Booking ||--o{ BookingFnb
FnbItem ||--o{ BookingFnb
Cinema ||--o{ CinemaFnbStock
FnbItem ||--o{ CinemaFnbStock
Movie ||--o{ Promotion
Booking ||--o{ BookingPromotion
Promotion ||--o{ BookingPromotion
Promotion ||--o{ PromotionUsage
User ||--o{ PromotionUsage
Booking ||--o{ PromotionUsage
User ||--o{ PointTransaction
Booking ||--o{ PointTransaction
User ||--o{ ClusterManagerAssignment
CinemaCluster ||--o{ ClusterManagerAssignment
User ||--o{ CinemaManagerAssignment
Cinema ||--o{ CinemaManagerAssignment
User ||--o{ StaffAssignment
Cinema ||--o{ StaffAssignment
User ||--o{ Review
Movie ||--o{ Review
User ||--o{ Notification
CinemaCluster ||--o{ RevenueDailySnapshot
Cinema ||--o{ RevenueDailySnapshot
Movie ||--o{ RevenueDailySnapshot
User ||--o{ AuditLog

@enduml
```

---

### 3.1.2 Mô hình dữ liệu mức luận lý (Logical Data Model)

Mô hình dữ liệu mức luận lý biểu diễn hệ thống dưới dạng **Sơ đồ lớp (Class Diagram)** với đầy đủ 35 lớp tương ứng với các bảng cơ sở dữ liệu. Mỗi lớp bao gồm đầy đủ Thuộc tính (Attributes) kèm kiểu dữ liệu và Phương thức (Methods/Operations) xử lý nghiệp vụ liên quan.

---

##### HƯỚNG DẪN VẼ SƠ ĐỒ MÔ HÌNH LUẬN LÝ (Copy toàn bộ mã PlantUML dán vào draw.io hoặc Claude Web):

```plantuml
@startuml
skinparam linetype ortho
skinparam classAttributeIconSize 0

class User {
  +id : int unsigned
  +email : varchar
  +phone : varchar
  +full_name : varchar
  +password_hash : varchar
  +role : enum
  +oauth_provider : enum
  +oauth_id : varchar
  +is_active : boolean
  +is_verified : boolean
  +avatar_url : varchar
  +date_of_birth : date
  +gender : enum
  +created_at : datetime
  +updated_at : datetime
  --
  +comparePassword(plainPassword)
  +toPublicJSON()
  +register(email, phone, password)
  +login(email, password)
  +loginGoogle(oauth_id)
  +updateProfile(data)
  +changePassword(oldPwd, newPwd)
  +forgotPassword(email)
  +resetPassword(token, newPwd)
}

class Member {
  +id : int unsigned
  +user_id : int unsigned
  +points : int
  +tier : enum
  +total_spent : decimal
  +current_year_spent : decimal
  +tier_updated_at : date
  +tier_expires_at : date
  --
  +calculateTier()
  +addPoints(amount)
  +deductPoints(amount)
  +getMemberInfo(userId)
}

class RefreshToken {
  +id : int unsigned
  +user_id : int unsigned
  +token_hash : varchar
  +device_info : varchar
  +ip_address : varchar
  +expires_at : datetime
  +revoked_at : datetime
  +created_at : datetime
  --
  +isValid()
  +createToken(userId, device)
  +revokeToken(tokenId)
}

class OtpToken {
  +id : int unsigned
  +identifier : varchar
  +token : varchar
  +purpose : enum
  +channel : enum
  +attempts : int
  +is_used : boolean
  +expires_at : datetime
  --
  +isExpired()
  +isMaxAttempts()
  +generateOTP(identifier, purpose)
  +verifyOTP(identifier, code)
}

class UserFavorite {
  +user_id : int unsigned
  +movie_id : int unsigned
  +created_at : datetime
  --
  +addFavorite(userId, movieId)
  +removeFavorite(userId, movieId)
  +getUserFavorites(userId)
}

class Movie {
  +id : int unsigned
  +title : varchar
  +title_en : varchar
  +slug : varchar
  +genre : varchar
  +duration_min : int
  +description : text
  +director : varchar
  +actors : text
  +country : varchar
  +age_limit : int
  +trailer_url : varchar
  +poster_url : varchar
  +banner_url : varchar
  +avg_rating : decimal
  +review_count : int
  +status : enum
  +release_date : date
  +created_at : datetime
  --
  +getAllMovies(filters)
  +getMovieBySlug(slug)
  +createMovie(data, posterFile)
  +updateMovie(id, data, posterFile)
  +deleteMovie(id)
  +uploadPosterCloudinary(file)
}

class MovieMedia {
  +id : int unsigned
  +movie_id : int unsigned
  +media_type : enum
  +url : varchar
  +title : varchar
  +is_primary : boolean
  +sort_order : int
  --
  +addMedia(movieId, data)
  +getMediaByMovie(movieId)
  +deleteMedia(id)
}

class CinemaCluster {
  +id : int unsigned
  +name : varchar
  +slug : varchar
  +address : text
  +district : varchar
  +city : varchar
  +hotline : varchar
  +image_url : varchar
  +is_active : boolean
  +created_at : datetime
  --
  +getAllClusters()
  +createCluster(data)
  +updateCluster(id, data)
  +toggleClusterStatus(id)
}

class Cinema {
  +id : int unsigned
  +cluster_id : int unsigned
  +name : varchar
  +slug : varchar
  +address : text
  +district : varchar
  +hotline : varchar
  +image_url : varchar
  +total_screens : int
  +is_active : boolean
  --
  +getCinemasByCluster(clusterId)
  +getCinemaBySlug(slug)
  +createCinema(data, imageFile)
  +updateCinema(id, data)
  +deleteCinema(id)
}

class Room {
  +id : int unsigned
  +cinema_id : int unsigned
  +name : varchar
  +type : enum
  +total_rows : int
  +total_cols : int
  +description : varchar
  +is_active : boolean
  --
  +getRoomsByCinema(cinemaId)
  +createRoom(cinemaId, data)
  +generateSeats(roomId, config)
}

class Seat {
  +id : int unsigned
  +room_id : int unsigned
  +row_label : char
  +col_number : int
  +seat_type : enum
  +price_modifier : decimal
  +is_active : boolean
  --
  +getSeatsByRoom(roomId)
  +getSeatMap(screeningId)
  +checkSeatAvailability(seatId)
}

class Screening {
  +id : int unsigned
  +movie_id : int unsigned
  +room_id : int unsigned
  +start_time : datetime
  +end_time : datetime
  +base_price : decimal
  +is_last_minute_deal : boolean
  +deal_price : decimal
  +status : enum
  +created_by : int unsigned
  --
  +getScreeningsByMovie(movieId)
  +getScreeningsByCinema(cinemaId)
  +createScreening(data)
  +checkTimeConflict(roomId, start, end)
  +cancelScreening(id, reason)
}

class ScreeningSeatPrice {
  +id : int unsigned
  +screening_id : int unsigned
  +seat_type : enum
  +price : decimal
  --
  +setSeatPrice(screeningId, seatType, price)
  +getSeatPrices(screeningId)
}

class MovieDistribution {
  +id : int unsigned
  +movie_id : int unsigned
  +cluster_id : int unsigned
  +cinema_id : int unsigned
  +distributed_by : int unsigned
  +valid_from : date
  +valid_to : date
  +status : enum
  --
  +distributeMovie(data)
  +suspendDistribution(id, reason)
  +getDistributionsByCluster(clusterId)
}

class Booking {
  +id : int unsigned
  +booking_code : varchar
  +user_id : int unsigned
  +screening_id : int unsigned
  +status : enum
  +seats_count : int
  +tickets_amount : decimal
  +fnb_amount : decimal
  +discount_amount : decimal
  +final_amount : decimal
  +qr_master : text
  +booking_channel : enum
  +customer_name : varchar
  +customer_phone : varchar
  +booked_by : int unsigned
  +booked_at : datetime
  +expires_at : datetime
  --
  +createBooking(userId, screeningId, seatIds)
  +createWalkInBooking(staffId, data)
  +getUserBookings(userId)
  +getBookingDetail(bookingId)
  +cancelBooking(bookingId, reason)
  +confirmBooking(bookingId)
}

class Ticket {
  +id : int unsigned
  +booking_id : int unsigned
  +seat_id : int unsigned
  +seat_label : varchar
  +seat_type : enum
  +price : decimal
  +qr_code : text
  +qr_image_url : varchar
  +share_token : varchar
  +status : enum
  +is_checked_in : boolean
  +checked_in_by : int unsigned
  +checked_in_at : datetime
  --
  +generateTickets(bookingId, seats)
  +generateQRCode(ticketData)
  +checkInTicket(ticketId, staffId)
  +lookupTicket(bookingCode)
}

class Payment {
  +id : int unsigned
  +booking_id : int unsigned
  +gateway : enum
  +transaction_id : varchar
  +gateway_order_id : varchar
  +amount : decimal
  +currency : char
  +status : enum
  +paid_at : datetime
  --
  +createVnpayPaymentUrl(bookingId)
  +handleVnpayIPN(queryParams)
  +verifyHmacSHA512(data, checksum)
  +sendEmailWithPDF(userId, booking)
}

class Refund {
  +id : int unsigned
  +booking_id : int unsigned
  +payment_id : int unsigned
  +amount : decimal
  +reason : varchar
  +status : enum
  +processed_by : int unsigned
  +requested_at : datetime
  --
  +requestRefund(bookingId, reason)
  +approveRefund(refundId, staffId)
  +rejectRefund(refundId, reason)
}

class FnbCategory {
  +id : int unsigned
  +name : varchar
  +icon_url : varchar
  +sort_order : int
  --
  +getAllCategories()
  +createCategory(data)
}

class FnbItem {
  +id : int unsigned
  +category_id : int unsigned
  +name : varchar
  +description : text
  +price : decimal
  +image_url : varchar
  +is_combo : boolean
  +is_active : boolean
  --
  +getFnbItems()
  +createFnbItem(data, imageFile)
  +updateFnbItem(id, data)
  +deleteFnbItem(id)
}

class FnbComboDetail {
  +id : int unsigned
  +combo_id : int unsigned
  +item_id : int unsigned
  +quantity : int
  --
  +addComboItem(comboId, itemId, qty)
  +getComboDetails(comboId)
}

class BookingFnb {
  +id : int unsigned
  +booking_id : int unsigned
  +fnb_id : int unsigned
  +quantity : int
  +unit_price : decimal
  --
  +addFnbToBooking(bookingId, fnbId, qty)
  +getFnbByBooking(bookingId)
}

class CinemaFnbStock {
  +id : int unsigned
  +cinema_id : int unsigned
  +fnb_item_id : int unsigned
  +stock_quantity : int
  +is_active : boolean
  --
  +updateStock(cinemaId, fnbId, qty)
  +getStockByCinema(cinemaId)
}

class Promotion {
  +id : int unsigned
  +code : varchar
  +name : varchar
  +type : enum
  +value : decimal
  +min_booking_amount : decimal
  +max_discount : decimal
  +is_active : boolean
  +valid_from : datetime
  +valid_to : datetime
  --
  +validatePromoCode(code, bookingAmount)
  +createPromotion(data)
  +getPromotions()
}

class BookingPromotion {
  +id : int unsigned
  +booking_id : int unsigned
  +promotion_id : int unsigned
  +discount_amount : decimal
  --
  +applyPromoToBooking(bookingId, promoId)
}

class PromotionUsage {
  +id : int unsigned
  +promotion_id : int unsigned
  +user_id : int unsigned
  +booking_id : int unsigned
  +used_at : datetime
  --
  +recordUsage(promoId, userId, bookingId)
}

class PointTransaction {
  +id : int unsigned
  +user_id : int unsigned
  +booking_id : int unsigned
  +points_delta : int
  +balance_after : int
  +reason : enum
  +created_at : datetime
  --
  +logTransaction(userId, pointsDelta, reason)
  +getUserPointHistory(userId)
}

class ClusterManagerAssignment {
  +id : int unsigned
  +user_id : int unsigned
  +cluster_id : int unsigned
  +permissions : json
  +created_at : datetime
  --
  +assignClusterManager(userId, clusterId)
}

class CinemaManagerAssignment {
  +id : int unsigned
  +user_id : int unsigned
  +cinema_id : int unsigned
  +is_active : boolean
  +assigned_by : int unsigned
  --
  +assignCinemaManager(userId, cinemaId)
}

class StaffAssignment {
  +id : int unsigned
  +user_id : int unsigned
  +cinema_id : int unsigned
  +assigned_by : int unsigned
  +is_active : boolean
  --
  +assignStaff(userId, cinemaId)
  +getStaffByCinema(cinemaId)
}

class Review {
  +id : int unsigned
  +user_id : int unsigned
  +movie_id : int unsigned
  +booking_id : int unsigned
  +rating : tinyint
  +comment : text
  +is_approved : boolean
  --
  +createReview(data)
  +approveReview(reviewId)
  +getReviewsByMovie(movieId)
}

class Notification {
  +id : int unsigned
  +user_id : int unsigned
  +type : enum
  +title : varchar
  +body : text
  +is_read : boolean
  +created_at : datetime
  --
  +sendNotification(userId, title, body, type)
  +markAsRead(notificationId)
  +getUserNotifications(userId)
}

class Banner {
  +id : int unsigned
  +title : varchar
  +image_url : varchar
  +link_url : varchar
  +position : int
  +is_active : boolean
  --
  +getActiveBanners()
  +createBanner(data)
}

class RevenueDailySnapshot {
  +id : int unsigned
  +snapshot_date : date
  +cluster_id : int unsigned
  +cinema_id : int unsigned
  +movie_id : int unsigned
  +ticket_revenue : decimal
  +fnb_revenue : decimal
  +net_revenue : decimal
  --
  +generateDailySnapshot(date)
  +getRevenueReport(startDate, endDate)
}

class AuditLog {
  +id : bigint unsigned
  +user_id : int unsigned
  +action : varchar
  +target_table : varchar
  +target_id : int
  +old_values : json
  +new_values : json
  +ip_address : varchar
  +created_at : datetime
  --
  +recordLog(action, table, targetId, oldVal, newVal)
}

' --- Relationships ---
User "1" -- "0..1" Member
User "1" -- "0..*" RefreshToken
User "1" -- "0..*" OtpToken
User "1" -- "0..*" UserFavorite
Movie "1" -- "0..*" UserFavorite
Movie "1" -- "0..*" MovieMedia
CinemaCluster "1" -- "1..*" Cinema
Cinema "1" -- "1..*" Room
Room "1" -- "1..*" Seat
Room "1" -- "0..*" Screening
Movie "1" -- "0..*" Screening
Screening "1" -- "0..*" ScreeningSeatPrice
Movie "1" -- "0..*" MovieDistribution
CinemaCluster "1" -- "0..*" MovieDistribution
User "1" -- "0..*" Booking
Screening "1" -- "0..*" Booking
Booking "1" -- "1..*" Ticket
Seat "1" -- "0..*" Ticket
Booking "1" -- "1" Payment
Booking "1" -- "0..*" Refund
Payment "1" -- "0..*" Refund
FnbCategory "1" -- "0..*" FnbItem
FnbItem "1" -- "0..*" FnbComboDetail
Booking "1" -- "0..*" BookingFnb
FnbItem "1" -- "0..*" BookingFnb
Cinema "1" -- "0..*" CinemaFnbStock
FnbItem "1" -- "0..*" CinemaFnbStock
Movie "0..1" -- "0..*" Promotion
Booking "1" -- "0..*" BookingPromotion
Promotion "1" -- "0..*" BookingPromotion
Promotion "1" -- "0..*" PromotionUsage
User "1" -- "0..*" PromotionUsage
User "1" -- "0..*" PointTransaction
User "1" -- "0..*" ClusterManagerAssignment
User "1" -- "0..*" CinemaManagerAssignment
User "1" -- "0..*" StaffAssignment
User "1" -- "0..*" Review
Movie "1" -- "0..*" Review
User "1" -- "0..*" Notification
CinemaCluster "1" -- "0..*" RevenueDailySnapshot
Movie "1" -- "0..*" RevenueDailySnapshot
User "0..1" -- "0..*" AuditLog

@enduml
```


---

### 3.1.3 Mô hình dữ liệu mức vật lý (Physical Data Model / Data Dictionary)

Dưới đây là bảng đặc tả chi tiết các trường dữ liệu cho **toàn bộ 36 bảng** cơ sở dữ liệu trong hệ thống MySQL của VieCinema, được nhóm theo chức năng nghiệp vụ:

---

#### **NHÓM A: QUẢN LÝ NGƯỜI DÙNG & XÁC THỰC (5 bảng)**

#### 1. Bảng `users` (Tài khoản người dùng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã định danh người dùng |
| `email` | VARCHAR(255) | UNIQUE, NULL | Email đăng ký / nhận vé |
| `phone` | VARCHAR(20) | UNIQUE, NULL | Số điện thoại |
| `full_name` | VARCHAR(100) | NOT NULL | Họ và tên |
| `password_hash` | VARCHAR(255) | NULL | Mật khẩu mã hóa Bcrypt (NULL nếu OAuth) |
| `role` | ENUM('dev','investor','cluster_manager','cinema_manager','cinema_staff','customer') | DEFAULT 'customer' | Vai trò |
| `oauth_provider` | ENUM('local','google','facebook') | DEFAULT 'local' | Phương thức xác thực |
| `oauth_id` | VARCHAR(255) | NULL | Mã định danh OAuth |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái hoạt động / Bị khóa |
| `is_verified` | BOOLEAN | DEFAULT FALSE | Đã xác minh email OTP |
| `avatar_url` | VARCHAR(500) | NULL | Ảnh đại diện Cloudinary |
| `date_of_birth` | DATE | NULL | Ngày sinh |
| `gender` | ENUM('male','female','other') | NULL | Giới tính |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |
| `updated_at` | DATETIME | ON UPDATE CURRENT_TIMESTAMP | Ngày cập nhật |

#### 2. Bảng `members` (Thành viên & Tích điểm)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã thành viên |
| `user_id` | INT UNSIGNED | FK → users(id), UNIQUE | Tài khoản liên kết |
| `points` | INT | DEFAULT 0 | Số điểm tích lũy hiện tại |
| `tier` | ENUM('silver','gold','platinum') | DEFAULT 'silver' | Hạng thành viên |
| `total_spent` | DECIMAL(15,0) | DEFAULT 0 | Tổng chi tiêu toàn thời gian (VNĐ) |
| `current_year_spent` | DECIMAL(15,0) | DEFAULT 0 | Chi tiêu trong năm hiện tại (VNĐ) |
| `tier_updated_at` | DATE | NULL | Ngày cập nhật hạng thành viên |
| `tier_expires_at` | DATE | NULL | Ngày hết hạn hạng thành viên |

#### 3. Bảng `refresh_tokens` (Token làm mới phiên đăng nhập)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã token |
| `user_id` | INT UNSIGNED | FK → users(id) | Tài khoản sở hữu token |
| `token_hash` | VARCHAR(255) | NOT NULL | Giá trị token đã hash |
| `device_info` | VARCHAR(255) | NULL | Thông tin thiết bị đăng nhập |
| `ip_address` | VARCHAR(45) | NULL | Địa chỉ IP |
| `expires_at` | DATETIME | NOT NULL | Thời hạn hiệu lực (7 ngày) |
| `revoked_at` | DATETIME | NULL | Thời điểm thu hồi (Logout) |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

#### 4. Bảng `otp_tokens` (Mã OTP xác thực)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã OTP |
| `identifier` | VARCHAR(255) | NOT NULL | Email hoặc SĐT nhận OTP |
| `token` | VARCHAR(10) | NOT NULL | Mã OTP 6 số |
| `purpose` | ENUM('register','forgot_password','verify_email','verify_phone','login') | NOT NULL | Mục đích sử dụng |
| `channel` | ENUM('email','sms') | NOT NULL | Kênh gửi OTP |
| `attempts` | INT | DEFAULT 0 | Số lần nhập sai |
| `is_used` | BOOLEAN | DEFAULT FALSE | Đã sử dụng chưa |
| `expires_at` | DATETIME | NOT NULL | Thời hạn hiệu lực (5 phút) |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

#### 5. Bảng `user_favorites` (Phim yêu thích)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `user_id` | INT UNSIGNED | PK, FK → users(id) | Người dùng |
| `movie_id` | INT UNSIGNED | PK, FK → movies(id) | Phim yêu thích |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày thêm vào yêu thích |

---

#### **NHÓM B: QUẢN LÝ PHIM & MEDIA (2 bảng)**

#### 6. Bảng `movies` (Danh mục Phim)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã phim |
| `title` | VARCHAR(200) | NOT NULL | Tên phim tiếng Việt |
| `title_en` | VARCHAR(200) | NULL | Tên phim tiếng Anh |
| `slug` | VARCHAR(250) | UNIQUE, NOT NULL | Đường dẫn URL thân thiện |
| `genre` | VARCHAR(100) | NOT NULL | Thể loại chính |
| `sub_genre` | VARCHAR(100) | NULL | Thể loại phụ |
| `duration_min` | INT | NOT NULL | Thời lượng (phút) |
| `description` | TEXT | NULL | Mô tả nội dung |
| `director` | VARCHAR(200) | NULL | Đạo diễn |
| `actors` | TEXT | NULL | Diễn viên |
| `country` | VARCHAR(100) | NULL | Quốc gia sản xuất |
| `language` | VARCHAR(50) | NULL | Ngôn ngữ |
| `age_limit` | INT | DEFAULT 0 | Giới hạn tuổi (0=P, 13=T13, 16=T16, 18=T18) |
| `trailer_url` | VARCHAR(500) | NULL | Link YouTube trailer |
| `poster_url` | VARCHAR(500) | NULL | Poster trên Cloudinary |
| `banner_url` | VARCHAR(500) | NULL | Banner trên Cloudinary |
| `imdb_rating` | DECIMAL(3,1) | NULL | Điểm IMDB |
| `avg_rating` | DECIMAL(3,2) | DEFAULT 0 | Điểm đánh giá trung bình |
| `review_count` | INT | DEFAULT 0 | Số lượt đánh giá |
| `status` | ENUM('coming_soon','now_showing','ended','hidden') | DEFAULT 'coming_soon' | Trạng thái |
| `release_date` | DATE | NULL | Ngày khởi chiếu |
| `end_date` | DATE | NULL | Ngày kết thúc |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |
| `updated_at` | DATETIME | ON UPDATE CURRENT_TIMESTAMP | Ngày cập nhật |

#### 7. Bảng `movie_media` (Tài nguyên đa phương tiện Phim)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã media |
| `movie_id` | INT UNSIGNED | FK → movies(id) | Thuộc phim nào |
| `media_type` | ENUM('trailer','teaser','clip','image','poster') | NOT NULL | Loại media |
| `url` | VARCHAR(500) | NOT NULL | Đường dẫn tài nguyên |
| `title` | VARCHAR(200) | NULL | Tiêu đề media |
| `is_primary` | BOOLEAN | DEFAULT FALSE | Đánh dấu media chính |
| `sort_order` | INT | DEFAULT 0 | Thứ tự hiển thị |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

---

#### **NHÓM C: QUẢN LÝ RẠP CHIẾU & CƠ SỞ HẠ TẦNG (4 bảng)**

#### 8. Bảng `cinema_clusters` (Cụm rạp)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã cụm rạp |
| `name` | VARCHAR(100) | NOT NULL | Tên cụm rạp |
| `slug` | VARCHAR(150) | UNIQUE, NOT NULL | Đường dẫn URL |
| `address` | TEXT | NOT NULL | Địa chỉ chi tiết |
| `district` | VARCHAR(100) | NOT NULL | Quận / Huyện |
| `city` | VARCHAR(100) | NOT NULL | Thành phố |
| `hotline` | VARCHAR(20) | NULL | Đường dây nóng |
| `image_url` | VARCHAR(500) | NULL | Ảnh đại diện Cloudinary |
| `images` | JSON | NULL | Danh sách ảnh phụ |
| `lat` | DECIMAL(10,8) | NULL | Vĩ độ (bản đồ) |
| `lng` | DECIMAL(11,8) | NULL | Kinh độ (bản đồ) |
| `amenities` | JSON | NULL | Tiện ích (Parking, Wifi...) |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái hoạt động |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |
| `updated_at` | DATETIME | ON UPDATE CURRENT_TIMESTAMP | Ngày cập nhật |

#### 9. Bảng `cinemas` (Rạp chiếu phim)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã rạp chiếu |
| `cluster_id` | INT UNSIGNED | FK → cinema_clusters(id) | Thuộc cụm rạp |
| `name` | VARCHAR(150) | NOT NULL | Tên rạp chiếu |
| `slug` | VARCHAR(200) | UNIQUE, NOT NULL | Đường dẫn URL |
| `address` | TEXT | NOT NULL | Địa chỉ |
| `district` | VARCHAR(100) | NOT NULL | Quận / Huyện |
| `city` | VARCHAR(100) | NOT NULL | Thành phố |
| `hotline` | VARCHAR(20) | NULL | Số điện thoại |
| `image_url` | VARCHAR(500) | NULL | Ảnh Cloudinary |
| `total_screens` | INT | DEFAULT 0 | Tổng số phòng chiếu |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái hoạt động |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |
| `updated_at` | DATETIME | ON UPDATE CURRENT_TIMESTAMP | Ngày cập nhật |

#### 10. Bảng `rooms` (Phòng chiếu)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã phòng chiếu |
| `cinema_id` | INT UNSIGNED | FK → cinemas(id) | Thuộc rạp chiếu |
| `name` | VARCHAR(50) | NOT NULL | Tên phòng (VD: Phòng 01, IMAX 02) |
| `type` | ENUM('2D','3D','IMAX','4DX','SCREENX') | DEFAULT '2D' | Loại phòng |
| `total_rows` | INT | NOT NULL | Số hàng ghế |
| `total_cols` | INT | NOT NULL | Số cột ghế |
| `description` | VARCHAR(255) | NULL | Mô tả phòng chiếu |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái |

#### 11. Bảng `seats` (Ghế ngồi)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã ghế |
| `room_id` | INT UNSIGNED | FK → rooms(id) | Thuộc phòng chiếu |
| `row_label` | CHAR(2) | NOT NULL | Hàng ghế (A, B, C...) |
| `col_number` | INT | NOT NULL | Số ghế trong hàng |
| `seat_type` | ENUM('standard','vip','couple','disabled') | DEFAULT 'standard' | Loại ghế |
| `price_modifier` | DECIMAL(4,2) | DEFAULT 1.00 | Hệ số nhân giá (VIP=1.5, Couple=2.0) |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái |

---

#### **NHÓM D: LỊCH CHIẾU & PHÂN PHỐI PHIM (3 bảng)**

#### 12. Bảng `screenings` (Suất chiếu)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã suất chiếu |
| `movie_id` | INT UNSIGNED | FK → movies(id) | Phim được chiếu |
| `room_id` | INT UNSIGNED | FK → rooms(id) | Phòng chiếu |
| `start_time` | DATETIME | NOT NULL | Ngày giờ bắt đầu |
| `end_time` | DATETIME | NOT NULL | Ngày giờ kết thúc (tự tính) |
| `base_price` | DECIMAL(12,0) | NOT NULL | Giá vé cơ bản (VNĐ) |
| `is_last_minute_deal` | BOOLEAN | DEFAULT FALSE | Có bật giá ưu đãi phút cuối |
| `deal_price` | DECIMAL(12,0) | NULL | Giá ưu đãi phút cuối |
| `deal_threshold_pct` | INT | NULL | Ngưỡng % ghế trống kích hoạt deal |
| `deal_window_min` | INT | NULL | Số phút trước giờ chiếu bắt đầu deal |
| `status` | ENUM('scheduled','ongoing','finished','cancelled') | DEFAULT 'scheduled' | Trạng thái |
| `cancelled_reason` | VARCHAR(255) | NULL | Lý do hủy |
| `created_by` | INT UNSIGNED | NULL | Người tạo |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |
| `updated_at` | DATETIME | ON UPDATE CURRENT_TIMESTAMP | Ngày cập nhật |

#### 13. Bảng `screening_seat_prices` (Giá vé theo loại ghế của suất chiếu)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã bản ghi giá |
| `screening_id` | INT UNSIGNED | FK → screenings(id) | Thuộc suất chiếu |
| `seat_type` | ENUM('standard','vip','couple','disabled') | NOT NULL | Loại ghế áp dụng |
| `price` | DECIMAL(12,0) | NOT NULL | Giá vé cho loại ghế này (VNĐ) |

#### 14. Bảng `movie_distribution` (Phân phối Phim cho Cụm rạp)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã phân phối |
| `movie_id` | INT UNSIGNED | FK → movies(id) | Phim được phân phối |
| `cluster_id` | INT UNSIGNED | FK → cinema_clusters(id) | Cụm rạp nhận phim |
| `cinema_id` | INT UNSIGNED | FK → cinemas(id), NULL | Rạp cụ thể (nếu có) |
| `distributed_by` | INT UNSIGNED | FK → users(id) | Người thực hiện phân phối |
| `valid_from` | DATE | NOT NULL | Ngày bắt đầu hiệu lực |
| `valid_to` | DATE | NOT NULL | Ngày hết hạn phân phối |
| `max_screenings_per_day` | INT | NULL | Giới hạn số suất/ngày |
| `revenue_share_pct` | DECIMAL(5,2) | NULL | Tỷ lệ chia doanh thu (%) |
| `status` | ENUM('active','suspended','expired') | DEFAULT 'active' | Trạng thái |
| `suspended_at` | DATETIME | NULL | Thời điểm đình chỉ |
| `suspended_by` | INT UNSIGNED | NULL | Người đình chỉ |
| `suspend_reason` | VARCHAR(255) | NULL | Lý do đình chỉ |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

---

#### **NHÓM E: ĐẶT VÉ & THANH TOÁN (4 bảng)**

#### 15. Bảng `bookings` (Đơn đặt vé)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã đơn đặt vé |
| `booking_code` | VARCHAR(20) | UNIQUE, NOT NULL | Mã Booking (VD: VIE892341) |
| `user_id` | INT UNSIGNED | FK → users(id) | Người đặt vé |
| `screening_id` | INT UNSIGNED | FK → screenings(id) | Suất chiếu |
| `status` | ENUM('pending','confirmed','cancelled','expired','refunded') | DEFAULT 'pending' | Trạng thái đơn |
| `seats_count` | INT | NOT NULL, DEFAULT 0 | Số lượng ghế |
| `tickets_amount` | DECIMAL(15,0) | DEFAULT 0 | Tổng tiền vé |
| `fnb_amount` | DECIMAL(15,0) | DEFAULT 0 | Tổng tiền F&B |
| `discount_amount` | DECIMAL(15,0) | DEFAULT 0 | Tổng giảm giá |
| `final_amount` | DECIMAL(15,0) | DEFAULT 0 | Tổng thanh toán cuối |
| `qr_master` | TEXT | NULL | Mã QR tổng hợp (Dự phòng/Không dùng) |
| `booking_channel` | ENUM('online','counter') | DEFAULT 'online' | Kênh đặt (Online / Quầy) |
| `customer_name` | VARCHAR(100) | NULL | Tên khách (kênh quầy) |
| `customer_phone` | VARCHAR(20) | NULL | SĐT khách (kênh quầy) |
| `booked_by` | INT UNSIGNED | NULL | Nhân viên tạo đơn (kênh quầy) |
| `booked_at` | DATETIME | DEFAULT NOW() | Thời điểm tạo đơn |
| `expires_at` | DATETIME | NOT NULL | Hết hạn giữ ghế (15 phút) |
| `cancel_deadline` | DATETIME | NULL | Hạn chót hủy vé |
| `confirmed_at` | DATETIME | NULL | Thời điểm xác nhận |
| `cancelled_at` | DATETIME | NULL | Thời điểm hủy |
| `cancel_reason` | VARCHAR(255) | NULL | Lý do hủy |
| `cancelled_by` | INT UNSIGNED | NULL | Người hủy |

#### 16. Bảng `tickets` (Vé điện tử)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã vé |
| `booking_id` | INT UNSIGNED | FK → bookings(id) | Thuộc đơn đặt vé |
| `seat_id` | INT UNSIGNED | FK → seats(id) | Ghế cụ thể |
| `seat_label` | VARCHAR(10) | NOT NULL | Nhãn ghế (VD: A5, H08) |
| `seat_type` | ENUM('standard','vip','couple','disabled') | NOT NULL | Loại ghế |
| `price` | DECIMAL(12,0) | NOT NULL | Giá vé (VNĐ) |
| `qr_code` | TEXT | NULL | Dữ liệu sinh QR (Dự phòng/Không dùng) |
| `qr_image_url` | VARCHAR(500) | NULL | Ảnh QR trên Cloud (Dự phòng/Không dùng) |
| `share_token` | VARCHAR(100) | UNIQUE, NULL | Token chia sẻ vé |
| `status` | ENUM('active','used','cancelled','transferred') | DEFAULT 'active' | Trạng thái |
| `is_checked_in` | BOOLEAN | DEFAULT FALSE | Đã soát vé chưa |
| `checked_in_by` | INT UNSIGNED | FK → users(id) | Staff soát vé |
| `checked_in_at` | DATETIME | NULL | Thời điểm check-in |

#### 17. Bảng `payments` (Lịch sử thanh toán)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã thanh toán |
| `booking_id` | INT UNSIGNED | FK → bookings(id), UNIQUE | Đơn hàng (1:1) |
| `gateway` | ENUM('vnpay','momo','zalopay','cash','bank_transfer') | NOT NULL | Cổng thanh toán |
| `transaction_id` | VARCHAR(100) | UNIQUE, NULL | Mã giao dịch VNPay |
| `gateway_order_id` | VARCHAR(100) | NULL | Mã đơn hàng VNPay (vnp_TxnRef) |
| `amount` | DECIMAL(15,0) | NOT NULL | Số tiền (VNĐ) |
| `currency` | CHAR(3) | DEFAULT 'VND' | Đơn vị tiền |
| `status` | ENUM('pending','success','failed','refunded') | DEFAULT 'pending' | Trạng thái |
| `gateway_status` | VARCHAR(50) | NULL | Mã từ VNPay (00=OK) |
| `payload_request` | JSON | NULL | Dữ liệu gửi lên VNPay |
| `payload_response` | JSON | NULL | Dữ liệu VNPay trả về |
| `paid_at` | DATETIME | NULL | Thời điểm thanh toán |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

#### 18. Bảng `refunds` (Hoàn tiền)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã hoàn tiền |
| `booking_id` | INT UNSIGNED | FK → bookings(id) | Đơn hàng hoàn |
| `payment_id` | INT UNSIGNED | FK → payments(id) | Giao dịch gốc |
| `amount` | DECIMAL(15,0) | NOT NULL | Số tiền hoàn (VNĐ) |
| `reason` | VARCHAR(500) | NULL | Lý do hoàn tiền |
| `status` | ENUM('pending','approved','rejected','processed') | DEFAULT 'pending' | Trạng thái |
| `gateway_refund_id` | VARCHAR(100) | NULL | Mã hoàn tiền từ VNPay |
| `processed_by` | INT UNSIGNED | FK → users(id) | Người duyệt hoàn |
| `requested_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày yêu cầu |
| `processed_at` | DATETIME | NULL | Ngày xử lý |

---

#### **NHÓM F: ĐỒ ĂN THỨC UỐNG F&B (4 bảng)**

#### 19. Bảng `fnb_categories` (Danh mục F&B)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã danh mục |
| `name` | VARCHAR(100) | NOT NULL | Tên danh mục (Bắp, Nước, Combo) |
| `icon_url` | VARCHAR(500) | NULL | Icon danh mục |
| `sort_order` | INT | DEFAULT 0 | Thứ tự hiển thị |

#### 20. Bảng `fnb_items` (Món F&B)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã món F&B |
| `category_id` | INT UNSIGNED | FK → fnb_categories(id) | Danh mục |
| `name` | VARCHAR(150) | NOT NULL | Tên món (VD: Combo Couple) |
| `description` | TEXT | NULL | Mô tả thành phần |
| `price` | DECIMAL(12,0) | NOT NULL | Giá bán (VNĐ) |
| `image_url` | VARCHAR(500) | NULL | Ảnh Cloudinary |
| `min_seats` | INT | DEFAULT 1 | Số ghế tối thiểu để mua |
| `max_seats` | INT | NULL | Số ghế tối đa |
| `is_combo` | BOOLEAN | DEFAULT FALSE | Là gói combo |
| `is_featured` | BOOLEAN | DEFAULT FALSE | Sản phẩm nổi bật |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái bán |
| `sort_order` | INT | DEFAULT 0 | Thứ tự hiển thị |

#### 21. Bảng `fnb_combo_details` (Chi tiết thành phần Combo)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã chi tiết |
| `combo_id` | INT UNSIGNED | FK → fnb_items(id) | Mã gói combo |
| `item_id` | INT UNSIGNED | FK → fnb_items(id) | Mã món lẻ trong combo |
| `quantity` | INT | DEFAULT 1 | Số lượng món trong combo |

#### 22. Bảng `booking_fnb` (F&B đặt kèm đơn hàng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã dòng F&B |
| `booking_id` | INT UNSIGNED | FK → bookings(id) | Đơn hàng |
| `fnb_id` | INT UNSIGNED | FK → fnb_items(id) | Món F&B |
| `quantity` | INT | NOT NULL, DEFAULT 1 | Số lượng mua |
| `unit_price` | DECIMAL(12,0) | NOT NULL | Đơn giá tại thời điểm mua |

#### 23. Bảng `cinema_fnb_stocks` (Tồn kho F&B theo rạp)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã tồn kho |
| `cinema_id` | INT UNSIGNED | FK → cinemas(id) | Rạp chiếu |
| `fnb_item_id` | INT UNSIGNED | FK → fnb_items(id) | Món F&B |
| `stock_quantity` | INT | DEFAULT 100 | Số lượng tồn kho |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái bán tại rạp |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |
| `updated_at` | DATETIME | ON UPDATE CURRENT_TIMESTAMP | Ngày cập nhật |

---

#### **NHÓM G: KHUYẾN MÃI & ĐIỂM THƯỞNG (4 bảng)**

#### 24. Bảng `promotions` (Mã khuyến mãi)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã khuyến mãi |
| `code` | VARCHAR(50) | UNIQUE, NOT NULL | Mã code nhập (VD: SALE20) |
| `name` | VARCHAR(200) | NOT NULL | Tên chương trình |
| `description` | TEXT | NULL | Mô tả chi tiết |
| `type` | ENUM('percent','fixed','free_fnb','buy_x_get_y') | NOT NULL | Loại khuyến mãi |
| `value` | DECIMAL(10,2) | NOT NULL | Giá trị giảm (% hoặc số tiền) |
| `min_seats` | INT | DEFAULT 1 | Số ghế tối thiểu áp dụng |
| `min_booking_amount` | DECIMAL(15,0) | DEFAULT 0 | Giá trị đơn tối thiểu |
| `applicable_weekday` | TINYINT | NULL | Ngày trong tuần áp dụng (0=CN,1=T2...) |
| `applicable_movie_id` | INT UNSIGNED | FK → movies(id), NULL | Áp dụng cho phim cụ thể |
| `max_discount` | DECIMAL(15,0) | NULL | Giảm tối đa (VNĐ) |
| `max_uses` | INT | NULL | Tổng số lần sử dụng tối đa |
| `max_uses_per_user` | INT | DEFAULT 1 | Số lần/user |
| `used_count` | INT | DEFAULT 0 | Đã sử dụng bao nhiêu lần |
| `is_member_only` | BOOLEAN | DEFAULT FALSE | Chỉ dành cho thành viên |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái kích hoạt |
| `valid_from` | DATETIME | NOT NULL | Ngày bắt đầu |
| `valid_to` | DATETIME | NOT NULL | Ngày kết thúc |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

#### 25. Bảng `booking_promotions` (KM áp dụng cho đơn hàng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã bản ghi |
| `booking_id` | INT UNSIGNED | FK → bookings(id) | Đơn hàng |
| `promotion_id` | INT UNSIGNED | FK → promotions(id) | Mã khuyến mãi |
| `discount_amount` | DECIMAL(15,0) | NOT NULL | Số tiền giảm thực tế (VNĐ) |

#### 26. Bảng `promotion_usages` (Lịch sử sử dụng KM)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã lịch sử |
| `promotion_id` | INT UNSIGNED | FK → promotions(id) | Mã KM |
| `user_id` | INT UNSIGNED | FK → users(id) | Người dùng |
| `booking_id` | INT UNSIGNED | FK → bookings(id) | Đơn hàng áp dụng |
| `used_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Thời điểm sử dụng |

#### 27. Bảng `point_transactions` (Lịch sử giao dịch điểm thưởng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã giao dịch |
| `user_id` | INT UNSIGNED | FK → users(id) | Người dùng |
| `booking_id` | INT UNSIGNED | FK → bookings(id), NULL | Đơn hàng liên quan |
| `points_delta` | INT | NOT NULL | Số điểm thay đổi (+/-) |
| `balance_after` | INT | NOT NULL | Số dư điểm sau giao dịch |
| `reason` | ENUM('booking_reward','promo_redeem','tier_bonus','admin_adjust','expired') | NOT NULL | Lý do |
| `note` | VARCHAR(255) | NULL | Ghi chú |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

---

#### **NHÓM H: PHÂN QUYỀN & PHÂN CÔNG NHÂN SỰ (3 bảng)**

#### 28. Bảng `cluster_manager_assignments` (Phân công Quản lý Cụm rạp)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã phân công |
| `user_id` | INT UNSIGNED | FK → users(id) | Người được phân công |
| `cluster_id` | INT UNSIGNED | FK → cinema_clusters(id) | Cụm rạp quản lý |
| `permissions` | JSON | NULL | Quyền hạn chi tiết |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày phân công |

#### 29. Bảng `cinema_manager_assignments` (Phân công Quản lý Rạp)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã phân công |
| `user_id` | INT UNSIGNED | FK → users(id) | Người được phân công |
| `cinema_id` | INT UNSIGNED | FK → cinemas(id) | Rạp chiếu quản lý |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái |
| `assigned_by` | INT UNSIGNED | FK → users(id) | Người thực hiện phân công |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |
| `updated_at` | DATETIME | ON UPDATE CURRENT_TIMESTAMP | Ngày cập nhật |

#### 30. Bảng `staff_assignments` (Phân công Nhân viên rạp)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã phân công |
| `user_id` | INT UNSIGNED | FK → users(id) | Nhân viên |
| `cinema_id` | INT UNSIGNED | FK → cinemas(id) | Rạp chiếu làm việc |
| `assigned_by` | INT UNSIGNED | FK → users(id) | Người phân công |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày phân công |

---

#### **NHÓM I: ĐÁNH GIÁ & THÔNG BÁO (2 bảng)**

#### 31. Bảng `reviews` (Đánh giá phim)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã đánh giá |
| `user_id` | INT UNSIGNED | FK → users(id) | Người đánh giá |
| `movie_id` | INT UNSIGNED | FK → movies(id) | Phim được đánh giá |
| `booking_id` | INT UNSIGNED | FK → bookings(id), NULL | Đơn hàng liên quan |
| `rating` | TINYINT UNSIGNED | NOT NULL | Điểm đánh giá (1-10) |
| `comment` | TEXT | NULL | Nội dung bình luận |
| `is_spoiler` | BOOLEAN | DEFAULT FALSE | Có chứa spoiler |
| `is_approved` | BOOLEAN | DEFAULT FALSE | Đã duyệt hiển thị |
| `helpful_count` | INT | DEFAULT 0 | Số lượt thấy hữu ích |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

#### 32. Bảng `notifications` (Thông báo hệ thống)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã thông báo |
| `user_id` | INT UNSIGNED | FK → users(id) | Người nhận |
| `type` | ENUM('booking_confirmed','booking_cancelled','booking_expiring','payment_success','payment_failed','refund_approved','refund_rejected','promotion_new','system') | NOT NULL | Loại thông báo |
| `title` | VARCHAR(200) | NOT NULL | Tiêu đề |
| `body` | TEXT | NOT NULL | Nội dung chi tiết |
| `data` | JSON | NULL | Dữ liệu đính kèm (bookingId, movieId...) |
| `is_read` | BOOLEAN | DEFAULT FALSE | Đã đọc chưa |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

---

#### **NHÓM J: BANNER & BÁO CÁO & NHẬT KÝ (3 bảng)**

#### 33. Bảng `banners` (Banner quảng cáo trang chủ)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã banner |
| `title` | VARCHAR(200) | NOT NULL | Tiêu đề banner |
| `image_url` | VARCHAR(500) | NOT NULL | Ảnh banner Desktop (Cloudinary) |
| `mobile_image_url` | VARCHAR(500) | NULL | Ảnh banner Mobile |
| `link_url` | VARCHAR(500) | NULL | Đường dẫn khi click |
| `link_target` | ENUM('movie','promotion','external','none') | DEFAULT 'none' | Loại liên kết |
| `link_ref_id` | INT | NULL | ID tham chiếu (movieId, promotionId) |
| `position` | INT | DEFAULT 0 | Thứ tự hiển thị |
| `is_active` | BOOLEAN | DEFAULT TRUE | Trạng thái kích hoạt |
| `start_at` | DATETIME | NULL | Ngày bắt đầu hiển thị |
| `end_at` | DATETIME | NULL | Ngày kết thúc hiển thị |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

#### 34. Bảng `revenue_daily_snapshots` (Ảnh chụp doanh thu hàng ngày)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | Mã bản ghi |
| `snapshot_date` | DATE | NOT NULL | Ngày thống kê |
| `cluster_id` | INT UNSIGNED | FK → cinema_clusters(id) | Cụm rạp |
| `cinema_id` | INT UNSIGNED | FK → cinemas(id), NULL | Rạp chiếu cụ thể |
| `movie_id` | INT UNSIGNED | FK → movies(id) | Phim |
| `total_bookings` | INT | DEFAULT 0 | Tổng số đơn hàng |
| `total_tickets` | INT | DEFAULT 0 | Tổng số vé bán |
| `ticket_revenue` | DECIMAL(15,0) | DEFAULT 0 | Doanh thu vé (VNĐ) |
| `fnb_revenue` | DECIMAL(15,0) | DEFAULT 0 | Doanh thu F&B (VNĐ) |
| `discount_total` | DECIMAL(15,0) | DEFAULT 0 | Tổng giảm giá (VNĐ) |
| `net_revenue` | DECIMAL(15,0) | DEFAULT 0 | Doanh thu ròng (VNĐ) |

#### 35. Bảng `audit_logs` (Nhật ký hoạt động hệ thống)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT UNSIGNED | PK, AUTO_INCREMENT | Mã log |
| `user_id` | INT UNSIGNED | FK → users(id), NULL | Người thực hiện |
| `action` | VARCHAR(100) | NOT NULL | Hành động (CREATE, UPDATE, DELETE) |
| `target_table` | VARCHAR(50) | NOT NULL | Bảng bị ảnh hưởng |
| `target_id` | INT | NULL | ID bản ghi bị ảnh hưởng |
| `old_values` | JSON | NULL | Giá trị cũ trước khi thay đổi |
| `new_values` | JSON | NULL | Giá trị mới sau khi thay đổi |
| `ip_address` | VARCHAR(45) | NULL | Địa chỉ IP |
---

### 3.1.4 Mô tả ràng buộc dữ liệu (Data Constraints Specification)

Ràng buộc dữ liệu trong hệ thống đặt vé xem phim trực tuyến VieCinema được thiết kế ở cả mức cơ sở dữ liệu (Database Constraints) và mức mã nguồn dịch vụ (Application Business Logic Constraints) nhằm đảm bảo toàn vẹn dữ liệu (ACID), phòng chống xung đột concurrency khi đặt ghế song song và bảo vệ an toàn các giao dịch tài chính.

#### 1. Ràng buộc toàn vẹn thực thể & Định danh (Primary Key & Unique Constraints)
- **Ràng buộc Khóa chính (Primary Key Constraints):** Mọi bảng trong cơ sở dữ liệu đều bắt buộc phải có một thuộc tính định danh duy nhất (`id` - `INT UNSIGNED AUTO_INCREMENT` hoặc `BIGINT UNSIGNED`). Trường hợp đặc biệt bảng `user_favorites` sử dụng khóa chính phức hợp (Composite Primary Key) `(user_id, movie_id)` để đảm bảo mỗi người dùng chỉ thêm một bộ phim vào danh sách yêu thích tối đa 1 lần.
- **Ràng buộc Duy nhất (Unique Constraints):**
  - `users.email` và `users.phone`: Đảm bảo không tồn tại hai tài khoản trùng địa chỉ email hoặc số điện thoại.
  - `bookings.booking_code`: Mã Booking duy nhất trên toàn hệ thống (định dạng `VIE` + 6 ký tự ngẫu nhiên, VD: `VIE892341`).
  - `promotions.code`: Mã Voucher giảm giá duy nhất (VD: `SUMMER2026`).
  - `payments.transaction_id` và `payments.gateway_order_id`: Mã giao dịch đối soát thanh toán từ cổng VNPay không được trùng lặp.
  - `cinemas.slug`, `cinema_clusters.slug`, `movies.slug`: Đường dẫn URL thân thiện không trùng lặp.

#### 2. Ràng buộc toàn vẹn tham chiếu (Foreign Key & Referential Integrity)
Tất cả mối quan hệ giữa các thực thể đều được cài đặt ràng buộc Khóa ngoại (Foreign Key) với quy tắc xử lý toàn vẹn dữ liệu:
- **`ON DELETE CASCADE` (Xóa lan truyền):** Áp dụng cho các quan hệ phụ thuộc hoàn toàn vào thực thể cha. Khi xóa một `CinemaCluster`, toàn bộ `Cinema` trực thuộc sẽ bị xóa; khi xóa `Cinema`, toàn bộ `Room` bị xóa; khi xóa `Room`, toàn bộ `Seat` và `Screening` thuộc phòng đó sẽ tự động xóa. Khi hủy/xóa `Booking`, toàn bộ `Ticket`, `Payment` liên quan sẽ bị xóa theo.
- **`ON DELETE RESTRICT / NO ACTION` (Chặn xóa):** Áp dụng cho các bảng quan trọng liên quan đến giao dịch lịch sử và báo cáo tài chính. Không cho phép xóa `User` nếu người dùng đó đã từng phát sinh `Booking` hoặc `Payment`; không cho phép xóa `Movie` nếu bộ phim đã có `Screening` đã/đang mở bán.
- **`ON DELETE SET NULL` (Gán NULL khi xóa):** Áp dụng cho các trường người dùng liên kết không bắt buộc như `screenings.created_by`, `staff_assignments.assigned_by`, `reviews.booking_id`, `audit_logs.user_id`.

#### 3. Ràng buộc miền giá trị & Kiểm tra (Domain & Check Constraints)
- **Ràng buộc Enum (Liệt kê cố định):** Tất cả các thuộc tính dạng phân loại đều sử dụng kiểu dữ liệu `ENUM` giới hạn giá trị hợp lệ:
  - `users.role` ∈ {`dev`, `investor`, `cluster_manager`, `cinema_manager`, `cinema_staff`, `customer`}.
  - `movies.status` ∈ {`coming_soon`, `now_showing`, `ended`, `hidden`}.
  - `rooms.type` ∈ {`2D`, `3D`, `IMAX`, `4DX`, `SCREENX`}.
  - `seats.seat_type` ∈ {`standard`, `vip`, `couple`, `disabled`}.
  - `bookings.status` ∈ {`pending`, `confirmed`, `cancelled`, `expired`, `refunded`}.
  - `payments.gateway` ∈ {`vnpay`, `momo`, `zalopay`, `cash`, `bank_transfer`}.
- **Ràng buộc Miền giá trị số (Value Range Constraints):**
  - `movies.duration_min > 0`: Thời lượng phim phải lớn hơn 0 phút.
  - `screenings.base_price >= 0` và `tickets.price >= 0`: Giá vé không được âm.
- `reviews.rating` ∈ [1, 10]: Điểm đánh giá phim nằm trong khoảng từ 1 đến 10 sao.
  - `seats.price_modifier >= 1.0`: Hệ số nhân giá ghế không được nhỏ hơn 1.0.
  - `members.points >= 0`: Số điểm thưởng tích lũy của thành viên không bao giờ bị âm.

#### 4. Ràng buộc quy tắc nghiệp vụ hệ thống (Business Logic & Operational Constraints)
- **Ràng buộc thời gian chiếu phim (Screening Time Constraint):**
  - Thời gian kết thúc suất chiếu phải thỏa mãn: `screenings.end_time = screenings.start_time + movies.duration_min + 15 phút` (15 phút dọn dẹp phòng chiếu).
  - **Chống trùng lịch chiếu (No Overlapping Screenings):** Hệ thống không cho phép hai suất chiếu xảy ra đồng thời trong cùng một phòng chiếu. Thuật toán kiểm tra: `(Start1 < End2) AND (End1 > Start2)`.
- **Ràng buộc giữ ghế tạm thời trên Redis (Seat Hold Expiration Constraint):**
  - Khi khách chọn ghế và bấm thanh toán, các vị trí ghế sẽ bị khóa atomic trên Redis qua lệnh `SETNX EX 900` trong đúng **15 phút** (900 giây).
  - Quá 15 phút nếu đơn hàng vẫn ở trạng thái `pending` chưa nhận được callback thanh toán thành công từ VNPay, hệ thống worker tự động đổi trạng thái đơn thành `expired` và giải phóng ghế cho khách khác chọn.
- **Ràng buộc quy trình Hủy đơn đặt vé (Cancellation Deadline Constraint):**
  - Khách hàng chỉ được phép hủy đơn đặt vé trực tuyến trước thời điểm suất chiếu bắt đầu ít nhất **2 tiếng** (`cancel_deadline = start_time - 2 hours`).
  - Hóa đơn đã check-in (`is_checked_in = TRUE`) hoặc suất chiếu đã diễn ra tuyệt đối không được hủy.
- **Ràng buộc Soát vé Check-in (Single Check-in Constraint):**
  - Mỗi chiếc vé điện tử (`Ticket`) chỉ được phép tra cứu mã vé và soát vé đúng **1 lần duy nhất**. Khi `is_checked_in = TRUE`, hệ thống sẽ chặn tất cả các lượt tra cứu check-in tiếp theo và cảnh báo đỏ "Vé đã được check-in trước đó lúc HH:MM".
- **Ràng buộc Chống thanh toán trùng (Payment Idempotency & Dedup Constraint):**
  - Để phòng ngừa trường hợp cổng VNPay gửi callback IPN trùng lặp nhiều lần hoặc mạng gián đoạn, hệ thống sử dụng khóa dedup trên Redis `payment_cb:{vnp_TxnRef}` với TTL 24 giờ. Chỉ có lượt callback đầu tiên được ghi nhận vào MySQL và kích hoạt gửi email vé thực tế.

#### 5. Bảng tổng hợp các ràng buộc dữ liệu chính trong hệ thống VieCinema

| STT | Tên ràng buộc | Bảng dữ liệu tác động | Cột tác động | Loại ràng buộc | Mô tả chi tiết ràng buộc |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 01 | `PK_users` | `users` | `id` | Primary Key | Định danh duy nhất người dùng, tự động tăng |
| 02 | `UQ_users_email` | `users` | `email` | Unique | Không cho phép trùng lặp email đăng ký |
| 03 | `UQ_users_phone` | `users` | `phone` | Unique | Không cho phép trùng lặp số điện thoại |
| 04 | `UQ_booking_code` | `bookings` | `booking_code` | Unique | Mã đơn hàng duy nhất toàn hệ thống (VD: VIE892341) |
| 05 | `UQ_promo_code` | `promotions` | `code` | Unique | Mã Voucher giảm giá duy nhất |
| 06 | `PK_user_favorites` | `user_favorites` | `user_id, movie_id` | Composite PK | Mỗi user chỉ favorite 1 phim tối đa 1 lần |
| 07 | `FK_bookings_user` | `bookings` | `user_id` | Foreign Key | Tham chiếu `users.id`, RESTRICT khi xóa user |
| 08 | `FK_tickets_booking` | `tickets` | `booking_id` | Foreign Key | Tham chiếu `bookings.id`, CASCADE khi xóa booking |
| 09 | `FK_screenings_room` | `screenings` | `room_id` | Foreign Key | Tham chiếu `rooms.id`, CASCADE khi xóa phòng |
| 10 | `CK_screening_time` | `screenings` | `start_time, end_time` | Business Check | `end_time = start_time + duration + 15m`, không trùng giờ cùng phòng |
| 11 | `CK_redis_seat_hold` | `bookings` | `expires_at` | Application Logic | Tự động hết hạn giữ ghế sau 15 phút (900s) |
| 12 | `CK_cancel_deadline` | `bookings` | `cancel_deadline` | Business Check | Chỉ cho phép hủy trước giờ chiếu >= 2 tiếng |
| 13 | `CK_ticket_checkin` | `tickets` | `is_checked_in` | Application Logic | Chỉ cho phép check-in 1 lần duy nhất |
| 14 | `CK_vnpay_idempotent` | `payments` | `vnp_TxnRef` | Redis Lock | Chống ghi nhận trùng lặp callback VNPay IPN |

---

## 3.2 Mô hình xử lý

### 3.2.1 Use Case chi tiết (Kèm bảng mô tả chi tiết)

---

#### a) Use case Đặt vé & Thanh toán (Khách hàng)

##### Sơ đồ Use Case Đặt vé & Thanh toán

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome

actor "Khách hàng" as KH

rectangle "Hệ thống VieCinema" {
  usecase "Đặt vé & Chọn ghế" as UC_Book
  usecase "Chọn Combo bắp nước F&B" as UC_FnB
  usecase "Thanh toán trực tuyến VNPay" as UC_Pay
  usecase "Nhận vé PDF qua Email" as UC_Email
  usecase "Hủy đơn đặt vé" as UC_Cancel
}

KH --> UC_Book
UC_Book <.. UC_FnB : <<extend>>
UC_Book ..> UC_Pay : <<include>>
UC_Pay ..> UC_Email : <<include>>
KH --> UC_Cancel
@enduml
```

> *(Copy mã PlantUML trên dán vào Claude Web hoặc draw.io để xuất sơ đồ)*

---

##### Bảng mô tả Use Case Đặt vé & Thanh toán

| Tên Use case | Đặt vé & Chọn ghế |
| :--- | :--- |
| **Actor** | Khách hàng (Customer) |
| **Mô tả** | Cho phép khách hàng chọn phim, suất chiếu, ghế ngồi, combo bắp nước và thanh toán trực tuyến để hoàn tất việc mua vé và nhận mã QR Code. |
| **Điều kiện tiên quyết** | - Khách hàng phải đăng nhập vào hệ thống.<br>- Suất chiếu được chọn phải còn ghế trống. |
| **Điều kiện hậu kỳ** | Trạng thái ghế chuyển sang "Đã bán", giao dịch thanh toán được lưu và vé được gửi qua email. |
| **Luồng sự kiện chính** | 1. Yêu cầu đặt vé: Khách hàng chọn phim và suất chiếu.<br>2. Chọn vị trí: Khách hàng chọn ghế ngồi trong sơ đồ phòng chiếu (hệ thống giữ ghế tạm thời trên Redis 15 phút).<br>3. Xác nhận thanh toán: Khách hàng tiến hành thanh toán cho đơn hàng.<br>• *Extend Use case Chọn Combo bắp nước F&B*<br>• *Include Use case Thanh toán trực tuyến VNPay* |
| **Luồng sự kiện phụ** | 1. Người dùng hủy giao dịch (Trước khi thanh toán): Hệ thống hủy đơn hàng tạm và thực hiện mở khóa ghế (Unlock) ngay lập tức. |
| **\<Extend Use Case\>** | **Chọn Combo bắp nước F&B**<br>1. Tại bước chọn ghế, khách hàng có thể chọn thêm các gói Combo bắp/nước đi kèm.<br>2. Hệ thống cộng dồn giá tiền F&B vào tổng hóa đơn. |
| **\<Include Use Case\>** | **Thanh toán trực tuyến VNPay**<br>1. Hệ thống tự động tính tổng tiền (áp mã giảm giá, điểm thưởng nếu có).<br>2. Khách hàng được chuyển hướng sang cổng VNPay Sandbox để thanh toán.<br>3. Khi thanh toán thành công, hệ thống chuyển đơn sang `confirmed`.<br>• *Include Use case Nhận vé PDF qua Email* |
| **\<Include Use Case\>** | **Nhận vé PDF qua Email**<br>1. Ngay khi VNPay trả về kết quả thành công, hệ thống (Nodemailer) tạo file PDF chứa QR Code.<br>2. Gửi vé điện tử về hòm thư đăng ký của khách hàng. |
| **\<Extend Use Case\>** | **Hủy đơn đặt vé**<br>1. Khách hàng truy cập vào lịch sử vé đã đặt.<br>2. Khách hàng yêu cầu hủy vé (chỉ áp dụng trước giờ chiếu ít nhất 2 tiếng).<br>3. Hệ thống chuyển trạng thái đơn hàng sang `cancelled`, giải phóng ghế. |

---

#### b) Use case Quản lý Phim & Hệ thống (Nhà phát triển & Cụm rạp)

##### Sơ đồ Use Case Quản lý Phim

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome

actor "Nhà phát triển (Dev)\n& Quản lý cụm rạp" as Admin

rectangle "Hệ thống VieCinema" {
  usecase "Quản lý phim" as UC_Movie
  usecase "Đăng nhập admin" as UC_Login
  usecase "Thêm phim mới" as UC_Add
  usecase "Cập nhật thông tin phim" as UC_Edit
  usecase "Xóa phim" as UC_Delete
}

Admin --> UC_Movie
UC_Movie ..> UC_Login : <<include>>
UC_Movie ..> UC_Add : <<extend>>
UC_Movie ..> UC_Edit : <<extend>>
UC_Movie ..> UC_Delete : <<extend>>
@enduml
```

> *(Copy mã PlantUML trên dán vào Claude Web hoặc draw.io để xuất sơ đồ)*

---

##### Bảng mô tả Use Case Quản lý Phim

| Tên Use case | Quản lý phim |
| :--- | :--- |
| **Actor** | Nhà phát triển (Dev / Super Admin), Quản lý cụm rạp (Cluster Manager) |
| **Mô tả** | Người giữ vai trò Dev (toàn quyền) hoặc Quản lý cụm rạp thực hiện các chức năng quản lý danh mục phim trong hệ thống như: xem danh sách, thêm phim mới, cập nhật thông tin phim và xóa phim. |
| **Điều kiện tiên quyết** | Người dùng phải đăng nhập hệ thống với vai trò `dev` hoặc `cluster_manager`. |
| **Điều kiện hậu kỳ** | Danh mục phim trong CSDL MySQL được cập nhật chính xác và hiển thị trên trang chủ/ứng dụng khách hàng. |
| **Luồng sự kiện chính** | 1. Quản trị viên chọn chức năng "Quản lý phim" từ menu quản trị.<br>2. Hệ thống tải và hiển thị danh sách phim hiện có trong CSDL.<br>3. Quản trị viên quan sát và lựa chọn thao tác quản lý mong muốn (Thêm / Sửa / Xóa phim).<br>• *Include Use case Đăng nhập hệ thống*<br>• *Extend Use case Thêm phim mới*<br>• *Extend Use case Cập nhật thông tin phim*<br>• *Extend Use case Xóa phim* |
| **Luồng sự kiện phụ** | 1. Quản trị viên nhấn nút Quay lại hoặc Thoát: Hệ thống đóng màn hình quản lý phim và trở về Dashboard. |
| **\<Include Use Case\>** | **Đăng nhập hệ thống**<br>1. Hệ thống hiển thị giao diện đăng nhập nội bộ.<br>2. Nhập tên đăng nhập/email và mật khẩu.<br>3. Hệ thống xác thực thông tin và cấp quyền quản trị (JWT token) để tiếp tục thao tác. |
| **\<Extend Use Case\>** | **Thêm phim mới**<br>1. Tại giao diện Quản lý phim, Quản trị viên nhấn nút "Thêm mới".<br>2. Hệ thống hiển thị Form thêm phim với các trường trống.<br>3. Nhập: Tên phim, Thể loại, Thời lượng, Đạo diễn, Diễn viên, Ngày khởi chiếu, Ngôn ngữ, Tóm tắt nội dung và tải Poster.<br>4. Nhấn "Lưu" → Hệ thống kiểm tra dữ liệu và lưu bản ghi mới vào CSDL.<br>**Rẽ nhánh:**<br>3.1. Dữ liệu bắt buộc bị bỏ trống: Hệ thống hiển thị thông báo "Vui lòng nhập đầy đủ thông tin" và tô đỏ trường vi phạm. |
| **\<Extend Use Case\>** | **Cập nhật thông tin phim**<br>1. Tại danh sách phim, Quản trị viên nhấn nút "Sửa" trên hàng phim muốn chỉnh sửa.<br>2. Hệ thống nạp thông tin phim hiện tại vào Form chỉnh sửa.<br>3. Thay đổi các trường dữ liệu cần cập nhật và nhấn "Lưu thay đổi".<br>4. Hệ thống kiểm tra và cập nhật CSDL MySQL. |
| **\<Extend Use Case\>** | **Xóa phim**<br>1. Quản trị viên nhấn nút "Xóa" trên hàng phim muốn xóa.<br>2. Hệ thống hiển thị hộp thoại xác nhận "Bạn có chắc chắn muốn xóa phim này không?".<br>3. Nhấn "Xác nhận Xóa" → Hệ thống thực hiện xóa phim khỏi CSDL.<br>**Rẽ nhánh:**<br>3.1. Phim đang có suất chiếu mở bán hoặc đã có vé đặt liên quan: Hệ thống từ chối xóa và hiển thị "Không thể xóa phim đang có lịch chiếu hoặc đơn đặt vé liên quan". |

---

#### c) Use case Quản lý Suất chiếu (Quản lý rạp)

##### Sơ đồ Use Case Quản lý Suất chiếu

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome

actor "Quản lý rạp" as Manager

rectangle "Hệ thống VieCinema" {
  usecase "Quản lý suất chiếu" as UC_Screen
  usecase "Đăng nhập quản lý" as UC_Login
  usecase "Kiểm tra trùng lịch" as UC_Check
  usecase "Tạo suất chiếu mới" as UC_Add
  usecase "Hủy suất chiếu" as UC_Cancel
}

Manager --> UC_Screen
UC_Screen ..> UC_Login : <<include>>
UC_Screen ..> UC_Check : <<include>>
UC_Screen ..> UC_Add : <<extend>>
UC_Screen ..> UC_Cancel : <<extend>>
@enduml
```

> *(Copy mã PlantUML trên dán vào Claude Web hoặc draw.io để xuất sơ đồ)*

---

##### Bảng mô tả Use Case Quản lý Suất chiếu

| Tên Use case | Quản lý suất chiếu |
| :--- | :--- |
| **Actor** | Quản lý rạp (Cinema Manager) |
| **Mô tả** | Cho phép Quản lý rạp thiết lập lịch chiếu phim tại các phòng chiếu, cài đặt giá vé và tự động kiểm tra trùng giờ chiếu. |
| **Điều kiện tiên quyết** | - Quản lý rạp đã đăng nhập hệ thống.<br>- Phim và Phòng chiếu đã được thiết lập sẵn trong CSDL. |
| **Điều kiện hậu kỳ** | Suất chiếu mới được ghi vào bảng `screenings` và hiển thị mở bán cho khách hàng. |
| **Luồng sự kiện chính** | 1. Manager chọn mục "Quản lý suất chiếu" từ menu.<br>2. Hệ thống tải danh sách lịch chiếu theo tuần/ngày.<br>3. Manager thực hiện thao tác Lên lịch chiếu mới hoặc Hủy suất chiếu.<br>• *Include Use case Đăng nhập quản lý*<br>• *Include Use case Kiểm tra trùng lịch*<br>• *Extend Use case Tạo suất chiếu mới*<br>• *Extend Use case Hủy suất chiếu* |
| **Luồng sự kiện phụ** | 1. Manager nhấn Thoát: Hệ thống giữ nguyên trạng thái lịch chiếu hiện tại. |
| **\<Include Use Case\>** | **Đăng nhập quản lý**<br>1. Manager nhập tài khoản được cấp quyền Quản lý rạp.<br>2. Hệ thống xác thực và giới hạn phạm vi làm việc trong cụm rạp được phân công. |
| **\<Include Use Case\>** | **Kiểm tra trùng lịch**<br>1. Hệ thống tự động tính `end_time = start_time + duration_min + 15 phút dọn phòng`.<br>2. Hệ thống kiểm tra xem phòng chiếu chỉ định trong khoảng thời gian đó có trùng với suất chiếu nào khác không.<br>**Rẽ nhánh:**<br>2.1. Giờ chiếu bị đè lên suất chiếu khác cùng phòng: Hệ thống báo lỗi "Thời gian chiếu bị trùng với suất chiếu [Tên phim] ([Giờ BD] - [Giờ KT])", không cho phép lưu. |
| **\<Extend Use Case\>** | **Tạo suất chiếu mới**<br>1. Manager chọn Phim, Phòng chiếu, Ngày chiếu và Giờ bắt đầu.<br>2. Hệ thống tự động kiểm tra trùng lịch chiếu.<br>3. Manager thiết lập Giá vé cơ bản và hệ số giá theo loại ghế (Standard / VIP / Couple).<br>4. Manager nhấn "Xác nhận tạo suất chiếu" → Hệ thống lưu bản ghi vào CSDL. |
| **\<Extend Use Case\>** | **Hủy suất chiếu**<br>1. Manager chọn suất chiếu cần hủy từ danh sách.<br>2. Hệ thống kiểm tra xem suất chiếu đã có đơn đặt vé nào chưa.<br>3. Nếu chưa có vé bán ra: Chuyển trạng thái suất chiếu sang `cancelled`.<br>**Rẽ nhánh:**<br>3.1. Suất chiếu đã có đơn đặt vé: Hệ thống cảnh báo và yêu cầu xác nhận quy trình hoàn tiền tự động cho khách hàng. |

---

#### d) Use case Soát vé & Đặt vé tại quầy (Nhân viên)

##### Sơ đồ Use Case Soát vé & Đặt vé tại quầy

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome

actor "Nhân viên rạp" as Staff

rectangle "Hệ thống VieCinema" {
  usecase "Thao tác quầy & Soát vé" as UC_Staff
  usecase "Đăng nhập nhân viên" as UC_Login
  usecase "Tra cứu mã vé & Check-in" as UC_Checkin
  usecase "Bán vé / Đặt vé tại quầy" as UC_WalkIn
}

Staff --> UC_Staff
UC_Staff ..> UC_Login : <<include>>
UC_Staff ..> UC_Checkin : <<extend>>
UC_Staff ..> UC_WalkIn : <<extend>>
@enduml
```

> *(Copy mã PlantUML trên dán vào Claude Web hoặc draw.io để xuất sơ đồ)*

---

##### Bảng mô tả Use Case Soát vé & Đặt vé tại quầy

| Tên Use case | Thao tác quầy & Soát vé |
| :--- | :--- |
| **Actor** | Nhân viên rạp (Staff) |
| **Mô tả** | Hỗ trợ nhân viên rạp nhập mã vé để tra cứu, soát vé (check-in) cho khách vào phòng chiếu và thực hiện bán vé trực tiếp tại quầy rạp (Walk-in). |
| **Điều kiện tiên quyết** | Nhân viên đã đăng nhập tài khoản có quyền Staff. |
| **Điều kiện hậu kỳ** | Trạng thái vé được chuyển thành `is_checked_in = TRUE` hoặc đơn hàng quầy được phát hành thành công. |
| **Luồng sự kiện chính** | 1. Nhân viên đăng nhập vào hệ thống POS / App soát vé.<br>2. Nhân viên chọn chức năng "Tra cứu mã vé & Check-in" hoặc "Bán vé / Đặt vé tại quầy".<br>• *Include Use case Đăng nhập nhân viên*<br>• *Extend Use case Tra cứu mã vé & Check-in*<br>• *Extend Use case Bán vé / Đặt vé tại quầy* |
| **Luồng sự kiện phụ** | 1. Sai mã vé: Hệ thống báo không tìm thấy vé hợp lệ, nhân viên yêu cầu khách hàng kiểm tra lại mã Booking Code. |
| **\<Include Use Case\>** | **Đăng nhập nhân viên**<br>1. Hệ thống hiển thị giao diện đăng nhập Nhân viên.<br>2. Nhân viên nhập mã nhân viên và mật khẩu.<br>3. Hệ thống xác thực và chuyển đến giao diện làm việc quầy. |
| **\<Extend Use Case\>** | **Tra cứu mã vé & Check-in**<br>1. Khách hàng đọc mã vé (Booking Code) hoặc nhân viên xem trên màn hình điện thoại của khách.<br>2. Nhân viên nhập mã vé vào ô tìm kiếm trên hệ thống.<br>3. Hệ thống gọi API `/api/checkin/check-in` để xác thực vé.<br>4. Nếu vé hợp lệ, chuyển `is_checked_in = TRUE` và hiển thị màn hình xanh "Vé hợp lệ - Mời vào phòng".<br>**Rẽ nhánh:**<br>4.1. Vé đã được check-in trước đó: Cảnh báo đỏ "VÉ ĐÃ ĐƯỢC SCAN LÚC [HH:MM]".<br>4.2. Vé sai suất chiếu hoặc đã bị hủy: Hiển thị cảnh báo lỗi tương ứng. |
| **\<Extend Use Case\>** | **Bán vé / Đặt vé tại quầy**<br>1. Nhân viên chọn suất chiếu và chọn ghế trên sơ đồ cho khách walk-in.<br>2. Nhân viên nhận tiền mặt hoặc chọn thanh toán VNPay QR tại quầy.<br>3. Hệ thống tạo đơn `booking_channel = 'counter'`, xác nhận đơn `confirmed` và cung cấp mã vé cho khách. |

---

#### e) Use case Quản lý Tài khoản & Lịch sử (Khách hàng)

##### Sơ đồ Use Case Quản lý Tài khoản & Lịch sử

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome

actor "Khách hàng" as KH

rectangle "Hệ thống VieCinema" {
  usecase "Quản lý Tài khoản" as UC_Account
  usecase "Đăng nhập" as UC_Login
  usecase "Đăng ký tài khoản" as UC_Register
  usecase "Xem lịch sử giao dịch" as UC_History
  usecase "Cập nhật thông tin" as UC_Update
}

KH --> UC_Account
UC_Account ..> UC_Login : <<include>>
UC_Account <.. UC_Register : <<extend>>
UC_Account <.. UC_History : <<extend>>
UC_Account <.. UC_Update : <<extend>>
@enduml
```

> *(Copy mã PlantUML trên dán vào Claude Web hoặc draw.io để xuất sơ đồ)*

---

##### Bảng mô tả Use Case Quản lý Tài khoản & Lịch sử

| Tên Use case | Quản lý Tài khoản & Lịch sử |
| :--- | :--- |
| **Actor** | Khách hàng (Customer) |
| **Mô tả** | Cho phép người dùng đăng ký, xem thông tin cá nhân và lịch sử đặt vé trên hệ thống. |
| **Điều kiện tiên quyết** | Khách hàng truy cập vào ứng dụng/trang web. |
| **Điều kiện hậu kỳ** | Hệ thống lưu trữ và hiển thị thông tin chính xác về tài khoản và giao dịch. |
| **Luồng sự kiện chính** | 1. Actor chọn chức năng "Tài khoản" từ menu.<br>2. Hệ thống kiểm tra trạng thái đăng nhập.<br>3. Nếu chưa đăng nhập, hệ thống yêu cầu đăng nhập.<br>4. Hệ thống hiển thị bảng điều khiển tài khoản.<br>• `<<include>>`: Đăng nhập<br>• `<<extend>>`: Đăng ký tài khoản, Xem lịch sử giao dịch, Cập nhật thông tin |
| **Luồng sự kiện phụ** | Không có. |
| **\<Include Use Case\>** | **Đăng nhập**<br>1. Hệ thống hiển thị form đăng nhập.<br>2. Khách hàng nhập email/SĐT và mật khẩu.<br>3. Hệ thống xác thực và cấp token phiên làm việc. |
| **\<Extend Use Case\>** | **Đăng ký tài khoản**<br>1. Tại màn hình đăng nhập, khách hàng chọn "Đăng ký".<br>2. Nhập thông tin cá nhân và mật khẩu.<br>3. Hệ thống tạo tài khoản mới và đăng nhập tự động. |
| **\<Extend Use Case\>** | **Xem lịch sử giao dịch**<br>1. Tại bảng điều khiển tài khoản, khách hàng chọn "Lịch sử đặt vé".<br>2. Hệ thống lấy danh sách đơn hàng từ cơ sở dữ liệu và hiển thị chi tiết (Mã Booking, Vé QR). |
| **\<Extend Use Case\>** | **Cập nhật thông tin**<br>1. Tại bảng điều khiển tài khoản, khách hàng chọn "Cập nhật hồ sơ".<br>2. Chỉnh sửa thông tin cá nhân và lưu lại.<br>3. Hệ thống cập nhật cơ sở dữ liệu. |

---

#### f) Use case Quản lý Khuyến mãi & Bắp nước (Nhà phát triển & Cụm rạp)

##### Sơ đồ Use Case Quản lý Khuyến mãi & Bắp nước

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome

actor "Nhà phát triển (Dev)\n& Quản lý cụm rạp" as Admin

rectangle "Hệ thống VieCinema" {
  usecase "Quản lý Khuyến mãi & F&B" as UC_Promo
  usecase "Đăng nhập admin" as UC_LoginAd
  usecase "Thêm mã giảm giá" as UC_AddPromo
  usecase "Tạo combo F&B" as UC_AddFnB
}

Admin --> UC_Promo
UC_Promo ..> UC_LoginAd : <<include>>
UC_Promo <.. UC_AddPromo : <<extend>>
UC_Promo <.. UC_AddFnB : <<extend>>
@enduml
```

> *(Copy mã PlantUML trên dán vào Claude Web hoặc draw.io để xuất sơ đồ)*

---

##### Bảng mô tả Use Case Quản lý Khuyến mãi & Bắp nước

| Tên Use case | Quản lý Khuyến mãi & F&B |
| :--- | :--- |
| **Actor** | Nhà phát triển (Dev / Super Admin), Quản lý cụm rạp (Cluster Manager) |
| **Mô tả** | Cho phép quản trị viên thêm mới và cấu hình các chương trình khuyến mãi cũng như danh mục hàng hóa ăn uống (F&B) bán tại rạp toàn hệ thống. |
| **Điều kiện tiên quyết** | Đã đăng nhập bằng tài khoản có role `dev` hoặc `cluster_manager`. |
| **Điều kiện hậu kỳ** | Dữ liệu khuyến mãi và bắp nước được cập nhật trên hệ thống đặt vé. |
| **Luồng sự kiện chính** | 1. Quản trị viên chọn chức năng "Quản lý Khuyến mãi" hoặc "Quản lý F&B".<br>2. Hệ thống hiển thị danh sách các mục hiện có.<br>3. Quản trị viên thực hiện thao tác tương ứng.<br>• `<<include>>`: Đăng nhập hệ thống<br>• `<<extend>>`: Thêm mã giảm giá, Tạo combo F&B |
| **Luồng sự kiện phụ** | Không có. |
| **\<Include Use Case\>** | **Đăng nhập hệ thống**<br>1. Hệ thống yêu cầu xác thực bằng tài khoản nội bộ.<br>2. Quản trị viên nhập thông tin.<br>3. Hệ thống chuyển tới Admin Dashboard với đầy đủ menu điều hướng. |
| **\<Extend Use Case\>** | **Thêm mã giảm giá**<br>1. Quản trị viên chọn nút "Thêm mã giảm giá".<br>2. Nhập mã code, giá trị giảm (%, VNĐ), thời hạn và điều kiện áp dụng.<br>3. Hệ thống lưu lại và mã voucher sẵn sàng sử dụng. |
| **\<Extend Use Case\>** | **Tạo combo F&B**<br>1. Quản trị viên chọn nút "Tạo combo F&B".<br>2. Nhập tên, giá, tải ảnh lên Cloudinary và lưu lại.<br>3. Combo hiển thị ngay trên ứng dụng đặt vé của khách hàng. |

---

#### g) Use case Thống kê Báo cáo Doanh thu (Nhà đầu tư & Cụm rạp)

##### Sơ đồ Use Case Thống kê Báo cáo Doanh thu

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome

actor "Nhà đầu tư (Investor)\n& Quản lý cụm rạp" as Manager

rectangle "Hệ thống VieCinema" {
  usecase "Xem Báo cáo Doanh thu" as UC_Report
  usecase "Đăng nhập quản lý" as UC_LoginMgr
  usecase "Lọc theo khoảng thời gian" as UC_Filter
  usecase "Xuất file Excel" as UC_Export
}

Manager --> UC_Report
UC_Report ..> UC_LoginMgr : <<include>>
UC_Report <.. UC_Filter : <<extend>>
UC_Report <.. UC_Export : <<extend>>
@enduml
```

> *(Copy mã PlantUML trên dán vào Claude Web hoặc draw.io để xuất sơ đồ)*

---

##### Bảng mô tả Use Case Thống kê Báo cáo Doanh thu

| Tên Use case | Xem Báo cáo Doanh thu |
| :--- | :--- |
| **Actor** | Nhà đầu tư (Investor), Quản lý cụm rạp (Cluster Manager) |
| **Mô tả** | Cung cấp cái nhìn tổng quan về tình hình kinh doanh thông qua các báo cáo doanh thu vé, doanh thu F&B. Vai trò `investor` có thể xem toàn hệ thống, còn `cluster_manager` chỉ xem được doanh thu cụm rạp mà họ quản lý. |
| **Điều kiện tiên quyết** | Đã đăng nhập bằng tài khoản có thẩm quyền quản lý hoặc đầu tư. |
| **Điều kiện hậu kỳ** | Hệ thống truy xuất và hiển thị dữ liệu chính xác; file Excel được xuất ra nếu có yêu cầu. |
| **Luồng sự kiện chính** | 1. Nhà đầu tư/Quản lý chọn chức năng "Báo cáo doanh thu".<br>2. Hệ thống tải số liệu tổng quan dựa theo phạm vi quyền hạn của Role.<br>3. Người dùng sử dụng công cụ lọc để xem chi tiết.<br>• `<<include>>`: Đăng nhập nội bộ<br>• `<<extend>>`: Lọc theo khoảng thời gian, Xuất file Excel |
| **Luồng sự kiện phụ** | 1. Hệ thống chưa có dữ liệu doanh thu do mới triển khai: Hiển thị giao diện trống với thông báo "Chưa có dữ liệu". |
| **\<Include Use Case\>** | **Đăng nhập nội bộ**<br>1. Người dùng đăng nhập với quyền `investor` hoặc `cluster_manager`.<br>2. Hệ thống phân tích Role và chuyển hướng đến Dashboard giới hạn theo cụm rạp hoặc toàn hệ thống. |
| **\<Extend Use Case\>** | **Lọc theo khoảng thời gian**<br>1. Quản lý chọn bộ lọc (Tháng này, Quý này, Từ ngày...Đến ngày).<br>2. Hệ thống truy xuất bảng `revenue_daily_snapshots` để tổng hợp lại số liệu.<br>3. Cập nhật biểu đồ và bảng kết quả hiển thị. |
| **\<Extend Use Case\>** | **Xuất file Excel**<br>1. Quản lý bấm vào nút "Xuất Excel".<br>2. Hệ thống tổng hợp dữ liệu đang hiển thị và tạo file định dạng .xlsx.<br>3. Trình duyệt tải xuống file báo cáo cho người dùng. |

---

#### h) Use case Quản trị Hệ thống & Cơ sở hạ tầng (Nhà phát triển & Cụm rạp)

##### Sơ đồ Use Case Quản trị Hệ thống & Cơ sở hạ tầng

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome

actor "Nhà phát triển (Dev)\n& Quản lý cụm rạp" as Admin

rectangle "Hệ thống VieCinema" {
  usecase "Quản lý Rạp, Phòng & Sơ đồ ghế" as UC_Cinema
  usecase "Quản lý tài khoản người dùng" as UC_Account
  usecase "Thêm rạp chiếu / Phòng chiếu" as UC_AddCinema
  usecase "Cấp quyền nhân viên" as UC_AssignRole
  usecase "Đăng nhập hệ thống" as UC_Login
}

Admin --> UC_Cinema
Admin --> UC_Account
UC_Cinema ..> UC_Login : <<include>>
UC_Account ..> UC_Login : <<include>>
UC_Cinema <.. UC_AddCinema : <<extend>>
UC_Account <.. UC_AssignRole : <<extend>>
@enduml
```

> *(Copy mã PlantUML trên dán vào Claude Web hoặc draw.io để xuất sơ đồ)*

---

##### Bảng mô tả Use Case Quản trị Hệ thống & Cơ sở hạ tầng

| Tên Use case | Quản trị Hệ thống & Cơ sở hạ tầng |
| :--- | :--- |
| **Actor** | Nhà phát triển (Dev / Super Admin), Quản lý cụm rạp (Cluster Manager) |
| **Mô tả** | Cung cấp chức năng quản lý cốt lõi của hệ thống bao gồm thiết lập danh sách Cụm rạp, Rạp, Phòng chiếu, cấu hình sơ đồ ghế và quản lý phân quyền tài khoản cho nhân viên cấp dưới. |
| **Điều kiện tiên quyết** | Đã đăng nhập bằng tài khoản có quyền `dev` hoặc `cluster_manager`. |
| **Điều kiện hậu kỳ** | Cấu trúc rạp chiếu và tài khoản nhân sự được lưu vào CSDL, cho phép hệ thống vận hành trơn tru. |
| **Luồng sự kiện chính** | 1. Quản trị viên chọn mục "Quản lý Rạp" hoặc "Quản lý Tài khoản".<br>2. Hệ thống hiển thị danh sách rạp/phòng chiếu hoặc danh sách nhân sự.<br>3. Người dùng thao tác Thêm/Sửa/Xóa tùy theo nhu cầu.<br>• `<<include>>`: Đăng nhập hệ thống<br>• `<<extend>>`: Thêm rạp chiếu / Phòng chiếu, Cấp quyền nhân viên |
| **Luồng sự kiện phụ** | 1. Quản lý cụm rạp cố gắng chỉnh sửa rạp không thuộc quyền quản lý: Hệ thống báo lỗi "Bạn không có quyền thao tác trên cụm rạp này". |
| **\<Include Use Case\>** | **Đăng nhập hệ thống**<br>1. Người dùng truy cập trang quản trị nội bộ.<br>2. Xác thực bằng Email và Password.<br>3. Hệ thống kiểm tra Role và cấp phát JWT Token. |
| **\<Extend Use Case\>** | **Thêm rạp chiếu / Phòng chiếu**<br>1. Tại giao diện Quản lý rạp, chọn "Thêm rạp/phòng mới".<br>2. Nhập thông tin cấu hình (Tên phòng, số hàng, số cột, loại màn hình IMAX/2D).<br>3. Hệ thống tự động generate ma trận sơ đồ ghế dựa trên số hàng/cột và lưu vào CSDL. |
| **\<Extend Use Case\>** | **Cấp quyền nhân viên**<br>1. Tại giao diện Quản lý tài khoản, chọn một người dùng bất kỳ.<br>2. Chỉnh sửa Role thành `cinema_manager` hoặc `cinema_staff` và chỉ định rạp làm việc cụ thể.<br>3. Nhấn "Lưu", nhân viên có thể bắt đầu đăng nhập POS để bán vé. |

---

### 3.2.2 Sơ đồ tuần tự (Sequence Diagrams)

Các sơ đồ tuần tự bên dưới minh họa sự tương tác theo thời gian giữa các lớp đối tượng trong hệ thống VieCinema. *(Bạn chỉ cần copy mã Mermaid tương ứng dán vào AI Claude trên web để tạo hình vẽ sơ đồ)*.

#### 1. Sơ đồ tuần tự: Khóa ghế tạm thời trên Redis & Tạo Booking đơn hàng
```mermaid
sequenceDiagram
    autonumber
    actor C as Khách hàng (Client)
    participant FE as ReactJS Frontend
    participant API as Express Controller
    participant Svc as Booking Service
    participant R as Redis Cache
    participant DB as MySQL Database

    C->>FE: Chọn các ghế (VD: A5, A6) & Bấm "Thanh toán"
    FE->>API: POST /api/bookings {screeningId, seatIds: [12, 13]}
    API->>Svc: createBookingSession(userId, screeningId, seatIds)
    
    loop Đối với từng ghế trong danh sách
        Svc->>R: SET seat_hold:{screeningId}:{seatId} userId NX EX 900
        R-->>Svc: Trả về OK (hoặc NULL nếu đã khóa)
    end

    alt TẤT CẢ ghế khóa thành công trên Redis
        Svc->>DB: INSERT INTO bookings (booking_code, user_id, status='pending'...)
        DB-->>Svc: Trả về bookingId & bookingCode
        Svc->>R: SET booking_session:{bookingId} {seatIds, price} EX 900
        Svc-->>API: Trả về kết quả thành công
        API-->>FE: HTTP 201 Created {bookingCode, totalAmount}
        FE-->>C: Chuyển hướng sang màn hình thanh toán VNPay
    else CÓ GHẾ THẤT BẠI (Đã có người khóa trước)
        Svc->>R: DEL seat_hold:{screeningId}:{seatId} (Giải phóng các ghế đã trót giữ)
        Svc-->>API: Ném lỗi Conflict (Seat hold failed)
        API-->>FE: HTTP 409 Conflict "Ghế đã bị người khác chọn"
        FE-->>C: Hiển thị Toast lỗi & cập nhật lại sơ đồ ghế
    end
```

#### 2. Sơ đồ tuần tự: Thanh toán VNPay Sandbox & Gửi Email vé thực tế
```mermaid
sequenceDiagram
    autonumber
    actor C as Khách hàng
    participant FE as ReactJS Frontend
    participant BE as Express Backend
    participant R as Redis Cache
    participant VNPay as VNPay Payment Gateway
    participant DB as MySQL Database
    participant Mail as Nodemailer (Gmail SMTP)

    C->>FE: Nhấn "Thanh toán với VNPay"
    FE->>BE: POST /api/payments/vnpay {bookingId}
    BE->>R: GET booking_session:{bookingId}
    BE->>BE: Sinh vnp_TxnRef & Ký chữ ký HmacSHA512
    BE-->>FE: Trả về paymentUrl của VNPay Sandbox
    FE->>VNPay: Chuyển hướng trình duyệt sang paymentUrl
    C->>VNPay: Quét mã QR / Nhập thẻ ngân hàng Test
    VNPay-->>C: Thanh toán thành công -> Redirect về returnUrl Frontend
    
    par VNPay gọi IPN song song từ máy chủ
        VNPay->>BE: GET /api/payments/vnpay/callback (IPN Query Parameters)
        BE->>BE: Kiểm tra chữ ký HmacSHA512 từ VNPay
        BE->>R: SET payment_cb:{vnp_TxnRef} 1 NX EX 86400 (Check dedup)
        alt Callback Hợp lệ & Chưa từng xử lý
            BE->>DB: UPDATE bookings SET status='confirmed' WHERE id=bookingId
            BE->>DB: INSERT INTO payments (gateway='vnpay', transaction_id...)
            BE->>DB: INSERT INTO tickets (booking_id, seat_id, price...)
            BE->>R: DEL seat_hold:* (Xóa khóa ghế tạm)
            BE->>BE: Generate vé PDF chứa Mã vé (Booking Code)
            BE->>Mail: sendMail({to: user.email, subject: "Vé xem phim VieCinema", attachments: [pdf]})
            Mail-->>BE: Gửi thư thành công đến hộp thư thực tế
            BE-->>VNPay: HTTP 200 {RspCode: "00", Message: "Confirm Success"}
        else Đã được xử lý trước đó
            BE-->>VNPay: HTTP 200 {RspCode: "00", Message: "Order already confirmed"}
        end
    end
```

#### 3. Sơ đồ tuần tự: Hủy đơn đặt vé & Giải phóng ghế
```mermaid
sequenceDiagram
    autonumber
    actor C as Khách hàng
    participant FE as ReactJS Frontend
    participant BE as Express Backend
    participant DB as MySQL Database
    participant R as Redis Cache

    C->>FE: Vào "Lịch sử đặt vé" -> Chọn đơn hàng -> Bấm "Hủy đơn"
    FE->>BE: DELETE /api/bookings/:id/cancel {reason: "Đổi lịch"}
    BE->>DB: Truy vấn Booking & kiểm tra cancel_deadline
    alt Chưa quá hạn hủy vé
        BE->>DB: UPDATE bookings SET status='cancelled', cancelled_at=NOW()
        BE->>DB: UPDATE tickets SET status='cancelled' WHERE booking_id=:id
        BE->>R: DEL seat_hold:{screeningId}:{seatId} (Giải phóng ghế)
        BE-->>FE: HTTP 200 "Hủy đơn thành công"
        FE-->>C: Hiển thị thông báo & cập nhật trạng thái
    else Đã quá hạn hủy
        BE-->>FE: HTTP 400 "Đã quá thời hạn hủy vé"
        FE-->>C: Hiển thị thông báo lỗi
    end
```

#### 4. Sơ đồ tuần tự: Đăng nhập & Xác thực phân quyền (JWT)
```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng (User/Admin)
    participant FE as ReactJS Frontend
    participant API as Express Controller
    participant DB as MySQL Database
    participant JWT as JWT Middleware

    U->>FE: Nhập Email và Password, nhấn "Đăng nhập"
    FE->>API: POST /api/auth/login {email, password}
    API->>DB: Truy vấn user theo email
    DB-->>API: Trả về thông tin user & password_hash
    
    alt User không tồn tại hoặc mật khẩu sai
        API-->>FE: HTTP 401 Unauthorized "Sai thông tin đăng nhập"
        FE-->>U: Hiển thị lỗi
    else Xác thực thành công
        API->>JWT: sign({userId, role}, SECRET, expiresIn='1h')
        JWT-->>API: accessToken
        API->>JWT: sign({userId}, REFRESH_SECRET, expiresIn='7d')
        JWT-->>API: refreshToken
        API->>DB: Lưu refreshToken hash vào bảng refresh_tokens
        API-->>FE: HTTP 200 OK {accessToken, userProfile}, Set-Cookie(refreshToken)
        FE->>FE: Lưu accessToken vào Zustand / LocalStorage
        FE-->>U: Chuyển hướng trang dựa vào Role
    end
```

#### 5. Sơ đồ tuần tự: Quản trị viên thêm Phim mới (Tích hợp Cloudinary)
```mermaid
sequenceDiagram
    autonumber
    actor A as Nhà phát triển / Quản lý
    participant FE as React Admin
    participant API as Express Controller
    participant Cloud as Cloudinary (3rd Party)
    participant DB as MySQL Database

    A->>FE: Điền form thêm phim & chọn file Poster
    FE->>API: POST /api/movies (multipart/form-data)
    
    API->>API: Xác thực JWT & Kiểm tra quyền (Role)
    alt Không đủ quyền
        API-->>FE: HTTP 403 Forbidden
    else Đủ quyền
        API->>Cloud: Upload luồng stream ảnh (UploadStream)
        Cloud-->>API: Trả về secure_url của Poster
        API->>DB: INSERT INTO movies (title, genre, poster_url...)
        DB-->>API: Trả về bản ghi mới
        API-->>FE: HTTP 201 Created {movie_data}
        FE-->>A: Hiển thị thông báo "Thêm phim thành công" & tải lại danh sách
    end
```

#### 6. Sơ đồ tuần tự: Xem báo cáo doanh thu & Xuất Excel
```mermaid
sequenceDiagram
    autonumber
    actor M as Quản lý (Investor/Cluster Manager)
    participant FE as React Admin
    participant API as Express Controller
    participant DB as MySQL Database
    participant Excel as ExcelJS (Export)

    M->>FE: Bấm "Xuất Báo cáo" và chọn khoảng thời gian
    FE->>API: GET /api/revenue?start=...&end=...&export=true
    API->>API: Xác thực JWT & Kiểm tra quyền hạn
    API->>DB: Truy vấn bảng revenue_daily_snapshots
    DB-->>API: Trả về danh sách dữ liệu doanh thu
    
    API->>Excel: Khởi tạo Workbook & Điền dữ liệu
    Excel-->>API: Trả về Buffer file .xlsx
    API-->>FE: HTTP 200 OK (Content-Type: application/vnd.openxmlformats...)
    FE->>FE: Tạo thẻ <a> và trigger Blob Download
    FE-->>M: Trình duyệt tải xuống file Baocao_Doanhthu.xlsx
```

#### 7. Sơ đồ tuần tự: Thêm Phòng chiếu & Tự động sinh Ma trận Ghế
```mermaid
sequenceDiagram
    autonumber
    actor A as Quản trị viên
    participant FE as React Admin
    participant API as Express Controller
    participant DB as MySQL Database

    A->>FE: Nhập Tên phòng, Hàng (10), Cột (12), Loại màn hình
    FE->>API: POST /api/rooms {cinemaId, name, rows: 10, cols: 12}
    API->>DB: INSERT INTO rooms (...)
    DB-->>API: roomId
    
    API->>API: Khởi tạo mảng 120 ghế (A1 -> J12)
    API->>DB: Bulk INSERT INTO seats (room_id, row_label, col_number...)
    DB-->>API: Xác nhận Insert thành công
    API-->>FE: HTTP 201 Created {roomId, totalSeats: 120}
    FE-->>A: Hiển thị thông báo thành công
```

#### 8. Sơ đồ tuần tự: Khách hàng áp dụng Mã Khuyến mãi
```mermaid
sequenceDiagram
    autonumber
    actor C as Khách hàng
    participant FE as ReactJS Frontend
    participant API as Express Controller
    participant DB as MySQL Database

    C->>FE: Nhập mã "SALE20" vào ô Khuyến mãi
    FE->>API: POST /api/promotions/verify {code, bookingAmount}
    API->>DB: Truy vấn bảng promotions theo code
    
    alt Không tìm thấy hoặc Hết hạn
        API-->>FE: HTTP 400 "Mã không hợp lệ hoặc đã hết hạn"
    else Hợp lệ
        API->>API: Tính toán số tiền được giảm
        API-->>FE: HTTP 200 {discountAmount, valid: true}
        FE->>FE: Trừ tiền discountAmount khỏi finalAmount
        FE-->>C: Hiển thị số tiền giảm và Tổng thanh toán mới
    end
```

---

### 3.2.3 Sơ đồ hoạt động (Activity Diagrams)

Các sơ đồ hoạt động mô tả chi tiết luồng điều khiển của tiến trình công việc trong ứng dụng:

#### 1. Sơ đồ hoạt động: Luồng Khách hàng đặt vé và thanh toán VNPay
```mermaid
stateDiagram-v2
    [*] --> BietDanhSachPhim: Khách hàng vào trang chủ
    BietDanhSachPhim --> ChonPhim: Chọn phim muốn xem
    ChonPhim --> XemTrailerChiTiet: Xem thông tin chi tiết & Trailer
    XemTrailerChiTiet --> ChonSuatChieu: Chọn Cụm rạp, Ngày & Giờ chiếu
    ChonSuatChieu --> HienThiSoDoGhe: Xem sơ đồ ghế trực quan
    HienThiSoDoGhe --> ChonGhe: Chọn vị trí ghế (tối đa 10 ghế)
    ChonGhe --> ChonCombo: Chọn Combo bắp nước ăn kèm (tùy chọn)
    ChonCombo --> KiemTraGheRedis: Nhấn "Tiến hành thanh toán"
    
    state KiemTraGheRedis <<choice>>
    KiemTraGheRedis --> ThongBaoTrungGhe: Ghế đã bị giữ / bán (Fail)
    ThongBaoTrungGhe --> HienThiSoDoGhe: Chọn lại ghế khác
    
    KiemTraGheRedis --> KhoaGheRedis: Ghế còn trống (Success)
    KhoaGheRedis --> ChuyenSangVNPay: Giữ ghế 15p & Tạo đơn pending
    ChuyenSangVNPay --> ThucHienThanhToan: Thanh toán qua cổng VNPay Sandbox
    
    state ThucHienThanhToan <<choice>>
    ThucHienThanhToan --> ThanhToanThatBai: Hủy giao dịch / Lỗi thẻ
    ThanhToanThatBai --> HienThiSoDoGhe: Trở về thử lại (trước 15p)
    
    ThucHienThanhToan --> ThanhToanThanhCong: Giao dịch VNPay thành công
    ThanhToanThanhCong --> CapNhatDonConfirmed: Cập nhật DB & Giải phóng Redis
    CapNhatDonConfirmed --> GuiEmailVeThucTe: Nodemailer gửi email vé PDF chứa Mã vé
    GuiEmailVeThucTe --> HienThiVeDienTu: Màn hình báo thành công & xem vé
    HienThiVeDienTu --> [*]
```

#### 2. Sơ đồ hoạt động: Luồng Tra cứu & Soát vé tại rạp của Nhân viên (Staff)
```mermaid
flowchart TD
    Start([Nhân viên mở Web App Soát vé]) --> ScanQR[Nhập mã vé (Booking Code) do khách cung cấp]
    ScanQR --> SendAPI[Gửi mã vé lên Backend API check-in]
    SendAPI --> CheckDB{Kiểm tra thông tin vé trong MySQL}
    
    CheckDB -- Không tìm thấy / Chưa trả tiền --> Err1[Cảnh báo ĐỎ: Vé không hợp lệ / Chưa thanh toán]
    CheckDB -- Tìm thấy vé hợp lệ --> CheckUsed{Kiểm tra trường is_checked_in == TRUE?}
    
    CheckUsed -- Đã dùng rồi --> Err2[Cảnh báo ĐỎ: VÉ ĐÃ CHECK-IN TRƯỚC ĐÓ LÚC HH:MM]
    CheckUsed -- Chưa dùng --> Success[Cập nhật is_checked_in = TRUE & checked_in_at = NOW]
    
    Success --> InformSuccess[Hiển thị màn hình XANH LÁ: Check-in THÀNH CÔNG! Mời khách vào phòng]
    Err1 --> End([Hoàn tất lượt soát vé])
    Err2 --> End
    InformSuccess --> End
```

#### 3. Sơ đồ hoạt động: Luồng Nhân viên đặt vé tại quầy (Walk-in Booking)
```mermaid
flowchart TD
    Start([Nhân viên mở mục Đặt vé tại quầy]) --> SelectScreening[Chọn suất chiếu và xem sơ đồ ghế]
    SelectScreening --> SelectSeat[Chọn ghế cho khách hàng]
    SelectSeat --> LookupCustomer{Tra cứu khách hàng theo SĐT/Email?}
    
    LookupCustomer -- Tìm thấy tài khoản --> LinkAccount[Liên kết đơn hàng với tài khoản khách & Khuyến mãi]
    LookupCustomer -- Không tìm thấy --> GuestInfo[Nhập tên & SĐT khách vãng lai]
    
    LinkAccount --> SelectPayment[Chọn phương thức thanh toán]
    GuestInfo --> SelectPayment
    
    SelectPayment --> CheckDB{Kiểm tra trạng thái ghế trong DB?}
    
    CheckDB -- Đã có người đặt --> ErrSeat[Thông báo: Ghế đã có người đặt]
    ErrSeat --> SelectSeat
    
    CheckDB -- Ghế trống --> CreateBooking[Tạo Booking trực tiếp status='confirmed' & Ticket]
    CreateBooking --> ClearCache[Xóa cache trạng thái ghế trên Redis]
    ClearCache --> PrintTicket[Phát hành vé / Hiển thị Mã vé cho khách]
    PrintTicket --> End([Hoàn tất đặt vé tại quầy])
```

#### 4. Sơ đồ hoạt động: Luồng Đăng ký & Đăng nhập Hệ thống
```mermaid
stateDiagram-v2
    [*] --> VaoTrangDangNhap: Khách hàng vào trang Đăng nhập
    
    state ChonThaoTac <<choice>>
    VaoTrangDangNhap --> ChonThaoTac
    
    ChonThaoTac --> DangKy: Chọn "Đăng ký tài khoản"
    DangKy --> NhapThongTinDK: Điền Email, SĐT, Mật khẩu
    NhapThongTinDK --> GoiAPIDK: Bấm "Đăng ký"
    
    state KiemTraDK <<choice>>
    GoiAPIDK --> KiemTraDK: Hệ thống kiểm tra trùng lặp
    KiemTraDK --> NhapThongTinDK: Trùng Email/SĐT (Báo lỗi đỏ)
    KiemTraDK --> PhatSinhOTP: Hợp lệ (Thành công)
    PhatSinhOTP --> XacThucEmail: Hệ thống gửi OTP qua Email
    XacThucEmail --> DangNhap: Kích hoạt tài khoản thành công
    
    ChonThaoTac --> DangNhap: Chọn "Đăng nhập"
    DangNhap --> NhapThongTinDN: Nhập Email/SĐT & Mật khẩu
    NhapThongTinDN --> KiemTraDN: Nhấn "Đăng nhập"
    
    state KiemTraDN <<choice>>
    KiemTraDN --> NhapThongTinDN: Sai thông tin (Báo lỗi)
    KiemTraDN --> CapJWT: Thông tin chính xác
    
    CapJWT --> PhanQuyenDashboard: Cấp JWT accessToken & refreshToken
    PhanQuyenDashboard --> [*]: Chuyển hướng theo Role (Admin/Staff/Client)
```

#### 5. Sơ đồ hoạt động: Luồng Quản trị viên (Admin) Lập lịch chiếu
```mermaid
flowchart TD
    Start([Quản lý Rạp mở trang Quản lý Suất chiếu]) --> ChonPhimVaRap[Chọn bộ phim cần lên lịch & Chọn Rạp, Phòng chiếu]
    ChonPhimVaRap --> ChonThoiGian[Nhập thời gian bắt đầu chiếu (Ngày/Giờ)]
    ChonThoiGian --> TinhThoiGianKetThuc[Hệ thống tự động tính Thời gian kết thúc = Bắt đầu + Thời lượng + 15p dọn dẹp]
    TinhThoiGianKetThuc --> TinhGiaVe[Cài đặt giá vé cơ bản & tỷ lệ giá theo loại ghế VIP/Couple]
    TinhGiaVe --> LuuSuatChieu[Nhấn nút 'Lưu Suất chiếu']
    
    LuuSuatChieu --> ValidateConflict{Hệ thống kiểm tra trùng giờ chiếu trong DB?}
    
    ValidateConflict -- Bị trùng giờ (Xung đột) --> ShowError[Cảnh báo ĐỎ: Phòng chiếu này đang bận từ HH:MM đến HH:MM]
    ShowError --> ChonThoiGian
    
    ValidateConflict -- Hợp lệ (Phòng trống) --> SaveDB[Lưu suất chiếu mới vào MySQL & Phát sinh giá ghế]
    SaveDB --> ShowSuccess[Hiển thị thông báo XANH LÁ: Thêm lịch chiếu thành công]
    ShowSuccess --> End([Hoàn tất lập lịch])
```

#### 6. Sơ đồ hoạt động: Luồng Quản lý Rạp thêm Phòng chiếu và Ghế
```mermaid
flowchart TD
    Start([Bắt đầu thêm Phòng chiếu]) --> InputInfo[Nhập Tên phòng, Số Hàng, Số Cột, Loại phòng]
    InputInfo --> Submit[Bấm Lưu]
    Submit --> CheckCapacity{Số ghế > 500?}
    
    CheckCapacity -- Quá lớn --> Err1[Báo lỗi: Số ghế vượt quá quy định]
    Err1 --> InputInfo
    
    CheckCapacity -- Hợp lệ --> CreateRoom[Tạo bản ghi Phòng (Room) vào CSDL]
    CreateRoom --> GenerateMatrix[Thuật toán vòng lặp sinh tự động Ma trận Ghế]
    GenerateMatrix --> ConfigSeat[Tùy biến loại ghế: Chuyển hàng chót thành Couple, hàng giữa thành VIP]
    ConfigSeat --> SaveSeats[Bulk Insert vào bảng Seats]
    SaveSeats --> End([Hoàn tất tạo phòng chiếu])
```

#### 7. Sơ đồ hoạt động: Luồng Khách hàng cập nhật thông tin & Đổi mật khẩu
```mermaid
stateDiagram-v2
    [*] --> VaoProfile: Truy cập trang Hồ sơ cá nhân
    
    state ChonHanhDong <<choice>>
    VaoProfile --> ChonHanhDong
    
    ChonHanhDong --> CapNhatThongTin: Sửa Tên, Ngày sinh, Giới tính
    CapNhatThongTin --> GoiAPICapNhat: Nhấn "Lưu thông tin"
    GoiAPICapNhat --> CapNhatThanhCong: Cập nhật DB & Trả về User mới
    
    ChonHanhDong --> DoiMatKhau: Nhập Mật khẩu cũ & Mật khẩu mới
    DoiMatKhau --> GoiAPIDoiMK: Nhấn "Đổi mật khẩu"
    
    state KiemTraMatKhauCu <<choice>>
    GoiAPIDoiMK --> KiemTraMatKhauCu: So sánh Bcrypt hash
    KiemTraMatKhauCu --> DoiMKThanhCong: Trùng khớp -> Mã hóa mật khẩu mới & Lưu DB
    KiemTraMatKhauCu --> BieuHienLoi: Sai mật khẩu cũ -> Báo lỗi đỏ
    
    DoiMKThanhCong --> [*]: Đăng xuất & yêu cầu đăng nhập lại
    CapNhatThanhCong --> [*]: Hiển thị Toast xanh lá
```

#### 8. Sơ đồ hoạt động: Luồng Áp dụng Khuyến mãi (Voucher)
```mermaid
flowchart TD
    Start([Màn hình Thanh toán]) --> InputCode[Khách hàng nhập Mã giảm giá]
    InputCode --> VerifyAPI[Gửi API kiểm tra Mã]
    VerifyAPI --> CheckValid{Mã có hợp lệ, còn hạn & đủ điều kiện?}
    
    CheckValid -- Không --> ShowErr[Báo lỗi: Mã không tồn tại / Hết hạn / Đơn hàng chưa đạt yêu cầu]
    ShowErr --> InputCode
    
    CheckValid -- Hợp lệ --> CalcDiscount[Tính số tiền giảm dựa trên Loại KM: Theo % hoặc Số tiền cố định]
    CalcDiscount --> UpdateTotal[Trừ tiền giảm khỏi Tổng hóa đơn cuối cùng]
    UpdateTotal --> LockPromo[Khóa mã tạm thời trong lúc thanh toán]
    LockPromo --> Payment[Chuyển sang bước chọn cổng VNPay]
    Payment --> End([Hoàn tất áp mã])
```

---

## 3.3 Hệ thống màn hình (Giao diện ứng dụng UI/UX)

Hệ thống giao diện người dùng VieCinema được thiết kế theo phong cách hiện đại (Dark Theme kết hợp tone đỏ/vàng neon sang trọng), tối ưu trải nghiệm trên cả thiết bị Máy tính (Desktop) và Di động (Mobile Responsive). Các màn hình được xây dựng dạng ứng dụng trang đơn (Single Page Application - SPA) với ReactJS, Vite và TailwindCSS.

### 3.3.1 Màn hình Phân hệ Khách hàng (Client Portal)

#### 1. Giao diện Trang chủ & Danh sách Phim (`/`)
- **Khối Header:** Logo VieCinema nổi bật, thanh tìm kiếm phim real-time, menu điều hướng (Phim, Rạp/Lịch chiếu, Khuyến mãi), nút Đăng nhập / Đăng ký và Avatar cá nhân.
- **Khối Hero Carousel:** Banner tự động trình chiếu các bộ phim bom tấn nổi bật nhất với hiệu ứng mượt mà.
- **Khối Danh sách Phim:** Tabs chuyển đổi "Phim Đang Chiếu" và "Phim Sắp Chiếu". Thẻ phim (Movie Card) thiết kế đẹp mắt hiển thị ảnh Poster, nhãn độ tuổi (P, T13, T16, T18), tên phim, thể loại, thời lượng và nút "Mua vé" với hiệu ứng hover bóng bẩy.
- **Khối Footer:** Thông tin chuỗi rạp VieCinema, tổng đài hỗ trợ, điều khoản dịch vụ và các biểu trưng chứng nhận thanh toán VNPay an toàn.

#### 2. Giao diện Chi tiết Phim & Chọn Suất chiếu (`/movies/:slug`)
- **Khối Backdrop Hero:** Ảnh banner mờ kích thước lớn làm nền đằng sau.
- **Khối Thông tin chính:** Poster phim, Tên phim, Đạo diễn, Diễn viên, Khung phát Video Trailer YouTube nhúng trực tiếp.
- **Khối Tra cứu Lịch chiếu:** 
  - Chọn Cụm rạp (VD: VieCinema Quận 1, VieCinema Thủ Đức).
  - Thanh chọn Ngày chiếu (Thứ 2 đến Chủ nhật).
  - Danh sách khung giờ chiếu dạng các nút lựa chọn (VD: `14:30`, `17:15`, `20:00`). Nút giờ chiếu hiển thị kèm loại phòng (2D, 3D, IMAX) và số lượng ghế trống còn lại.

#### 3. Giao diện Chọn Ghế trên Sơ đồ Grid (`/booking/:screeningId/seats`)
- **Màn hình chiếu (Screen Indicator):** Vùng cong phát sáng tượng trưng cho màn hình rạp chiếu phim ở phía trên cùng.
- **Sơ đồ ghế (Interactive Grid Map):** Các ô ghế được xếp theo đúng hàng (A, B, C, D...) và số ghế (1, 2, 3...):
  - *Ghế trống Standard:* Màu xám viền trắng.
  - *Ghế trống VIP:* Màu tím viền vàng.
  - *Ghế Couple (đôi):* Màu hồng đôi.
  - *Ghế đang chọn:* Hiển thị màu vàng rực rỡ có hiệu ứng chọn.
  - *Ghế đã bán / đang bị người khác giữ:* Màu xám đậm có biểu tượng dấu `X` (không thể click).
- **Khối Chú thích (Legend):** Phân biệt rõ các loại màu sắc ghế.
- **Khối Thanh toán cố định (Bottom Bar Summary):** Hiển thị danh sách ghế đã chọn (VD: `A5, A6`), tổng tiền tạm tính và đồng hồ đếm ngược 15 phút giữ ghế tạm thời trên Redis.

#### 4. Giao diện Chọn Combo & Thanh toán VNPay (`/booking/:id/checkout`)
- **Khối Combo Bắp nước:** Danh sách các gói Combo F&B (VD: Combo Single: 1 Bắp + 1 Nước; Combo Couple: 1 Bắp lớn + 2 Nước) với ảnh minh họa, nút cộng/trừ số lượng.
- **Khối Thông tin Đơn hàng:** Tóm tắt Phim, Suất chiếu, Phòng chiếu, Ghế ngồi, Combo ăn kèm và Mã giảm giá.
- **Khối Cổng thanh toán:** Chọn cổng thanh toán duy nhất **VNPay (VNPAY-QR / Thẻ ATM / VISA)**.
- **Nút "Thanh toán qua VNPay":** Khi bấm sẽ tạo chữ ký số và điều hướng sang trang VNPay Sandbox.

#### 5. Giao diện Kết quả & Vé điện tử (`/booking/success/:code`)
- **Thông báo thành công:** Màn hình xanh lá chúc mừng giao dịch hoàn tất.
- **Vé điện tử (E-Ticket Card):** Mã Booking Code kích thước lớn nổi bật, Thông tin suất chiếu sẵn sàng để nhân viên soát vé tra cứu.
- **Thông báo Email:** Nhắc nhở khách hàng: *"Một thư điện tử thực tế chứa file PDF vé điện tử đã được tự động gửi về địa chỉ email [user@gmail.com] của bạn."*

#### 6. Giao diện Hồ sơ cá nhân & Lịch sử đặt vé (`/profile`, `/user/bookings`)
- **Khối Thông tin cá nhân:** Avatar, Họ tên, Email, SĐT, Ngày sinh, nút "Chỉnh sửa" và "Đổi mật khẩu".
- **Khối Lịch sử giao dịch:** Danh sách đơn đặt vé sắp xếp theo mới nhất, có nhãn trạng thái (Đã xác nhận / Đã hủy / Đã hết hạn), nhấn vào xem chi tiết và Mã vé (Booking Code).

---

### 3.3.2 Màn hình Phân hệ Quản trị (Admin Dashboard)

#### 1. Giao diện Dashboard Thống kê tổng quan (`/admin/dashboard`)
- **Các thẻ chỉ số KPI:** Tổng doanh thu, Số vé bán ra trong tháng, Số lượt khách hàng đăng ký mới, Số suất chiếu phục vụ.
- **Biểu đồ doanh thu (Recharts):** Biểu đồ cột thể hiện xu hướng doanh thu từng ngày trong tháng và biểu đồ tròn phân bổ tỷ trọng doanh thu giữa Vé phim và Combo bắp nước.

#### 2. Giao diện Quản lý Phim & Upload Cloudinary (`/admin/movies`)
- **Bảng dữ liệu (Data Table):** Danh sách phim, poster thu nhỏ, thời lượng, trạng thái, nút Sửa/Xóa.
- **Modal Thêm/Sửa Phim:** Form nhập thông tin phim, ô chọn file upload Poster/Banner trực tiếp lên máy chủ đám mây Cloudinary, ô nhập link YouTube trailer.

#### 3. Giao diện Quản lý Rạp, Phòng chiếu & Sơ đồ ghế (`/admin/cinemas`)
- **Danh sách cụm rạp & rạp con:** Hiển thị dạng Accordion/Tree.
- **Form thêm phòng chiếu:** Nhập tên phòng, loại phòng (2D/3D/IMAX), số hàng/cột, thiết lập loại ghế.
- **Sơ đồ ghế thiết kế:** Grid trực quan cho phép Admin kéo thả chọn ghế Standard / VIP / Couple / Disabled.

#### 4. Giao diện Quản lý Lịch chiếu (`/admin/screenings`)
- **Form tạo suất chiếu:** Chọn phim, chọn rạp, chọn phòng chiếu, chọn ngày & giờ bắt đầu. Hệ thống tự động tính thời gian dọn dẹp phòng và cảnh báo màu đỏ nếu trùng lịch.

#### 5. Giao diện Quản lý Combo F&B (`/admin/fnb`)
- **Bảng dữ liệu:** Danh sách các món F&B, ảnh thu nhỏ, giá bán, trạng thái (Đang bán / Ngừng bán).
- **Modal Thêm/Sửa F&B:** Form nhập tên, mô tả, giá, upload ảnh minh họa lên Cloudinary.

#### 6. Giao diện Quản lý Đơn hàng (`/admin/bookings`)
- **Bảng danh sách đơn hàng:** Mã đơn, Tên khách, Phim, Suất chiếu, Số ghế, Tổng tiền, Trạng thái, Kênh (Online/Counter).
- **Bộ lọc tìm kiếm:** Theo mã đơn, SĐT khách, trạng thái, ngày tạo.

#### 7. Giao diện Tra cứu & Soát vé cho Nhân viên (`/staff/checkin`)
- **Khung tìm kiếm mã vé:** Ô nhập mã vé (Booking Code) do khách hàng cung cấp.
- **Màn hình Phản hồi Soát vé:** Trả về kết quả XANH (Vé hợp lệ - Cho phép vào) hoặc ĐỎ (Vé giả / Vé đã check-in trước đó / Không tìm thấy vé).

#### 8. Giao diện Đặt vé tại quầy cho Nhân viên (`/staff/walk-in`)
- **Chọn suất chiếu:** Danh sách suất chiếu hôm nay tại rạp mà nhân viên thuộc quản lý.
- **Sơ đồ ghế:** Grid trực quan giống khách hàng, cho phép nhân viên chọn ghế.
- **Tra cứu khách hàng:** Ô nhập SĐT để tìm tài khoản, hoặc nhập tên khách vãng lai.
- **Xác nhận đặt vé:** Chọn phương thức thanh toán (Tiền mặt/VNPay) và phát hành vé.

#### 9. Giao diện Quản lý Tài khoản người dùng (`/admin/users`)
- **Bảng danh sách User:** Họ tên, Email, SĐT, Role, Trạng thái (Active/Blocked), Ngày đăng ký.
- **Thao tác:** Đổi vai trò (Role), Khóa/Mở khóa tài khoản, Tạo tài khoản Staff mới.

---

## 3.4 Hệ thống báo biểu (Reporting System)

Hệ thống VieCinema cung cấp phân hệ xuất báo cáo chi tiết dành cho Quản trị viên và Quản lý cụm rạp nhằm phục vụ công tác kiểm soát tài chính và lập kế hoạch kinh doanh:

### 3.4.1 Báo cáo doanh thu theo Thời gian & Cụm rạp
- **Nội dung:** Thống kê tổng tiền bán vé phim, tổng tiền bán đồ ăn thức uống (F&B), số lượng đơn hàng đặt qua VNPay thành công và các giao dịch hủy/hoàn tiền.
- **Phân quyền xem:**
  - Dev & Investor: Xem doanh thu toàn hệ thống.
  - Cluster Manager: Xem doanh thu cụm rạp mình quản lý.
  - Cinema Manager: Xem doanh thu rạp mình quản lý.
- **Định dạng kết xuất:** Cho phép xuất dữ liệu ra file **Excel (`.xlsx`)** hoặc tệp **PDF (`.pdf`)** có logo và tiêu đề báo cáo chính thức của VieCinema.

#### Mẫu Báo Cáo Doanh Thu Bán Vé & F&B (Mô phỏng):
```
========================================================================================
                         CÔNG TY CỔ PHẦN ĐIỆN ẢNH VIECINEMA
                      BÁO CÁO DOANH THU THEO CỤM RẠP & THỜI GIAN
                        (Từ ngày: 01/07/2026 - Đến ngày: 31/07/2026)

Cụm Rạp: VieCinema Quận 1
----------------------------------------------------------------------------------------
STT | Ngày       | Số Vé Bán | Doanh Thu Vé (VNĐ) | Doanh Thu F&B (VNĐ) | Tổng Doanh Thu
----------------------------------------------------------------------------------------
01  | 01/07/2026 |   320     |    28,800,000      |     8,500,000       |   37,300,000
02  | 02/07/2026 |   410     |    36,900,000      |    11,200,000       |   48,100,000
... | ...        |   ...     |    ...             |    ...              |   ...
----------------------------------------------------------------------------------------
TỔNG CỘNG        | 9,850 vé  |   886,500,000 VNĐ  |   245,000,000 VNĐ   | 1,131,500,000 VNĐ
========================================================================================
Người Lập Báo Cáo                                                    Giám Đốc Cụm Rạp
  (Ký, họ tên)                                                          (Ký, họ tên)
```

---

### 3.4.2 Báo cáo Thống kê Phim ăn khách (Top Movies Report)
- **Nội dung:** Thống kê chi tiết danh sách phim theo thứ tự doanh thu từ cao xuống thấp, số lượt suất chiếu đã phục vụ, số vé bán ra và **tỷ lệ lấp đầy phòng chiếu (Occupancy Rate)** trung bình của từng phim.
- **Ứng dụng:** Giúp người quản lý rạp đánh giá độ hot của phim để kịp thời tăng thêm suất chiếu vào các khung giờ vàng cho các phim bán chạy.

---

### 3.4.3 Mẫu Vé điện tử PDF (Đính kèm Email thực tế)
File PDF vé điện tử được hệ thống tự động tạo bằng Nodemailer và gửi thẳng về hòm thư người dùng có bố cục chuẩn như sau:

```text
+-----------------------------------------------------------------------+
|  🎬 HÓA ĐƠN VÉ ĐIỆN TỬ VIECINEMA                                     |
|  Mã Booking: VIE892341                     Ngày đặt: 20/07/2026       |
+-----------------------------------------------------------------------+
|  Phim: LẬT MẶT 7: ONE WISH                                            |
|  Rạp: VieCinema Quận 1 - Phòng chiếu: IMAX 02                         |
|  Suất chiếu: 19:30 - Thứ Bảy (25/07/2026)                             |
|  Ghế ngồi: H08, H09 (VIP)                                             |
|  Combo F&B: 01x Combo Couple (1 Bắp Lớn + 2 Nước Ngọt)                |
|  Tổng thanh toán: 280,000 VNĐ (Đã thanh toán qua VNPay)               |
+-----------------------------------------------------------------------+
|                                [ MÃ VÉ ]                              |
|                               VIE892341                               |
|                                                                       |
|  * Vui lòng đọc mã vé này cho nhân viên soát vé tại cửa phòng chiếu.  |
+-----------------------------------------------------------------------+
```
