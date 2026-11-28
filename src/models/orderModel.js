const { query, tx } = require('../config/db');
const { ApiError, istNow, round2 } = require('../utils/helpers');
const { priceCart, getSetting } = require('./cartModel');

const FLOW = ['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];

const genOrderNo = () => 'BR' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10);

const addEvent = (db, orderId, status, note, actor) =>
  db.query('INSERT INTO order_events (order_id,status,note,actor) VALUES ($1,$2,$3,$4)', [orderId, status, note || null, actor || null]);

const create = async (user, body) => {
  return tx(async (db) => {
    const { rows: arows } = await db.query('SELECT * FROM addresses WHERE id=$1 AND user_id=$2', [body.address_id, user.id]);
    const addr = arows[0];
    if (!addr) throw new ApiError(400, 'Please select a delivery address');

    const priced = await priceCart(db, {
      items: body.items, pincode: addr.pincode, coupon_code: body.coupon_code, use_wallet: body.use_wallet, userId: user.id,
    });
    if (!priced.lines.length) throw new ApiError(400, 'Your cart is empty');
    if (!priced.service || !priced.service.serviceable) throw new ApiError(400, `Sorry, we do not deliver to pincode ${addr.pincode} yet`);
    if (priced.coupon_error) throw new ApiError(400, priced.coupon_error);
    if (priced.warnings.length) throw new ApiError(400, priced.warnings[0].message, priced.warnings);

    const whId = priced.service.warehouse_id;

    // lock + decrement inventory
    for (const l of priced.lines) {
      const { rows } = await db.query('SELECT id, qty_on_hand, qty_reserved FROM inventory WHERE warehouse_id=$1 AND variant_id=$2 FOR UPDATE', [whId, l.variant_id]);
      const inv = rows[0];
      if (!inv || inv.qty_on_hand - inv.qty_reserved < l.qty) throw new ApiError(409, `${l.title} is not available in the requested quantity`);
      await db.query('UPDATE inventory SET qty_on_hand = qty_on_hand - $1 WHERE id=$2', [l.qty, inv.id]);
      await db.query("INSERT INTO stock_movements (warehouse_id, variant_id, delta, reason) VALUES ($1,$2,$3,'sale')", [whId, l.variant_id, -l.qty]);
    }

    // operating hours: outside 8am-8pm => next day
    const hours = await getSetting(db, 'operating_hours', { start: '08:00', end: '20:00' });
    const { hh, mm } = istNow();
    const mins = hh * 60 + mm;
    const [sh, sm] = hours.start.split(':').map(Number);
    const [eh, em] = hours.end.split(':').map(Number);
    const open = mins >= sh * 60 + sm && mins < eh * 60 + em;
    let deliveryType = body.delivery_type === 'scheduled' && body.slot_start ? 'scheduled' : 'asap';
    if (!open || body.delivery_type === 'next_day') deliveryType = 'next_day';

    const paymentMethod = body.payment_method === 'online' ? 'online' : 'cod';
    const paid = paymentMethod === 'online' || priced.payable === 0;

    const { rows: orows } = await db.query(
      `INSERT INTO orders (order_no,user_id,warehouse_id,address,status,subtotal,discount,delivery_fee,wallet_used,tax,total,cashback,coupon_code,
         payment_method,payment_status,delivery_type,slot_start,slot_end,eta_minutes,notes)
       VALUES ($1,$2,$3,$4,'placed',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING *`,
      [
        genOrderNo(), user.id, whId, JSON.stringify(addr), priced.subtotal, priced.discount, priced.delivery_fee, priced.wallet_used, priced.tax,
        priced.total, priced.cashback, priced.coupon, paymentMethod, paid ? 'paid' : 'pending', deliveryType,
        deliveryType === 'scheduled' ? body.slot_start : null, deliveryType === 'scheduled' ? body.slot_end || null : null,
        priced.service.eta_minutes, body.notes || null,
      ]
    );
    const order = orows[0];

    for (const l of priced.lines) {
      await db.query(
        `INSERT INTO order_items (order_id,variant_id,product_id,title,variant_title,image_url,qty,unit_price,line_total,gst_rate)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [order.id, l.variant_id, l.product_id, l.title, l.variant_title, l.image_url, l.qty, l.unit_price, l.line_total, l.gst_rate]
      );
    }
    await addEvent(db, order.id, 'placed', 'Order placed', 'customer');
    if (priced.coupon) await db.query('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code)=UPPER($1)', [priced.coupon]);
    if (priced.wallet_used > 0)
      await db.query("INSERT INTO wallet_transactions (user_id,amount,type,order_id,note) VALUES ($1,$2,'order_payment',$3,'Used on order')", [user.id, -priced.wallet_used, order.id]);
    if (paymentMethod === 'online' && priced.payable > 0)
      await db.query("INSERT INTO payments (order_id,gateway,gateway_ref,amount,status,raw) VALUES ($1,'mock',$2,$3,'success','{}')", [order.id, 'MOCK' + Date.now(), priced.payable]);

    return { ...order, eta_minutes: priced.service.eta_minutes };
  });
};

const listForUser = async (userId) => {
  const { rows } = await query(
    `SELECT o.id, o.order_no, o.status, o.total, o.placed_at, o.payment_method, o.payment_status,
       (SELECT json_agg(json_build_object('title',oi.title,'qty',oi.qty,'image_url',oi.image_url)) FROM order_items oi WHERE oi.order_id=o.id) AS items
     FROM orders o WHERE o.user_id=$1 ORDER BY o.placed_at DESC`,
    [userId]
  );
  return rows;
};

const detail = async (id, userId) => {
  const { rows } = await query(
    `SELECT o.*, u.name AS customer_name, u.phone AS customer_phone, u.email AS customer_email FROM orders o JOIN users u ON u.id=o.user_id
     WHERE o.id=$1 ${userId ? 'AND o.user_id=$2' : ''}`,
    userId ? [id, userId] : [id]
  );
  const o = rows[0];
  if (!o) return null;
  const [items, events, pays, del, rets] = await Promise.all([
    query('SELECT oi.*, p.handle FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=$1 ORDER BY oi.id', [id]),
    query('SELECT * FROM order_events WHERE order_id=$1 ORDER BY id', [id]),
    query('SELECT * FROM payments WHERE order_id=$1 ORDER BY id', [id]),
    query('SELECT d.*, r.name AS rider_name, r.phone AS rider_phone, r.vehicle FROM deliveries d LEFT JOIN riders r ON r.id=d.rider_id WHERE d.order_id=$1', [id]),
    query('SELECT * FROM returns WHERE order_id=$1 ORDER BY id', [id]),
  ]);
  const warehouse = (await query('SELECT name FROM warehouses WHERE id=$1', [o.warehouse_id])).rows[0];
  return { ...o, items: items.rows, events: events.rows, payments: pays.rows, delivery: del.rows[0] || null, returns: rets.rows, warehouse: warehouse && warehouse.name };
};

const restoreStock = async (db, order) => {
  const { rows } = await db.query('SELECT variant_id, qty FROM order_items WHERE order_id=$1', [order.id]);
  for (const r of rows) {
    await db.query(
      `INSERT INTO inventory (warehouse_id, variant_id, qty_on_hand) VALUES ($1,$2,$3)
       ON CONFLICT (warehouse_id, variant_id) DO UPDATE SET qty_on_hand = inventory.qty_on_hand + EXCLUDED.qty_on_hand`,
      [order.warehouse_id, r.variant_id, r.qty]
    );
    await db.query("INSERT INTO stock_movements (warehouse_id, variant_id, delta, reason, ref_id) VALUES ($1,$2,$3,'cancel',$4)", [order.warehouse_id, r.variant_id, r.qty, order.id]);
  }
};

/** Core status change used by admin + customer cancel */
const changeStatus = async (orderId, status, { note, actor, riderId } = {}) =>
  tx(async (db) => {
    const { rows } = await db.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [orderId]);
    const o = rows[0];
    if (!o) throw new ApiError(404, 'Order not found');
    if (['delivered', 'cancelled', 'returned'].includes(o.status)) throw new ApiError(400, `Order is already ${o.status}`);

    if (status === 'cancelled') {
      if (o.status === 'out_for_delivery') throw new ApiError(400, 'Order is already out for delivery');
      await restoreStock(db, o);
      const refundToWallet = o.payment_status === 'paid' ? o.total : o.wallet_used;
      if (refundToWallet > 0)
        await db.query("INSERT INTO wallet_transactions (user_id,amount,type,order_id,note) VALUES ($1,$2,'refund',$3,'Order cancelled')", [o.user_id, refundToWallet, o.id]);
      await db.query("UPDATE orders SET status='cancelled', cancelled_at=now(), payment_status=CASE WHEN payment_status='paid' THEN 'refunded' ELSE payment_status END WHERE id=$1", [o.id]);
    } else {
      const from = FLOW.indexOf(o.status);
      const to = FLOW.indexOf(status);
      if (to < 0) throw new ApiError(400, 'Invalid status');
      if (to <= from) throw new ApiError(400, `Cannot move order from ${o.status} to ${status}`);

      if (status === 'out_for_delivery') {
        const otp = String(Math.floor(1000 + Math.random() * 9000));
        await db.query(
          `INSERT INTO deliveries (order_id, rider_id, status, delivery_otp, picked_at) VALUES ($1,$2,'out_for_delivery',$3,now())
           ON CONFLICT (order_id) DO UPDATE SET rider_id=EXCLUDED.rider_id, status='out_for_delivery', picked_at=now(), delivery_otp=EXCLUDED.delivery_otp`,
          [o.id, riderId || null, otp]
        );
        if (riderId) await db.query("UPDATE riders SET status='busy' WHERE id=$1", [riderId]);
      }
      if (status === 'delivered') {
        await db.query("UPDATE orders SET status='delivered', delivered_at=now(), payment_status='paid' WHERE id=$1", [o.id]);
        await db.query("UPDATE deliveries SET status='delivered', delivered_at=now() WHERE order_id=$1", [o.id]);
        await db.query("UPDATE riders SET status='available' WHERE id=(SELECT rider_id FROM deliveries WHERE order_id=$1)", [o.id]);
        if (o.cashback > 0)
          await db.query("INSERT INTO wallet_transactions (user_id,amount,type,order_id,note) VALUES ($1,$2,'cashback',$3,'Cashback on order')", [o.user_id, o.cashback, o.id]);
        if (o.payment_method === 'cod' && o.total - o.wallet_used > 0)
          await db.query("INSERT INTO payments (order_id,gateway,amount,status) VALUES ($1,'cod',$2,'collected')", [o.id, o.total - o.wallet_used]);
      } else {
        await db.query('UPDATE orders SET status=$1 WHERE id=$2', [status, o.id]);
      }
    }
    await addEvent(db, o.id, status, note, actor);
    return (await db.query('SELECT * FROM orders WHERE id=$1', [o.id])).rows[0];
  });

const customerCancel = async (orderId, user) => {
  const { rows } = await query('SELECT * FROM orders WHERE id=$1 AND user_id=$2', [orderId, user.id]);
  const o = rows[0];
  if (!o) throw new ApiError(404, 'Order not found');
  const windowMin = await getSetting({ query }, 'cancel_window_minutes', 10);
  const ageMin = (Date.now() - new Date(o.placed_at).getTime()) / 60000;
  if (!['placed', 'confirmed'].includes(o.status)) throw new ApiError(400, 'This order can no longer be cancelled');
  if (ageMin > windowMin) throw new ApiError(400, `Orders can only be cancelled within ${windowMin} minutes of placing`);
  return changeStatus(orderId, 'cancelled', { note: 'Cancelled by customer', actor: 'customer' });
};

const requestReturn = async (orderId, user, body) => {
  const { rows } = await query('SELECT * FROM orders WHERE id=$1 AND user_id=$2', [orderId, user.id]);
  const o = rows[0];
  if (!o) throw new ApiError(404, 'Order not found');
  if (o.status !== 'delivered') throw new ApiError(400, 'Only delivered orders can be returned');
  if (Date.now() - new Date(o.delivered_at).getTime() > 24 * 3600 * 1000) throw new ApiError(400, 'Returns are accepted within 24 hours of delivery');
  if (!['quality', 'damaged', 'missing'].includes(body.reason)) throw new ApiError(400, 'Returns are accepted only for quality issues, damaged or missing products');
  const r = await query('INSERT INTO returns (order_id, order_item_id, reason, details) VALUES ($1,$2,$3,$4) RETURNING *', [orderId, body.order_item_id || null, body.reason, body.details || null]);
  return r.rows[0];
};

module.exports = { FLOW, create, listForUser, detail, changeStatus, customerCancel, requestReturn, addEvent };
