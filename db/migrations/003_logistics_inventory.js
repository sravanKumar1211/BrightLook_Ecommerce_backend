exports.up = async (knex) => {
  await knex.schema.createTable('warehouses', (t) => {
    t.increments('id');
    t.string('name').notNullable();
    t.string('address');
    t.decimal('lat', 9, 6);
    t.decimal('lng', 9, 6);
    t.boolean('is_active').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('pincodes', (t) => {
    t.string('pincode', 6).primary();
    t.string('area');
    t.string('city').notNullable().defaultTo('Nizamabad');
    t.string('state').notNullable().defaultTo('Telangana');
    t.integer('warehouse_id').references('warehouses.id').onDelete('SET NULL');
    t.integer('eta_minutes').notNullable().defaultTo(60); // 60 | 90 | 120
    t.boolean('is_serviceable').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('inventory', (t) => {
    t.increments('id');
    t.integer('warehouse_id').notNullable().references('warehouses.id').onDelete('CASCADE');
    t.integer('variant_id').notNullable().references('variants.id').onDelete('CASCADE');
    t.integer('qty_on_hand').notNullable().defaultTo(0);
    t.integer('qty_reserved').notNullable().defaultTo(0);
    t.integer('reorder_level').notNullable().defaultTo(10);
    t.unique(['warehouse_id', 'variant_id']);
  });

  await knex.schema.createTable('stock_movements', (t) => {
    t.increments('id');
    t.integer('warehouse_id').notNullable().references('warehouses.id');
    t.integer('variant_id').notNullable().references('variants.id').onDelete('CASCADE');
    t.integer('delta').notNullable();
    t.string('reason', 30).notNullable(); // purchase | sale | adjustment | return | cancel
    t.integer('ref_id');
    t.integer('created_by').references('users.id');
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('riders', (t) => {
    t.increments('id');
    t.string('name').notNullable();
    t.string('phone', 15).notNullable();
    t.string('vehicle', 40);
    t.integer('warehouse_id').references('warehouses.id').onDelete('SET NULL');
    t.string('status', 12).notNullable().defaultTo('available'); // available | busy | offline
  });
};

exports.down = async (knex) => {
  for (const t of ['riders', 'stock_movements', 'inventory', 'pincodes', 'warehouses']) await knex.schema.dropTableIfExists(t);
};
