const { ApiError, round2 } = require('../utils/helpers');

const getSetting = async (db, key, fallback) => {
  const { rows } = await db.query('SELECT value FROM settings WHERE key=$1', [key]);
  return rows[0] ? rows[0].value : fallback;
};

const deliveryFee = (subtotal, tiers) => {
  if (!subtotal) return 0;
  for (const t of tiers) if (t.upto === undefined || subtotal <= t.upto) return t.fee;
  return 0;
};

const unitPriceFor = (variant, qty) => {
  let price = variant.price;
  let bulk = false;
  for (const b of variant.bulk_prices || []) if (qty >= b.min_qty && b.price < price) { price = b.price; bulk = true; }
  return { price, bulk };
};

const checkCoupon = async (db, code, subtotal) => {
  const { rows } = await db.query('SELECT * FROM coupons WHERE UPPER(code)=UPPER($1) AND is_active', [code]);
  const c = rows[0];
  if (!c) return { error: 'Invalid coupon code' };
  const now = new Date();
  if (c.starts_at && new Date(c.starts_at) > now) return { error: 'Coupon not active yet' };
  if (c.ends_at && new Date(c.ends_at) < now) return { error: 'Coupon expired' };
  if (c.usage_limit && c.used_count >= c.usage_limit) return { error: 'Coupon usage limit reached' };
  if (subtotal < c.min_order) return { error: `Add items worth ₹${c.min_order} to use this coupon` };
  let discount = c.type === 'percent' ? (subtotal * c.value) / 100 : c.value;
  if (c.max_discount) discount = Math.min(discount, c.max_discount);
  return { coupon: c, discount: round2(Math.min(discount, subtotal)) };
};

/**
 * Prices a cart server-side. `db` is the pool or a transaction client.
 * input: { items:[{variant_id, qty}], pincode, coupon_code, use_wallet, userId, lock }
 */
const priceCart = async (db, input) => {
  const items = (input.items || []).filter((i) => i && Number(i.qty) > 0);
  if (!items.length) {
    return { lines: [], subtotal: 0, discount: 0, delivery_fee: 0, tax: 0, total: 0, wallet_used: 0, payable: 0, cashback: 0, warnings: [], service: null };
  }
  const ids = items.map((i) => Number(i.variant_id));

  let service = null;
  if (input.pincode) {
    const { rows } = await db.query('SELECT * FROM pincodes WHERE pincode=$1', [input.pincode]);
    const r = rows[0];
    service = r && r.is_serviceable && r.warehouse_id
      ? { serviceable: true, pincode: r.pincode, area: r.area, eta_minutes: r.eta_minutes, warehouse_id: r.warehouse_id }
      : { serviceable: false, pincode: input.pincode };
  }

  const { rows: vrows } = await db.query(
    `SELECT v.id, v.title AS variant_title, v.price, v.mrp, v.gst_rate, v.image_url, v.is_active, p.id AS product_id, p.title, p.handle, p.status,
       COALESCE((SELECT json_agg(json_build_object('min_qty',bp.min_qty,'price',bp.price) ORDER BY bp.min_qty) FROM bulk_prices bp WHERE bp.variant_id=v.id),'[]') AS bulk_prices,
       COALESCE((SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1), v.image_url) AS image,
       COALESCE((SELECT SUM(i.qty_on_hand - i.qty_reserved) FROM inventory i
                 WHERE i.variant_id=v.id AND ($2::int IS NULL OR i.warehouse_id=$2)),0) AS available
     FROM variants v JOIN products p ON p.id=v.product_id WHERE v.id = ANY($1)`,
    [ids, service && service.serviceable ? service.warehouse_id : null]
  );
  const byId = Object.fromEntries(vrows.map((v) => [v.id, v]));

  const warnings = [];
  const lines = [];
  for (const it of items) {
    const v = byId[Number(it.variant_id)];
    if (!v || !v.is_active || v.status !== 'active') { warnings.push({ variant_id: Number(it.variant_id), message: 'Item is no longer available' }); continue; }
    const qty = Math.floor(Number(it.qty));
    const { price, bulk } = unitPriceFor(v, qty);
    const line = {
      variant_id: v.id, product_id: v.product_id, handle: v.handle, title: v.title, variant_title: v.variant_title, image_url: v.image,
      qty, unit_price: price, mrp: v.mrp, is_bulk_price: bulk, gst_rate: v.gst_rate, line_total: round2(price * qty),
      available: v.available, in_stock: v.available >= qty,
    };
    if (v.available < qty) warnings.push({ variant_id: v.id, message: v.available <= 0 ? `${v.title} is out of stock` : `Only ${v.available} left for ${v.title}` });
    lines.push(line);
  }

  const subtotal = round2(lines.reduce((s, l) => s + l.line_total, 0));
  let discount = 0;
  let coupon = null;
  let coupon_error = null;
  if (input.coupon_code) {
    const r = await checkCoupon(db, input.coupon_code, subtotal);
    if (r.error) coupon_error = r.error;
    else { discount = r.discount; coupon = r.coupon.code; }
  }
  const tiers = await getSetting(db, 'delivery_fee_tiers', [{ upto: 5000, fee: 199 }, { upto: 10000, fee: 149 }, { fee: 0 }]);
  const fee = deliveryFee(subtotal, tiers);
  const total = round2(subtotal - discount + fee);
  const tax = round2(lines.reduce((s, l) => s + (l.line_total - l.line_total / (1 + l.gst_rate / 100)), 0));
  const cashbackPct = await getSetting(db, 'cashback_percent', 1);
  const cashback = round2(((subtotal - discount) * cashbackPct) / 100);

  let wallet_used = 0;
  let wallet_balance = 0;
  if (input.userId) {
    const { rows } = await db.query('SELECT COALESCE(SUM(amount),0) AS bal FROM wallet_transactions WHERE user_id=$1', [input.userId]);
    wallet_balance = round2(rows[0].bal);
    if (input.use_wallet) wallet_used = round2(Math.min(wallet_balance, total));
  }

  return {
    lines, subtotal, discount, coupon, coupon_error, delivery_fee: fee, tax, total, wallet_used, wallet_balance,
    payable: round2(total - wallet_used), cashback, warnings, service, delivery_tiers: tiers,
  };
};

module.exports = { priceCart, getSetting, checkCoupon, ApiError };
