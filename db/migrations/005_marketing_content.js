exports.up = async (knex) => {
  await knex.schema.createTable('banners', (t) => {
    t.increments('id');
    t.string('placement', 20).notNullable().defaultTo('home_tile'); // home_hero | home_tile
    t.string('title').notNullable();
    t.string('subtitle');
    t.string('cta_label').defaultTo('Shop Now');
    t.string('link').notNullable();
    t.string('image_url');
    t.string('bg_color', 20);
    t.integer('position').notNullable().defaultTo(0);
    t.boolean('is_active').notNullable().defaultTo(true);
    t.timestamp('starts_at');
    t.timestamp('ends_at');
  });

  await knex.schema.createTable('content_pages', (t) => {
    t.increments('id');
    t.string('slug').notNullable().unique(); // about-us, contact, refund-policy ...
    t.string('type', 12).notNullable().defaultTo('page'); // page | policy
    t.string('title').notNullable();
    t.text('body').notNullable();
    t.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('faqs', (t) => {
    t.increments('id');
    t.string('topic', 40).notNullable();
    t.string('question').notNullable();
    t.text('answer').notNullable();
    t.integer('position').notNullable().defaultTo(0);
    t.boolean('is_active').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('articles', (t) => {
    t.increments('id');
    t.string('slug').notNullable().unique();
    t.string('title').notNullable();
    t.string('category', 40).notNullable();
    t.string('summary', 500);
    t.text('body').notNullable();
    t.string('cover_url');
    t.boolean('is_published').notNullable().defaultTo(true);
    t.timestamp('published_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('price_list_pages', (t) => {
    t.increments('id');
    t.string('slug').notNullable().unique();
    t.string('title').notNullable();
    t.string('group_name', 40).notNullable();
    t.string('category_slug'); // links to a collection to list live prices
    t.string('brand_slug');
  });

  await knex.schema.createTable('testimonials', (t) => {
    t.increments('id');
    t.string('name').notNullable();
    t.string('role');
    t.text('quote');
    t.string('video_url');
    t.integer('position').notNullable().defaultTo(0);
    t.boolean('is_active').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('calculator_rates', (t) => {
    t.increments('id');
    t.string('state').notNullable();
    t.string('city').notNullable();
    t.string('item', 40).notNullable(); // cement, steel, sand, tiles, paint, electrical, plumbing, labour
    t.decimal('rate_per_sqft', 10, 2).notNullable();
    t.unique(['state', 'city', 'item']);
  });

  await knex.schema.createTable('support_tickets', (t) => {
    t.increments('id');
    t.integer('user_id').references('users.id').onDelete('SET NULL');
    t.integer('order_id').references('orders.id').onDelete('SET NULL');
    t.string('name');
    t.string('contact');
    t.string('subject').notNullable();
    t.text('message');
    t.string('status', 12).notNullable().defaultTo('open'); // open | in_progress | closed
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('newsletter_subscribers', (t) => {
    t.increments('id');
    t.string('email').notNullable().unique();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('settings', (t) => {
    t.string('key').primary();
    t.jsonb('value').notNullable();
  });

  await knex.schema.createTable('audit_logs', (t) => {
    t.increments('id');
    t.integer('admin_id').references('users.id').onDelete('SET NULL');
    t.string('action', 60).notNullable();
    t.string('entity', 40);
    t.string('entity_id', 40);
    t.jsonb('diff');
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });
};

exports.down = async (knex) => {
  for (const t of ['audit_logs', 'settings', 'newsletter_subscribers', 'support_tickets', 'calculator_rates', 'testimonials', 'price_list_pages', 'articles', 'faqs', 'content_pages', 'banners'])
    await knex.schema.dropTableIfExists(t);
};
