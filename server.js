require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const { connectDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(__dirname));

async function safeDbHandler(res, callback) {
  let db;
  try {
    db = await connectDb();
    const result = await callback(db);
    return result;
  } catch (err) {
    console.error('DB error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Lỗi kết nối cơ sở dữ liệu', detail: err.message });
    }
    return null;
  } finally {
    if (db) {
      try { await db.end(); } catch (err) { console.error('DB close error:', err.message); }
    }
  }
}

app.get('/api/menu', async (req, res) => {
  const result = await safeDbHandler(res, async db => {
    const [rows] = await db.execute('SELECT ma_mon AS id, ten_mon AS name, gia AS price, danh_muc AS category, emoji, trang_thai AS available_flag FROM mon_an ORDER BY ma_mon');
    return rows.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      cat: item.category,
      emoji: item.emoji || '🍽️',
      available: item.available_flag !== 'het',
      desc: ''
    }));
  });
  if (result) res.json(result);
});

app.get('/api/orders', async (req, res) => {
  const result = await safeDbHandler(res, async db => {
    const [rows] = await db.execute('SELECT * FROM orders ORDER BY created_at DESC');
    return rows;
  });
  if (result) res.json(result);
});

app.post('/api/orders', async (req, res) => {
  const { table, items, status } = req.body;
  if (!table || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'Dữ liệu đơn hàng không hợp lệ' });
  }

  const result = await safeDbHandler(res, async db => {
    const [orderResult] = await db.execute(
      'INSERT INTO orders (ma_ban, trang_thai) VALUES (?, ?)',
      [table, status || 'wait']
    );
    const orderId = orderResult.insertId;
    for (const item of items) {
      await db.execute(
        'INSERT INTO order_details (order_id, ma_mon, so_luong, gia_tai_thoi_diem, trang_thai_mon) VALUES (?, ?, ?, ?, ?)',
        [orderId, item.menu_id, item.qty, item.price, item.status || 'wait']
      );
    }
    return { success: true, orderId };
  });
  if (result) res.status(201).json(result);
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

// Error handling for unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});
