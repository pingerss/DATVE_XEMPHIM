# 🎓 TÀI LIỆU TOÀN DIỆN THUYẾT TRÌNH BẢO VỆ ĐỒ ÁN TRƯỚC HỘI ĐỒNG
## ĐỀ TÀI: HỆ THỐNG QUẢN LÝ & ĐẶT VÉ XEM PHIM TRỰC TUYẾN ĐA CỤM RẠP (VIECINEMA)

---

> **Dành cho:** Sinh viên / Nhóm tác giả bảo vệ đồ án tốt nghiệp, đề tài nghiên cứu ứng dụng hoặc hội đồng nghiệm thu kỹ thuật.  
> **File trình chiếu trực quan (Slide Deck tương tác):** Mở trực tiếp file [`SLIDES_THUYET_TRINH.html`](file:///d:/cinema_app/SLIDES_THUYET_TRINH.html) bằng bất kỳ trình duyệt nào (Chrome, Edge) để trình chiếu toàn màn hình (ấn phím `F`), xem lời thoại (`N`), mở bảng tài khoản demo (`D`) và mở bộ câu hỏi phản biện (`Q`).

---

## 📌 MỤC LỤC TÀI LIỆU
1. [Chiến Lược Thuyết Trình & Phân Bổ Thời Gian (15 - 20 Phút)](#1-chiến-lược-thuyết-trình--phân-bổ-thời-gian)
2. [Kịch Bản Thuyết Trình Chi Tiết Từng Slide (Slide-by-Slide Script)](#2-kịch-bản-thuyết-trình-chi-tiết-từng-slide)
3. [Điểm Sáng Kỹ Thuật Đắt Giá Cần Nhấn Mạnh Trước Hội Đồng](#3-điểm-sáng-kỹ-thuật-đắt-giá-cần-nhấn-mạnh)
4. [Kịch Bản Demo Trực Tiếp Từng Bước (Live Demo Step-by-Step)](#4-kịch-bản-demo-trực-tiếp-từng-bước)
5. [Bộ 15 Câu Hỏi Phản Biện Của Hội Đồng & Câu Trả Lời Mẫu Xuất Sắc](#5-bộ-15-câu-hỏi-phản-biện-hội-đồng--câu-trả-lời-mẫu)
6. [Bảng Tra Cứu Tài Khoản Dữ Liệu Mẫu 10 Tỉnh Thành](#6-bảng-tra-cứu-tài-khoản-dữ-liệu-mẫu)

---

## 1. CHIẾN LƯỢC THUYẾT TRÌNH & PHÂN BỔ THỜI GIAN

Một buổi bảo vệ đồ án trước Hội đồng thường kéo dài **25 - 30 phút** (gồm 15 - 18 phút thuyết trình & demo + 10 - 12 phút hỏi đáp phản biện). Phân bổ thời gian vàng như sau:

| Phần | Nội Dung Trọng Tâm | Slide | Thời Gian |
| :--- | :--- | :---: | :---: |
| **Phần 1: Mở đầu & Bối cảnh** | Giới thiệu tên đề tài, tính cấp thiết, hạn chế của hệ thống cũ, mục tiêu và phạm vi hệ thống. | 1 – 3 | **2 phút** |
| **Phần 2: Kiến trúc & Công nghệ** | Sơ đồ kiến trúc Modular Monolith, Database Schema 39 bảng, RBAC 6 vai trò, Tech Stack (React 18 + Node + MySQL + Redis + Socket.io). | 4 – 7 | **4 phút** |
| **Phần 3: Điểm sáng Kỹ thuật & Concurrency** | **Trọng tâm kỹ thuật:** Giải quyết tranh chấp ghế (Redis Lua Script TTL 15m), Socket.io Real-time room, VNPay Idempotency & SHA512. | 8 – 10 | **4 phút** |
| **Phần 4: Luồng nghiệp vụ & Vận hành** | Luồng đặt vé online, Quản trị phân phối & Lập lịch chiếu, Nghiệp vụ quầy (Bán vé walk-in & Soát vé QR), Background Cron. | 11 – 14 | **3 phút** |
| **Phần 5: Kiểm thử & Live Demo** | Kết quả Test Cases, Demo thực tế 2 trình duyệt giữ ghế đồng thời, thanh toán VNPay gửi email vé QR và nhân viên quét mã soát vé. | 15 – 16 | **4 phút** |
| **Phần 6: Kết luận & Hỏi đáp (Q&A)** | Đánh giá kết quả, hạn chế còn tồn tại, hướng phát triển tương lai và lời cảm ơn. | 17 – 19 | **1 phút** |
| **TỔNG CỘNG** | | | **18 phút** |

---

## 2. KỊCH BẢN THUYẾT TRÌNH CHI TIẾT TỪNG SLIDE

### 🎬 SLIDE 1: TRANG BÌA (COVER SLIDE)
* **Tiêu đề:** Hệ Thống Quản Lý & Đặt Vé Xem Phim Trực Tuyến Đa Cụm Rạp (VieCinema)
* **Lời thoại gợi ý:**
  > *"Kính thưa Quý Thầy/Cô trong Hội đồng chấm đề tài tốt nghiệp và toàn thể các bạn sinh viên có mặt ngày hôm nay.  
  > Em tên là [...], đại diện nhóm nghiên cứu và phát triển dự án. Hôm nay, nhóm xin được phép báo cáo kết quả thực hiện đề tài: **'Hệ thống Quản lý và Đặt vé xem phim trực tuyến đa cụm rạp VieCinema'**.  
  > Đề tài được xây dựng nhằm giải quyết bài toán thương mại điện tử thực tiễn trong ngành chiếu phim, ứng dụng các công nghệ hiện đại để xử lý tranh chấp dữ liệu thời gian thực (Concurrency Control) và tự động hóa toàn diện quy trình vận hành chuỗi rạp."*

---

### 🎬 SLIDE 2: ĐẶT VẤN ĐỀ & TÍNH CẤP THIẾT
* **Nội dung:** Hạn chế của bán vé truyền thống vs. Giải pháp VieCinema.
* **Lời thoại gợi ý:**
  > *"Thưa Hội đồng, xuất phát từ thực tế thị trường điện ảnh Việt Nam phát triển rất nhanh với lượng khán giả đến rạp tăng đột biến vào các dịp lễ và phim bom tấn. Phương thức mua vé truyền thống tại quầy bộc lộ nhiều điểm nghẽn: khách hàng mất thời gian xếp hàng, dễ bị hết vé, vé giấy dễ thất lạc; trong khi doanh nghiệp chịu chi phí nhân sự lớn và khó tổng hợp dữ liệu doanh thu đa cụm rạp theo thời gian thực.  
  > Đặc biệt trên môi trường trực tuyến, bài toán khó nhất là hiện tượng **Double-Booking (Đặt trùng ghế)** khi hàng ngàn người cùng bấm chọn và thanh toán 1 vị trí ghế trong cùng 1 thời điểm. Dự án VieCinema ra đời để giải quyết triệt để các hạn chế trên."*

---

### 🎬 SLIDE 3: MỤC TIÊU & PHẠM VI DỰ ÁN
* **Nội dung:** Mục tiêu kỹ thuật, nghiệp vụ và phạm vi 10 tỉnh thành, 6 vai trò.
* **Lời thoại gợi ý:**
  > *"Về mục tiêu kỹ thuật, nhóm đặt trọng tâm vào việc thiết kế Backend theo mô hình Modular Monolith vững chắc, chuẩn hóa cơ sở dữ liệu quan hệ MySQL với 39 bảng (đáp ứng chuẩn 3NF và tính toàn vẹn ACID), tích hợp Redis In-Memory giải quyết tranh chấp đồng thời và xây dựng Frontend Single Page Application bằng React 18 TypeScript.  
  > Về phạm vi triển khai, hệ thống mô phỏng chuỗi rạp tại 10 tỉnh thành lớn của Việt Nam, hỗ trợ đầy đủ 6 nhóm đối tượng người dùng: từ Quản trị viên cấp cao, Nhà đầu tư, Quản lý Cụm, Quản lý Rạp, Nhân viên soát vé đến Khách hàng xem phim."*

---

### 🎬 SLIDE 4 & 5: KIẾN TRÚC HỆ THỐNG & TECH STACK
* **Nội dung:** Sơ đồ kiến trúc phân tầng, kết nối Client - REST API - WebSockets - Redis - MySQL - 3rd Services.
* **Lời thoại gợi ý:**
  > *"Về kiến trúc tổng thể, hệ thống được phân tầng rõ rệt:  
  > - **Tầng Giao diện (Client):** Sử dụng React 18, TypeScript và Vite, quản lý trạng thái bằng Zustand và quản lý server-state bằng TanStack React Query v5.  
  > - **Tầng Máy chủ (Backend):** Sử dụng Node.js và Express, tổ chức theo mô hình Controller - Service - Model với hệ thống Middleware bảo mật gồm JWT, RBAC, RateLimiter và Helmet.  
  > - **Tầng Dữ liệu:** Kết hợp hài hòa giữa **MySQL (lưu trữ quan hệ đảm bảo ACID cho tài chính, vé và lịch chiếu)** và **Redis (bộ đệm tốc độ cao độ trễ dưới 1ms cho khóa ghế tạm thời và caching)**.  
  > - **Tích hợp bên thứ ba:** Cổng thanh toán VNPay Sandbox với mã hóa SHA512, Nodemailer gửi vé điện tử thật qua email SMTP, và Cloudinary tối ưu hóa hình ảnh."*

---

### 🎬 SLIDE 6: CƠ SỞ DỮ LIỆU (39 MODELS SEQUELIZE)
* **Nội dung:** 4 phân hệ dữ liệu chính, chuẩn hóa 3NF, index và khóa ngoại.
* **Lời thoại gợi ý:**
  > *"Cơ sở dữ liệu của VieCinema gồm 39 bảng (Models) được chuẩn hóa từ dạng chuẩn 1 đến dạng chuẩn 3 (3NF), chia thành 4 nhóm thực thể:  
  > 1. Người dùng, phân quyền và xác thực OTP/Token;  
  > 2. Cơ sở hạ tầng phân cấp (Cụm rạp -> Rạp con -> Phòng chiếu -> Ghế ngồi);  
  > 3. Phim, phân phối phim, suất chiếu, vé và hóa đơn thanh toán;  
  > 4. Danh mục F&B, tồn kho rạp, mã khuyến mãi và tích lũy điểm thưởng thành viên.  
  > Mọi bảng đều được thiết lập khóa ngoại chặt chẽ và đánh Index trên các trường truy vấn thường xuyên như `screening_id`, `user_id`, `booking_code` để tối ưu hóa hiệu năng truy vấn."*

---

### 🎬 SLIDE 7: HỆ THỐNG PHÂN QUYỀN 6 VAI TRÒ (RBAC)
* **Nội dung:** Ma trận quyền hạn của Dev, Investor, Cluster Manager, Cinema Manager, Staff, Customer.
* **Lời thoại gợi ý:**
  > *"Điểm đặc sắc trong nghiệp vụ vận hành của VieCinema là mô hình phân quyền 6 cấp bậc:  
  > - `dev`: Super Admin nắm toàn quyền cấu hình hệ thống, quản lý danh mục phim, cụm rạp, banner và xem audit logs.  
  > - `investor`: Dành cho nhà đầu tư theo dõi chỉ số tài chính, doanh thu toàn chuỗi theo thời gian thực mà không can thiệp vào nghiệp vụ kỹ thuật.  
  > - `cluster_manager`: Quản lý cụm rạp cấp tỉnh/thành, điều phối phân phối phim về các rạp con và quản lý kho F&B cụm.  
  > - `cinema_manager`: Quản lý 1 rạp cụ thể, xếp lịch suất chiếu và quản lý nhân sự rạp.  
  > - `cinema_staff`: Nhân viên phục vụ bán vé tại quầy (walk-in) và quét mã QR soát vé khách hàng.  
  > - `customer`: Khách hàng tra cứu phim, chọn ghế và thanh toán trực tuyến.  
  > Mọi API đều được bảo vệ bởi middleware `authorize(...roles)` kiểm soát quyền truy cập ngay từ tầng tiếp nhận."*

---

### 🎬 SLIDE 8: ĐIỂM SÁNG 1 - REDIS CONCURRENCY & SEAT HOLD (ĐIỂM NHẤN TRỌNG TÂM)
* **Nội dung:** Giải quyết Race condition, Lua Script, TTL 15 phút, `booking_lock`.
* **Lời thoại gợi ý:**
  > *"Kính thưa Hội đồng, đây là bài toán kỹ thuật phức tạp nhất trong hệ thống đặt vé: **Làm sao ngăn chặn 2 người cùng mua 1 ghế khi mở bán vé bom tấn?**  
  > Nếu chỉ dùng SQL thông thường, do độ trễ truy vấn I/O đĩa, 2 request đến cùng mili-giây đều thấy ghế trống và cùng ghi đè dữ liệu.  
  > Nhóm đã giải quyết bằng cơ chế **Atomic Distributed Lock trên Redis**:  
  > Khi khách hàng bấm chọn ghế, hệ thống gọi lệnh `SET seat_hold:{screeningId}:{seatId} {userId} NX EX 900`. Nhờ bản chất Single-threaded của Redis, chỉ duy nhất 1 người đầu tiên nhận được lock và giữ ghế tạm thời trong 15 phút. Người đến sau dù chỉ chậm hơn 1 mili-giây cũng sẽ nhận thông báo ghế đã có người giữ.  
  > Đồng thời, khóa `booking_lock:{userId}` thời hạn 30 giây giúp ngăn chặn triệt để hành vi click spam nút thanh toán từ phía giao diện."*

---

### 🎬 SLIDE 9: ĐIỂM SÁNG 2 - REAL-TIME SOCKET.IO SYNCING
* **Nội dung:** Cơ chế phát sự kiện theo Room `screening_{id}`, UI cập nhật tức thì.
* **Lời thoại gợi ý:**
  > *"Đi cùng với cơ chế khóa ghế trên Redis là giải pháp đồng bộ thời gian thực bằng **Socket.io**.  
  > Hệ thống phân chia theo mô hình **Room-based**: Mỗi phòng chiếu tương ứng với 1 room `screening_{id}`. Khi User A chọn hoặc nhả ghế, Redis cập nhật trạng thái và Socket Server phát sự kiện `seat_status_change` vào đúng room đó.  
  > Tất cả các khách hàng khác đang xem sơ đồ ghế đó sẽ thấy ghế tự động chuyển sang màu vàng 'Đang giữ' hoặc màu đỏ 'Đã bán' trong vòng dưới 50 mili-giây mà **không cần phải nhấn F5 tải lại trang**."*

---

### 🎬 SLIDE 10: ĐIỂM SÁNG 3 - VNPAY, CHỮ KÝ SỐ & IDEMPOTENCY
* **Nội dung:** Mã hóa HmacSHA512, Idempotent Payment URL, Callback Deduplication (24h), Nodemailer SMTP.
* **Lời thoại gợi ý:**
  > *"Đối với phân hệ thanh toán, hệ thống bảo đảm an toàn giao dịch qua 3 lớp phòng vệ:  
  > 1. **Chữ ký số HmacSHA512:** Toàn bộ tham số số tiền và mã hóa đơn đều được băm kiểm tra toàn vẹn, chống giả mạo số tiền trên đường truyền.  
  > 2. **Payment Idempotency:** Khóa `payment_idem` (TTL 1 giờ) đảm bảo 1 đơn hàng chỉ sinh ra duy nhất 1 liên kết thanh toán.  
  > 3. **Callback Deduplication:** Khi cổng VNPay gọi Webhook IPN, khóa `payment_cb:{txnRef}` (TTL 24 giờ) đảm bảo vé điện tử, điểm thưởng và hóa đơn chỉ được kích hoạt duy nhất 1 lần, chống lỗi mạng khiến webhook bị gọi lặp lại.  
  > Ngay khi giao dịch hoàn tất, Nodemailer tự động gửi email vé điện tử đính kèm mã QR Code check-in về hòm thư thật của khách hàng."*

---

### 🎬 SLIDE 11 – 14: CÁC LUỒNG NGHIỆP VỤ & TỰ ĐỘNG HÓA CRON
* **Nội dung:** Luồng đặt vé online, Quản lý lập lịch chống trùng giờ, Soát vé QR, Background Cron.
* **Lời thoại gợi ý:**
  > *"Hệ thống bao quát toàn diện các luồng nghiệp vụ:  
  > - **Lập lịch suất chiếu:** Thuật toán Conflict Checker tự động cộng thời lượng phim với 15 phút dọn dẹp vệ sinh phòng chiếu để ngăn chặn Quản lý rạp vô tình xếp trùng giờ chiếu trong cùng 1 phòng.  
  > - **Nghiệp vụ quầy & Soát vé:** Nhân viên rạp sử dụng camera/máy quét để đọc mã QR trên vé điện tử. API đối soát tức thì và chuyển trạng thái vé sang `checked_in`. Nếu vé bị quét lần thứ 2, hệ thống phát cảnh báo đỏ chống gian lận.  
  > - **Tác vụ ngầm tự động (Cron):** Job `expireBookings` quét 2 phút/lần để tự động hủy đơn quá hạn 15 phút và giải phóng ghế; Job `updateMovieStatus` tự động chuyển trạng thái phim từ Sắp chiếu sang Đang chiếu theo đúng ngày công chiếu."*

---

### 🎬 SLIDE 15 – 19: KIỂM THỬ, KỊCH BẢN DEMO & KẾT LUẬN
* **Nội dung:** Kết quả Test Cases (100% Đạt), kịch bản biểu diễn demo, hướng phát triển và lời cảm ơn.
* **Lời thoại gợi ý:**
  > *"Qua quá trình thử nghiệm nghiêm ngặt, 100% các kịch bản kiểm thử chức năng và phi chức năng đều đạt kết quả mong đợi với thời gian phản hồi API trung bình từ 45ms đến 120ms.  
  > Sau đây, nhóm xin phép được bước vào phần **Demo trực tiếp hệ thống** trước Hội đồng.  
  > Em xin trân trọng cảm ơn Quý Thầy/Cô đã chú ý lắng nghe và kính mời Hội đồng đặt câu hỏi phản biện!"*

---

## 3. ĐIỂM SÁNG KỸ THUẬT ĐẮT GIÁ CẦN NHẤN MẠNH

Khi Hội đồng hỏi về kiến trúc hoặc kỹ thuật chuyên sâu, hãy tập trung làm nổi bật **3 trụ cột kỹ thuật** sau:

```
                  ┌────────────────────────────────────────────────────────┐
                  │                 3 TRỤ CỘT KỸ THUẬT CỐT LÕI             │
                  └───────────────────────────┬────────────────────────────┘
                                              │
         ┌────────────────────────────────────┼────────────────────────────────────┐
         ▼                                    ▼                                    ▼
┌─────────────────────────┐      ┌─────────────────────────┐      ┌─────────────────────────┐
│   REDIS CONCURRENCY     │      │   REAL-TIME WEBSOCKET   │      │   TRANSACTION INTEGRITY │
│ • Atomic Seat Hold 15m  │      │ • Socket.io Room-based  │      │ • MySQL ACID 39 Models  │
│ • Booking Lock (30s)    │      │ • Sync ghế tức thì <50ms│      │ • VNPay SHA512 Checksum │
│ • Seat Cache (60s)      │      │ • Không cần F5 tải lại  │      │ • Callback Dedup (24h)  │
└─────────────────────────┘      └─────────────────────────┘      └─────────────────────────┘
```

1. **Khóa ghế nguyên tử (Atomic Seat Locking):**
   - Không dựa vào cơ chế khóa bảng toàn bộ (`LOCK TABLES`) của MySQL vì sẽ làm sập băng thông database.
   - Tận dụng RAM của Redis với lệnh nguyên tử `SET key val NX EX ttl` để xử lý khóa phân tán độc lập với tầng database.
2. **Kiến trúc đồng bộ trạng thái 3 tầng (3-Tier State Aggregation):**
   - Ghế Đã Mua: Lấy từ MySQL (`BookingSeat` có trạng thái `pending` hoặc `confirmed`).
   - Ghế Đang Giữ: Lấy từ Redis Key `seat_hold:{screeningId}:*`.
   - Ghế Trống: Các ghế vật lý còn lại trong phòng.
   - Kết quả được Cache 60 giây và tự động xóa cache khi có sự kiện phát sinh.
3. **Phân quyền RBAC động đa cấp:**
   - 6 vai trò với các bảng phân công quản lý riêng biệt (`ClusterManagerAssignment`, `CinemaManagerAssignment`, `StaffAssignment`) cho phép 1 người quản lý nhiều cụm/rạp hoặc phân công linh hoạt theo từng chi nhánh.

---

## 4. KỊCH BẢN DEMO TRỰC TIẾP TỪNG BƯỚC

### 📋 Chuẩn bị trước khi lên thuyết trình:
1. Đảm bảo MySQL và Redis Server đang chạy (`redis-cli ping` trả về `PONG`).
2. Khởi động Backend (`npm run dev` tại thư mục `backend` -> Port 5000).
3. Khởi động Frontend (`npm run dev` tại thư mục `frontend` -> Port 5173).
4. Mở sẵn 2 cửa sổ trình duyệt (1 cửa sổ thường + 1 cửa sổ ẩn danh Incognito).

### 🎬 Các bước biểu diễn trước Hội đồng (Thời lượng: 3 - 4 phút):

```mermaid
sequenceDiagram
    autonumber
    actor User1 as Khách hàng A (Tab 1)
    actor User2 as Khách hàng B (Tab Ẩn danh)
    participant Web as Giao diện Web
    participant Server as Backend + Redis
    actor Staff as Nhân viên (Tab Staff)

    Note over User1,User2: BƯỚC 1: DEMO ĐỒNG BỘ GHẾ REAL-TIME & REDIS LOCK
    User1->>Web: Chọn suất chiếu -> Click chọn ghế VIP G07
    Web->>Server: POST /api/bookings/hold-seat (G07)
    Server-->>Web: Socket emit: screening_id -> seat G07 'held'
    Web-->>User2: Ghế G07 trên màn hình User2 lập tức đổi sang MÀU VÀNG!
    User2->>Web: Thử click vào ghế G07
    Web-->>User2: Báo lỗi "Ghế đang được người khác giữ"

    Note over User1,Staff: BƯỚC 2: THANH TOÁN VNPAY & GỬI EMAIL VÉ THẬT
    User1->>Web: Chọn Combo Bắp Nước -> Bấm Thanh Toán VNPay
    Web->>Server: Chuyển hướng sang VNPay Sandbox
    User1->>Web: Nhập thẻ test NCB (9704198526191432198) -> OTP 123456
    Server->>Server: Nhận IPN Webhook -> Tạo vé Ticket -> Gửi Email SMTP
    Web-->>User1: Hiển thị trang Vé Điện Tử thành công kèm Mã QR!
    User1->>User1: Mở Gmail cá nhân -> Chỉ cho Hội đồng thấy Email vé PDF thật

    Note over Staff,Server: BƯỚC 3: NHÂN VIÊN SOÁT VÉ CHECK-IN QR
    Staff->>Web: Đăng nhập staff.hcm@cinema.vn -> Vào trang Soát Vé
    Staff->>Web: Quét mã QR trên vé của Khách hàng A
    Web->>Server: POST /api/staff/checkin/scan
    Server-->>Staff: Báo thành công "Check-in Hợp Lệ" (Màu xanh)
    Staff->>Web: Quét lại mã QR lần 2
    Server-->>Staff: Cảnh báo "Vé đã được sử dụng trước đó!" (Màu đỏ)
```

---

## 5. BỘ 15 CÂU HỎI PHẢN BIỆN HỘI ĐỒNG & CÂU TRẢ LỜI MẪU

### ❓ Nhóm Câu Hỏi 1: Về Cơ Sở Dữ Liệu & Kiến Trúc
#### **Câu 1: Tại sao nhóm chọn MySQL mà không dùng MongoDB (NoSQL) cho đề tài đặt vé xem phim?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, hệ thống đặt vé xem phim có tính quan hệ thực thể rất cao (Cụm rạp -> Rạp -> Phòng chiếu -> Ghế -> Suất chiếu -> Vé) và liên quan trực tiếp đến giao dịch tài chính thanh toán. MySQL cung cấp tính năng **ACID Transactions** tuyệt đối, bảo đảm dữ liệu tiền tệ và vé không bao giờ bị sai lệch. Đối với bài toán tốc độ truy xuất cao mà NoSQL thường giải quyết, nhóm đã tích hợp **Redis In-Memory** làm tầng đệm bên trên. Mô hình kết hợp MySQL (lưu trữ bền vững ACID) + Redis (tốc độ cao) là kiến trúc chuẩn công nghiệp của hầu hết các hệ thống bán vé lớn như CGV hay Lotte."*

#### **Câu 2: Nếu Redis bị sập (Crash) hoặc khởi động lại đột ngột thì hệ thống có bị tê liệt không?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, hệ thống được thiết kế theo nguyên lý **Graceful Fallback**:  
  > 1. Dữ liệu đơn hàng, vé và lịch chiếu gốc luôn được lưu trữ an toàn trong MySQL.  
  > 2. Nếu Redis gặp sự cố, hệ thống tự động bắt lỗi (Error Handling Middleware) và fallback về truy vấn trực tiếp MySQL kết hợp lệnh khóa hàng `SELECT ... FOR UPDATE` (Pessimistic Locking).  
  > 3. Ngoài ra trong môi trường thực tế, Redis được triển khai theo mô hình Redis Sentinel hoặc Redis Cluster có tính sẵn sàng cao (High Availability) và bật cơ chế lưu trữ bền vững AOF (Append Only File) nên dữ liệu giữ ghế có thể phục hồi trong vài giây."*

#### **Câu 3: Bảng `ScreeningSeatPrice` trong CSDL có vai trò gì? Tại sao không lưu giá vé trực tiếp ở bảng `Screening` hoặc `Seat`?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, giá vé trong rạp chiếu phim biến động theo 3 yếu tố: (1) Loại ghế (Ghế thường, VIP, Sweetbox có giá khác nhau); (2) Khung giờ suất chiếu (Suất sáng, suất tối, cuối tuần có phụ thu); (3) Định dạng phòng (2D, 3D, IMAX). Bảng `ScreeningSeatPrice` là bảng trung gian cho phép tùy biến giá linh hoạt cho từng loại ghế của từng suất chiếu cụ thể mà không làm thay đổi cấu trúc bảng `Seat` vật lý và không vi phạm chuẩn hóa 3NF."*

---

### ❓ Nhóm Câu Hỏi 2: Về Concurrency, Race Condition & Redis
#### **Câu 4: Trình bày chi tiết cơ chế chống chọn trùng ghế (Double-booking) bằng Redis?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, cơ chế diễn ra như sau:  
  > - Khi khách hàng A chọn ghế số 15 của suất chiếu số 5, Backend gọi lệnh Redis: `SET seat_hold:5:15 {userId} NX EX 900`.  
  > - Tham số `NX` (Not Exists) bảo đảm chỉ ghi nhận nếu key chưa tồn tại. Tham số `EX 900` đặt thời gian hết hạn là 15 phút.  
  > - Nhờ Redis xử lý Single-threaded, chỉ yêu cầu của User A thành công trả về `OK`.  
  > - Nếu User B bấm cùng lúc, Redis trả về `null` vì key đã tồn tại. Backend lập tức trả về lỗi HTTP 400 'Ghế đã có người giữ'.  
  > - Sau khi thanh toán thành công, ghế được chuyển sang trạng thái `booked` trong MySQL và key trên Redis được xóa."*

#### **Câu 5: Nếu người dùng cố tình mở hàng chục tab để spam giữ ghế ảo làm người khác không mua được thì hệ thống xử lý thế nào?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, hệ thống có 4 chốt chặn chống spam giữ ghế:  
  > 1. **Bắt buộc xác thực:** Chỉ người dùng đã đăng ký và xác thực tài khoản mới được gọi API giữ ghế.  
  > 2. **Giới hạn số lượng ghế:** Mỗi tài khoản chỉ được giữ tối đa 10 ghế trong 1 phiên đặt vé.  
  > 3. **Khóa tạo đơn:** Redis key `booking_lock:{userId}` khóa 30 giây giữa các lần tạo đơn.  
  > 4. **Rate Limiting:** Tầng API áp dụng middleware giới hạn tối đa số request từ 1 IP trong 1 phút."*

#### **Câu 6: Nếu khách hàng giữ ghế rồi tắt trình duyệt hoặc bị mất mạng thì ghế có bị khóa vĩnh viễn không?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, hoàn toàn không ạ. Hệ thống có 2 cơ chế tự động giải phóng:  
  > 1. Key trên Redis có thời gian sống **TTL tự động là 15 phút (900 giây)**, hết 15 phút Redis tự hủy key.  
  > 2. Backend có background cron job `expireBookings.job` quét mỗi 2 phút/lần để tìm các đơn hàng `pending` quá 15 phút, tự động chuyển sang `cancelled` và hoàn trả số lượng F&B về kho."*

---

### ❓ Nhóm Câu Hỏi 3: Về Thanh Toán, Bảo Mật & Xác Thực
#### **Câu 7: Trình bày quy trình xác thực JWT và cơ chế Refresh Token Rotation trong dự án?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, hệ thống áp dụng chuẩn bảo mật JWT kép:  
  > - **Access Token:** Có thời hạn sống ngắn (15 phút), chứa thông tin `userId` và `role`, dùng để đính kèm vào Header `Authorization: Bearer <token>` khi gọi API.  
  > - **Refresh Token:** Có thời hạn sống dài (30 ngày), được băm và lưu trong bảng `RefreshToken` của MySQL.  
  > - Khi Access Token hết hạn, Frontend tự động gửi Refresh Token lên API `/api/auth/refresh-token` để cấp phát một cặp Token mới và thu hồi Token cũ (Token Rotation). Nếu phát hiện Refresh Token bị sử dụng lại trái phép, hệ thống sẽ hủy toàn bộ phiên của tài khoản đó để chống tấn công đánh cắp phiên (Session Hijacking)."*

#### **Câu 8: Nếu khách hàng thanh toán thành công trên VNPay nhưng lúc quay về website thì bị mất mạng, làm sao khách nhận được vé?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, việc cập nhật trạng thái đơn hàng thành công **không phụ thuộc vào trình duyệt của khách hàng** mà phụ thuộc vào **VNPay IPN (Instant Payment Notification)**. Đây là luồng Webhook Server-to-Server giữa cổng VNPay và Backend của VieCinema.  
  > Ngay khi giao dịch hoàn tất, VNPay tự động gọi ngầm vào endpoint `/api/payments/vnpay-ipn`. Backend xác thực chữ ký SHA512, cập nhật đơn hàng thành `confirmed`, tạo vé điện tử và gửi email xác nhận kèm mã QR về Gmail của khách hàng. Khách hàng chỉ cần mở email hoặc đăng nhập lại vào mục Lịch sử đặt vé là có thể xem và tải vé PDF."*

#### **Câu 9: Cơ chế Callback Deduplication trong thanh toán VNPay có ý nghĩa gì?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, do đặc thù mạng Internet, cổng thanh toán VNPay có thể thử gửi lại (retry) webhook IPN nhiều lần nếu server phản hồi chậm. Nếu không có cơ chế chặn trùng lặp, hệ thống có thể bị lỗi cộng điểm thưởng 2 lần hoặc tạo trùng vé. Nhóm đã sử dụng Redis key `payment_cb:{txnRef}` với thời gian sống 24 giờ để ghi nhận mã giao dịch. Bất kỳ request callback thứ 2 trùng mã đều được bỏ qua an toàn."*

---

### ❓ Nhóm Câu Hỏi 4: Về Soát Vé & Nghiệp Vụ Rạp
#### **Câu 10: Quy trình soát vé bằng mã QR chống gian lận như thế nào?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, mỗi chiếc vé khi thanh toán thành công được tạo một chuỗi mã hóa duy nhất và nhúng vào mã QR Code.  
  > Khi nhân viên soát vé dùng thiết bị quét mã QR, API `/api/staff/checkin/scan` thực hiện kiểm tra trong một Database Transaction:  
  > 1. Kiểm tra mã vé có tồn tại trong hệ thống không?  
  > 2. Suất chiếu có đúng ngày giờ và phòng chiếu tại rạp của nhân viên không?  
  > 3. Kiểm tra trường `is_used`: Nếu `is_used = false`, hệ thống cập nhật thành `true` kèm thời gian `checked_in_at` và hiển thị thông báo thành công màu xanh.  
  > 4. Nếu `is_used = true`, hệ thống từ chối và phát âm thanh cảnh báo đỏ 'Vé đã được sử dụng lúc [giờ:phút:giây]', ngăn chặn việc 1 người chụp ảnh vé gửi cho nhiều người cùng vào rạp."*

#### **Câu 11: Làm sao hệ thống ngăn chặn việc xếp lịch chiếu bị trùng khung giờ của 2 phim trong cùng 1 phòng chiếu?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, khi Quản lý Rạp tạo suất chiếu mới, hệ thống tự động tính toán thời gian kết thúc: `endTime = startTime + movie.duration_min + 15 phút (thời gian vệ sinh phòng)`.  
  > Sau đó Backend thực hiện câu truy vấn kiểm tra giao cắt thời gian trong bảng `Screening`:  
  > Tìm xem có suất chiếu nào đang ở trạng thái `scheduled` hoặc `ongoing` tại cùng `room_id` mà `(start_time BETWEEN :start AND :end) OR (end_time BETWEEN :start AND :end)`.  
  > Nếu tìm thấy bản ghi trùng khớp, hệ thống từ chối tạo và trả về lỗi HTTP 409 Conflict yêu cầu chọn giờ khác."*

---

### ❓ Nhóm Câu Hỏi 5: Về Frontend & Tối Ưu Hiệu Năng
#### **Câu 12: Tại sao nhóm chọn Vite và React Query cho Frontend?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, Vite sử dụng cơ chế Native ES Modules giúp tốc độ khởi động server phát triển và đóng gói mã nguồn nhanh hơn gấp 10-20 lần so với Webpack truyền thống.  
  > TanStack React Query v5 giúp quản lý Server State chuyên nghiệp: tự động lưu cache dữ liệu danh sách phim, tự động làm mới ngầm khi người dùng quay lại tab (Window Focus Refetching), và tự động thử lại khi mạng chập chờn, giúp giảm thiểu đáng kể số lần gọi API thừa và tăng độ mượt mà cho trải nghiệm người dùng."*

#### **Câu 13: Khi một cụm rạp có hàng nghìn ghế, việc render sơ đồ ghế trên React có bị lag không? Nhóm tối ưu ra sao?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, nhóm đã tối ưu hóa việc render sơ đồ ghế bằng 3 giải pháp:  
  > 1. Chia nhỏ sơ đồ ghế thành các React Component con (mỗi ghế là 1 `SeatItem` được bọc bởi `React.memo`), chỉ ghế nào thay đổi trạng thái mới bị re-render.  
  > 2. Sử dụng cấu trúc dữ liệu `Set` và `Map` (thay vì lặp `Array.find`) để tra cứu trạng thái ghế `held` và `booked` với độ phức tạp $O(1)$.  
  > 3. Caching sơ đồ ghế 60s trên Redis giúp API trả về dữ liệu nhanh chóng dưới 30ms."*

---

### ❓ Nhóm Câu Hỏi 6: Hạn Chế & Hướng Phát Triển
#### **Câu 14: Những hạn chế lớn nhất của hệ thống hiện tại là gì?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, dù các luồng chính đã vận hành hoàn chỉnh, hệ thống vẫn còn 3 điểm hạn chế do giới hạn thời gian làm đồ án:  
  > 1. Chưa có hàng đợi phân tán (Message Queue như RabbitMQ/Kafka) để phân luồng bất đồng bộ khi có hàng triệu đơn hàng cùng lúc trong các sự kiện siêu bom tấn.  
  > 2. Chưa có thuật toán Machine Learning để gợi ý phim cá nhân hóa theo hành vi người dùng.  
  > 3. Chưa xây dựng ứng dụng di động độc lập (Mobile App) trên iOS/Android."*

#### **Câu 15: Hướng phát triển tiếp theo của đề tài là gì nếu được triển khai thực tế?**
* **Trả lời mẫu:**
  > *"Dạ thưa Thầy/Cô, hướng phát triển tiếp theo gồm:  
  > 1. Xây dựng ứng dụng Mobile bằng React Native / Flutter hỗ trợ thông báo đẩy (Push Notification).  
  > 2. Áp dụng thuật toán Định giá vé tự động (Dynamic Pricing) dựa trên nhu cầu theo giờ và dự báo thời tiết.  
  > 3. Mở rộng tích hợp thêm các ví điện tử MoMo, ZaloPay, ShopeePay và thẻ quốc tế Stripe.  
  > 4. Nâng cấp hệ thống CRM phân hạng thành viên (Silver, Gold, Platinum) với chương trình đổi điểm thưởng quà tặng."*

---

## 6. BẢNG TRA CỨU TÀI KHOẢN DỮ LIỆU MẪU

Dưới đây là danh sách tài khoản đã được nạp sẵn trong hệ thống phục vụ demo tại 10 tỉnh thành:

### 👑 Tài Khoản Quản Trị Hệ Thống (Mật khẩu: `Dev@123456`)
| Vai Trò | Email Đăng Nhập | Mật Khẩu | Ghi Chú |
| :--- | :--- | :---: | :--- |
| **Super Admin (Dev)** | `dev@cinema.vn` | `Dev@123456` | Toàn quyền quản trị hệ thống, phim, cụm rạp, banner |
| **Investor** | `investor@cinema.vn` | `Dev@123456` | Báo cáo doanh thu toàn chuỗi, KPI, biểu đồ tài chính |

### 🏢 Danh Sách Tài Khoản 10 Cụm Rạp & Chi Nhánh (Mật khẩu chung: `password123`)
| Tỉnh Thành | Quản Lý Cụm (Cluster) | Quản Lý Rạp (Cinema) | Nhân Viên Quầy (Staff) | Tên Rạp Phụ Trách |
| :--- | :--- | :--- | :--- | :--- |
| **TP. Hồ Chí Minh** | `manager.cluster.hcm@cinema.vn` | `manager.cinema.hcm@cinema.vn` | `staff.hcm@cinema.vn` | Lotte Landmark 81 |
| **Hà Nội** | `manager.cluster.hanoi@cinema.vn` | `manager.cinema.hanoi@cinema.vn` | `staff.hanoi@cinema.vn` | CGV Vincom Bà Triệu |
| **Đà Nẵng** | `manager.cluster.danang@cinema.vn` | `manager.cinema.danang@cinema.vn` | `staff.danang@cinema.vn` | CGV Vincom Đà Nẵng |
| **Hải Phòng** | `manager.cluster.haiphong@cinema.vn` | `manager.cinema.haiphong@cinema.vn` | `staff.haiphong@cinema.vn` | CGV Imperia Hải Phòng |
| **Cần Thơ** | `manager.cluster.cantho@cinema.vn` | `manager.cinema.cantho@cinema.vn` | `staff.cantho@cinema.vn` | Lotte Ninh Kiều Cần Thơ |
| **Khánh Hòa** | `manager.cluster.nhatrang@cinema.vn` | `manager.cinema.nhatrang@cinema.vn` | `staff.nhatrang@cinema.vn` | Lotte Nha Trang Trần Phú |
| **Thừa Thiên Huế** | `manager.cluster.hue@cinema.vn` | `manager.cinema.hue@cinema.vn` | `staff.hue@cinema.vn` | BHD Star Vincom Huế |
| **Bà Rịa - Vũng Tàu** | `manager.cluster.vungtau@cinema.vn` | `manager.cinema.vungtau@cinema.vn` | `staff.vungtau@cinema.vn` | Lotte Vũng Tàu |
| **Đồng Nai** | `manager.cluster.bienhoa@cinema.vn` | `manager.cinema.bienhoa@cinema.vn` | `staff.bienhoa@cinema.vn` | CGV Pegasus Biên Hòa |
| **Đắk Lắk** | `manager.cluster.bmt@cinema.vn` | `manager.cinema.bmt@cinema.vn` | `staff.bmt@cinema.vn` | CGV Ban Me Thuot |

### 💳 Thông Tin Thẻ Thử Nghiệm VNPay Sandbox
* **Ngân hàng:** `NCB`
* **Số thẻ:** `9704198526191432198`
* **Tên chủ thẻ:** `NGUYEN VAN A`
* **Ngày phát hành:** `07/15`
* **Mã xác thực OTP:** `123456`

---

## 🎯 TỔNG KẾT BÍ QUYẾT BẢO VỆ ĐỒ ÁN ĐẠT ĐIỂM TỐI ĐA (10/10)
1. **Tự tin, mạch lạc:** Giọng nói to, rõ ràng, nhìn thẳng vào các Thầy/Cô trong Hội đồng.
2. **Nhấn mạnh vào kỹ thuật khó:** Đừng chỉ nói về giao diện đẹp, hãy nhấn mạnh vào **Redis Concurrency, Lua Script, MySQL ACID Transactions, Real-time WebSockets và Idempotent Payment**.
3. **Demo mượt mà:** Luôn mở sẵn 2 tab để chứng minh việc đồng bộ ghế tức thì và quét mã QR check-in vé.
4. **Trả lời đúng trọng tâm:** Khi được hỏi, hãy lắng nghe hết câu hỏi, cảm ơn Thầy/Cô, sau đó trả lời ngắn gọn: *"Dạ thưa Thầy/Cô, nhóm đã giải quyết bằng giải pháp X..."*.
