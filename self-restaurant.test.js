/**
 * Unit Tests — Self Restaurant
 * Framework: Jest
 * Phạm vi: Toàn bộ các hàm JS nghiệp vụ
 *
 * Cách chạy:
 *   npm install --save-dev jest
 *   npx jest self-restaurant.test.js
 */

// ─────────────────────────────────────────────────────────────
// MOCK DOM (minimal jsdom-like stubs)
// ─────────────────────────────────────────────────────────────
const elements = {};
global.document = {
  getElementById: (id) => {
    if (!elements[id]) {
      elements[id] = {
        id,
        textContent: '',
        innerHTML: '',
        value: '',
        style: { display: '' },
        className: '',
        checked: false,
        classList: {
          _classes: new Set(),
          add(c) { this._classes.add(c); },
          remove(c) { this._classes.delete(c); },
          contains(c) { return this._classes.has(c); },
        },
      };
    }
    return elements[id];
  },
  createElement: () => ({
    className: '',
    textContent: '',
    style: {},
    appendChild: jest.fn(),
  }),
  querySelectorAll: () => [],
  querySelector: () => null,
};
global.event = { currentTarget: { classList: { add: jest.fn() } } };

// ─────────────────────────────────────────────────────────────
// INLINE BUSINESS LOGIC (trích từ HTML, không phụ thuộc DOM)
// ─────────────────────────────────────────────────────────────

/* ── DATA ── */
const menuData = [
  { id: 'M01', name: 'Cơm gà xối mỡ',   price: 65000, cat: 'com',         emoji: '🍗', available: true,  desc: 'Cơm trắng gà chiên giòn' },
  { id: 'M02', name: 'Cơm sườn nướng',  price: 70000, cat: 'com',         emoji: '🥩', available: true,  desc: 'Sườn heo nướng than' },
  { id: 'M03', name: 'Cơm bò lúc lắc',  price: 85000, cat: 'com',         emoji: '🥗', available: true,  desc: 'Thăn bò xào tỏi tiêu' },
  { id: 'M04', name: 'Cơm cá kho tộ',   price: 60000, cat: 'com',         emoji: '🐟', available: false, desc: 'Cá thu kho tiêu đậm đà' },
  { id: 'M05', name: 'Phở bò tái chín', price: 55000, cat: 'pho',         emoji: '🍜', available: true,  desc: 'Phở Nam Định truyền thống' },
  { id: 'M06', name: 'Bún bò Huế',      price: 55000, cat: 'pho',         emoji: '🍲', available: true,  desc: 'Sả ớt đặc trưng xứ Huế' },
  { id: 'M07', name: 'Bún riêu cua',    price: 50000, cat: 'pho',         emoji: '🦀', available: true,  desc: 'Cua đồng tươi thơm ngon' },
  { id: 'M08', name: 'Phở gà',          price: 50000, cat: 'pho',         emoji: '🐔', available: false, desc: 'Gà ta nước dùng trong' },
  { id: 'M09', name: 'Nước dừa tươi',   price: 20000, cat: 'nuoc',        emoji: '🥥', available: true,  desc: 'Dừa Bến Tre mát lạnh' },
  { id: 'M10', name: 'Cà phê đen đá',   price: 18000, cat: 'nuoc',        emoji: '☕', available: true,  desc: 'Arabica rang mộc' },
  { id: 'M11', name: 'Sinh tố xoài',    price: 35000, cat: 'nuoc',        emoji: '🥭', available: true,  desc: 'Xoài Cát Chu nguyên chất' },
  { id: 'M12', name: 'Trà đào cam sả',  price: 30000, cat: 'nuoc',        emoji: '🍑', available: true,  desc: 'Đào tươi thơm mát' },
  { id: 'M13', name: 'Chè thập cẩm',    price: 25000, cat: 'trang-mieng', emoji: '🍮', available: true,  desc: '8 loại topping phong phú' },
  { id: 'M14', name: 'Kem dừa nướng',   price: 30000, cat: 'trang-mieng', emoji: '🍦', available: true,  desc: 'Kem vanilla dừa nướng' },
  { id: 'M15', name: 'Bánh flan caramel',price: 25000, cat: 'trang-mieng', emoji: '🍯', available: true,  desc: 'Flan trứng thơm béo' },
];

/* ── UTILS ── */
function fmt(n) { return n.toLocaleString('vi-VN') + 'đ'; }

/* ── CART / ORDER CALCULATION ── */
function calcCartTotal(cart) {
  return Object.keys(cart).reduce((sum, id) => {
    const item = menuData.find(m => m.id === id);
    return sum + (item ? item.price * cart[id] : 0);
  }, 0);
}

function calcCartCount(cart) {
  return Object.values(cart).reduce((s, q) => s + q, 0);
}

function updateCart(cart, id, delta, currentTable) {
  if (!currentTable) return { error: 'no_table', cart };
  const item = menuData.find(m => m.id === id);
  if (!item) return { error: 'not_found', cart };
  const updated = { ...cart };
  updated[id] = (updated[id] || 0) + delta;
  if (updated[id] <= 0) delete updated[id];
  return { cart: updated };
}

function removeFromCart(cart, id) {
  const updated = { ...cart };
  delete updated[id];
  return updated;
}

/* ── ORDER ── */
let _orderCounter = 1000;
function buildOrder(cart, currentTable, note = '') {
  const items = Object.keys(cart).map(id => {
    const m = menuData.find(x => x.id === id);
    return { id, name: m.name, emoji: m.emoji, qty: cart[id], price: m.price, status: 'wait' };
  });
  const total = items.reduce((s, it) => s + it.price * it.qty, 0);
  return {
    id: 'ORD' + (++_orderCounter),
    table: currentTable,
    items,
    total,
    note,
    status: 'wait',
    paid: false,
  };
}

/* ── CANCEL ITEM ── */
function cancelItem(orders, orderId, itemId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return { error: 'order_not_found', orders };
  const item = order.items.find(it => it.id === itemId);
  if (!item || item.status !== 'wait') return { error: 'cannot_cancel', orders };

  const newItems = order.items.filter(it => it.id !== itemId);
  const newTotal = newItems.reduce((s, it) => s + it.price * it.qty, 0);
  const newOrders = orders
    .map(o => o.id === orderId ? { ...o, items: newItems, total: newTotal } : o)
    .filter(o => o.items.length > 0);
  return { orders: newOrders };
}

/* ── KITCHEN STATUS ── */
function setOrderStatus(orders, orderId, status) {
  return orders.map(o => {
    if (o.id !== orderId) return o;
    const items = o.items.map(it => {
      if (status === 'cooking' && it.status === 'wait') return { ...it, status: 'cooking' };
      if (status === 'done') return { ...it, status: 'done' };
      return it;
    });
    return { ...o, status, items };
  });
}

function cycleItemStatus(orders, orderId, itemId) {
  const cycle = { wait: 'cooking', cooking: 'done', done: 'wait' };
  return orders.map(o => {
    if (o.id !== orderId) return o;
    return {
      ...o,
      items: o.items.map(it =>
        it.id === itemId ? { ...it, status: cycle[it.status] } : it
      ),
    };
  });
}

/* ── KITCHEN CANCEL ── */
function cancelKitchenItem(orders, cancelLog, orderId, itemId, reason) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return { orders, cancelLog, error: 'order_not_found' };
  const it = order.items.find(i => i.id === itemId);
  if (!it) return { orders, cancelLog, error: 'item_not_found' };

  const newLog = [
    ...cancelLog,
    { orderId, table: order.table, itemName: it.name, qty: it.qty, reason },
  ];
  const newOrders = orders.map(o => {
    if (o.id !== orderId) return o;
    const newItems = o.items.map(i =>
      i.id === itemId ? { ...i, status: 'cancelled', cancelReason: reason } : i
    );
    const newTotal = newItems
      .filter(i => i.status !== 'cancelled')
      .reduce((s, i) => s + i.price * i.qty, 0);
    return { ...o, items: newItems, total: newTotal };
  });
  return { orders: newOrders, cancelLog: newLog };
}

function cancelWholeOrder(orders, cancelLog, orderId, reason) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return { orders, cancelLog, error: 'order_not_found' };

  const activeItems = order.items.filter(it => it.status !== 'cancelled');
  const newLog = [
    ...cancelLog,
    ...activeItems.map(it => ({
      orderId, table: order.table, itemName: it.name, qty: it.qty, reason,
    })),
  ];
  const newOrders = orders.map(o => {
    if (o.id !== orderId) return o;
    return {
      ...o,
      total: 0,
      items: o.items.map(it =>
        it.status !== 'cancelled' ? { ...it, status: 'cancelled', cancelReason: reason } : it
      ),
    };
  });
  return { orders: newOrders, cancelLog: newLog };
}

/* ── CASHIER / PAYMENT ── */
function getTableStatus(orders, table) {
  const tableOrders = orders.filter(o => o.table === table && !o.paid);
  if (tableOrders.length === 0) return 'free';
  if (tableOrders.some(o => o.status !== 'done')) return 'occupied';
  return 'serving';
}

function getTableTotal(orders, table) {
  return orders
    .filter(o => o.table === table && !o.paid)
    .reduce((s, o) =>
      s + o.items.filter(it => it.status !== 'cancelled').reduce((a, it) => a + it.price * it.qty, 0), 0);
}

function processPayment(orders, payments, table, method) {
  const tableOrders = orders.filter(o => o.table === table && !o.paid);
  if (!tableOrders.length) return { error: 'no_orders', orders, payments };
  const total = tableOrders.reduce((s, o) => s + o.total, 0);
  const methodLabel = { cash: 'Tiền mặt', card: 'Thẻ', qr: 'QR Code' }[method] || method;
  const newOrders = orders.map(o =>
    o.table === table && !o.paid ? { ...o, paid: true } : o
  );
  const newPayments = [
    ...payments,
    { id: 'HD' + (payments.length + 1001), table, total, method: methodLabel, status: 'done' },
  ];
  return { orders: newOrders, payments: newPayments };
}

function calcChange(total, given) {
  return given - total;
}

/* ── MENU FILTER ── */
function getMenuItems(cat, searchQ) {
  return menuData.filter(m => {
    const inCat = cat === 'all' || m.cat === cat;
    const inSearch = !searchQ || m.name.toLowerCase().includes(searchQ.toLowerCase());
    return inCat && inSearch;
  });
}

/* ── KITCHEN BADGE ── */
function countWaitingOrders(orders) {
  return orders.filter(o => o.status === 'wait').length;
}


// ═════════════════════════════════════════════════════════════
//  TEST SUITES
// ═════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────
// 1. UTILS
// ─────────────────────────────────────────────────────────────
describe('Utils — fmt()', () => {
  test('định dạng số nguyên thành chuỗi VND', () => {
    expect(fmt(65000)).toBe('65.000đ');
  });

  test('định dạng số 0', () => {
    expect(fmt(0)).toBe('0đ');
  });

  test('định dạng số lớn', () => {
    expect(fmt(1000000)).toBe('1.000.000đ');
  });

  test('định dạng số lẻ', () => {
    expect(fmt(18000)).toBe('18.000đ');
  });
});

// ─────────────────────────────────────────────────────────────
// 2. MENU DATA
// ─────────────────────────────────────────────────────────────
describe('Menu Data — cấu trúc dữ liệu', () => {
  test('menuData có đúng 15 món', () => {
    expect(menuData).toHaveLength(15);
  });

  test('mỗi món có đủ các trường bắt buộc', () => {
    menuData.forEach(m => {
      expect(m).toHaveProperty('id');
      expect(m).toHaveProperty('name');
      expect(m).toHaveProperty('price');
      expect(m).toHaveProperty('cat');
      expect(m).toHaveProperty('emoji');
      expect(m).toHaveProperty('available');
    });
  });

  test('ID món không trùng nhau', () => {
    const ids = menuData.map(m => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('giá món phải lớn hơn 0', () => {
    menuData.forEach(m => expect(m.price).toBeGreaterThan(0));
  });

  test('có đúng 2 món hết hàng (M04, M08)', () => {
    const outOfStock = menuData.filter(m => !m.available);
    expect(outOfStock).toHaveLength(2);
    expect(outOfStock.map(m => m.id)).toEqual(expect.arrayContaining(['M04', 'M08']));
  });

  test('có 4 danh mục hợp lệ', () => {
    const cats = [...new Set(menuData.map(m => m.cat))];
    expect(cats.sort()).toEqual(['com', 'nuoc', 'pho', 'trang-mieng'].sort());
  });
});

// ─────────────────────────────────────────────────────────────
// 3. MENU FILTER
// ─────────────────────────────────────────────────────────────
describe('getMenuItems() — lọc menu', () => {
  test('lọc all trả về toàn bộ 15 món', () => {
    expect(getMenuItems('all', '')).toHaveLength(15);
  });

  test('lọc theo danh mục com', () => {
    const items = getMenuItems('com', '');
    expect(items.every(m => m.cat === 'com')).toBe(true);
    expect(items).toHaveLength(4);
  });

  test('lọc theo danh mục pho', () => {
    const items = getMenuItems('pho', '');
    expect(items).toHaveLength(4);
  });

  test('lọc theo danh mục nuoc', () => {
    const items = getMenuItems('nuoc', '');
    expect(items).toHaveLength(4);
  });

  test('lọc theo danh mục trang-mieng', () => {
    const items = getMenuItems('trang-mieng', '');
    expect(items).toHaveLength(3);
  });

  test('tìm kiếm theo tên — không phân biệt hoa thường', () => {
    const items = getMenuItems('all', 'cơm');
    expect(items.length).toBeGreaterThan(0);
    items.forEach(m => expect(m.name.toLowerCase()).toContain('cơm'));
  });

  test('tìm kiếm không có kết quả trả về mảng rỗng', () => {
    expect(getMenuItems('all', 'xyzabc123')).toHaveLength(0);
  });

  test('kết hợp danh mục + từ khóa', () => {
    const items = getMenuItems('nuoc', 'cà phê');
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('M10');
  });

  test('tìm kiếm partial match — "bò"', () => {
    const items = getMenuItems('all', 'bò');
    expect(items.length).toBeGreaterThanOrEqual(2);
  });
});

// ─────────────────────────────────────────────────────────────
// 4. CART — THÊM / XÓA / SỐ LƯỢNG
// ─────────────────────────────────────────────────────────────
describe('updateCart() — quản lý giỏ hàng', () => {
  test('không thể thêm món khi chưa chọn bàn', () => {
    const result = updateCart({}, 'M01', 1, '');
    expect(result.error).toBe('no_table');
  });

  test('thêm 1 món vào giỏ trống', () => {
    const { cart } = updateCart({}, 'M01', 1, 'B01');
    expect(cart['M01']).toBe(1);
  });

  test('thêm 2 lần cùng 1 món cộng dồn số lượng', () => {
    let { cart } = updateCart({}, 'M01', 1, 'B01');
    ({ cart } = updateCart(cart, 'M01', 1, 'B01'));
    expect(cart['M01']).toBe(2);
  });

  test('giảm số lượng về 0 → xóa khỏi giỏ', () => {
    let { cart } = updateCart({}, 'M01', 1, 'B01');
    ({ cart } = updateCart(cart, 'M01', -1, 'B01'));
    expect(cart['M01']).toBeUndefined();
  });

  test('giảm khi giỏ trống không tạo số âm', () => {
    const { cart } = updateCart({}, 'M01', -1, 'B01');
    expect(cart['M01']).toBeUndefined();
  });

  test('ID món không tồn tại trả về error', () => {
    const result = updateCart({}, 'M99', 1, 'B01');
    expect(result.error).toBe('not_found');
  });

  test('thêm nhiều món khác nhau', () => {
    let cart = {};
    ({ cart } = updateCart(cart, 'M01', 1, 'B01'));
    ({ cart } = updateCart(cart, 'M05', 2, 'B01'));
    ({ cart } = updateCart(cart, 'M09', 1, 'B01'));
    expect(Object.keys(cart)).toHaveLength(3);
    expect(cart['M05']).toBe(2);
  });
});

describe('removeFromCart() — xóa món khỏi giỏ', () => {
  test('xóa món đang có trong giỏ', () => {
    const cart = { M01: 2, M05: 1 };
    const result = removeFromCart(cart, 'M01');
    expect(result['M01']).toBeUndefined();
    expect(result['M05']).toBe(1);
  });

  test('xóa món không có trong giỏ không lỗi', () => {
    const cart = { M01: 1 };
    const result = removeFromCart(cart, 'M99');
    expect(result).toEqual({ M01: 1 });
  });

  test('xóa hết giỏ thành rỗng', () => {
    const cart = { M01: 1 };
    const result = removeFromCart(cart, 'M01');
    expect(Object.keys(result)).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────
// 5. CART — TÍNH TỔNG
// ─────────────────────────────────────────────────────────────
describe('calcCartTotal() — tính tổng giỏ hàng', () => {
  test('giỏ rỗng tổng = 0', () => {
    expect(calcCartTotal({})).toBe(0);
  });

  test('1 món × 1 qty', () => {
    expect(calcCartTotal({ M01: 1 })).toBe(65000);
  });

  test('1 món × 3 qty', () => {
    expect(calcCartTotal({ M01: 3 })).toBe(195000);
  });

  test('nhiều món khác nhau cộng đúng', () => {
    // M01=65000, M05=55000, M09=20000
    expect(calcCartTotal({ M01: 1, M05: 1, M09: 1 })).toBe(140000);
  });

  test('nhiều món với qty > 1', () => {
    // M02=70000×2 + M10=18000×3 = 140000+54000 = 194000
    expect(calcCartTotal({ M02: 2, M10: 3 })).toBe(194000);
  });

  test('ID không tồn tại không tính vào tổng', () => {
    expect(calcCartTotal({ M99: 5, M01: 1 })).toBe(65000);
  });
});

describe('calcCartCount() — đếm tổng số lượng', () => {
  test('giỏ rỗng = 0', () => {
    expect(calcCartCount({})).toBe(0);
  });

  test('1 loại món, qty=3', () => {
    expect(calcCartCount({ M01: 3 })).toBe(3);
  });

  test('nhiều loại món cộng đúng', () => {
    expect(calcCartCount({ M01: 2, M05: 1, M09: 3 })).toBe(6);
  });
});

// ─────────────────────────────────────────────────────────────
// 6. ĐẶT ĐƠN HÀNG
// ─────────────────────────────────────────────────────────────
describe('buildOrder() — tạo đơn hàng', () => {
  beforeEach(() => { _orderCounter = 1000; });

  test('tạo đơn hàng có ID dạng ORDxxxx', () => {
    const order = buildOrder({ M01: 1 }, 'B01');
    expect(order.id).toMatch(/^ORD\d+/);
  });

  test('đơn hàng chứa đúng bàn được chọn', () => {
    const order = buildOrder({ M01: 1 }, 'B03');
    expect(order.table).toBe('B03');
  });

  test('trạng thái ban đầu là wait', () => {
    const order = buildOrder({ M01: 1 }, 'B01');
    expect(order.status).toBe('wait');
  });

  test('đơn hàng chưa thanh toán', () => {
    const order = buildOrder({ M01: 1 }, 'B01');
    expect(order.paid).toBe(false);
  });

  test('tổng tiền tính đúng theo giỏ', () => {
    // M01=65000 × 2 = 130000
    const order = buildOrder({ M01: 2 }, 'B01');
    expect(order.total).toBe(130000);
  });

  test('items có trạng thái wait', () => {
    const order = buildOrder({ M01: 1 }, 'B01');
    expect(order.items[0].status).toBe('wait');
  });

  test('lưu đúng ghi chú', () => {
    const order = buildOrder({ M01: 1 }, 'B01', 'Ít cay');
    expect(order.note).toBe('Ít cay');
  });

  test('mỗi lần tạo đơn ID tăng dần', () => {
    const o1 = buildOrder({ M01: 1 }, 'B01');
    const o2 = buildOrder({ M05: 1 }, 'B02');
    expect(o2.id > o1.id).toBe(true);
  });

  test('nhiều món trong đơn', () => {
    const order = buildOrder({ M01: 1, M05: 2, M09: 1 }, 'B02');
    expect(order.items).toHaveLength(3);
  });
});

// ─────────────────────────────────────────────────────────────
// 7. HỦY MÓN (KHÁCH HÀNG)
// ─────────────────────────────────────────────────────────────
describe('cancelItem() — hủy món (khách hàng)', () => {
  let orders;
  beforeEach(() => {
    _orderCounter = 1000;
    orders = [
      buildOrder({ M01: 1, M05: 2 }, 'B01'),
    ];
  });

  test('hủy 1 món còn lại trong đơn nhiều món', () => {
    const orderId = orders[0].id;
    const itemId = 'M01';
    const { orders: newOrders } = cancelItem(orders, orderId, itemId);
    const updatedOrder = newOrders.find(o => o.id === orderId);
    expect(updatedOrder.items.find(it => it.id === itemId)).toBeUndefined();
  });

  test('tổng tiền tính lại sau khi hủy món', () => {
    const orderId = orders[0].id;
    // Hủy M01 (65000×1), còn M05 (55000×2=110000)
    const { orders: newOrders } = cancelItem(orders, orderId, 'M01');
    expect(newOrders[0].total).toBe(110000);
  });

  test('hủy tất cả món trong đơn → đơn bị xóa', () => {
    const singleItemOrder = [buildOrder({ M01: 1 }, 'B02')];
    const { orders: newOrders } = cancelItem(singleItemOrder, singleItemOrder[0].id, 'M01');
    expect(newOrders).toHaveLength(0);
  });

  test('hủy món không tồn tại trong đơn trả error', () => {
    const orderId = orders[0].id;
    const { error } = cancelItem(orders, orderId, 'M99');
    expect(error).toBe('cannot_cancel');
  });

  test('hủy đơn không tồn tại trả error', () => {
    const { error } = cancelItem(orders, 'ORD9999', 'M01');
    expect(error).toBe('order_not_found');
  });
});

// ─────────────────────────────────────────────────────────────
// 8. KITCHEN — CẬP NHẬT TRẠNG THÁI ĐƠN
// ─────────────────────────────────────────────────────────────
describe('setOrderStatus() — trạng thái đơn hàng bếp', () => {
  let orders;
  beforeEach(() => {
    _orderCounter = 1000;
    orders = [buildOrder({ M01: 2, M05: 1 }, 'B01')];
  });

  test('chuyển sang cooking → đơn có status cooking', () => {
    const updated = setOrderStatus(orders, orders[0].id, 'cooking');
    expect(updated[0].status).toBe('cooking');
  });

  test('chuyển sang cooking → các item đang wait cũng thành cooking', () => {
    const updated = setOrderStatus(orders, orders[0].id, 'cooking');
    updated[0].items.forEach(it => expect(it.status).toBe('cooking'));
  });

  test('chuyển sang done → đơn có status done', () => {
    const updated = setOrderStatus(orders, orders[0].id, 'done');
    expect(updated[0].status).toBe('done');
  });

  test('chuyển sang done → tất cả items thành done', () => {
    const updated = setOrderStatus(orders, orders[0].id, 'done');
    updated[0].items.forEach(it => expect(it.status).toBe('done'));
  });

  test('đơn khác không bị ảnh hưởng', () => {
    const o2 = buildOrder({ M09: 1 }, 'B02');
    const combined = [...orders, o2];
    const updated = setOrderStatus(combined, orders[0].id, 'cooking');
    expect(updated[1].status).toBe('wait');
  });

  test('orderId không tồn tại trả về danh sách không đổi', () => {
    const updated = setOrderStatus(orders, 'ORD9999', 'cooking');
    expect(updated[0].status).toBe('wait');
  });
});

// ─────────────────────────────────────────────────────────────
// 9. KITCHEN — CYCLE STATUS ITEM
// ─────────────────────────────────────────────────────────────
describe('cycleItemStatus() — chu trình trạng thái từng món', () => {
  let orders;
  beforeEach(() => {
    _orderCounter = 1000;
    orders = [buildOrder({ M01: 1 }, 'B01')];
  });

  test('wait → cooking', () => {
    const updated = cycleItemStatus(orders, orders[0].id, 'M01');
    expect(updated[0].items[0].status).toBe('cooking');
  });

  test('cooking → done', () => {
    let updated = cycleItemStatus(orders, orders[0].id, 'M01');
    updated = cycleItemStatus(updated, updated[0].id, 'M01');
    expect(updated[0].items[0].status).toBe('done');
  });

  test('done → wait (vòng lặp)', () => {
    let updated = cycleItemStatus(orders, orders[0].id, 'M01');
    updated = cycleItemStatus(updated, updated[0].id, 'M01');
    updated = cycleItemStatus(updated, updated[0].id, 'M01');
    expect(updated[0].items[0].status).toBe('wait');
  });
});

// ─────────────────────────────────────────────────────────────
// 10. KITCHEN — HỦY MÓN TẠI BẾP
// ─────────────────────────────────────────────────────────────
describe('cancelKitchenItem() — hủy món tại bếp', () => {
  let orders, cancelLog;
  beforeEach(() => {
    _orderCounter = 1000;
    orders = [buildOrder({ M01: 2, M05: 1 }, 'B02')];
    cancelLog = [];
  });

  test('hủy 1 món → item status = cancelled', () => {
    const { orders: newOrders } = cancelKitchenItem(orders, cancelLog, orders[0].id, 'M01', 'Hết nguyên liệu');
    const item = newOrders[0].items.find(it => it.id === 'M01');
    expect(item.status).toBe('cancelled');
  });

  test('hủy 1 món → lưu lý do hủy', () => {
    const { orders: newOrders } = cancelKitchenItem(orders, cancelLog, orders[0].id, 'M01', 'Hết nguyên liệu');
    expect(newOrders[0].items.find(it => it.id === 'M01').cancelReason).toBe('Hết nguyên liệu');
  });

  test('hủy 1 món → tổng tiền tính lại', () => {
    // M01=65000×2=130000, M05=55000×1=55000 → tổng 185000
    // Hủy M01 → còn 55000
    const { orders: newOrders } = cancelKitchenItem(orders, cancelLog, orders[0].id, 'M01', 'Hết');
    expect(newOrders[0].total).toBe(55000);
  });

  test('hủy 1 món → ghi vào cancelLog', () => {
    const { cancelLog: newLog } = cancelKitchenItem(orders, cancelLog, orders[0].id, 'M01', 'Bếp hỏng');
    expect(newLog).toHaveLength(1);
    expect(newLog[0].itemName).toBe('Cơm gà xối mỡ');
    expect(newLog[0].reason).toBe('Bếp hỏng');
  });

  test('orderId không tồn tại trả error', () => {
    const { error } = cancelKitchenItem(orders, cancelLog, 'ORD9999', 'M01', 'test');
    expect(error).toBe('order_not_found');
  });

  test('itemId không tồn tại trả error', () => {
    const { error } = cancelKitchenItem(orders, cancelLog, orders[0].id, 'M99', 'test');
    expect(error).toBe('item_not_found');
  });
});

describe('cancelWholeOrder() — hủy toàn bộ đơn tại bếp', () => {
  let orders, cancelLog;
  beforeEach(() => {
    _orderCounter = 1000;
    orders = [buildOrder({ M01: 1, M05: 2 }, 'B03')];
    cancelLog = [];
  });

  test('tất cả items của đơn thành cancelled', () => {
    const { orders: newOrders } = cancelWholeOrder(orders, cancelLog, orders[0].id, 'Khách hủy');
    newOrders[0].items.forEach(it => expect(it.status).toBe('cancelled'));
  });

  test('tổng tiền về 0', () => {
    const { orders: newOrders } = cancelWholeOrder(orders, cancelLog, orders[0].id, 'Khách hủy');
    expect(newOrders[0].total).toBe(0);
  });

  test('ghi vào cancelLog số lượng bằng số món active', () => {
    const { cancelLog: newLog } = cancelWholeOrder(orders, cancelLog, orders[0].id, 'Khách hủy');
    expect(newLog).toHaveLength(2); // M01 + M05
  });

  test('orderId không tồn tại trả error', () => {
    const { error } = cancelWholeOrder(orders, cancelLog, 'ORD9999', 'test');
    expect(error).toBe('order_not_found');
  });
});

// ─────────────────────────────────────────────────────────────
// 11. KITCHEN BADGE
// ─────────────────────────────────────────────────────────────
describe('countWaitingOrders() — đếm đơn đang chờ', () => {
  test('không có đơn nào → 0', () => {
    expect(countWaitingOrders([])).toBe(0);
  });

  test('đếm đúng số đơn đang wait', () => {
    _orderCounter = 1000;
    const o1 = buildOrder({ M01: 1 }, 'B01');
    const o2 = buildOrder({ M05: 1 }, 'B02');
    const o3 = buildOrder({ M09: 1 }, 'B03');
    o3.status = 'cooking';
    expect(countWaitingOrders([o1, o2, o3])).toBe(2);
  });

  test('tất cả đơn đã done → 0', () => {
    _orderCounter = 1000;
    const orders = [buildOrder({ M01: 1 }, 'B01')];
    orders[0].status = 'done';
    expect(countWaitingOrders(orders)).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────
// 12. CASHIER — TRẠNG THÁI BÀN
// ─────────────────────────────────────────────────────────────
describe('getTableStatus() — trạng thái bàn', () => {
  beforeEach(() => { _orderCounter = 1000; });

  test('bàn chưa có đơn → free', () => {
    expect(getTableStatus([], 'B01')).toBe('free');
  });

  test('bàn có đơn chưa hoàn thành → occupied', () => {
    const orders = [buildOrder({ M01: 1 }, 'B01')];
    expect(getTableStatus(orders, 'B01')).toBe('occupied');
  });

  test('bàn có đơn đã done → serving', () => {
    const orders = [buildOrder({ M01: 1 }, 'B01')];
    orders[0].status = 'done';
    expect(getTableStatus(orders, 'B01')).toBe('serving');
  });

  test('bàn đã thanh toán → free', () => {
    const orders = [{ ...buildOrder({ M01: 1 }, 'B01'), paid: true, status: 'done' }];
    expect(getTableStatus(orders, 'B01')).toBe('free');
  });

  test('bàn khác không ảnh hưởng', () => {
    const orders = [buildOrder({ M01: 1 }, 'B02')];
    expect(getTableStatus(orders, 'B01')).toBe('free');
  });
});

// ─────────────────────────────────────────────────────────────
// 13. CASHIER — TỔNG TIỀN BÀN
// ─────────────────────────────────────────────────────────────
describe('getTableTotal() — tổng tiền bàn', () => {
  beforeEach(() => { _orderCounter = 1000; });

  test('bàn không có đơn → 0', () => {
    expect(getTableTotal([], 'B01')).toBe(0);
  });

  test('tính đúng tổng đơn chưa thanh toán', () => {
    const orders = [buildOrder({ M01: 1 }, 'B01')]; // 65000
    expect(getTableTotal(orders, 'B01')).toBe(65000);
  });

  test('không tính món đã cancelled', () => {
    const orders = [buildOrder({ M01: 1, M05: 1 }, 'B01')];
    orders[0].items.find(it => it.id === 'M01').status = 'cancelled';
    const total = getTableTotal(orders, 'B01');
    expect(total).toBe(55000); // chỉ M05
  });

  test('không tính đơn đã thanh toán', () => {
    const o1 = buildOrder({ M01: 1 }, 'B01'); // 65000
    const o2 = { ...buildOrder({ M05: 1 }, 'B01'), paid: true }; // không tính
    expect(getTableTotal([o1, o2], 'B01')).toBe(65000);
  });

  test('nhiều đơn cùng bàn cộng đúng', () => {
    const o1 = buildOrder({ M01: 1 }, 'B01'); // 65000
    const o2 = buildOrder({ M09: 2 }, 'B01'); // 40000
    expect(getTableTotal([o1, o2], 'B01')).toBe(105000);
  });
});

// ─────────────────────────────────────────────────────────────
// 14. CASHIER — THANH TOÁN
// ─────────────────────────────────────────────────────────────
describe('processPayment() — xử lý thanh toán', () => {
  let orders, payments;
  beforeEach(() => {
    _orderCounter = 1000;
    orders = [buildOrder({ M01: 2 }, 'B01')]; // 130000
    payments = [];
  });

  test('thanh toán thành công → đơn được đánh dấu paid', () => {
    const { orders: newOrders } = processPayment(orders, payments, 'B01', 'cash');
    expect(newOrders[0].paid).toBe(true);
  });

  test('thanh toán → thêm vào danh sách payments', () => {
    const { payments: newPayments } = processPayment(orders, payments, 'B01', 'cash');
    expect(newPayments).toHaveLength(1);
  });

  test('phương thức tiền mặt lưu đúng nhãn', () => {
    const { payments: newPayments } = processPayment(orders, payments, 'B01', 'cash');
    expect(newPayments[0].method).toBe('Tiền mặt');
  });

  test('phương thức thẻ lưu đúng nhãn', () => {
    const { payments: newPayments } = processPayment(orders, payments, 'B01', 'card');
    expect(newPayments[0].method).toBe('Thẻ');
  });

  test('phương thức QR lưu đúng nhãn', () => {
    const { payments: newPayments } = processPayment(orders, payments, 'B01', 'qr');
    expect(newPayments[0].method).toBe('QR Code');
  });

  test('payment status = done', () => {
    const { payments: newPayments } = processPayment(orders, payments, 'B01', 'cash');
    expect(newPayments[0].status).toBe('done');
  });

  test('bàn không có đơn trả error', () => {
    const { error } = processPayment(orders, payments, 'B99', 'cash');
    expect(error).toBe('no_orders');
  });

  test('payment lưu đúng số tiền', () => {
    const { payments: newPayments } = processPayment(orders, payments, 'B01', 'cash');
    expect(newPayments[0].total).toBe(130000);
  });

  test('payment ID có dạng HD + số', () => {
    const { payments: newPayments } = processPayment(orders, payments, 'B01', 'cash');
    expect(newPayments[0].id).toMatch(/^HD\d+/);
  });

  test('nhiều lần thanh toán → ID tăng dần', () => {
    const o2 = buildOrder({ M09: 1 }, 'B02');
    const { payments: p1 } = processPayment(orders, payments, 'B01', 'cash');
    const { payments: p2 } = processPayment([o2], p1, 'B02', 'qr');
    expect(p2[1].id > p2[0].id).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────
// 15. CASHIER — TÍNH TIỀN THỪA
// ─────────────────────────────────────────────────────────────
describe('calcChange() — tính tiền thừa', () => {
  test('khách đưa đúng → tiền thừa = 0', () => {
    expect(calcChange(65000, 65000)).toBe(0);
  });

  test('khách đưa dư → tiền thừa dương', () => {
    expect(calcChange(65000, 100000)).toBe(35000);
  });

  test('khách đưa thiếu → tiền thừa âm', () => {
    expect(calcChange(65000, 50000)).toBe(-15000);
  });

  test('tổng tiền 0, khách đưa 0 → 0', () => {
    expect(calcChange(0, 0)).toBe(0);
  });

  test('tiền thừa với số lớn', () => {
    expect(calcChange(350000, 500000)).toBe(150000);
  });
});
