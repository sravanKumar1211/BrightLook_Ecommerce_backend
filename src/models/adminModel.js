const { query, tx } = require('../config/db');
const { ApiError, paging, slugify, jsonify, round2 } = require('../utils/helpers');
const orderModel = require('./orderModel');

const audit = (adminId, action, entity, entityId, diff) =>
  query('INSERT INTO audit_logs (admin_id, action, entity, entity_id, diff) VALUES ($1,$2,$3,$4,$5)', [adminId, action, entity, String(entityId || ''), diff ? JSON.stringify(diff) : null]).catch(() => {});

// ---------------- dashboard ----------------
const dashboard = async () => {
  const [today, week, status, top, low, counts, byWh, recent] = await Promise.all([
    query(`SELECT COUNT(*) AS orders, COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'),0) AS revenue,
             COUNT(*) FILTER (WHERE status='placed') AS pending
           FROM orders WHERE placed_at >= date_trunc('day', now())`),
    query(`SELECT to_char(d, 'DD Mon') AS day, COALESCE(COUNT(o.id),0) AS orders, COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'cancelled'),0) AS revenue
           FROM generate_series(date_trunc('day', now()) - interval '6 days', date_trunc('day', now()), interval '1 day') d
           LEFT JOIN orders o ON date_trunc('day', o.placed_at) = d GROUP BY d ORDER BY d`),
    query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status'),
    query(`SELECT oi.title, SUM(oi.qty) AS qty, SUM(oi.line_total) AS revenue FROM order_items oi JOIN orders o ON o.id=oi.order_id
           WHERE o.status <> 'cancelled' AND o.placed_at > now() - interval '30 days' GROUP BY oi.title ORDER BY revenue DESC LIMIT 5`),
    query('SELECT COUNT(*) AS c FROM inventory WHERE qty_on_hand - qty_reserved <= reorder_level'),
    query(`SELECT (SELECT COUNT(*) FROM users WHERE role='customer') AS customers,
                  (SELECT COUNT(*) FROM products WHERE status='active') AS products,
                  (SELECT COUNT(*) FROM returns WHERE status='requested') AS pending_returns,
                  (SELECT COUNT(*) FROM support_tickets WHERE status='open') AS open_tickets,
                  (SELECT COALESCE(AVG(total),0) FROM orders WHERE status <> 'cancelled') AS aov,
                  (SELECT COALESCE(SUM(total),0) FROM orders WHERE status <> 'cancelled') AS total_revenue`),
    query(`SELECT w.name, COUNT(o.id) AS orders, COALESCE(SUM(o.total),0) AS revenue FROM warehouses w LEFT JOIN orders o ON o.warehouse_id=w.id AND o.status <> 'cancelled' GROUP BY w.id ORDER BY w.id`),
    query(`SELECT o.id, o.order_no, o.status, o.total, o.placed_at, u.name, u.phone FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.placed_at DESC LIMIT 8`),
  ]);
  return {
    today: today.rows[0], last7: week.rows, status: status.rows, top_products: top.rows, low_stock: low.rows[0].c,
    ...counts.rows[0], aov: round2(counts.rows[0].aov), by_warehouse: byWh.rows, recent_orders: recent.rows,
  };
};

// ---------------- products ----------------
const listProducts = async (q) => {
  const { limit, offset, page } = paging(q, 20, 100);
  const params = [];
  const conds = [];
  if (q.q) { params.push(`%${q.q}%`); conds.push(`(p.title ILIKE $${params.length} OR p.handle ILIKE $${params.length} OR EXISTS (SELECT 1 FROM variants v WHERE v.product_id=p.id AND v.sku ILIKE $${params.length}))`); }
  if (q.status) { params.push(q.status); conds.push(`p.status=$${params.length}`); }
  if (q.category) { params.push(Number(q.category)); conds.push(`p.id IN (SELECT product_id FROM product_categories WHERE category_id=$${params.length})`); }
  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  const total = (await query(`SELECT COUNT(*) AS c FROM products p ${where}`, params)).rows[0].c;
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT p.id, p.handle, p.title, p.status, p.is_new, p.is_deal, b.name AS brand,
       (SELECT COUNT(*) FROM variants WHERE product_id=p.id AND is_active) AS variants,
       (SELECT MIN(price) FROM variants WHERE product_id=p.id AND is_active) AS price,
       (SELECT COALESCE(SUM(i.qty_on_hand),0) FROM inventory i JOIN variants v ON v.id=i.variant_id WHERE v.product_id=p.id) AS stock,
       (SELECT string_agg(c.name, ', ') FROM product_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.product_id=p.id) AS categories
     FROM products p LEFT JOIN brands b ON b.id=p.brand_id ${where} ORDER BY p.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { rows, total, page, limit };
};

const getProduct = async (id) => {
  const p = (await query('SELECT * FROM products WHERE id=$1', [id])).rows[0];
  if (!p) throw new ApiError(404, 'Product not found');
  const [cats, vars, imgs] = await Promise.all([
    query('SELECT category_id FROM product_categories WHERE product_id=$1', [id]),
    query(
      `SELECT v.*, COALESCE((SELECT json_agg(json_build_object('min_qty',bp.min_qty,'price',bp.price) ORDER BY bp.min_qty) FROM bulk_prices bp WHERE bp.variant_id=v.id),'[]') AS bulk_prices
       FROM variants v WHERE v.product_id=$1 AND v.is_active ORDER BY v.position, v.id`, [id]
    ),
    query('SELECT url FROM product_images WHERE product_id=$1 ORDER BY position, id', [id]),
  ]);
  return { ...p, category_ids: cats.rows.map((r) => r.category_id), variants: vars.rows, images: imgs.rows.map((r) => r.url) };
};

const saveProduct = async (id, b) =>
  tx(async (db) => {
    if (!b.title) throw new ApiError(400, 'Title is required');
    if (!Array.isArray(b.variants) || !b.variants.length) throw new ApiError(400, 'At least one variant is required');
    const handle = slugify(b.handle || b.title);
    const f = [
      handle, b.title, b.brand_id || null, b.description || null, jsonify(b.highlights || []), jsonify(b.specs || {}), jsonify(b.faqs || []),
      jsonify(b.options || []), jsonify(b.attributes || {}), jsonify(b.tags || []), b.spec_tag || null, b.sold_label || null, !!b.is_new, !!b.is_deal,
      b.status || 'active', b.seo_title || null, b.seo_description || null,
    ];
    let pid = id;
    if (id) {
      await db.query(
        `UPDATE products SET handle=$1,title=$2,brand_id=$3,description=$4,highlights=$5,specs=$6,faqs=$7,options=$8,attributes=$9,tags=$10,
           spec_tag=$11,sold_label=$12,is_new=$13,is_deal=$14,status=$15,seo_title=$16,seo_description=$17,updated_at=now() WHERE id=$18`,
        [...f, id]
      );
    } else {
      const r = await db.query(
        `INSERT INTO products (handle,title,brand_id,description,highlights,specs,faqs,options,attributes,tags,spec_tag,sold_label,is_new,is_deal,status,seo_title,seo_description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id`, f
      );
      pid = r.rows[0].id;
    }
    await db.query('DELETE FROM product_categories WHERE product_id=$1', [pid]);
    for (const cid of b.category_ids || []) await db.query('INSERT INTO product_categories VALUES ($1,$2) ON CONFLICT DO NOTHING', [pid, cid]);
    await db.query('DELETE FROM product_images WHERE product_id=$1', [pid]);
    let pos = 0;
    for (const url of (b.images || []).filter(Boolean)) await db.query('INSERT INTO product_images (product_id,url,position) VALUES ($1,$2,$3)', [pid, url, pos++]);

    const keep = [];
    let vpos = 0;
    for (const v of b.variants) {
      vpos++;
      const vals = [v.sku, v.title || null, jsonify(v.option_values || {}), v.mrp ?? v.price, v.price, v.gst_rate ?? 18, v.pack_size || null, v.image_url || null, vpos];
      let vid = v.id;
      if (vid) {
        await db.query('UPDATE variants SET sku=$1,title=$2,option_values=$3,mrp=$4,price=$5,gst_rate=$6,pack_size=$7,image_url=$8,position=$9,is_active=true WHERE id=$10 AND product_id=$11', [...vals, vid, pid]);
      } else {
        vid = (await db.query('INSERT INTO variants (sku,title,option_values,mrp,price,gst_rate,pack_size,image_url,position,product_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id', [...vals, pid])).rows[0].id;
      }
      keep.push(vid);
      await db.query('DELETE FROM bulk_prices WHERE variant_id=$1', [vid]);
      for (const bp of v.bulk_prices || []) if (bp.min_qty && bp.price) await db.query('INSERT INTO bulk_prices (variant_id,min_qty,price) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [vid, bp.min_qty, bp.price]);
    }
    // removed variants are deactivated (kept for order history)
    await db.query('UPDATE variants SET is_active=false WHERE product_id=$1 AND NOT (id = ANY($2))', [pid, keep]);
    return pid;
  });

const archiveProduct = async (id) => query("UPDATE products SET status='archived' WHERE id=$1", [id]);

// ---------------- orders ----------------
const listOrders = async (q) => {
  const { limit, offset, page } = paging(q, 20, 100);
  const params = [];
  const conds = [];
  if (q.status) { params.push(q.status); conds.push(`o.status=$${params.length}`); }
  if (q.warehouse) { params.push(Number(q.warehouse)); conds.push(`o.warehouse_id=$${params.length}`); }
  if (q.payment) { params.push(q.payment); conds.push(`o.payment_method=$${params.length}`); }
  if (q.q) { params.push(`%${q.q}%`); conds.push(`(o.order_no ILIKE $${params.length} OR u.phone ILIKE $${params.length} OR u.name ILIKE $${params.length})`); }
  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  const total = (await query(`SELECT COUNT(*) AS c FROM orders o JOIN users u ON u.id=o.user_id ${where}`, params)).rows[0].c;
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT o.id, o.order_no, o.status, o.total, o.payment_method, o.payment_status, o.placed_at, o.delivery_type, o.address->>'pincode' AS pincode,
       u.name AS customer, u.phone, w.name AS warehouse, (SELECT COUNT(*) FROM order_items WHERE order_id=o.id) AS items
     FROM orders o JOIN users u ON u.id=o.user_id LEFT JOIN warehouses w ON w.id=o.warehouse_id ${where}
     ORDER BY o.placed_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params
  );
  return { rows, total, page, limit };
};

// ---------------- inventory ----------------
const listInventory = async (q) => {
  const { limit, offset, page } = paging(q, 30, 200);
  const params = [];
  const conds = ["p.status <> 'archived'", 'v.is_active'];
  if (q.warehouse) { params.push(Number(q.warehouse)); conds.push(`w.id=$${params.length}`); }
  if (q.q) { params.push(`%${q.q}%`); conds.push(`(p.title ILIKE $${params.length} OR v.sku ILIKE $${params.length})`); }
  if (q.low === 'true') conds.push('COALESCE(i.qty_on_hand - i.qty_reserved,0) <= COALESCE(i.reorder_level,10)');
  const from = `FROM variants v JOIN products p ON p.id=v.product_id CROSS JOIN warehouses w
     LEFT JOIN inventory i ON i.variant_id=v.id AND i.warehouse_id=w.id WHERE ${conds.join(' AND ')}`;
  const total = (await query(`SELECT COUNT(*) AS c ${from}`, params)).rows[0].c;
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT v.id AS variant_id, w.id AS warehouse_id, w.name AS warehouse, p.title, v.title AS variant_title, v.sku,
       COALESCE(i.qty_on_hand,0) AS qty_on_hand, COALESCE(i.qty_reserved,0) AS qty_reserved, COALESCE(i.reorder_level,10) AS reorder_level
     ${from} ORDER BY p.title, v.id, w.id LIMIT $${params.length - 1} OFFSET $${params.length}`, params
  );
  return { rows, total, page, limit };
};

const adjustStock = async (adminId, { warehouse_id, variant_id, delta, reason, reorder_level }) =>
  tx(async (db) => {
    const d = Number(delta) || 0;
    const r = await db.query(
      `INSERT INTO inventory (warehouse_id, variant_id, qty_on_hand, reorder_level) VALUES ($1,$2,GREATEST($3,0),COALESCE($4,10))
       ON CONFLICT (warehouse_id, variant_id) DO UPDATE SET qty_on_hand = GREATEST(inventory.qty_on_hand + $3, 0),
         reorder_level = COALESCE($4, inventory.reorder_level) RETURNING *`,
      [warehouse_id, variant_id, d, reorder_level ?? null]
    );
    if (d) await db.query('INSERT INTO stock_movements (warehouse_id, variant_id, delta, reason, created_by) VALUES ($1,$2,$3,$4,$5)', [warehouse_id, variant_id, d, reason || 'adjustment', adminId]);
    return r.rows[0];
  });

const stockMovements = async () =>
  (await query(`SELECT m.*, w.name AS warehouse, p.title, v.title AS variant_title FROM stock_movements m JOIN warehouses w ON w.id=m.warehouse_id
     JOIN variants v ON v.id=m.variant_id JOIN products p ON p.id=v.product_id ORDER BY m.id DESC LIMIT 100`)).rows;

// ---------------- customers ----------------
const listCustomers = async (q) => {
  const { limit, offset, page } = paging(q, 20, 100);
  const params = [];
  const conds = ["u.role='customer'"];
  if (q.q) { params.push(`%${q.q}%`); conds.push(`(u.name ILIKE $${params.length} OR u.phone ILIKE $${params.length} OR u.email ILIKE $${params.length})`); }
  const where = 'WHERE ' + conds.join(' AND ');
  const total = (await query(`SELECT COUNT(*) AS c FROM users u ${where}`, params)).rows[0].c;
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT u.id, u.name, u.phone, u.email, u.is_blocked, u.created_at,
       (SELECT COUNT(*) FROM orders WHERE user_id=u.id) AS orders,
       (SELECT COALESCE(SUM(total),0) FROM orders WHERE user_id=u.id AND status <> 'cancelled') AS spent,
       (SELECT COALESCE(SUM(amount),0) FROM wallet_transactions WHERE user_id=u.id) AS wallet
     FROM users u ${where} ORDER BY u.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params
  );
  return { rows, total, page, limit };
};

const customerDetail = async (id) => {
  const u = (await query('SELECT id,name,phone,email,is_blocked,created_at FROM users WHERE id=$1', [id])).rows[0];
  if (!u) throw new ApiError(404, 'Customer not found');
  const [orders, addresses, wallet, tx] = await Promise.all([
    query('SELECT id, order_no, status, total, placed_at FROM orders WHERE user_id=$1 ORDER BY placed_at DESC LIMIT 50', [id]),
    query('SELECT * FROM addresses WHERE user_id=$1', [id]),
    query('SELECT COALESCE(SUM(amount),0) AS balance FROM wallet_transactions WHERE user_id=$1', [id]),
    query('SELECT * FROM wallet_transactions WHERE user_id=$1 ORDER BY id DESC LIMIT 30', [id]),
  ]);
  return { ...u, orders: orders.rows, addresses: addresses.rows, wallet_balance: wallet.rows[0].balance, wallet_transactions: tx.rows };
};

const setBlocked = async (id, blocked) => (await query("UPDATE users SET is_blocked=$1 WHERE id=$2 AND role='customer' RETURNING id, is_blocked", [!!blocked, id])).rows[0];

const walletAdjust = async (id, amount, note) => {
  const a = Number(amount);
  if (!a) throw new ApiError(400, 'Enter a non-zero amount');
  return (await query("INSERT INTO wallet_transactions (user_id, amount, type, note) VALUES ($1,$2,'adjustment',$3) RETURNING *", [id, a, note || 'Admin adjustment'])).rows[0];
};

// ---------------- returns / tickets ----------------
const listReturns = async () =>
  (await query(`SELECT r.*, o.order_no, u.name AS customer, u.phone, oi.title AS item_title, oi.line_total FROM returns r JOIN orders o ON o.id=r.order_id
     JOIN users u ON u.id=o.user_id LEFT JOIN order_items oi ON oi.id=r.order_item_id ORDER BY r.id DESC`)).rows;

const updateReturn = async (id, status) =>
  tx(async (db) => {
    const r = (await db.query('SELECT r.*, o.user_id, oi.line_total FROM returns r JOIN orders o ON o.id=r.order_id LEFT JOIN order_items oi ON oi.id=r.order_item_id WHERE r.id=$1 FOR UPDATE OF r', [id])).rows[0];
    if (!r) throw new ApiError(404, 'Return not found');
    if (r.status === 'refunded') throw new ApiError(400, 'Already refunded');
    if (status === 'refunded' && r.line_total) {
      await db.query("INSERT INTO wallet_transactions (user_id,amount,type,order_id,note) VALUES ($1,$2,'refund',$3,'Return refund')", [r.user_id, r.line_total, r.order_id]);
    }
    return (await db.query('UPDATE returns SET status=$1 WHERE id=$2 RETURNING *', [status, id])).rows[0];
  });

const listTickets = async () =>
  (await query('SELECT t.*, u.phone AS user_phone FROM support_tickets t LEFT JOIN users u ON u.id=t.user_id ORDER BY t.id DESC LIMIT 200')).rows;
const updateTicket = async (id, status) => (await query('UPDATE support_tickets SET status=$1 WHERE id=$2 RETURNING *', [status, id])).rows[0];

// ---------------- settings / audit ----------------
const settings = async () => Object.fromEntries((await query('SELECT * FROM settings')).rows.map((r) => [r.key, r.value]));
const setSetting = async (key, value) =>
  (await query('INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value RETURNING *', [key, JSON.stringify(value)])).rows[0];
const auditLogs = async () =>
  (await query('SELECT a.*, u.email FROM audit_logs a LEFT JOIN users u ON u.id=a.admin_id ORDER BY a.id DESC LIMIT 200')).rows;

const listStaff = async () => (await query("SELECT id,name,email,role,is_blocked,created_at FROM users WHERE role <> 'customer' ORDER BY id")).rows;

module.exports = {
  audit, dashboard, listProducts, getProduct, saveProduct, archiveProduct, listOrders, listInventory, adjustStock, stockMovements,
  listCustomers, customerDetail, setBlocked, walletAdjust, listReturns, updateReturn, listTickets, updateTicket, settings, setSetting,
  auditLogs, listStaff, orderModel,
};
