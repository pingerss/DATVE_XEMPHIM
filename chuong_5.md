# CHƯƠNG 5: TỔNG KẾT VÀ HƯỚNG PHÁT TRIỂN

## 5.1. TỔNG KẾT CÁC KẾT QUẢ ĐẠT ĐƯỢC

Sau thời gian nghiên cứu, phân tích thiết kế và tiến hành cài đặt, dự án **Website đặt vé xem phim trực tuyến VieCinema** đã hoàn thiện và đáp ứng được các mục tiêu nghiệp vụ lẫn kỹ thuật đặt ra ở Chương 1.

### 5.1.1. Kết quả về mặt kỹ thuật
1. **Kiến trúc và Công nghệ:** Xây dựng thành công hệ thống theo kiến trúc Modular Monolith linh hoạt với nền tảng **Node.js/Express** cho Backend và **ReactJS/Vite/TypeScript** cho Frontend, mang lại trải nghiệm SPA (Single Page Application) mượt mà và tốc độ phản hồi cực nhanh.
2. **Cơ sở dữ liệu:** Chuẩn hóa và quản trị thành công cơ sở dữ liệu quan hệ **MySQL** với 32 bảng thông qua Sequelize ORM, đảm bảo tính toàn vẹn dữ liệu (ACID) cho các luồng nghiệp vụ phức tạp như Phim, Cụm rạp, Phòng chiếu, Suất chiếu và F&B.
3. **Giải quyết bài toán Concurrency (Tranh chấp đồng thời):** Áp dụng xuất sắc **Redis** để thiết lập cơ chế khóa ghế tạm thời (Seat Hold) với thời gian TTL 15 phút và khóa chống double-submit (`booking_lock`). Nhờ đó, hệ thống ngăn chặn hoàn toàn việc nhiều khách hàng cùng thanh toán cho một vị trí ghế trong cùng một thời điểm.
4. **Tích hợp dịch vụ bên thứ ba:**
   - Tích hợp cổng thanh toán trực tuyến **VNPay** với thuật toán mã hóa chữ ký số SHA512 bảo mật cao và xử lý chính xác kết quả trả về từ Callback/IPN.
   - Tích hợp dịch vụ **Nodemailer** tự động gửi vé điện tử (Đính kèm file PDF và mã QR Code để check-in) qua email cho khách hàng ngay khi giao dịch thành công.
   - Tích hợp **Cloudinary** để upload, quản lý và tối ưu hóa hình ảnh poster/banner của phim thay vì lưu trữ cục bộ.

### 5.1.2. Kết quả về mặt nghiệp vụ
1. **Đối với Khách hàng:** Mang lại giao diện hiện đại, dễ dàng tra cứu lịch chiếu, xem trailer YouTube trực tiếp, chọn vị trí ghế ngồi trực quan (phân biệt ghế trống, ghế đang giữ, ghế VIP) và thanh toán tiện lợi, có thể mua kèm combo bắp nước dễ dàng.
2. **Đối với Quản trị viên (Admin/Staff):** Cung cấp hệ thống Admin Dashboard trực quan để quản lý toàn diện lịch chiếu, phim, rạp chiếu. Hỗ trợ thuật toán kiểm tra để ngăn chặn việc xếp lịch chiếu bị trùng khung giờ tại cùng một phòng chiếu.

## 5.2. NHỮNG HẠN CHẾ VÀ VẤN ĐỀ CÒN TỒN ĐỌNG

Mặc dù hệ thống đã vận hành trơn tru ở các luồng chức năng chính, nhưng do giới hạn về mặt thời gian và nguồn lực triển khai đồ án, hệ thống VieCinema vẫn còn một số điểm cần khắc phục:
- **Tối ưu hóa khả năng chịu tải (Scalability):** Hệ thống hiện tại đang sử dụng Redis làm cache trạng thái sơ đồ ghế, tuy nhiên khi lượng truy cập tăng ở quy mô cực lớn (ví dụ: mở bán phim bom tấn toàn quốc), hệ thống cần áp dụng thêm các cơ chế hàng đợi bất đồng bộ (Message Queue như RabbitMQ/Kafka) để phân luồng xử lý đơn hàng thay vì xử lý đồng bộ.
- **Bảo mật và chống Spam:** Việc chặn người dùng liên tục gọi API giữ ghế ảo (Spam Seat Hold) mới chỉ dừng ở mức kiểm tra khóa bằng tài khoản. Cần tích hợp thêm các công cụ Rate Limiting nâng cao (giới hạn Request/IP) và reCAPTCHA để ngăn chặn bot tự động quét, spam ghế.
- **Hệ thống gợi ý (Recommendation System):** Hiện tại phim được hiển thị chủ yếu dựa trên trạng thái "Đang chiếu" hoặc "Sắp chiếu". Hệ thống chưa có tính năng học máy để cá nhân hóa gợi ý phim dựa trên lịch sử mua vé và sở thích xem phim của từng khách hàng.
- **Giới hạn trong báo cáo phân tích:** Module thống kê hiện chỉ hiển thị doanh thu dạng biểu đồ. Việc phân tích sâu hành vi người dùng như: tỷ lệ lấp đầy phòng chiếu theo từng khung giờ, hay tỷ lệ khách mua kèm Combo F&B để đưa ra chiến dịch Marketing chưa được báo cáo chi tiết.

## 5.3. HƯỚNG MỞ RỘNG VÀ PHÁT TRIỂN TRONG TƯƠNG LAI

Nhằm hoàn thiện và nâng cấp dự án để có thể triển khai thực tế vào các chuỗi rạp chiếu phim quy mô lớn, nhóm đề xuất các hướng phát triển tiếp theo:
1. **Phát triển ứng dụng Mobile Native:** Xây dựng ứng dụng VieCinema trên nền tảng thiết bị di động (iOS/Android bằng React Native hoặc Flutter) giúp tối ưu hóa thông báo đẩy (Push Notification) nhắc nhở giờ chiếu và hỗ trợ check-in vé QR bằng điện thoại nhanh chóng.
2. **Tích hợp Trí tuệ nhân tạo (AI):** 
   - Ứng dụng Machine Learning để xây dựng thuật toán phân tích dữ liệu (Big Data), từ đó cá nhân hóa các gợi ý phim.
   - Xây dựng hệ thống định giá vé tự động (Dynamic Pricing) dựa vào dự báo lượng khách hoặc thời tiết.
3. **Mở rộng đa phương thức thanh toán:** Ngoài VNPay, tiếp tục tích hợp thêm các ví điện tử đang phổ biến như MoMo, ZaloPay, ShopeePay hoặc Apple Pay/Thẻ quốc tế thông qua Stripe.
4. **Nâng cấp Hệ thống CRM (Customer Relationship Management):** Triển khai phân hệ Quản lý Quan hệ Khách hàng chuyên sâu: Xếp hạng hạng thẻ thành viên (Standard, VIP, Diamond), tính điểm tích lũy đổi quà và tự động gửi Email Marketing mã khuyến mãi vào dịp sinh nhật khách hàng.

---

## TÀI LIỆU THAM KHẢO

[1] Pressman, Roger S (2014), *Software Engineering: A Practitioner's Approach (8th Edition)*, McGraw-Hill Education.
[2] MySQL Documentation, *MySQL 8.0 Reference Manual*, Truy cập từ: https://dev.mysql.com/doc/
[3] Node.js Foundation, *Node.js v20.x Documentation*, Truy cập từ: https://nodejs.org/docs/
[4] Express.js, *Fast, unopinionated, minimalist web framework for Node.js*, Truy cập từ: https://expressjs.com/
[5] Sequelize, *Sequelize ORM for Node.js (MySQL)*, Truy cập từ: https://sequelize.org/
[6] Reactjs.org, *React - A JavaScript library for building user interfaces*, Truy cập từ: https://react.dev/
[7] Vite, *Next Generation Frontend Tooling*, Truy cập từ: https://vitejs.dev/
[8] TypeScript Documentation, *Typed JavaScript at Any Scale*, Truy cập từ: https://www.typescriptlang.org/
[9] Tailwind Labs, *Tailwind CSS - Rapidly build modern websites*, Truy cập từ: https://tailwindcss.com/
[10] Cổng thanh toán VNPay, *Tài liệu hướng dẫn kỹ thuật tích hợp thanh toán VNPAY-QR*, Truy cập từ: https://sandbox.vnpayment.vn/apis/
[11] Redis, *Redis Data Types and Commands*, Truy cập từ: https://redis.io/docs/
[12] Nodemailer, *Send e-mails with Node.JS*, Truy cập từ: https://nodemailer.com/
[13] Cloudinary, *Image and Video API for Developers*, Truy cập từ: https://cloudinary.com/documentation
[14] IETF (Internet Engineering Task Force), *JSON Web Token (JWT) - RFC 7519*, Truy cập từ: https://jwt.io/
[15] Vũ Lương (2020), *Thiết kế cơ sở dữ liệu quan hệ ứng dụng thực tiễn*, NXB Thông tin & Truyền thông.
