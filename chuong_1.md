# CHƯƠNG 1: GIỚI THIỆU VÀ MỤC TIÊU DỰ ÁN

## 1.1 ĐẶT VẤN ĐỀ VÀ MỤC TIÊU DỰ ÁN

### 1.1.1 Đặt vấn đề

Thị trường điện ảnh tại Việt Nam đang phát triển mạnh mẽ với lượng khán giả đến rạp tăng cao. Nhu cầu của khách hàng hiện nay không chỉ dừng lại ở chất lượng bộ phim mà còn đòi hỏi trải nghiệm dịch vụ tiện lợi, nhanh chóng từ khâu tra cứu lịch chiếu, chọn ghế ngồi đến thanh toán. Các phương thức mua vé truyền thống tại quầy hoặc các hệ thống tĩnh cũ đang bộc lộ nhiều hạn chế.

#### a) Bối cảnh thực tế
- **Sự dịch chuyển thói quen tiêu dùng:** Khán giả hiện đại ưu tiên thanh toán không dùng tiền mặt (thông qua ứng dụng ngân hàng di động, ví điện tử) và có nhu cầu chủ động đặt vé trước mọi lúc, mọi nơi nhằm tiết kiệm thời gian.
- **Yêu cầu nâng cao năng lực cạnh tranh:** Các đơn vị vận hành rạp chiếu phim buộc phải số hóa quy trình kinh doanh nhằm tối ưu hóa chi phí vận hành, giảm tải áp lực cho nhân sự và xây dựng dữ liệu khách hàng phục vụ hoạt động marketing.

#### b) Những hạn chế của phương thức truyền thống
- **Đối với khách hàng:**
  - *Lãng phí thời gian:* Phải xếp hàng chờ đợi lâu vào khung giờ cao điểm hoặc các dịp lễ, cuối tuần.
  - *Rủi ro hết vé:* Không chủ động biết trước tình trạng suất chiếu, dễ bị hủy kế hoạch giải trí nếu hết vé tại quầy.
  - *Bị động trong chọn chỗ ngồi:* Áp lực thời gian xếp hàng khiến khách hàng khó lựa chọn được vị trí ghế ưng ý.
  - *Rủi ro bảo quản vé:* Vé giấy dễ bị mờ, rách hoặc thất lạc trước giờ chiếu.
- **Đối với rạp chiếu phim (Doanh nghiệp):**
  - *Áp lực nhân sự giờ cao điểm:* Chi phí vận hành quầy vé lớn nhưng vẫn xảy ra tình trạng quá tải.
  - *Quản lý thủ công, thiếu tính thời gian thực:* Dễ sai sót dữ liệu doanh thu, khó thống kê và ra quyết định điều phối phòng chiếu kịp thời.
  - *Thiếu hụt dữ liệu khách hàng:* Không thu thập được hành vi tiêu dùng để thực hiện các chiến dịch chăm sóc khách hàng cá nhân hóa.

#### c) Giải pháp đề xuất
Dự án phát triển **"Hệ thống Website đặt vé xem phim trực tuyến VieCinema"** nhằm giải quyết triệt đệ các bất cập trên:
- **Đối với khách hàng:** Cung cấp giao diện trực quan hỗ trợ tìm kiếm phim, tra cứu lịch chiếu, chọn ghế theo sơ đồ lưới thời gian thực, đặt gói combo bắp nước, thanh toán trực tuyến an toàn và nhận vé điện tử (dạng mã QR và tệp PDF) tức thì qua Email.
- **Đối với doanh nghiệp:** Tự động hóa toàn bộ quy trình bán vé, quản lý tập trung danh mục phim, phòng chiếu, lịch chiếu, giá vé và theo dõi báo cáo doanh thu trực quan theo thời gian thực trên trang Admin Dashboard.

---

### 1.1.2 Mục tiêu dự án

#### a) Mục tiêu nghiệp vụ:
- **Tối ưu hóa trải nghiệm người dùng (UX/UI):** Xây dựng giao diện mượt mà, phản hồi nhanh, hỗ trợ xem trailer trực tiếp, hiển thị đầy đủ thông tin phim và sơ đồ ghế ngồi trực quan.
- **Tự động hóa giao dịch:** Tự động tính toán chi phí (vé xem phim và dịch vụ ăn uống), áp dụng ưu đãi, giữ chỗ tạm thời và ngăn chặn tình trạng chọn trùng ghế.
- **Quản trị toàn diện (Admin Dashboard):** Cung cấp công cụ cho quản trị viên dễ dàng cấu hình hệ thống và theo dõi báo cáo doanh thu thời gian thực qua các biểu đồ trực quan.

#### b) Mục tiêu kỹ thuật:
- **Xây dựng kiến trúc Backend (Modular Monolith):** Sử dụng nền tảng Node.js và Express framework đảm bảo xử lý bất đồng bộ I/O hiệu quả, tổ chức phân tầng khoa học từ tiếp nhận yêu cầu, xử lý nghiệp vụ đến thao tác dữ liệu.
- **Tối ưu kiến trúc Frontend (Single Page Application - SPA):** Sử dụng ReactJS, Vite và TypeScript tối ưu hiệu năng hiển thị giao diện, giảm thiểu việc tải lại trang và tăng độ an toàn cho dữ liệu.
- **Quản lý dữ liệu quan hệ:** Sử dụng hệ quản trị cơ sở dữ liệu MySQL kết hợp công cụ ORM Sequelize chuẩn hóa 32 bảng cơ sở dữ liệu, bảo đảm tính toàn vẹn dữ liệu (ACID).
- **Xử lý tranh chấp đồng thời (Concurrency Control):** Tích hợp Redis làm bộ nhớ đệm tốc độ cao thực hiện cơ chế khóa ghế tạm thời (với thời gian sống TTL 15 phút) và khóa giao dịch ngăn chặn việc ấn gửi đơn hàng nhiều lần.
- **Đồng bộ trạng thái thời gian thực (Real-time):** Kết hợp giải pháp WebSockets (Socket.io) để tự động cập nhật trạng thái ghế đến tất cả người dùng đang xem cùng suất chiếu.
- **Dịch vụ thông báo & Vé điện tử:** Tích hợp giao thức gửi thư tự động Nodemailer (SMTP) để gửi Email chứa vé điện tử (file PDF kèm mã QR Code) đến hộp thư khách hàng ngay sau khi thanh toán thành công.

---

## 1.2 NHỮNG THÁCH THỨC CẦN GIẢI QUYẾT

Dự án tập trung giải quyết 3 thách thức kỹ thuật cốt lõi:

1. **Xử lý tranh chấp đồng thời trên sơ đồ ghế (Concurrency Control):**
   - *Thách thức:* Nhiều khách hàng cùng thao tác chọn mua cùng một vị trí ghế trong cùng một thời điểm, dẫn đến nguy cơ đặt trùng ghế (Double Booking).
   - *Giải pháp:* Tận dụng cơ chế ghi nhận nguyên tử trên Redis để thực hiện khóa tạm thời vị trí ghế trong 15 phút ngay khi khách hàng chọn ghế. Khách hàng khác cùng thời điểm sẽ thấy ghế ở trạng thái đang bị giữ. Sau 15 phút nếu giao dịch không hoàn tất, hệ thống tự động giải phóng ghế về trạng thái trống. Đồng thời áp dụng khóa giao dịch thời hạn 30 giây để ngăn chặn hành vi nhấn gửi đơn hàng nhiều lần từ phía giao diện client.

2. **Quản lý trạng thái ghế Real-time hiệu quả:**
   - *Thách thức:* Trạng thái ghế thay đổi liên tục theo từng giây. Hệ thống phải cập nhật sơ đồ ghế chính xác cho người dùng tiếp theo mà không gây quá tải cho cơ sở dữ liệu chính.
   - *Giải pháp:* Thiết lập cơ chế lưu trữ tạm thời trạng thái sơ đồ ghế trên bộ nhớ đệm Redis, kết hợp truyền phát sự kiện thời gian thực qua WebSockets đến toàn bộ các thiết bị đang xem sơ đồ phòng chiếu để giao diện tự động cập nhật mà không cần tải lại trang.

3. **Tích hợp thanh toán trực tuyến an toàn và chống lặp giao dịch (Idempotency):**
   - *Thách thức:* Kết nối hệ thống đặt vé với cổng thanh toán điện tử VNPay đòi hỏi bảo mật cao, tránh mất mát dữ liệu và xử lý chính xác kết quả phản hồi từ cổng thanh toán khi có hiện tượng gọi lại nhiều lần do sự cố mạng.
   - *Giải pháp:* Sử dụng chữ ký số bảo mật (HmacSHA512) để mã hóa toàn bộ dữ liệu giao dịch. Thiết lập khóa phiên giao dịch và cơ chế chốt chặn phản hồi (Deduplication) trên Redis nhằm bảo đảm mỗi đơn hàng chỉ được cập nhật trạng thái đã thanh toán và phát hành vé duy nhất một lần.

---

## 1.3 NỘI DUNG VÀ PHẠM VI THỰC HIỆN

### 1.3.1 Phạm vi chức năng

#### a) Phân hệ Khách hàng (User Web App):
- **Xem & Tìm kiếm phim:** Tra cứu danh sách phim đang chiếu, sắp chiếu, tìm kiếm theo tên phim và lọc theo thể loại.
- **Xem chi tiết phim & Trailer:** Xem thông tin đạo diễn, diễn viên, tóm tắt nội dung, cảnh báo độ tuổi và xem trailer trực tiếp qua trình phát nhúng YouTube.
- **Lịch chiếu & Chọn ghế:** Tra cứu lịch chiếu theo phim hoặc theo cụm rạp; chọn vị trí trên sơ đồ ghế trực quan (phân biệt ghế Thường, VIP, Sweetbox, trạng thái Trống/Đang giữ/Đã bán; tối đa 10 ghế mỗi lần đặt).
- **Chọn dịch vụ ăn uống (Combo F&B):** Chọn thêm các gói bắp nước bán kèm với giá tiền và hình ảnh minh họa rõ ràng.
- **Thanh toán trực tuyến:** Thanh toán trực tuyến an toàn qua cổng VNPay (môi trường thử nghiệm Sandbox).
- **Nhận vé điện tử qua Email:** Tự động nhận email xác nhận chứa mã đặt vé, mã QR Code check-in và tệp vé điện tử PDF.
- **Quản lý tài khoản:** Đăng ký, đăng nhập an toàn bằng Email/Mật khẩu hoặc qua tài khoản Google (OAuth 2.0); quản lý thông tin cá nhân và xem lại lịch sử đặt vé.

#### b) Phân hệ Quản trị (Admin Dashboard):
- **Xác thực & Phân quyền:** Phân quyền hệ thống giữa Quản trị viên (toàn quyền quản trị) và Nhân viên (thực hiện check-in vé và xem dữ liệu tại cụm rạp phụ trách).
- **Quản lý Danh mục:** Quản lý Phim (lưu trữ hình ảnh trên dịch vụ đám mây Cloudinary), cụm rạp, phòng chiếu (tự động khởi tạo sơ đồ hàng/cột ghế) và các gói combo bắp nước.
- **Quản lý Lịch chiếu:** Cấu hình suất chiếu theo từng phòng, tự động kiểm tra ràng buộc để tránh trùng giờ chiếu giữa các phim trong cùng phòng.
- **Quản lý Đơn hàng & Soát vé:** Quản lý toàn bộ lịch sử đơn hàng, hỗ trợ quét mã QR Code trên vé điện tử để thực hiện check-in cho khách hàng tại quầy.
- **Báo cáo & Thống kê:** Thống kê doanh thu theo thời gian (ngày, tháng) dưới dạng biểu đồ trực quan và hỗ trợ xuất báo cáo ra tệp Excel hoặc PDF.

---

### 1.3.2 Giới hạn phạm vi

- **Nền tảng triển khai:** Tập trung phát triển phiên bản Web ứng dụng hỗ trợ đa thiết bị (Responsive trên máy tính và điện thoại). Chưa phát triển ứng dụng di động độc lập (Mobile App) trên iOS/Android.
- **Cổng thanh toán:** Tích hợp cổng thanh toán VNPay (môi trường thử nghiệm Sandbox) phục vụ kiểm thử luồng giao dịch, chưa liên kết thực tế với các ví điện tử khác trong giai đoạn này.
- **Gửi Email thông báo:** Tích hợp dịch vụ gửi thư điện tử qua giao thức SMTP gửi vé điện tử trực tiếp đến hộp thư cá nhân của khách hàng.
- **Chính sách thành viên & Đánh giá:** Chỉ ghi nhận điểm tích lũy thành viên cơ bản, chưa xây dựng các phân cấp hạng thẻ phức tạp hay tính năng bình luận/đánh giá xã hội.
- **Quy mô mô phỏng:** Hệ thống được thiết lập phục vụ mô hình chuỗi rạp độc lập vừa và nhỏ (1 đến 3 cụm rạp tại TP.HCM, 3 đến 5 phòng chiếu mỗi rạp, sức chứa 50 đến 100 ghế mỗi phòng) nhằm tối ưu kiểm thử hiệu năng.

---

## 1.4 KẾT QUẢ CẦN ĐẠT

### 1.4.1 Bảng tiêu chí nghiệm thu chức năng (Acceptance Criteria)

| STT | Tên chức năng | Tiêu chí đánh giá nghiệm thu (Acceptance Criteria) | Mức độ ưu tiên |
| :---: | :--- | :--- | :---: |
| **A** | **PHÂN HỆ KHÁCH HÀNG** | | |
| 1 | Xem danh sách phim | - Hiển thị đầy đủ danh sách phim đang chiếu và sắp chiếu kèm poster, thể loại, thời lượng.<br>- Tải trang mượt mà, phản hồi nhanh chóng. | Cao |
| 2 | Xem chi tiết phim | - Hiển thị hình ảnh banner, tóm tắt nội dung, đạo diễn, diễn viên, nhãn cảnh báo độ tuổi.<br>- Trình phát trailer YouTube hoạt động ổn định. | Cao |
| 3 | Tìm kiếm & Lọc phim | - Tìm kiếm theo từ khóa tên phim; lọc danh mục theo thể loại và trạng thái.<br>- Thời gian phản hồi dưới 1 giây. | Trung bình |
| 4 | Xem lịch chiếu | - Tra cứu linh hoạt theo phim hoặc theo cụm rạp, lọc theo ngày và giờ chiếu.<br>- Tự động ẩn các suất chiếu đã qua giờ bắt đầu. | Cao |
| 5 | Chọn suất chiếu & Ghế | - Hiển thị sơ đồ ghế dạng lưới trực quan với màu sắc phân biệt rõ ràng từng loại ghế và trạng thái.<br>- Giới hạn chọn tối đa 10 ghế mỗi giao dịch.<br>- Khóa tạm thời ghế thời gian thực để chống chọn trùng. | Cao |
| 6 | Chọn combo bắp nước | - Cho phép chọn thêm các dịch vụ bắp nước kèm giá bán và hình ảnh minh họa.<br>- Tự động tính toán cộng dồn tổng chi phí hóa đơn. | Trung bình |
| 7 | Thanh toán trực tuyến | - Tích hợp thành công cổng thanh toán VNPay Sandbox, xác thực chữ ký mã hóa an toàn.<br>- Tỷ lệ xử lý kết quả thanh toán chính xác đạt từ 95% trở lên. | Cao |
| 8 | Nhận vé điện tử | - Khởi tạo mã đặt vé duy nhất; gửi Email tự động đính kèm mã QR Code và tệp PDF vé điện tử trong vòng 1 phút sau khi thanh toán thành công.<br>- Hỗ trợ tải tệp PDF vé trực tiếp từ trang web. | Cao |
| 9 | Quản lý tài khoản | - Đăng ký, đăng nhập an toàn (bằng Email/Mật khẩu hoặc Google OAuth 2.0); bảo mật phiên làm việc với mã JWT.<br>- Hiển thị chi tiết lịch sử các đơn hàng đã đặt. | Cao |
| **B** | **PHÂN HỆ QUẢN TRỊ (ADMIN)** | | |
| 10 | Đăng nhập & Phân quyền | - Phân quyền truy cập giữa Quản trị viên và Nhân viên; tự động ngăn chặn các truy cập trái phép vào trang quản trị. | Cao |
| 11 | Quản lý Phim & Media | - Thêm, sửa, ẩn thông tin phim; upload ảnh Poster/Banner lên dịch vụ lưu trữ đám mây Cloudinary; nhúng liên kết YouTube trailer. | Cao |
| 12 | Quản lý Rạp & Phòng | - Khởi tạo cụm rạp, các phòng chiếu trực thuộc (số hàng, số cột ghế) và cấu hình phụ thu theo loại ghế. | Cao |
| 13 | Quản lý Lịch chiếu | - Thiết lập lịch chiếu mới cho phòng chiếu; tự động kiểm tra và ngăn chặn trùng lịch chiếu trong cùng phòng. | Cao |
| 14 | Quản lý Combo F&B | - Thêm, sửa, ẩn/hiện danh mục các dịch vụ ăn uống kèm theo và cập nhật hình ảnh đại diện. | Trung bình |
| 15 | Quản lý Đơn hàng & Soát vé | - Theo dõi toàn bộ danh sách đơn hàng; quét mã QR Code trên vé điện tử để thực hiện check-in cho khách hàng tại quầy. | Cao |
| 16 | Báo cáo & Thống kê | - Biểu đồ thống kê doanh thu theo thời gian thực; hỗ trợ xuất dữ liệu báo cáo ra tệp Excel hoặc PDF. | Trung bình |

---

### 1.4.2 Tiêu chí nghiệm thu phi chức năng

- **Hiệu năng (Performance):** Thời gian tải trang chủ dưới 3 giây; tốc độ phản hồi API trung bình dưới 1 giây; tiến trình xử lý giao dịch cơ sở dữ liệu hoàn tất trong dưới 2 giây.
- **Bảo mật (Security):** Mật khẩu người dùng được băm mã hóa một chiều bằng thuật toán Bcrypt trước khi lưu trữ; xác thực yêu cầu bằng mã Token JWT; kiểm soát dữ liệu đầu vào chặt chẽ bằng Joi Validation.
- **Độ tin cậy & Concurrency:** Bảo đảm không xảy ra tình trạng trùng ghế nhờ cơ chế khóa ghế tạm thời 15 phút trên bộ nhớ đệm Redis; bắt lỗi tập trung bằng Error Middleware ngăn ngừa sự cố sập ứng dụng.
- **Đồng bộ dữ liệu Real-time:** Sử dụng giải pháp WebSockets thông báo cập nhật trạng thái ghế tức thì giữa các thiết bị người dùng.
- **Trải nghiệm người dùng (UX/UI):** Thiết kế giao diện tương thích đa màn hình (Responsive Web); hiển thị hiệu ứng chờ và thông báo trạng thái rõ ràng.
- **Cấu trúc mã nguồn:** Mã nguồn backend được tổ chức theo kiến trúc Modular Monolith phân tầng khoa học; tuân thủ quy chuẩn đặt tên và kiểm soát chặt chẽ các phụ thuộc tập tin.
