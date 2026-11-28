exports.up = async (knex) => {
  await knex.schema.createTable('brands', (t) => {
    t.increments('id');
    t.string('name').notNullable().unique();
    t.string('slug').notNullable().unique();
    t.string('logo_url');
  });

  // Categories double as storefront "collections" (handle = slug) and the mega-menu tree.
  await knex.schema.createTable('categories', (t) => {
    t.increments('id');
    t.integer('parent_id').references('categories.id').onDelete('SET NULL');
    t.string('name').notNullable();
    t.string('slug').notNullable().unique();
    t.string('icon', 10);
    t.string('image_url');
    t.string('seo_title');
    t.text('seo_description');
    t.integer('position').notNullable().defaultTo(0);
    t.boolean('show_in_menu').notNullable().defaultTo(true);
    t.boolean('is_active').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('products', (t) => {
    t.increments('id');
    t.string('handle').notNullable().unique();
    t.string('title').notNullable();
    t.integer('brand_id').references('brands.id').onDelete('SET NULL');
    t.text('description');
    t.jsonb('highlights').notNullable().defaultTo('[]'); // ["Type: ...", ...]
    t.jsonb('specs').notNullable().defaultTo('{}'); // technical specification table
    t.jsonb('faqs').notNullable().defaultTo('[]'); // [{q,a}]
    t.jsonb('options').notNullable().defaultTo('[]'); // [{name:'Size', values:['1 Sqmm']}]
    t.jsonb('attributes').notNullable().defaultTo('{}'); // filter facets: {Type:'PPC', Grade:'53'}
    t.jsonb('tags').notNullable().defaultTo('[]'); // ["Fewer cracks"]
    t.string('spec_tag'); // card key-spec chip
    t.string('sold_label'); // "2.0 Lakh+ sold"
    t.boolean('is_new').notNullable().defaultTo(false);
    t.boolean('is_deal').notNullable().defaultTo(false);
    t.string('status', 12).notNullable().defaultTo('active'); // active | draft | archived
    t.string('seo_title');
    t.text('seo_description');
    t.integer('popularity').notNullable().defaultTo(0);
    t.timestamps(true, true);
    t.index('brand_id');
    t.index('status');
  });

  await knex.schema.createTable('product_categories', (t) => {
    t.integer('product_id').notNullable().references('products.id').onDelete('CASCADE');
    t.integer('category_id').notNullable().references('categories.id').onDelete('CASCADE');
    t.primary(['product_id', 'category_id']);
  });

  await knex.schema.createTable('variants', (t) => {
    t.increments('id');
    t.integer('product_id').notNullable().references('products.id').onDelete('CASCADE');
    t.string('sku').notNullable().unique();
    t.string('title'); // "1.5 Sqmm / Red"
    t.jsonb('option_values').notNullable().defaultTo('{}'); // {Size:'1.5 Sqmm', Colour:'Red'}
    t.decimal('mrp', 12, 2).notNullable();
    t.decimal('price', 12, 2).notNullable();
    t.decimal('gst_rate', 5, 2).notNullable().defaultTo(18);
    t.string('pack_size');
    t.decimal('weight_kg', 10, 3);
    t.string('image_url');
    t.boolean('is_active').notNullable().defaultTo(true);
    t.integer('position').notNullable().defaultTo(0);
    t.index('product_id');
  });

  await knex.schema.createTable('bulk_prices', (t) => {
    t.increments('id');
    t.integer('variant_id').notNullable().references('variants.id').onDelete('CASCADE');
    t.integer('min_qty').notNullable();
    t.decimal('price', 12, 2).notNullable();
    t.unique(['variant_id', 'min_qty']);
  });

  await knex.schema.createTable('product_images', (t) => {
    t.increments('id');
    t.integer('product_id').notNullable().references('products.id').onDelete('CASCADE');
    t.integer('variant_id').references('variants.id').onDelete('SET NULL');
    t.string('url').notNullable();
    t.integer('position').notNullable().defaultTo(0);
  });
};

exports.down = async (knex) => {
  for (const t of ['product_images', 'bulk_prices', 'variants', 'product_categories', 'products', 'categories', 'brands'])
    await knex.schema.dropTableIfExists(t);
};
