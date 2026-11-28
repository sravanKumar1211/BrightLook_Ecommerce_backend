const bcrypt = require('bcryptjs');
const data = require('./data/catalog');
const content = require('./data/content');

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const cartesian = (opts) =>
  Object.entries(opts).reduce(
    (acc, [name, values]) => acc.flatMap((a) => values.map((v) => ({ ...a, [name]: v }))),
    [{}]
  );

exports.seed = async (knex) => {
  const tables = [
    'audit_logs', 'settings', 'newsletter_subscribers', 'support_tickets', 'calculator_rates', 'testimonials',
    'price_list_pages', 'articles', 'faqs', 'content_pages', 'banners', 'wallet_transactions', 'returns', 'deliveries',
    'payments', 'order_events', 'order_items', 'orders', 'coupons', 'riders', 'stock_movements', 'inventory', 'pincodes',
    'warehouses', 'product_images', 'bulk_prices', 'variants', 'product_categories', 'products', 'categories', 'brands',
    'otp_codes', 'addresses', 'users',
  ];
  await knex.raw(`TRUNCATE ${tables.join(', ')} RESTART IDENTITY CASCADE`);

  // ---------- users ----------
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const [admin] = await knex('users')
    .insert([
      { email: 'admin@buildrun.test', name: 'Super Admin', password_hash: adminHash, role: 'admin' },
      { email: 'ops@buildrun.test', name: 'Ops Manager', password_hash: adminHash, role: 'ops' },
      { phone: '9999999999', name: 'Demo Customer', role: 'customer' },
    ])
    .returning('*');
  const customer = await knex('users').where({ phone: '9999999999' }).first();
  await knex('addresses').insert({
    user_id: customer.id, label: 'Site', contact_name: 'Demo Customer', contact_phone: '9999999999',
    line1: '12, Road No. 2, Khaleelwadi', city: 'Nizamabad', state: 'Telangana', pincode: '503002', is_default: true,
  });

  // ---------- categories ----------
  const catId = {};
  let gpos = 0;
  for (const g of data.categories) {
    const [grp] = await knex('categories')
      .insert({ name: g.name, slug: g.slug, icon: g.icon, position: gpos++ })
      .returning('*');
    catId[g.slug] = grp.id;
    let pos = 0;
    for (const [name, slug, icon] of g.children) {
      const [c] = await knex('categories')
        .insert({
          parent_id: grp.id, name, slug, icon, position: pos++,
          seo_title: `${name} Nizamabad | 60 Min Delivery | Bright Look Homes`,
          seo_description: `Buy ${name} online in Nizamabad with 60-minute delivery, bulk prices and genuine brands.`,
        })
        .returning('*');
      catId[slug] = c.id;
    }
  }

  // ---------- brands ----------
  const brandId = {};
  for (const b of data.brands) {
    const [r] = await knex('brands').insert({ name: b, slug: slugify(b) }).returning('*');
    brandId[b] = r.id;
  }

  // ---------- warehouses / pincodes ----------
  const whs = await knex('warehouses')
    .insert([
      { name: 'Nizamabad Hub', address: 'Nizamabad, Telangana', lat: 18.6725, lng: 78.0941 },
      { name: 'Armoor Hub', address: 'Armoor, Telangana', lat: 18.7907, lng: 78.2886 },
      { name: 'Kamareddy Hub', address: 'Kamareddy, Telangana', lat: 18.32, lng: 78.34 },
    ])
    .returning('*');
  await knex('pincodes').insert(
    data.pincodes.map(([pincode, area, wh, eta]) => ({
      pincode, area, warehouse_id: whs[wh].id, eta_minutes: eta, is_serviceable: true,
    }))
  );
  await knex('riders').insert([
    { name: 'Ravi Kumar', phone: '9000000001', vehicle: 'EV Loader KA-01-EV-1001', warehouse_id: whs[0].id },
    { name: 'Suresh M', phone: '9000000002', vehicle: 'EV Loader KA-03-EV-2210', warehouse_id: whs[1].id },
    { name: 'Imran S', phone: '9000000003', vehicle: 'EV Loader KA-05-EV-3085', warehouse_id: whs[2].id },
  ]);

  // ---------- products ----------
  let n = 0;
  for (const p of data.products) {
    n++;
    const handle = p.handle || slugify(p.title);
    const optionDefs = p.options ? Object.entries(p.options).map(([name, values]) => ({ name, values })) : [];
    const [prod] = await knex('products')
      .insert({
        handle,
        title: p.title,
        brand_id: brandId[p.brand] || null,
        description: p.description || `${p.title} - genuine product from ${p.brand}, delivered in 60 minutes across Nizamabad. Prices include GST.`,
        highlights: JSON.stringify(p.highlights || [`Brand: ${p.brand}`, `Category: ${p.cats[0]}`, p.spec ? `Key spec: ${p.spec}` : 'Genuine product']),
        specs: JSON.stringify(p.specs || { Brand: p.brand, 'Pack / Size': p.pack || 'Standard', Warranty: p.warranty || 'As per manufacturer' }),
        faqs: JSON.stringify([
          { q: `Is ${p.title} original?`, a: 'Yes. All products are sourced directly from brand distributors and come with a GST invoice.' },
          { q: 'How fast will it be delivered?', a: 'Within 60-120 minutes in serviceable Nizamabad pincodes.' },
        ]),
        options: JSON.stringify(optionDefs),
        attributes: JSON.stringify(p.attrs || {}),
        tags: JSON.stringify(p.tags || []),
        spec_tag: p.spec || null,
        sold_label: p.sold || null,
        is_new: !!p.isNew,
        is_deal: !!p.deal,
        popularity: 1000 - n * 7,
        seo_title: `${p.title} - Bright Look Homes`,
      })
      .returning('*');

    // image generated by scripts/generate-images.js and served by the backend at /images
    await knex('product_images').insert({ product_id: prod.id, url: `/images/products/${handle}.png`, position: 0 });

    for (const c of p.cats) await knex('product_categories').insert({ product_id: prod.id, category_id: catId[c] });

    const combos = p.options ? cartesian(p.options) : [{}];
    let vi = 0;
    for (const combo of combos) {
      vi++;
      const title = Object.values(combo).join(' / ') || null;
      const delta = (p.deltas && p.deltas[title]) || 0;
      const [v] = await knex('variants')
        .insert({
          product_id: prod.id,
          sku: `${handle.toUpperCase().slice(0, 14)}-${vi}`.replace(/-+/g, '-'),
          title,
          option_values: JSON.stringify(combo),
          mrp: (p.mrp || p.price) + delta,
          price: p.price + delta,
          gst_rate: p.gst || 18,
          pack_size: p.pack || null,
          position: vi,
        })
        .returning('*');
      if (p.bulk) await knex('bulk_prices').insert({ variant_id: v.id, min_qty: p.bulkQty || 10, price: p.bulk + delta });
      for (const wh of whs) {
        await knex('inventory').insert({
          warehouse_id: wh.id, variant_id: v.id,
          qty_on_hand: p.soldOut ? 0 : 40 + ((n * 13 + vi * 7 + wh.id * 11) % 300),
          reorder_level: 20,
        });
      }
    }
  }

  // ---------- coupons ----------
  await knex('coupons').insert([
    { code: 'WELCOME100', description: '₹100 off on your first order above ₹999', type: 'flat', value: 100, min_order: 999 },
    { code: 'BUILD5', description: '5% off up to ₹500 on orders above ₹3000', type: 'percent', value: 5, min_order: 3000, max_discount: 500 },
    { code: 'BULK10', description: '10% off up to ₹2000 on orders above ₹20000', type: 'percent', value: 10, min_order: 20000, max_discount: 2000 },
  ]);

  // ---------- marketing & content ----------
  await knex('banners').insert(content.banners);
  await knex('testimonials').insert(content.testimonials);
  await knex('content_pages').insert(content.pages);
  await knex('faqs').insert(content.faqs);
  await knex('articles').insert(content.articles);
  await knex('price_list_pages').insert(content.priceLists);
  await knex('calculator_rates').insert(content.calculatorRates);
  await knex('settings').insert([
    { key: 'delivery_fee_tiers', value: JSON.stringify([{ upto: 5000, fee: 199 }, { upto: 10000, fee: 149 }, { fee: 0 }]) },
    { key: 'cashback_percent', value: JSON.stringify(1) },
    { key: 'operating_hours', value: JSON.stringify({ start: '08:00', end: '20:00' }) },
    { key: 'cancel_window_minutes', value: JSON.stringify(10) },
    { key: 'store', value: JSON.stringify({ name: 'Bright Look Homes', email: 'hello@brightlookhomes.in', address: 'Nizamabad, Telangana' }) },
  ]);

  // ---------- one demo delivered order ----------
  const v1 = await knex('variants').first();
  const prod1 = await knex('products').where({ id: v1.product_id }).first();
  const [o] = await knex('orders')
    .insert({
      order_no: 'BR-DEMO-0001', user_id: customer.id, warehouse_id: whs[1].id,
      address: JSON.stringify({ line1: '12, Road No. 2, Khaleelwadi', city: 'Nizamabad', pincode: '503002' }),
      status: 'delivered', subtotal: Number(v1.price) * 5, discount: 0, delivery_fee: 199, tax: 0,
      total: Number(v1.price) * 5 + 199, cashback: +(Number(v1.price) * 5 * 0.01).toFixed(2),
      payment_method: 'cod', payment_status: 'paid', eta_minutes: 60, delivered_at: knex.fn.now(),
    })
    .returning('*');
  await knex('order_items').insert({
    order_id: o.id, variant_id: v1.id, product_id: prod1.id, title: prod1.title, variant_title: v1.title,
    qty: 5, unit_price: v1.price, line_total: Number(v1.price) * 5, gst_rate: v1.gst_rate,
  });
  await knex('order_events').insert([
    { order_id: o.id, status: 'placed', actor: 'customer' },
    { order_id: o.id, status: 'delivered', actor: 'rider' },
  ]);
  await knex('wallet_transactions').insert({ user_id: customer.id, amount: o.cashback, type: 'cashback', order_id: o.id, note: '1% cashback' });

  console.log('Seeded. Admin: admin@buildrun.test / Admin@123 | Customer phone: 9999999999 (OTP 123456 in dev)');
};
