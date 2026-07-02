-- MySQL setup for Self Restaurant
-- Run this in your MySQL client or phpMyAdmin

CREATE DATABASE IF NOT EXISTS self_restaurant
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE self_restaurant;

CREATE TABLE IF NOT EXISTS mon_an (
  ma_mon VARCHAR(10) PRIMARY KEY,
  ten_mon VARCHAR(255) NOT NULL,
  gia INT NOT NULL,
  danh_muc VARCHAR(50) NOT NULL,
  emoji VARCHAR(10),
  trang_thai VARCHAR(20) NOT NULL DEFAULT 'co',
  mo_ta TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ma_ban VARCHAR(10) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tong_tien INT NOT NULL DEFAULT 0,
  ghi_chu TEXT,
  trang_thai ENUM('wait','cooking','done','cancelled') NOT NULL DEFAULT 'wait',
  da_thanh_toan TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(20) NOT NULL,
    maMon VARCHAR(10) NOT NULL,
    tenMon VARCHAR(100) NOT NULL,
    emoji VARCHAR(10) DEFAULT NULL,
    soLuong INT NOT NULL,
    giaTaiThoiDiem DECIMAL(10,2) NOT NULL,
    trangThaiMon ENUM('wait','cooking','done','cancelled') NOT NULL DEFAULT 'wait',
    lyDoHuy VARCHAR(255) DEFAULT NULL,

    CONSTRAINT fk_order_details_orders
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_order_details_mon_an
        FOREIGN KEY (maMon)
        REFERENCES mon_an(ma_mon)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(20) PRIMARY KEY,
  order_id VARCHAR(20) NOT NULL,
  ma_ban VARCHAR(10) NOT NULL,
  thanh_toan_luc DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  so_tien INT NOT NULL,
  phuong_thuc VARCHAR(50) NOT NULL,
  trang_thai VARCHAR(50) NOT NULL DEFAULT 'done',
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
