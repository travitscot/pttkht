# Self Restaurant

## MySQL Setup

1. Tạo database và bảng:
   - Mở MySQL client hoặc phpMyAdmin.
   - Chạy nội dung file `mysql_setup.sql`.

2. Cài thư viện Node.js nếu bạn dùng Node backend:
   ```bash
   npm init -y
   npm install mysql2 express body-parser
   ```

## Khởi động server

   ```bash
   node server.js
   ```

## Kết nối đến MySQL trong code

Sử dụng `db.js`:

```js
const { connectDb } = require('./db');

async function loadMenu() {
  const db = await connectDb();
  const [rows] = await db.execute('SELECT * FROM menu');
  await db.end();
  return rows;
}
```

## Biến môi trường

- `DB_HOST` - mặc định `localhost`
- `DB_PORT` - mặc định `3306`
- `DB_USER` - mặc định `root`
- `DB_PASSWORD` - mặc định `''`
- `DB_NAME` - mặc định `self_restaurant`
