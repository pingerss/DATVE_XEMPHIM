# CHƯƠNG 4: THỬ NGHIỆM

## 4.1. CÁC KỊCH BẢN THỬ NGHIỆM
Quá trình thử nghiệm được tiến hành trên các phân hệ chính của Hệ thống đặt vé xem phim trực tuyến VieCinema nhằm đảm bảo các chức năng hoạt động đúng theo yêu cầu phân tích và thiết kế, mang lại trải nghiệm tốt nhất cho người dùng.

**Bảng 4.1: Kịch bản thử nghiệm phân hệ Người dùng & Xác thực**
| ID | Tên kịch bản | Các bước thực hiện | Dữ liệu đầu vào | Kết quả mong đợi |
|---|---|---|---|---|
| TC-01 | Đăng ký tài khoản hợp lệ | 1. Nhấn nút Đăng ký<br>2. Nhập thông tin<br>3. Bấm Đăng ký | Email, Mật khẩu, Họ tên, SĐT hợp lệ và chưa tồn tại | Hệ thống thông báo đăng ký thành công, tự động gửi mã OTP xác nhận về email. |
| TC-02 | Đăng nhập với mật khẩu sai | 1. Nhập email đã đăng ký<br>2. Nhập sai mật khẩu<br>3. Bấm Đăng nhập | Email đúng, Mật khẩu sai | Hệ thống từ chối truy cập, thông báo "Sai mật khẩu hoặc tài khoản không tồn tại". |

**Bảng 4.2: Kịch bản thử nghiệm phân hệ Đặt vé & Thanh toán**
| ID | Tên kịch bản | Các bước thực hiện | Dữ liệu đầu vào | Kết quả mong đợi |
|---|---|---|---|---|
| TC-03 | Đặt vé xem phim và thanh toán thành công | 1. Chọn phim, rạp, suất chiếu<br>2. Chọn ghế ngồi<br>3. Chọn Combo Bắp Nước<br>4. Xác nhận thanh toán qua VNPay | Ghế có trạng thái "Trống" | Chuyển sang cổng VNPay, thanh toán thành công. Hệ thống xuất mã vé điện tử (QR Code). |
| TC-04 | Cố tình đặt ghế đã có người mua hoặc đang giữ chỗ | 1. Chọn suất chiếu<br>2. Click vào ghế đã có người chọn | Ghế có trạng thái "Đã bán" hoặc "Đang giữ" | UI vô hiệu hóa ghế (không cho click), API báo lỗi nếu gửi request bắt buộc. |

**Bảng 4.3: Kịch bản thử nghiệm phân hệ Quản trị (Admin/Staff)**
| ID | Tên kịch bản | Các bước thực hiện | Dữ liệu đầu vào | Kết quả mong đợi |
|---|---|---|---|---|
| TC-05 | Thêm phim mới vào hệ thống | 1. Đăng nhập quyền Admin<br>2. Truy cập Quản lý phim<br>3. Điền thông tin và Upload ảnh | Thông tin phim, ảnh Poster, link Trailer | Dữ liệu phim được lưu vào CSDL, hình ảnh hiển thị đúng trên trang chủ của khách hàng. |
| TC-06 | Lên lịch suất chiếu bị trùng lặp | 1. Chọn rạp và phòng chiếu<br>2. Thêm khung giờ chiếu mới | Giờ chiếu bị giao cắt với một suất chiếu đã tồn tại | Hệ thống báo lỗi trùng lịch chiếu, yêu cầu Quản lý rạp chọn một khung giờ khác phù hợp. |

## 4.2. KẾT QUẢ THỬ NGHIỆM CÁC KỊCH BẢN

Kết quả thử nghiệm thực tế khi đối chiếu với các kịch bản đã xây dựng ở mục 4.1:

| ID | Tên kịch bản | Kết quả thực tế (Thực thi trên hệ thống) | Tình trạng |
|---|---|---|---|
| TC-01 | Đăng ký tài khoản hợp lệ | API xử lý tốt, gửi OTP qua Nodemailer thành công. Tài khoản lưu vào CSDL chờ kích hoạt. | **Đạt** |
| TC-02 | Đăng nhập với mật khẩu sai | API bắt lỗi so khớp Bcrypt và trả về HTTP 401, hiển thị thông báo lỗi rõ ràng trên UI. | **Đạt** |
| TC-03 | Đặt vé xem phim và thanh toán thành công | Chuyển hướng VNPay ổn định, IPN nhận callback tốt. Cập nhật trạng thái Booking thành "Đã thanh toán". | **Đạt** |
| TC-04 | Cố tình đặt ghế đã có người mua | Fontend khóa ghế màu xám. Backend kiểm tra chéo (Cross-check) trước khi tạo đơn và chặn thành công. | **Đạt** |
| TC-05 | Thêm phim mới vào hệ thống | Lưu vào MySQL chuẩn xác, ảnh hiển thị sắc nét. Phân quyền Admin kiểm soát tốt. | **Đạt** |
| TC-06 | Lên lịch suất chiếu bị trùng lặp | Logic tính toán giờ bắt đầu và thời lượng phim (Duration) hoạt động chuẩn, báo lỗi kịp thời. | **Đạt** |

## 4.3. XỬ LÝ CÁC TRƯỜNG HỢP NGOẠI LỆ

Trong quá trình vận hành, để đảm bảo tính toàn vẹn dữ liệu (Data Integrity) và trải nghiệm người dùng, hệ thống VieCinema đã áp dụng các giải pháp để xử lý những trường hợp ngoại lệ như sau:

1. **Ngoại lệ về quá hạn giữ chỗ (Seat Hold Timeout):** 
   - *Tình huống:* Người dùng chọn ghế nhưng không tiến hành thanh toán, treo trình duyệt hoặc tắt trang ngang chừng.
   - *Xử lý:* Hệ thống áp dụng cơ chế lưu trạng thái giữ ghế tạm thời trong `Redis` với thời gian tồn tại (TTL - Time To Live) là 5 đến 10 phút. Nếu hết thời gian này chưa có thanh toán thành công, hệ thống tự động giải phóng ghế để người khác có thể đặt mua.

2. **Ngoại lệ về thanh toán thất bại (Payment Failure/Cancel):**
   - *Tình huống:* Người dùng thao tác thanh toán trên cổng VNPay nhưng thẻ không đủ số dư, ngân hàng bảo trì, hoặc người dùng chủ động nhấn nút "Hủy giao dịch".
   - *Xử lý:* Hệ thống thông qua webhook/IPN từ VNPay sẽ bắt được mã lỗi, tự động cập nhật trạng thái đơn đặt vé (Booking) thành "Đã hủy" và kích hoạt luồng giải phóng ghế.

3. **Ngoại lệ về xung đột đặt vé (Concurrency / Race Condition):**
   - *Tình huống:* Vào giờ cao điểm, hai hoặc nhiều người dùng cùng lúc ấn nút thanh toán cho cùng một vị trí ghế ngồi.
   - *Xử lý:* Hệ thống sử dụng cơ chế khóa ở cơ sở dữ liệu (Pessimistic Locking / Optimistic Locking trên MySQL) kết hợp kiểm tra lại trạng thái ghế một lần cuối (Double-check) ngay trước khi tạo phiên thanh toán. Người bấm chậm hơn 1 phần nghìn giây sẽ nhận được thông báo "Ghế vừa được đặt, vui lòng chọn ghế khác".

4. **Ngoại lệ về bảo mật phiên làm việc (Token Expired):**
   - *Tình huống:* Phiên đăng nhập (Access Token) của người dùng bị hết hạn khi đang thao tác tìm phim.
   - *Xử lý:* Hệ thống tự động kích hoạt tiến trình làm mới Token ngầm (sử dụng Refresh Token) để không làm đứt đoạn trải nghiệm người dùng. Trường hợp Refresh Token cũng quá hạn, người dùng sẽ được yêu cầu đăng nhập lại một cách trơn tru.
