exports.up = async (knex) => {
  await knex.schema.createTable('coupons', (t) => {
    t.increments('id');
    t.string('code').notNullable().unique();
    t.string('description');
    t.string('type', 10).notNullable().defaultTo('percent'); // percent | flat
    t.decimal('value', 10, 2).notNullable();
    t.decimal('min_order', 12, 2).notNullable().defaultTo(0);
    t.decimal('max_discount', 12, 2);
    t.timestamp('starts_at');
    t.timestamp('ends_at');
    t.integer('usage_limit');
    t.integer('used_count').notNullable().defaultTo(0);
    t.boolean('is_active').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('orders', (t) => {
    t.increments('id');
    t.string('order_no').notNullable().unique();
    t.integer('user_id').notNullable().references('users.id');
    t.integer('warehouse_id').references('warehouses.id');
    t.jsonb('address').notNullable(); // snapshot
    // placed | confirmed | packed | out_for_delivery | delivered | cancelled | returned
    t.string('status', 20).notNullable().defaultTo('placed');
    t.decimal('subtotal', 12, 2).notNullable();
    t.decimal('discount', 12, 2).notNullable().defaultTo(0);
    t.decimal('delivery_fee', 12, 2).notNullable().defaultTo(0);
    t.decimal('wallet_used', 12, 2).notNullable().defaultTo(0);
    t.decimal('tax', 12, 2).notNullable().defaultTo(0); // GST included in price (informational)
    t.decimal('total', 12, 2).notNullable();
    t.decimal('cashback', 12, 2).notNullable().defaultTo(0);
    t.string('coupon_code');
    t.string('payment_method', 10).notNullable(); // cod | online
    t.string('payment_status', 12).notNullable().defaultTo('pending'); // pending | paid | refunded
    t.string('delivery_type', 12).notNullable().defaultTo('asap'); // asap | scheduled | next_day
    t.timestamp('slot_start');
    t.timestamp('slot_end');
    t.integer('eta_minutes');
    t.text('notes');
    t.timestamp('placed_at').notNullable().defaultTo(knex.fn.now());
    t.timestamp('delivered_at');
    t.timestamp('cancelled_at');
    t.index(['user_id', 'placed_at']);
    t.index('status');
  });

  await knex.schema.createTable('order_items', (t) => {
    t.increments('id');
    t.integer('order_id').notNullable().references('orders.id').onDelete('CASCADE');
    t.integer('variant_id').notNullable().references('variants.id');
    t.integer('product_id').notNullable().references('products.id');
    t.string('title').notNullable();
    t.string('variant_title');
    t.string('image_url');
    t.integer('qty').notNullable();
    t.decimal('unit_price', 12, 2).notNullable();
    t.decimal('line_total', 12, 2).notNullable();
    t.decimal('gst_rate', 5, 2).notNullable().defaultTo(18);
  });

  await knex.schema.createTable('order_events', (t) => {
    t.increments('id');
    t.integer('order_id').notNullable().references('orders.id').onDelete('CASCADE');
    t.string('status', 20).notNullable();
    t.string('note');
    t.string('actor', 40);
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('payments', (t) => {
    t.increments('id');
    t.integer('order_id').notNullable().references('orders.id').onDelete('CASCADE');
    t.string('gateway', 20).notNullable();
    t.string('gateway_ref');
    t.decimal('amount', 12, 2).notNullable();
    t.string('status', 12).notNullable();
    t.jsonb('raw').defaultTo('{}');
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('deliveries', (t) => {
    t.increments('id');
    t.integer('order_id').notNullable().unique().references('orders.id').onDelete('CASCADE');
    t.integer('rider_id').references('riders.id').onDelete('SET NULL');
    t.string('status', 20).notNullable().defaultTo('assigned');
    t.string('delivery_otp', 6);
    t.timestamp('picked_at');
    t.timestamp('delivered_at');
  });

  await knex.schema.createTable('returns', (t) => {
    t.increments('id');
    t.integer('order_id').notNullable().references('orders.id').onDelete('CASCADE');
    t.integer('order_item_id').references('order_items.id').onDelete('SET NULL');
    t.string('reason').notNullable(); // quality | damaged | missing
    t.text('details');
    t.string('status', 12).notNullable().defaultTo('requested'); // requested | approved | rejected | refunded
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('wallet_transactions', (t) => {
    t.increments('id');
    t.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    t.decimal('amount', 12, 2).notNullable(); // +credit / -debit
    t.string('type', 20).notNullable(); // cashback | order_payment | refund | adjustment
    t.integer('order_id').references('orders.id').onDelete('SET NULL');
    t.string('note');
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });
};

exports.down = async (knex) => {
  for (const t of ['wallet_transactions', 'returns', 'deliveries', 'payments', 'order_events', 'order_items', 'orders', 'coupons'])
    await knex.schema.dropTableIfExists(t);
};
