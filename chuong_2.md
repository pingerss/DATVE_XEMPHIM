# CHƯƠNG 2: PHƯƠNG PHÁP THỰC HIỆN

## 2.1 Các hệ thống tương tự
*(Nội dung khảo sát các hệ thống đặt vé hiện có như CGV, Galaxy Cinema... và đánh giá ưu/nhược điểm do người dùng tự bổ sung tại đây).*

---

## 2.2 Cơ sở lý thuyết
*(Mục này được giản lược do đề tài tập trung vào phát triển ứng dụng thực tiễn, không đi sâu vào nghiên cứu lý thuyết hàn lâm).*

---

## 2.3 Công nghệ sử dụng

Để xây dựng hệ thống website đặt vé xem phim trực tuyến VieCinema có hiệu năng cao, khả năng xử lý đồng thời tốt và giao diện mượt mà, dự án lựa chọn các công nghệ hiện đại thuộc hệ sinh thái JavaScript/TypeScript cùng cơ sở dữ liệu MySQL và bộ nhớ đệm Redis:

### 2.3.1 Công nghệ Backend
- **Node.js & Express.js:** Node.js là một môi trường chạy JavaScript ngoài trình duyệt xây dựng trên V8 JavaScript Engine của Google Chrome, hoạt động theo cơ chế hướng sự kiện (Event-Driven) và mô hình I/O bất đồng bộ (Non-blocking I/O). Express.js là framework tối giản chạy trên Node.js, cung cấp các tính năng mạnh mẽ để xây dựng hệ thống RESTful API nhanh chóng, quản lý các routing và xử lý trung gian (middlewares) một cách khoa học.
- **Sequelize ORM:** Là thư viện ánh xạ quan hệ - đối tượng (Object-Relational Mapping) dành cho Node.js, hỗ trợ các cơ sở dữ liệu quan hệ như MySQL. Sequelize giúp lập trình viên thao tác với cơ sở dữ liệu thông qua các đối tượng JavaScript (Models) thay vì phải viết các câu lệnh SQL thuần túy, tự động đồng bộ cấu trúc bảng (Migrations) và bảo vệ hệ thống khỏi lỗ hổng SQL Injection.
- **Joi Validation:** Thư viện mạnh mẽ dùng để kiểm tra tính hợp lệ và ràng buộc kiểu dữ liệu của dữ liệu đầu vào (Request Body, Query Parameters) ngay tại tầng Controller, giúp nâng cao độ tin cậy và ngăn ngừa dữ liệu lỗi đi sâu vào tầng Service.
- **Passport.js & JSON Web Token (JWT):** Sử dụng để thiết lập hệ thống xác thực. Passport.js hỗ trợ đăng nhập qua bên thứ ba (Google OAuth 2.0). JWT cung cấp cơ chế xác thực phi trạng thái (Stateless Authentication) bằng cách cấp phát Access Token (lưu trữ ngắn hạn để gọi API) và Refresh Token (lưu trữ trong HTTP-Only Cookie để tự động gia hạn phiên).
- **Nodemailer (Gửi Email thực tế):** Thư viện Node.js hỗ trợ gửi thư điện tử thông qua giao thức SMTP (kết nối Gmail SMTP / Mail Server). Trong dự án, Nodemailer được sử dụng để gửi email thực tế đến chính xác hộp thư cá nhân của khách hàng ngay sau khi thanh toán thành công, kèm theo file PDF vé điện tử và mã QR Code để quét check-in tại rạp.

### 2.3.2 Cơ sở dữ liệu và Bộ nhớ đệm (Database & Caching)
- **MySQL:** Hệ quản trị cơ sở dữ liệu quan hệ (RDBMS) phổ biến nhất thế giới. MySQL được chọn nhờ tính ổn định cao, hỗ trợ các giao dịch phức tạp bảo đảm tính toàn vẹn dữ liệu (đáp ứng tiêu chuẩn ACID: Atomicity, Consistency, Isolation, Durability) – điều vô cùng quan trọng đối với các thao tác đặt vé và thanh toán tài chính.
- **Redis (ioredis):** Là hệ thống lưu trữ dữ liệu dạng Key-Value trong bộ nhớ RAM (In-Memory Database) có tốc độ truy xuất cực nhanh (độ trễ dưới mili-giây). Trong dự án VieCinema, Redis đóng vai trò cốt lõi trong việc xử lý tranh chấp ghế (Seat Hold với TTL 15 phút), chống double-submit khi tạo đơn hàng (`booking_lock`) và lưu trữ cache sơ đồ ghế để giảm tải tối đa cho MySQL.

### 2.3.3 Công nghệ Frontend
- **ReactJS:** Thư viện JavaScript mã nguồn mở được phát triển bởi Meta (Facebook) dùng để xây dựng giao diện người dùng dựa trên các thành phần (Component-based). ReactJS sử dụng Virtual DOM để tối ưu hóa việc cập nhật giao diện, giúp trang web phản hồi cực nhanh mà không cần tải lại toàn bộ trang (Single Page Application - SPA).
- **Vite:** Công cụ build-tool thế hệ mới thay thế cho Webpack, giúp khởi động máy chủ phát triển (Dev Server) và đóng gói mã nguồn (Bundle) với tốc độ nhanh vượt trội nhờ tận dụng các ES Modules nguyên bản.
- **TypeScript:** Ngôn ngữ lập trình mở rộng từ JavaScript bằng cách bổ sung cơ chế kiểm tra kiểu dữ liệu tĩnh (Static Typing). TypeScript giúp phát hiện các lỗi logic ngay trong quá trình viết code, tăng cường khả năng tự động hoàn thành (Autocomplete) của IDE và giúp mã nguồn dễ đọc, dễ bảo trì hơn.
- **Zustand:** Thư viện quản lý trạng thái (State Management) gọn nhẹ, hiệu năng cao cho React. Zustand sử dụng cơ chế lưu trữ đơn giản, không cần bọc Provider phức tạp như Redux, giúp chia sẻ trạng thái đăng nhập (`authStore`) hoặc thông tin vé đang chọn một cách mượt mà.
- **TanStack React Query:** Thư viện quản lý việc gọi API, lưu cache dữ liệu từ Server về Client và tự động đồng bộ/cập nhật dữ liệu ngầm mà không cần viết các luồng `useEffect` thủ công.
- **TailwindCSS:** Framework CSS tiện ích (Utility-first) giúp xây dựng giao diện nhanh chóng trực tiếp trong file HTML/JSX, hỗ trợ thiết kế giao diện tương thích đa thiết bị (Responsive Web Design) và tạo các hiệu ứng mượt mà (Transitions/Animations).

### 2.3.4 Tích hợp bên thứ ba (Third-party Integration)
- **Cloudinary:** Dịch vụ lưu trữ và tối ưu hóa tài nguyên hình ảnh trên đám mây. Dự án sử dụng Cloudinary để lưu trữ ảnh poster phim, banner quảng cáo, avatar người dùng nhằm tiết kiệm dung lượng lưu trữ trên server ứng dụng.
- **Cổng thanh toán VNPay (Sandbox):** Tích hợp duy nhất môi trường thanh toán trực tuyến qua cổng VNPay với chữ ký số bảo mật HmacSHA512. Khách hàng thực hiện quét mã VNPAY-QR hoặc dùng thẻ ngân hàng giả lập để trải nghiệm trọn vẹn luồng giao dịch khép kín từ đặt vé đến xuất vé điện tử gửi về email thật.

---

## 2.4 Phân tích yêu cầu

### 2.4.1 Các quy trình, nghiệp vụ

Dự án VieCinema số hóa toàn bộ quy trình đặt vé và vận hành rạp chiếu phim thông qua 10 quy trình nghiệp vụ cốt lõi sau:

---

#### 1. Quy trình Đăng ký tài khoản (Register Flow)
Quy trình này cho phép người dùng vãng lai tạo tài khoản thành viên mới trên hệ thống VieCinema để thực hiện đặt vé và lưu trữ lịch sử giao dịch.

**Mô tả các bước thực hiện:**
1. Khách hàng truy cập trang Đăng ký tài khoản, nhập các thông tin: Họ tên, Email, Số điện thoại và Mật khẩu.
2. Client tiến hành kiểm tra định dạng dữ liệu (Email hợp lệ, Số điện thoại đúng 10 số, Mật khẩu tối thiểu 6 ký tự).
3. Gửi dữ liệu yêu cầu tạo tài khoản lên API Backend `/api/auth/register`.
4. Backend sử dụng thư viện Joi để kiểm tra dữ liệu đầu vào.
5. Truy vấn MySQL kiểm tra xem `email` hoặc `phone` đã tồn tại trong bảng `users` chưa. Nếu đã tồn tại, trả về lỗi "Email hoặc Số điện thoại này đã được đăng ký".
6. Nếu hợp lệ: Sử dụng Bcrypt để mã hóa mật khẩu (`bcrypt.hash(password, 10)`), lưu người dùng mới vào bảng `users` với vai trò mặc định `role = 'customer'`.
7. Phản hồi thông báo "Đăng ký tài khoản thành công! Mời bạn đăng nhập".

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH ĐĂNG KÝ (Copy mã dán vào Claude Web):
```mermaid
sequenceDiagram
    autonumber
    actor Client as Khách hàng
    participant FE as ReactJS Frontend
    participant BE as Express Backend API
    participant DB as MySQL Database

    Client->>FE: Điền thông tin Đăng ký (Họ tên, Email, SĐT, Mật khẩu)
    FE->>BE: POST /api/auth/register {full_name, email, phone, password}
    BE->>BE: Kiểm tra định dạng dữ liệu đầu vào (Joi Validation)
    BE->>DB: Truy vấn tìm User theo Email / Phone
    alt Email hoặc Phone ĐÃ TỒN TẠI
        DB-->>BE: Trả về bản ghi User trùng khớp
        BE-->>FE: HTTP 400 Bad Request "Email/SĐT đã tồn tại"
        FE-->>Client: Hiển thị thông báo lỗi trên Form
    else Hợp lệ & Chưa tồn tại
        BE->>BE: Mã hóa mật khẩu bằng thuật toán Bcrypt
        BE->>DB: INSERT INTO users (email, phone, full_name, password_hash, role='customer')
        DB-->>BE: Tạo thành công bản ghi mới
        BE-->>FE: HTTP 201 Created "Đăng ký tài khoản thành công"
        FE-->>Client: Chuyển hướng sang trang Đăng nhập
    end
```

---

#### 2. Quy trình Đăng nhập & Xác thực JWT / Google OAuth (Login Flow)
Quy trình này kiểm tra danh tính người dùng, cấp phát token JWT bảo mật để duy trì phiên đăng nhập.

**Mô tả các bước thực hiện:**
1. Khách hàng chọn Đăng nhập bằng Email/Mật khẩu hoặc Đăng nhập qua tài khoản Google.
2. Trường hợp Đăng nhập bằng Email/Mật khẩu:
   - Client gửi dữ liệu lên `/api/auth/login`.
   - Backend truy vấn User trong bảng `users`. So sánh mật khẩu bằng `bcrypt.compare()`.
3. Trường hợp Đăng nhập bằng Google (OAuth 2.0):
   - Chuyển hướng sang Google Authentication Server. Khi xác thực thành công, Google trả về Profile (`email`, `full_name`, `google_id`). Backend tìm hoặc tự tạo User mới trong MySQL.
4. Khi xác thực thành công:
   - Backend tạo **Access Token** (JWT chứa `userId`, `role`, thời hạn 15 phút) trả về JSON cho Client lưu trữ trong RAM (Zustand Store).
   - Backend tạo **Refresh Token** (thời hạn 7 ngày) lưu vào MySQL và đính kèm về Client dưới dạng **HTTP-Only Cookie** bảo mật.

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH ĐĂNG NHẬP (Copy mã dán vào Claude Web):
```mermaid
sequenceDiagram
    autonumber
    actor Client as Khách hàng
    participant FE as ReactJS Frontend
    participant BE as Express Backend API
    participant OAuth as Google OAuth Server
    participant DB as MySQL Database

    alt Đăng nhập bằng Email / Mật khẩu
        Client->>FE: Nhập Email & Mật khẩu -> Bấm "Đăng nhập"
        FE->>BE: POST /api/auth/login {email, password}
        BE->>DB: Tìm User theo Email
        BE->>BE: So sánh mật khẩu Bcrypt
    else Đăng nhập với Google
        Client->>FE: Nhấn nút "Đăng nhập bằng Google"
        FE->>OAuth: Redirect sang Google Auth Page
        OAuth-->>BE: Callback trả về Google Profile
        BE->>DB: Tìm hoặc tự động tạo User theo google_id
    end

    BE->>BE: Tạo Access Token (JWT) & Refresh Token
    BE->>DB: Lưu Refresh Token vào Database
    BE-->>FE: Trả về Access Token (JSON) & Set Cookie Refresh Token (HTTP-Only)
    FE-->>Client: Đăng nhập thành công, hiển thị giao diện thành viên
```

---

#### 3. Quy trình Quản lý thông tin tài khoản cá nhân & Đổi mật khẩu (Profile Management)
Quy trình này cho phép người dùng xem, cập nhật thông tin cá nhân (họ tên, sđt, ngày sinh) và thực hiện đổi mật khẩu tài khoản.

**Mô tả các bước thực hiện:**
1. Khách hàng truy cập trang Hồ sơ cá nhân (`/profile`).
2. Client gửi yêu cầu `GET /api/user/profile` kèm Header `Authorization: Bearer <AccessToken>`.
3. Backend middleware xác thực Token JWT hợp lệ, truy vấn lấy thông tin User từ MySQL và trả về Client.
4. Nếu Khách hàng cập nhật thông tin (Họ tên, Số điện thoại, Ngày sinh, Avatar):
   - Client gửi `PUT /api/user/profile`. Backend validate dữ liệu, cập nhật bảng `users` trong MySQL.
5. Nếu Khách hàng Đổi mật khẩu:
   - Nhập Mật khẩu cũ, Mật khẩu mới và Nhập lại mật khẩu mới.
   - Backend kiểm tra mật khẩu cũ có khớp với `password_hash` trong MySQL hay không.
   - Nếu khớp: Mã hóa mật khẩu mới bằng Bcrypt và cập nhật bản ghi trong MySQL.

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH QUẢN LÝ TÀI KHOẢN (Copy mã dán vào Claude Web):
```mermaid
sequenceDiagram
    autonumber
    actor Client as Khách hàng
    participant FE as ReactJS Frontend
    participant BE as Express Backend API
    participant DB as MySQL Database

    Client->>FE: Vào trang "Hồ sơ cá nhân" / Đổi mật khẩu
    FE->>BE: GET /api/user/profile (Header: Bearer JWT)
    BE->>DB: Truy vấn thông tin User theo userId
    DB-->>BE: Trả về dữ liệu hồ sơ User
    BE-->>FE: Hiển thị thông tin lên giao diện

    Client->>FE: Nhập Mật khẩu cũ & Mật khẩu mới -> Bấm "Lưu thay đổi"
    FE->>BE: PUT /api/user/change-password {oldPassword, newPassword}
    BE->>DB: Lấy password_hash hiện tại
    BE->>BE: Kiểm tra bcrypt.compare(oldPassword, password_hash)
    alt Mật khẩu cũ KHÔNG CHÍNH XÁC
        BE-->>FE: HTTP 400 "Mật khẩu cũ không đúng"
    else Mật khẩu cũ CHÍNH XÁC
        BE->>BE: Mã hóa newPassword bằng Bcrypt
        BE->>DB: UPDATE users SET password_hash = newHash WHERE id = userId
        BE-->>FE: HTTP 200 "Đổi mật khẩu thành công"
        FE-->>Client: Hiển thị Toast thông báo thành công
    end
```

---

#### 4. Quy trình Tra cứu & Xem lịch sử giao dịch / Vé đã đặt (Booking History Flow)
Quy trình này giúp người dùng xem lại toàn bộ các đơn đặt vé trong quá khứ, kiểm tra trạng thái thanh toán và mở lại vé điện tử QR Code.

**Mô tả các bước thực hiện:**
1. Khách hàng vào mục "Lịch sử đặt vé" (`/user/bookings`).
2. Client gọi API `GET /api/user/bookings` đính kèm Access Token.
3. Backend truy vấn MySQL lấy danh sách các bản ghi `bookings` thuộc `user_id` hiện tại, kết nối với bảng `screenings`, `movies`, `rooms`, `tickets` và `payments`.
4. Trả về danh sách đơn đặt vé sắp xếp theo thời gian mới nhất lên đầu (`ORDER BY created_at DESC`).
5. Khách hàng nhấn vào một đơn hàng cụ thể để xem chi tiết:
   - Hệ thống hiển thị chi tiết tên phim, suất chiếu, phòng chiếu, danh sách ghế, combo bắp nước đi kèm và mã QR Code vé điện tử để quét soát vé tại rạp.

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH XEM LỊCH SỬ GIAO DỊCH (Copy mã dán vào Claude Web):
```mermaid
sequenceDiagram
    autonumber
    actor Client as Khách hàng
    participant FE as ReactJS Frontend
    participant BE as Express Backend API
    participant DB as MySQL Database

    Client->>FE: Vào trang "Lịch sử đặt vé"
    FE->>BE: GET /api/user/bookings (Header: Bearer JWT)
    BE->>DB: SELECT * FROM bookings WHERE user_id = :userId ORDER BY created_at DESC
    DB-->>BE: Trả về danh sách đơn hàng & chi tiết vé/phim
    BE-->>FE: Hiển thị danh sách vé đã đặt (Đã thanh toán / Đã hủy)
    Client->>FE: Bấm chọn xem chi tiết 1 vé cụ thể
    FE-->>Client: Hiển thị vé điện tử kèm mã QR Code check-in
```

---

#### 5. Quy trình Đặt vé và Giữ ghế tạm thời (Redis Seat Hold)
Quy trình này giải quyết bài toán tranh chấp ghế đồng thời (Concurrency Control). Khi khách hàng chọn ghế và bấm tiếp tục, hệ thống sẽ giữ ghế đó trên Redis trong vòng 15 phút để khách hàng thực hiện thanh toán. Nếu quá thời gian, ghế sẽ tự động được giải phóng.

**Mô tả các bước thực hiện:**
1. Khách hàng truy cập trang đặt vé của một suất chiếu cụ thể.
2. Hệ thống gọi API lấy sơ đồ ghế: Backend sẽ lấy sơ đồ ghế tĩnh từ MySQL, gộp với các ghế đã thanh toán thành công trong database và danh sách ghế đang bị giữ tạm thời trên Redis để trả về sơ đồ ghế hoàn chỉnh (Trống, Đang chọn, Đã bán).
3. Khách hàng chọn ghế (tối đa 10 ghế) và nhấn nút "Tiến hành thanh toán".
4. Backend nhận yêu cầu đặt vé, kiểm tra tính hợp lệ của ghế. Nếu các ghế yêu cầu chưa bị ai giữ hoặc mua:
   - Hệ thống thực hiện lệnh ghi nguyên tử trên Redis (`SET seat_hold:{screeningId}:{seatId} userId NX EX 900`).
   - Nếu ghi thành công, tạo một phiên đặt vé (`booking_session:{bookingId}`) trong Redis với thời gian hết hạn là 15 phút (900 giây) và trả về thông tin đơn hàng chuyển sang bước thanh toán.
   - Nếu ghi thất bại (ghế đã bị người khác giữ hoặc mua trước đó vài mili-giây), trả về lỗi thông báo "Ghế đã được chọn bởi người dùng khác, vui lòng chọn ghế khác".

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH GIỮ GHẾ (Copy mã dán vào Claude Web):
```mermaid
sequenceDiagram
    autonumber
    actor Client as Khách hàng
    participant BE as Backend Server
    participant Redis as Redis Cache
    participant DB as MySQL Database

    Client->>BE: GET /screenings/:id/seats (Xem sơ đồ ghế)
    BE->>DB: Truy vấn danh sách ghế phòng chiếu & ghế đã bán
    BE->>Redis: Lấy danh sách ghế đang bị giữ (seat_hold:*)
    Redis-->>BE: Danh sách ghế đang giữ
    BE-->>Client: Trả về sơ đồ ghế đã gộp trạng thái (Trống/Đang chọn/Đã bán)
    
    Client->>BE: POST /bookings (Chọn ghế & Tiến hành đặt)
    BE->>Redis: Thử khóa ghế nguyên tử (SET seat_hold:... NX EX 900)
    alt Khóa ghế THÀNH CÔNG
        Redis-->>BE: OK (Đã khóa ghế trong 15 phút)
        BE->>Redis: Lưu thông tin session đặt vé (booking_session)
        BE-->>Client: Trả về thông tin đơn hàng & chuyển sang trang thanh toán
    else Khóa ghế THẤT BẠI (Ghế đã bị giữ hoặc đã bán)
        Redis-->>BE: Null / Error
        BE-->>Client: Thông báo lỗi "Ghế đã được chọn bởi người khác"
    end
```

---

#### 6. Quy trình Thanh toán trực tuyến qua cổng VNPay (Payment Flow)
Quy trình này kết nối với cổng thanh toán điện tử VNPay Sandbox, thực hiện mã hóa chữ ký số bảo mật HmacSHA512 để điều hướng khách hàng thanh toán an toàn.

**Mô tả các bước thực hiện:**
1. Tại giao diện thanh toán, khách hàng nhấn nút "Thanh toán qua VNPay".
2. Backend nhận yêu cầu, kiểm tra session đặt vé trong Redis (`booking_session:{bookingId}`).
3. Tiến hành tạo mã giao dịch duy nhất (`vnp_TxnRef`), tạo chữ ký số HmacSHA512 đính kèm các tham số giao dịch.
4. Backend sinh ra URL thanh toán VNPay Sandbox và trả về cho Client.
5. Client tự động chuyển hướng trình duyệt sang trang thanh toán của VNPay Sandbox.
6. Khách hàng thực hiện quét mã VNPAY-QR hoặc nhập thông tin thẻ ATM ngân hàng thử nghiệm để hoàn tất thanh toán.

---

#### 7. Quy trình Xử lý IPN/Callback & Gửi Email vé thực tế (Callback & Email Flow)
Quy trình này tiếp nhận phản hồi kết quả từ máy chủ VNPay, chống lặp giao dịch và tự động phát hành vé điện tử thực tế về hòm thư người dùng.

**Mô tả các bước thực hiện:**
1. Sau khi khách thanh toán thành công, máy chủ VNPay gửi yêu cầu IPN Callback trực tiếp tới API Backend VieCinema.
2. Backend kiểm tra chữ ký số HmacSHA512 từ VNPay gửi sang.
3. Sử dụng Redis key `payment_cb:{vnp_TxnRef}` để kiểm tra trùng lặp:
   - Nếu đã xử lý trước đó: Phản hồi RspCode `00` ngắt luồng ngay.
   - Nếu chưa xử lý: Ghi nhận key trên Redis (TTL 24 giờ).
4. Cập nhật `bookings.status = 'paid'` trong MySQL, giải phóng khóa ghế trên Redis.
5. Tạo tệp vé điện tử PDF đính kèm mã QR Code soát vé.
6. Gọi dịch vụ Nodemailer kết nối Gmail SMTP gửi email thực tế chứa tệp PDF vé về địa chỉ email của khách hàng.
7. Trả về phản hồi `RspCode: "00"` cho VNPay.

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH THANH TOÁN & CALLBACK EMAIL (Copy mã dán vào Claude Web):
```mermaid
sequenceDiagram
    autonumber
    actor Client as Khách hàng
    participant BE as Backend Server
    participant Redis as Redis Cache
    participant Gateway as Cổng Thanh Toán VNPay
    participant DB as MySQL Database
    participant Mail as Nodemailer (Gửi Email thực tế)

    Client->>BE: POST /payments/vnpay (Thanh toán qua VNPay)
    BE->>Redis: Kiểm tra session đặt vé (booking_session)
    BE->>BE: Tạo chữ ký số HmacSHA512 & liên kết thanh toán VNPay
    BE-->>Client: Trả về link thanh toán VNPay Sandbox
    Client->>Gateway: Chuyển hướng & thực hiện thanh toán VNPay (QR / Thẻ test)
    
    Gateway-->>Client: Redirect về trang kết quả Frontend (Thanh toán thành công)
    Gateway->>BE: Gửi IPN Callback thông báo kết quả thanh toán từ máy chủ VNPay
    BE->>BE: Xác thực chữ ký số HmacSHA512 từ VNPay
    BE->>Redis: Kiểm tra trùng lặp callback (payment_cb:vnp_TxnRef)
    alt Hợp lệ & Chưa xử lý
        BE->>Redis: Ghi nhận chốt chặn xử lý callback (payment_cb:vnp_TxnRef)
        BE->>DB: Cập nhật Booking trạng thái 'Paid' & lưu lịch sử giao dịch
        BE->>Redis: Xóa khóa ghế tạm thời (seat_hold:*)
        BE->>BE: Sinh mã vé điện tử & tạo ảnh QR Code
        BE->>Mail: Gửi Email thực tế (kèm PDF + QR Code) đến hòm thư người dùng
        BE-->>Gateway: Phản hồi RspCode 00 (Thành công) cho VNPay
    else Đã xử lý trước đó
        BE-->>Gateway: Phản hồi RspCode 00 ngay lập tức
    end
```

---

#### 8. Quy trình Soát vé tại rạp bằng mã QR Code (Check-in Staff Flow)
Quy trình này giúp nhân viên soát vé tại rạp quét mã QR Code trên vé điện tử thực tế của khách hàng để kiểm tra tính hợp lệ và cho phép vào phòng chiếu.

**Mô tả các bước thực hiện:**
1. Khách hàng xuất trình email chứa vé điện tử hoặc tệp PDF vé trên điện thoại.
2. Nhân viên soát vé (Staff) dùng Web App soát vé quét mã QR trên vé.
3. Web App gửi mã vé lên API `/api/admin/tickets/:id/checkin`.
4. Backend truy vấn bản ghi vé trong MySQL:
   - Kiểm tra vé tồn tại và đã thanh toán (`status = 'paid'`).
   - Kiểm tra trường `is_used`:
     - Nếu `is_used == FALSE`: Cập nhật `is_used = TRUE`, ghi nhận thời gian `checked_in_at = NOW()`, trả về thông báo xanh "Check-in thành công! Cho phép vào phòng".
     - Nếu `is_used == TRUE`: Trả về cảnh báo đỏ "Vé này đã được check-in trước đó!".

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH SOÁT VÉ (Copy mã dán vào Claude Web):
```mermaid
flowchart TD
    A[Khách hàng xuất trình QR Code từ Email thực tế / Tệp PDF] --> B[Nhân viên quét mã QR bằng Web App soát vé]
    B --> C{Gửi mã vé lên Backend API check-in}
    C --> D[Backend kiểm tra trạng thái vé trong MySQL Database]
    D --> E{Vé có tồn tại & đã thanh toán?}
    E -- Không --> F[Hiển thị cảnh báo: Vé không hợp lệ / Chưa thanh toán]
    E -- Có --> G{Trường is_used == TRUE?}
    G -- Có --> H[Hiển thị cảnh báo: Vé đã được sử dụng trước đó!]
    G -- Không --> I[Cập nhật is_used = TRUE & Ghi nhận thời gian soát vé]
    I --> J[Hiển thị thông báo: Check-in THÀNH CÔNG, mời vào phòng!]
```

---

#### 9. Quy trình Quản lý Phim & Upload hình ảnh lên Cloudinary (Admin Movie Management)
Quy trình này cho phép Admin cập nhật danh mục phim, tải trực tiếp các tệp Poster/Banner lên dịch vụ CDN đám mây Cloudinary.

**Mô tả các bước thực hiện:**
1. Admin chọn Thêm/Sửa Phim trên trang quản trị.
2. Nhập các thông tin phim và chọn file ảnh Poster/Banner từ máy tính.
3. Backend middleware (Multer-Cloudinary) nhận file ảnh và đẩy trực tiếp lên Cloudinary.
4. Cloudinary lưu trữ và trả về CDN URL hình ảnh.
5. Backend lưu thông tin phim kèm `poster_url` vào cơ sở dữ liệu MySQL và phản hồi thành công.

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH UPLOAD CLOUDINARY (Copy mã dán vào Claude Web):
```mermaid
sequenceDiagram
    autonumber
    actor Admin as Quản trị viên
    participant FE as Admin Dashboard (React)
    participant BE as Express Server (Multer)
    participant Cloud as Cloudinary Storage
    participant DB as MySQL Database

    Admin->>FE: Nhập thông tin Phim & Chọn file ảnh Poster/Banner
    FE->>BE: POST /api/admin/movies (Form Data)
    BE->>Cloud: Tải file ảnh trực tiếp lên Cloudinary
    Cloud-->>BE: Trả về CDN URL hình ảnh (poster_url, banner_url)
    BE->>DB: Ghi bản ghi Phim mới vào bảng 'movies' với các URL ảnh
    DB-->>BE: Ghi nhận thành công (Inserted ID)
    BE-->>FE: HTTP 201 Created "Thêm phim thành công"
    FE-->>Admin: Hiển thị phim mới trên bảng quản trị
```

---

#### 10. Quy trình Thiết lập Lịch chiếu & Kiểm tra xung đột (Admin Screening Setup)
Quy trình này cho phép Admin tạo lịch chiếu mới cho phim tại các phòng chiếu, tự động phát hiện và chặn các trường hợp xếp trùng giờ chiếu trong cùng một phòng.

**Mô tả các bước thực hiện:**
1. Admin chọn Phim, Phòng chiếu, Ngày chiếu và Giờ bắt đầu chiếu.
2. Backend tự động tính `Giờ kết thúc = Giờ bắt đầu + thời lượng phim + 15 phút dọn dẹp phòng`.
3. Backend truy vấn MySQL tìm các suất chiếu cùng phòng chiếu và cùng ngày.
4. Nếu phát hiện khung thời gian chiếu bị chồng lấp lên nhau: Trả về báo lỗi xung đột lịch chiếu.
5. Nếu không trùng: Thêm bản ghi suất chiếu vào MySQL và mở bán cho khách hàng.

##### HƯỚNG DẪN VẼ SƠ ĐỒ QUY TRÌNH LẬP LỊCH CHIẾU (Copy mã dán vào Claude Web):
```mermaid
flowchart TD
    A[Admin chọn Phim, Phòng chiếu, Ngày & Giờ bắt đầu] --> B[Backend tính Giờ kết thúc = Giờ BD + Thời lượng phim + 15 phút dọn dẹp]
    B --> C[Truy vấn kiểm tra khoảng thời gian chiếu trùng lặp trong MySQL]
    C --> D{Có suất chiếu nào cùng phòng đè giờ chiếu này?}
    D -- Có trùng --> E[Trả về lỗi: Xung đột lịch chiếu với Phim X tại phòng này!]
    D -- Không trùng --> F[Lưu suất chiếu mới vào bảng screenings]
    F --> G[Tự động tạo giá vé mặc định cho các loại ghế]
    G --> H[Hiển thị thông báo: Tạo suất chiếu THÀNH CÔNG & Mở bán!]
```

---

### 2.4.2 Sơ đồ chức năng (FDD - Functional Decomposition Diagram)

Hệ thống đặt vé xem phim trực tuyến VieCinema được phân rã thành các khối chức năng nghiệp vụ rõ ràng, tách biệt giữa phân hệ dành cho Khách hàng và phân hệ dành cho Quản trị viên (Admin):

1. **Phân hệ Khách hàng (Client Portal):**
   - *Khối thông tin phim:* Xem danh sách phim đang/sắp chiếu; xem chi tiết phim (trailer, mô tả, diễn viên, đạo diễn, giới hạn độ tuổi); tìm kiếm và lọc phim theo thể loại/trạng thái.
   - *Khối lịch chiếu & đặt chỗ:* Xem lịch chiếu theo phim/rạp; chọn suất chiếu; chọn ghế trực quan trên sơ đồ grid phòng (ghế Thường, VIP, Sweetbox); chọn mua kèm các combo bắp nước F&B.
   - *Khối giao dịch & thanh toán:* Xem tóm tắt đơn hàng; thanh toán trực tuyến qua cổng VNPay; nhận vé điện tử thực tế (tệp PDF + QR Code) được tự động gửi qua Email cá nhân.
   - *Khối quản lý tài khoản:* Đăng ký, đăng nhập tài khoản (JWT, Google OAuth 2.0); cập nhật thông tin cá nhân, đổi mật khẩu; xem lịch sử đặt vé & chi tiết trạng thái từng đơn đặt.

2. **Phân hệ Quản trị (Admin Dashboard):**
   - *Khối báo cáo & Thống kê:* Xem biểu đồ doanh thu tổng quan thời gian thực; thống kê phim bán chạy nhất; thống kê doanh thu chi tiết theo từng cụm rạp/phim.
   - *Khối quản lý tài nguyên (CRUD):* Quản lý phim (upload ảnh poster/banner lên Cloudinary); quản lý rạp và phòng chiếu (thiết lập sơ đồ ghế phòng chiếu); quản lý combo bắp nước F&B.
   - *Khối quản trị lịch chiếu:* Thiết lập lịch chiếu, giờ chiếu cho từng phòng; tự động kiểm tra trùng giờ chiếu của phòng chiếu.
   - *Khối quản trị giao dịch:* Xem danh sách đơn hàng đặt vé; lọc tìm kiếm đơn hàng; thực hiện soát vé check-in bằng cách quét mã QR trên vé điện tử của khách hàng.
   - *Khối quản lý người dùng:* Xem thông tin danh sách người dùng đăng ký; quản lý trạng thái tài khoản (khóa/mở khóa tài khoản).

---
##### HƯỚNG DẪN VẼ SƠ ĐỒ CHỨC NĂNG FDD (Copy mã bên dưới dán vào Claude Web để vẽ hình ảnh):
```mermaid
mindmap
  root((Hệ thống VieCinema))
    Phân hệ Khách hàng
      Thông tin phim
        Xem danh sách phim dang/sap chieu
        Xem chi tiet trailer/dien vien
        Tim kiem & loc phim
      Lich chieu & dat cho
        Xem lich chieu theo phim/rap
        Chon suat chieu
        Chon ghe so do Grid
        Mua kem Combo bap nuoc
      Thanh toan & Giao dich
        Xem tom tat hoa don
        Thanh toan cong VNPay Sandbox
        Nhan ve QR Code qua Email thuc te
      Tai khoan
        Dang ky/Dang nhap JWT/Google
        Doi mat khau/Cap nhat profile
        Xem lich su dat ve
    Phân hệ Quản trị viên
      Bao cao Thong ke
        Bieu do doanh thu real-time
        Thong ke Top phim ban chay
        Thong ke doanh thu theo rap/phim
      Quan ly Tai nguyen CRUD
        Quan ly phim & poster Cloudinary
        Quan ly cum rap & phong chieu
        Quan ly danh muc Combo F&B
      Quan ly Suat chieu
        Tao moi lich chieu
        Kiem tra trung suat chieu tu dong
        Cau hinh gia ve co ban
      Quan ly Don hang & Soat ve
        Xem danh sach don hang
        Quet ma QR check-in soat ve
        Huy don hang theo yeu cau
      Quan ly Nguoi dung
        Xem danh sach tai khoan
        Khoa/Mo khoa tai khoan khach hang
```

---

### 2.4.3 Sơ đồ Use case hệ thống

Sơ đồ Use Case của hệ thống VieCinema được thiết kế **tập trung duy nhất trong 1 Sơ đồ Tổng quát**, bao gồm đầy đủ 4 Actor chính và các Use Case cốt lõi với cấu trúc cân đối, trực quan, dễ dàng nhập (import) hoặc vẽ trực tiếp trên các công cụ như `draw.io` (app.diagrams.net).

#### a) Các tác nhân (Actors) trong hệ thống:
- **Khách vãng lai (Guest):** Chưa đăng ký/đăng nhập, chỉ tra cứu thông tin phim, trailer và lịch chiếu.
- **Khách hàng thành viên (Customer / Member):** Đã đăng nhập, kế thừa quyền của Khách vãng lai và có thêm các quyền: Đăng ký/Đăng nhập, Quản lý tài khoản, Xem lịch sử giao dịch, Đặt vé chọn ghế, Chọn combo, Thanh toán VNPay và Nhận vé PDF qua Email.
- **Nhân viên soát vé (Staff):** Quét mã QR Code trên vé điện tử để check-in và tra cứu vé tại quầy.
- **Quản trị viên (Admin):** Quản lý phim & upload Cloudinary, quản lý rạp/phòng chiếu, lập lịch chiếu & kiểm tra đè giờ, quản lý Combo F&B, quản lý giá vé, quản lý tài khoản người dùng và xem báo cáo/xuất doanh thu Excel/PDF.

---

#### b) Sơ đồ Use Case Tổng quát duy nhất (Unified Use Case Diagram)

##### HƯỚNG DẪN VẼ / IMPORT VÀO DRAW.IO & AI CLAUDE (Copy toàn bộ mã bên dưới):
```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam actorStyle stickman

actor "Quản trị viên (Admin)" as Admin
actor "Nhân viên rạp (Staff)" as Staff
actor "Khách vãng lai" as Guest
actor "Khách hàng thành viên" as Customer

rectangle "Hệ thống VieCinema" {
  ' --- Nhóm Chức năng Khách hàng ---
  usecase "Xem thông tin phim & Lịch chiếu" as UC_Film
  usecase "Đăng ký / Đăng nhập tài khoản" as UC_Auth
  usecase "Quản lý thông tin & Đổi mật khẩu" as UC_Profile
  usecase "Tra cứu lịch sử giao dịch & Vé QR" as UC_History
  usecase "Đặt vé & Chọn ghế (Redis Hold)" as UC_Booking
  usecase "Chọn Combo bắp nước F&B" as UC_Combo
  usecase "Thanh toán trực tuyến VNPay" as UC_Pay
  usecase "Nhận vé PDF qua Email" as UC_Email

  ' --- Nhóm Chức năng Nhân viên ---
  usecase "Quét QR Code soát vé (Check-in)" as UC_Checkin
  usecase "Tra cứu mã vé tại quầy" as UC_LookupTicket

  ' --- Nhóm Chức năng Quản trị viên ---
  usecase "Quản lý danh mục Phim (Cloudinary)" as UC_AdminMovie
  usecase "Quản lý Rạp, Phòng & Sơ đồ ghế" as UC_AdminCinema
  usecase "Lập lịch chiếu & Kiểm tra trùng giờ" as UC_AdminScreening
  usecase "Quản lý Combo F&B & Giá vé" as UC_AdminCombo
  usecase "Quản lý tài khoản người dùng" as UC_AdminUser
  usecase "Xem báo cáo & Xuất doanh thu (Excel/PDF)" as UC_AdminReport
}

' --- Mối liên hệ Actor bên Khách hàng ---
Guest --> UC_Film
Guest --> UC_Auth

Customer --|> Guest
Customer --> UC_Profile
Customer --> UC_History
Customer --> UC_Booking

UC_Booking ..> UC_Combo : <<include>>
UC_Booking ..> UC_Pay : <<include>>
UC_Pay ..> UC_Email : <<include>>

' --- Mối liên hệ Actor Nhân viên ---
Staff --> UC_Checkin
Staff --> UC_LookupTicket

' --- Mối liên hệ Actor Quản trị viên ---
Admin --> UC_AdminMovie
Admin --> UC_AdminCinema
Admin --> UC_AdminScreening
Admin --> UC_AdminCombo
Admin --> UC_AdminUser
Admin --> UC_AdminReport

@enduml
```
