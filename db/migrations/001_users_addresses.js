exports.up = async (knex) => {
  await knex.schema.createTable('users', (t) => {
    t.increments('id');
    t.string('phone', 15).unique();
    t.string('email').unique();
    t.string('name');
    t.string('password_hash');
    // customer | admin | ops | catalog | support | finance
    t.string('role', 20).notNullable().defaultTo('customer');
    t.boolean('is_blocked').notNullable().defaultTo(false);
    t.timestamps(true, true);
  });

  await knex.schema.createTable('addresses', (t) => {
    t.increments('id');
    t.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    t.string('label', 30).defaultTo('Site');
    t.string('contact_name');
    t.string('contact_phone', 15);
    t.string('line1').notNullable();
    t.string('line2');
    t.string('city').notNullable().defaultTo('Nizamabad');
    t.string('state').notNullable().defaultTo('Telangana');
    t.string('pincode', 6).notNullable();
    t.decimal('lat', 9, 6);
    t.decimal('lng', 9, 6);
    t.boolean('is_default').notNullable().defaultTo(false);
    t.timestamps(true, true);
  });

  await knex.schema.createTable('otp_codes', (t) => {
    t.increments('id');
    t.string('phone', 15).notNullable().index();
    t.string('code_hash').notNullable();
    t.timestamp('expires_at').notNullable();
    t.boolean('used').notNullable().defaultTo(false);
    t.timestamps(true, true);
  });
};

exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('otp_codes');
  await knex.schema.dropTableIfExists('addresses');
  await knex.schema.dropTableIfExists('users');
};
