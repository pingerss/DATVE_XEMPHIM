CREATE TABLE `audit_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned DEFAULT NULL,
  `action` varchar(100) NOT NULL COMMENT 'VD: CREATE_MOVIE, UPDATE_SCREENING, CANCEL_BOOKING',
  `target_table` varchar(50) NOT NULL,
  `target_id` int DEFAULT NULL,
  `old_values` json DEFAULT NULL,
  `new_values` json DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `audit_logs_user_id` (`user_id`),
  KEY `audit_logs_target_table_target_id` (`target_table`,`target_id`),
  KEY `audit_logs_created_at` (`created_at`),
  CONSTRAINT `audit_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `banners` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(200) NOT NULL,
  `image_url` varchar(500) NOT NULL COMMENT 'Ảnh desktop',
  `mobile_image_url` varchar(500) DEFAULT NULL COMMENT 'Ảnh mobile (tỷ lệ khác)',
  `link_url` varchar(500) DEFAULT NULL COMMENT 'URL khi click vào banner',
  `link_target` enum('movie','promotion','external','none') DEFAULT 'none',
  `link_ref_id` int DEFAULT NULL COMMENT 'ID của movie/promotion nếu link_target là movie/promotion',
  `position` int DEFAULT '0' COMMENT 'Thứ tự hiển thị (0 = đầu tiên)',
  `is_active` tinyint(1) DEFAULT '1',
  `start_at` datetime DEFAULT NULL COMMENT 'Bắt đầu hiển thị',
  `end_at` datetime DEFAULT NULL COMMENT 'Kết thúc hiển thị (null = không giới hạn)',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `banners_is_active_position` (`is_active`,`position`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `booking_fnb` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `booking_id` int unsigned NOT NULL,
  `fnb_id` int unsigned NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `unit_price` decimal(12,0) NOT NULL COMMENT 'Giá tại thời điểm mua (snapshot)',
  PRIMARY KEY (`id`),
  KEY `fnb_id` (`fnb_id`),
  KEY `booking_fnb_booking_id` (`booking_id`),
  CONSTRAINT `booking_fnb_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `booking_fnb_ibfk_2` FOREIGN KEY (`fnb_id`) REFERENCES `fnb_items` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `booking_promotions` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `booking_id` int unsigned NOT NULL,
  `promotion_id` int unsigned NOT NULL,
  `discount_amount` decimal(15,0) NOT NULL COMMENT 'Số tiền thực tế được giảm',
  PRIMARY KEY (`id`),
  KEY `promotion_id` (`promotion_id`),
  KEY `booking_promotions_booking_id` (`booking_id`),
  CONSTRAINT `booking_promotions_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `booking_promotions_ibfk_2` FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `bookings` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `booking_code` varchar(20) NOT NULL COMMENT 'Mã đặt vé dạng: BK20240601XXXXX',
  `user_id` int unsigned NOT NULL,
  `screening_id` int unsigned NOT NULL,
  `status` enum('pending','confirmed','cancelled','expired','refunded') NOT NULL DEFAULT 'pending' COMMENT 'pending=chờ TT, confirmed=đã TT, cancelled=đã hủy',
  `seats_count` int NOT NULL DEFAULT '0',
  `tickets_amount` decimal(15,0) DEFAULT '0' COMMENT 'Tổng tiền vé (chưa giảm giá)',
  `fnb_amount` decimal(15,0) DEFAULT '0' COMMENT 'Tổng tiền F&B',
  `discount_amount` decimal(15,0) DEFAULT '0' COMMENT 'Tổng tiền được giảm',
  `final_amount` decimal(15,0) DEFAULT '0' COMMENT 'Số tiền thực tế cần thanh toán',
  `qr_master` text COMMENT 'QR tổng hợp cho toàn bộ booking',
  `cancel_reason` varchar(255) DEFAULT NULL,
  `cancelled_by` int unsigned DEFAULT NULL COMMENT 'Null = tự hủy, có giá trị = admin/staff hủy',
  `booked_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `expires_at` datetime NOT NULL COMMENT 'Booking hết hạn sau 10 phút nếu chưa thanh toán',
  `cancel_deadline` datetime DEFAULT NULL COMMENT 'Hạn cuối được hủy vé (thường trước giờ chiếu 2 tiếng)',
  `confirmed_at` datetime DEFAULT NULL,
  `cancelled_at` datetime DEFAULT NULL,
  `booked_by` int unsigned DEFAULT NULL COMMENT 'Staff user_id nếu đặt dùm, null nếu khách tự đặt',
  `booking_channel` enum('online','counter') NOT NULL DEFAULT 'online',
  `customer_name` varchar(100) DEFAULT NULL COMMENT 'Tên khách walk-in (không cần tài khoản)',
  `customer_phone` varchar(20) DEFAULT NULL COMMENT 'SĐT khách walk-in',
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_code` (`booking_code`),
  KEY `cancelled_by` (`cancelled_by`),
  KEY `bookings_booking_code` (`booking_code`),
  KEY `bookings_user_id_status` (`user_id`,`status`),
  KEY `bookings_screening_id` (`screening_id`),
  KEY `bookings_expires_at` (`expires_at`),
  CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`screening_id`) REFERENCES `screenings` (`id`),
  CONSTRAINT `bookings_ibfk_3` FOREIGN KEY (`cancelled_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=48 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cinema_clusters` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL COMMENT 'VD: CGV Vincom Center',
  `slug` varchar(150) NOT NULL COMMENT 'VD: cgv-vincom-center',
  `address` text NOT NULL,
  `district` varchar(100) NOT NULL,
  `city` varchar(100) NOT NULL COMMENT 'VD: Hà Nội, TP. Hồ Chí Minh',
  `hotline` varchar(20) DEFAULT NULL,
  `image_url` varchar(500) DEFAULT NULL COMMENT 'Ảnh đại diện của cụm rạp',
  `images` json DEFAULT NULL COMMENT 'Mảng URL ảnh gallery: ["url1", "url2"]',
  `lat` decimal(10,8) DEFAULT NULL COMMENT 'Vĩ độ cho Google Maps',
  `lng` decimal(11,8) DEFAULT NULL COMMENT 'Kinh độ cho Google Maps',
  `amenities` json DEFAULT NULL COMMENT 'Tiện ích: ["parking", "food_court", "atm"]',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `cinema_clusters_slug` (`slug`),
  KEY `cinema_clusters_city` (`city`),
  KEY `cinema_clusters_is_active` (`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cinema_fnb_stocks` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `cinema_id` int unsigned NOT NULL,
  `fnb_item_id` int unsigned NOT NULL,
  `stock_quantity` int NOT NULL DEFAULT '100',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_cinema_fnb` (`cinema_id`,`fnb_item_id`)
) ENGINE=InnoDB AUTO_INCREMENT=161 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cinema_manager_assignments` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `cinema_id` int unsigned DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `assigned_by` int unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `cinema_manager_assignments_user_id_cluster_id` (`user_id`),
  CONSTRAINT `cinema_manager_assignments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cinemas` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `cluster_id` int unsigned NOT NULL,
  `name` varchar(150) NOT NULL,
  `slug` varchar(200) NOT NULL,
  `address` text NOT NULL,
  `district` varchar(100) NOT NULL,
  `city` varchar(100) NOT NULL,
  `hotline` varchar(20) DEFAULT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `total_screens` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  UNIQUE KEY `cinemas_slug` (`slug`),
  KEY `cinemas_cluster_id` (`cluster_id`),
  CONSTRAINT `cinemas_ibfk_1` FOREIGN KEY (`cluster_id`) REFERENCES `cinema_clusters` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cluster_manager_assignments` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `cluster_id` int unsigned NOT NULL,
  `permissions` json DEFAULT NULL COMMENT '["manage_screenings","manage_rooms","view_revenue"]',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `cluster_id` (`cluster_id`),
  KEY `cluster_manager_assignments_user_id_cluster_id` (`user_id`,`cluster_id`),
  CONSTRAINT `cluster_manager_assignments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `cluster_manager_assignments_ibfk_2` FOREIGN KEY (`cluster_id`) REFERENCES `cinema_clusters` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `cluster_revenue_reports` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `cluster_id` int unsigned NOT NULL,
  `reported_by` int unsigned NOT NULL,
  `period` varchar(50) NOT NULL,
  `total_revenue` decimal(15,2) NOT NULL DEFAULT '0.00',
  `report_data` json NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `title` varchar(255) DEFAULT NULL,
  `content` text,
  PRIMARY KEY (`id`),
  KEY `cluster_id` (`cluster_id`),
  KEY `reported_by` (`reported_by`),
  CONSTRAINT `cluster_revenue_reports_ibfk_1` FOREIGN KEY (`cluster_id`) REFERENCES `cinema_clusters` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `cluster_revenue_reports_ibfk_2` FOREIGN KEY (`reported_by`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `fnb_categories` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL COMMENT 'VD: Bắp rang, Nước uống, Combo',
  `icon_url` varchar(500) DEFAULT NULL,
  `sort_order` int DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `fnb_combo_details` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `combo_id` int unsigned NOT NULL COMMENT 'ID của item cha có is_combo = true',
  `item_id` int unsigned NOT NULL COMMENT 'ID của món đơn trong combo',
  `quantity` int DEFAULT '1' COMMENT 'Số lượng của món này trong combo',
  PRIMARY KEY (`id`),
  KEY `item_id` (`item_id`),
  KEY `fnb_combo_details_combo_id` (`combo_id`),
  CONSTRAINT `fnb_combo_details_ibfk_1` FOREIGN KEY (`combo_id`) REFERENCES `fnb_items` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fnb_combo_details_ibfk_2` FOREIGN KEY (`item_id`) REFERENCES `fnb_items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `fnb_items` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `category_id` int unsigned NOT NULL,
  `name` varchar(150) NOT NULL,
  `description` text,
  `price` decimal(12,0) NOT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `min_seats` int DEFAULT '1' COMMENT 'Mua tối thiểu khi đặt X ghế trở lên',
  `max_seats` int DEFAULT NULL COMMENT 'Null = không giới hạn',
  `is_combo` tinyint(1) DEFAULT '0' COMMENT 'true = combo (gồm nhiều món)',
  `is_featured` tinyint(1) DEFAULT '0' COMMENT 'Hiển thị nổi bật ở đầu danh sách',
  `is_active` tinyint(1) DEFAULT '1',
  `sort_order` int DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `fnb_items_category_id` (`category_id`),
  KEY `fnb_items_is_active` (`is_active`),
  CONSTRAINT `fnb_items_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `fnb_categories` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `members` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `points` int DEFAULT '0' COMMENT '1 điểm = 1.000 VNĐ chi tiêu',
  `tier` enum('silver','gold','platinum') DEFAULT 'silver' COMMENT 'Silver: <5tr | Gold: 5-15tr | Platinum: >15tr/năm',
  `total_spent` decimal(15,0) DEFAULT '0' COMMENT 'Tổng chi tiêu từ trước đến nay (VNĐ)',
  `current_year_spent` decimal(15,0) DEFAULT '0' COMMENT 'Chi tiêu trong năm hiện tại để tính tier',
  `tier_updated_at` date DEFAULT NULL,
  `tier_expires_at` date DEFAULT NULL COMMENT 'Tier hết hạn cuối năm, sau đó reset nếu không đủ chi tiêu',
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `members_user_id` (`user_id`),
  KEY `members_tier` (`tier`),
  CONSTRAINT `members_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `movie_distribution` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `movie_id` int unsigned NOT NULL,
  `cluster_id` int unsigned NOT NULL,
  `cinema_id` int unsigned DEFAULT NULL,
  `distributed_by` int unsigned DEFAULT NULL COMMENT 'Admin phân phối',
  `valid_from` date NOT NULL,
  `valid_to` date NOT NULL,
  `max_screenings_per_day` int DEFAULT NULL COMMENT 'Số suất chiếu tối đa mỗi ngày. Null = không giới hạn',
  `revenue_share_pct` decimal(5,2) DEFAULT NULL COMMENT '% doanh thu cụm rạp được giữ lại. VD: 40.00 = 40%',
  `status` enum('active','suspended','expired') NOT NULL DEFAULT 'active',
  `suspended_at` datetime DEFAULT NULL,
  `suspended_by` int unsigned DEFAULT NULL,
  `suspend_reason` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_movie_cluster_cinema` (`movie_id`,`cluster_id`,`cinema_id`),
  KEY `distributed_by` (`distributed_by`),
  KEY `movie_distribution_cluster_id_valid_from_valid_to` (`cluster_id`,`valid_from`,`valid_to`),
  KEY `movie_distribution_cinema_id_foreign_idx` (`cinema_id`),
  KEY `idx_movie_id` (`movie_id`),
  CONSTRAINT `movie_distribution_cinema_id_foreign_idx` FOREIGN KEY (`cinema_id`) REFERENCES `cinemas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `movie_distribution_ibfk_1` FOREIGN KEY (`movie_id`) REFERENCES `movies` (`id`) ON DELETE CASCADE,
  CONSTRAINT `movie_distribution_ibfk_2` FOREIGN KEY (`cluster_id`) REFERENCES `cinema_clusters` (`id`) ON DELETE CASCADE,
  CONSTRAINT `movie_distribution_ibfk_3` FOREIGN KEY (`distributed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=54 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `movie_media` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `movie_id` int unsigned NOT NULL,
  `media_type` enum('trailer','teaser','clip','image','poster') NOT NULL,
  `url` varchar(500) NOT NULL,
  `title` varchar(200) DEFAULT NULL,
  `is_primary` tinyint(1) DEFAULT '0' COMMENT 'Media chính (trailer chính, poster chính)',
  `sort_order` int DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `movie_media_movie_id_media_type` (`movie_id`,`media_type`),
  CONSTRAINT `movie_media_ibfk_1` FOREIGN KEY (`movie_id`) REFERENCES `movies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `movies` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `title_en` varchar(255) DEFAULT NULL,
  `slug` varchar(255) NOT NULL,
  `genre` varchar(255) DEFAULT NULL,
  `sub_genre` varchar(255) DEFAULT NULL,
  `duration_min` int DEFAULT NULL,
  `description` text,
  `director` varchar(255) DEFAULT NULL,
  `actors` text,
  `country` varchar(255) DEFAULT NULL,
  `language` varchar(255) DEFAULT NULL,
  `age_limit` int DEFAULT '0',
  `trailer_url` varchar(255) DEFAULT NULL,
  `poster_url` varchar(255) DEFAULT NULL,
  `banner_url` varchar(255) DEFAULT NULL,
  `imdb_rating` decimal(3,1) DEFAULT '0.0',
  `avg_rating` decimal(3,2) DEFAULT '0.00',
  `review_count` int DEFAULT '0',
  `status` enum('now_showing','coming_soon','stopped') NOT NULL DEFAULT 'coming_soon',
  `release_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `movies_status` (`status`),
  KEY `movies_slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `notifications` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `type` enum('booking_confirmed','booking_cancelled','booking_expiring','payment_success','payment_failed','refund_approved','refund_rejected','promotion_new','system') NOT NULL,
  `title` varchar(200) NOT NULL,
  `body` text NOT NULL,
  `data` json DEFAULT NULL COMMENT 'Dữ liệu thêm: { booking_code, movie_title, ... }',
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `notifications_user_id_is_read` (`user_id`,`is_read`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `otp_tokens` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `identifier` varchar(255) NOT NULL COMMENT 'Email hoặc số điện thoại nhận OTP',
  `token` varchar(10) NOT NULL COMMENT 'Mã OTP 6 chữ số',
  `purpose` enum('register','forgot_password','verify_email','verify_phone','login') NOT NULL,
  `channel` enum('email','sms') NOT NULL,
  `attempts` int DEFAULT '0' COMMENT 'Số lần nhập sai, max 5 lần',
  `is_used` tinyint(1) DEFAULT '0',
  `expires_at` datetime NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `otp_tokens_identifier_purpose` (`identifier`,`purpose`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `payments` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `booking_id` int unsigned NOT NULL,
  `gateway` enum('vnpay','momo','zalopay','cash','bank_transfer') NOT NULL,
  `transaction_id` varchar(100) DEFAULT NULL COMMENT 'ID giao dịch nội bộ',
  `gateway_order_id` varchar(100) DEFAULT NULL COMMENT 'Order ID phía cổng thanh toán gửi về',
  `amount` decimal(15,0) NOT NULL,
  `currency` char(3) DEFAULT 'VND',
  `status` enum('pending','success','failed','refunded') DEFAULT 'pending',
  `gateway_status` varchar(50) DEFAULT NULL COMMENT 'Status code từ cổng TT: VD: 00, 07, PAID',
  `payload_request` json DEFAULT NULL COMMENT 'Dữ liệu gửi sang cổng TT (để debug)',
  `payload_response` json DEFAULT NULL COMMENT 'Dữ liệu nhận về từ cổng TT (để debug)',
  `paid_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_id` (`booking_id`),
  UNIQUE KEY `transaction_id` (`transaction_id`),
  KEY `payments_booking_id` (`booking_id`),
  KEY `payments_gateway_order_id` (`gateway_order_id`),
  KEY `payments_status` (`status`),
  CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `point_transactions` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `booking_id` int unsigned DEFAULT NULL,
  `points_delta` int NOT NULL COMMENT 'Dương = cộng điểm, âm = trừ điểm',
  `balance_after` int NOT NULL COMMENT 'Số điểm còn lại sau giao dịch',
  `reason` enum('booking_reward','promo_redeem','tier_bonus','admin_adjust','expired') NOT NULL,
  `note` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `booking_id` (`booking_id`),
  KEY `point_transactions_user_id` (`user_id`),
  CONSTRAINT `point_transactions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `point_transactions_ibfk_2` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `promotion_cinemas` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `promotion_id` int unsigned NOT NULL,
  `cinema_id` int unsigned NOT NULL,
  `created_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_promotion_cinema` (`promotion_id`,`cinema_id`),
  KEY `cinema_id` (`cinema_id`),
  CONSTRAINT `promotion_cinemas_ibfk_1` FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `promotion_cinemas_ibfk_2` FOREIGN KEY (`cinema_id`) REFERENCES `cinemas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `promotion_usages` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `promotion_id` int unsigned NOT NULL,
  `user_id` int unsigned NOT NULL,
  `booking_id` int unsigned NOT NULL,
  `used_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `booking_id` (`booking_id`),
  KEY `promotion_usages_promotion_id_user_id` (`promotion_id`,`user_id`),
  CONSTRAINT `promotion_usages_ibfk_1` FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`),
  CONSTRAINT `promotion_usages_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `promotion_usages_ibfk_3` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `promotions` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(50) NOT NULL COMMENT 'Mã KM dạng: SUMMER2024, CGVVIP',
  `name` varchar(200) NOT NULL,
  `description` text,
  `type` enum('percent','fixed','free_fnb','buy_x_get_y') NOT NULL COMMENT 'percent=%, fixed=số tiền cố định',
  `value` decimal(10,2) NOT NULL COMMENT 'Nếu type=percent: giá trị % (VD: 20 = giảm 20%). Nếu fixed: số tiền VNĐ',
  `min_seats` int DEFAULT '1' COMMENT 'Áp dụng khi mua ít nhất X ghế',
  `min_booking_amount` decimal(15,0) DEFAULT '0' COMMENT 'Áp dụng khi tổng đơn >= X VNĐ',
  `applicable_weekday` tinyint DEFAULT NULL COMMENT 'Null=mọi ngày, 0=CN, 1=T2...6=T7',
  `applicable_movie_id` int unsigned DEFAULT NULL COMMENT 'Null = áp dụng cho tất cả phim',
  `max_discount` decimal(15,0) DEFAULT NULL COMMENT 'Giảm tối đa X VNĐ (cho loại percent)',
  `max_uses` int DEFAULT NULL COMMENT 'Null = không giới hạn',
  `max_uses_per_user` int DEFAULT '1',
  `used_count` int DEFAULT '0',
  `is_member_only` tinyint(1) DEFAULT '0' COMMENT 'Chỉ thành viên mới dùng được',
  `is_active` tinyint(1) DEFAULT '1',
  `valid_from` datetime NOT NULL,
  `valid_to` datetime NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `cluster_id` int unsigned DEFAULT NULL,
  `is_public` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `applicable_movie_id` (`applicable_movie_id`),
  KEY `promotions_code` (`code`),
  KEY `promotions_is_active_valid_from_valid_to` (`is_active`,`valid_from`,`valid_to`),
  KEY `promotions_cluster_id_foreign_idx` (`cluster_id`),
  CONSTRAINT `promotions_cluster_id_foreign_idx` FOREIGN KEY (`cluster_id`) REFERENCES `cinema_clusters` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `promotions_ibfk_1` FOREIGN KEY (`applicable_movie_id`) REFERENCES `movies` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `refresh_tokens` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `token_hash` varchar(255) NOT NULL COMMENT 'SHA256 hash của refresh token thực',
  `device_info` varchar(255) DEFAULT NULL COMMENT 'User-Agent của thiết bị',
  `ip_address` varchar(45) DEFAULT NULL,
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL COMMENT 'NULL = còn hiệu lực, có giá trị = đã bị thu hồi',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `refresh_tokens_user_id` (`user_id`),
  KEY `refresh_tokens_token_hash` (`token_hash`),
  CONSTRAINT `refresh_tokens_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=250 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `refunds` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `booking_id` int unsigned NOT NULL,
  `payment_id` int unsigned NOT NULL,
  `amount` decimal(15,0) NOT NULL,
  `reason` varchar(500) DEFAULT NULL,
  `status` enum('pending','approved','rejected','processed') DEFAULT 'pending',
  `gateway_refund_id` varchar(100) DEFAULT NULL COMMENT 'ID hoàn tiền từ cổng thanh toán',
  `processed_by` int unsigned DEFAULT NULL COMMENT 'Admin duyệt hoàn tiền',
  `requested_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `processed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `payment_id` (`payment_id`),
  KEY `processed_by` (`processed_by`),
  KEY `refunds_booking_id` (`booking_id`),
  KEY `refunds_status` (`status`),
  CONSTRAINT `refunds_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`),
  CONSTRAINT `refunds_ibfk_2` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`),
  CONSTRAINT `refunds_ibfk_3` FOREIGN KEY (`processed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `revenue_daily_snapshots` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `snapshot_date` date NOT NULL,
  `cluster_id` int unsigned NOT NULL,
  `cinema_id` int unsigned DEFAULT NULL,
  `movie_id` int unsigned NOT NULL,
  `total_bookings` int DEFAULT '0',
  `total_tickets` int DEFAULT '0',
  `ticket_revenue` decimal(15,0) DEFAULT '0',
  `fnb_revenue` decimal(15,0) DEFAULT '0',
  `discount_total` decimal(15,0) DEFAULT '0',
  `net_revenue` decimal(15,0) DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_daily_snapshot` (`snapshot_date`,`cluster_id`,`movie_id`,`cinema_id`),
  KEY `cluster_id` (`cluster_id`),
  KEY `movie_id` (`movie_id`),
  KEY `revenue_daily_snapshots_snapshot_date_cluster_id` (`snapshot_date`,`cluster_id`),
  CONSTRAINT `revenue_daily_snapshots_ibfk_1` FOREIGN KEY (`cluster_id`) REFERENCES `cinema_clusters` (`id`),
  CONSTRAINT `revenue_daily_snapshots_ibfk_2` FOREIGN KEY (`movie_id`) REFERENCES `movies` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=419 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `reviews` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `movie_id` int unsigned NOT NULL,
  `booking_id` int unsigned DEFAULT NULL,
  `rating` tinyint unsigned NOT NULL,
  `comment` text,
  `is_spoiler` tinyint(1) DEFAULT '0',
  `is_approved` tinyint(1) DEFAULT '0',
  `helpful_count` int DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `movie_id` (`movie_id`),
  CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`movie_id`) REFERENCES `movies` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `rooms` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `cinema_id` int unsigned DEFAULT NULL,
  `name` varchar(50) NOT NULL COMMENT 'VD: Phòng 1, Hall A, IMAX Screen',
  `type` enum('2D','3D','IMAX','4DX','SCREENX') NOT NULL DEFAULT '2D',
  `total_rows` int NOT NULL COMMENT 'Số hàng ghế (A, B, C...)',
  `total_cols` int NOT NULL COMMENT 'Số cột ghế (1, 2, 3...)',
  `description` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`id`),
  KEY `cinema_id` (`cinema_id`),
  CONSTRAINT `rooms_cinema_id_foreign_idx` FOREIGN KEY (`cinema_id`) REFERENCES `cinemas` (`id`),
  CONSTRAINT `rooms_ibfk_2` FOREIGN KEY (`cinema_id`) REFERENCES `cinemas` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `screening_seat_prices` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `screening_id` int unsigned NOT NULL,
  `seat_type` enum('standard','vip','couple','disabled') NOT NULL,
  `price` decimal(12,0) NOT NULL COMMENT 'Giá override cho loại ghế này trong suất chiếu này',
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_screening_seat_type` (`screening_id`,`seat_type`),
  CONSTRAINT `screening_seat_prices_ibfk_1` FOREIGN KEY (`screening_id`) REFERENCES `screenings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `screenings` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `movie_id` int unsigned NOT NULL,
  `room_id` int unsigned NOT NULL,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `base_price` decimal(12,0) NOT NULL COMMENT 'Giá gốc cho ghế standard (VNĐ)',
  `is_last_minute_deal` tinyint(1) DEFAULT '0' COMMENT 'Bật chế độ giá rẻ phút cuối',
  `deal_price` decimal(12,0) DEFAULT NULL COMMENT 'Giá deal phút cuối',
  `deal_threshold_pct` int DEFAULT NULL COMMENT 'Kích hoạt deal khi còn X% ghế trống. VD: 30 = còn 30% ghế',
  `deal_window_min` int DEFAULT NULL COMMENT 'Kích hoạt deal khi còn X phút trước giờ chiếu. VD: 60',
  `status` enum('scheduled','ongoing','finished','cancelled') DEFAULT 'scheduled',
  `cancelled_reason` varchar(255) DEFAULT NULL,
  `created_by` int unsigned DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_hidden` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_room_time` (`room_id`,`start_time`),
  KEY `screenings_movie_id_start_time` (`movie_id`,`start_time`),
  KEY `screenings_room_id_start_time` (`room_id`,`start_time`),
  KEY `screenings_status` (`status`),
  CONSTRAINT `screenings_ibfk_1` FOREIGN KEY (`movie_id`) REFERENCES `movies` (`id`),
  CONSTRAINT `screenings_ibfk_2` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=78 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `seats` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `room_id` int unsigned NOT NULL,
  `row_label` char(2) NOT NULL COMMENT 'Ký tự hàng ghế: A, B, C... hoặc AA, AB cho phòng lớn',
  `col_number` int NOT NULL COMMENT 'Số cột: 1, 2, 3...',
  `seat_type` enum('standard','vip','couple','disabled') NOT NULL DEFAULT 'standard',
  `price_modifier` decimal(4,2) DEFAULT '1.00' COMMENT 'Hệ số giá: 1.0=standard, 1.5=vip, 2.0=couple',
  `is_active` tinyint(1) DEFAULT '1' COMMENT 'false = ghế bị hỏng/tạm ngưng',
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_seat_per_room` (`room_id`,`row_label`,`col_number`),
  KEY `seats_room_id` (`room_id`),
  KEY `seats_seat_type` (`seat_type`),
  CONSTRAINT `seats_ibfk_1` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1596 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `sequelizemeta` (
  `name` varchar(255) COLLATE utf8mb3_unicode_ci NOT NULL,
  PRIMARY KEY (`name`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_unicode_ci;

CREATE TABLE `staff_assignments` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `cinema_id` int unsigned DEFAULT NULL,
  `assigned_by` int unsigned DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `assigned_by` (`assigned_by`),
  KEY `staff_assignments_user_id_cluster_id_is_active` (`user_id`,`is_active`),
  CONSTRAINT `staff_assignments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `staff_assignments_ibfk_3` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `tickets` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `booking_id` int unsigned NOT NULL,
  `seat_id` int unsigned NOT NULL,
  `seat_label` varchar(10) NOT NULL COMMENT 'VD: G7, H12 (lưu snapshot tại thời điểm đặt)',
  `seat_type` enum('standard','vip','couple','disabled') NOT NULL,
  `price` decimal(12,0) NOT NULL COMMENT 'Giá vé tại thời điểm đặt (snapshot)',
  `qr_code` text COMMENT 'Nội dung QR code dạng JSON mã hóa',
  `qr_image_url` varchar(500) DEFAULT NULL COMMENT 'URL ảnh QR đã tạo sẵn',
  `share_token` varchar(100) DEFAULT NULL COMMENT 'Token để chia sẻ vé cho người khác (Smart Ticket Split)',
  `status` enum('active','used','cancelled','transferred') DEFAULT 'active',
  `is_checked_in` tinyint(1) DEFAULT '0',
  `checked_in_by` int unsigned DEFAULT NULL COMMENT 'Staff thực hiện check-in',
  `checked_in_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_booking_seat` (`booking_id`,`seat_id`),
  UNIQUE KEY `share_token` (`share_token`),
  KEY `seat_id` (`seat_id`),
  KEY `checked_in_by` (`checked_in_by`),
  KEY `tickets_booking_id` (`booking_id`),
  KEY `tickets_share_token` (`share_token`),
  KEY `tickets_is_checked_in` (`is_checked_in`),
  CONSTRAINT `tickets_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `tickets_ibfk_2` FOREIGN KEY (`seat_id`) REFERENCES `seats` (`id`),
  CONSTRAINT `tickets_ibfk_3` FOREIGN KEY (`checked_in_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=76 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `user_favorites` (
  `user_id` int unsigned NOT NULL,
  `movie_id` int unsigned NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`,`movie_id`),
  KEY `movie_id` (`movie_id`),
  CONSTRAINT `user_favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `user_favorites_ibfk_2` FOREIGN KEY (`movie_id`) REFERENCES `movies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `users` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `full_name` varchar(100) NOT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `role` enum('dev','investor','cluster_manager','cinema_manager','cinema_staff','customer') NOT NULL DEFAULT 'customer',
  `oauth_provider` enum('local','google','facebook') NOT NULL DEFAULT 'local',
  `oauth_id` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `is_verified` tinyint(1) DEFAULT '0',
  `avatar_url` varchar(500) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `gender` enum('male','female','other') DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `phone` (`phone`),
  KEY `users_email` (`email`),
  KEY `users_phone` (`phone`),
  KEY `users_role` (`role`)
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

