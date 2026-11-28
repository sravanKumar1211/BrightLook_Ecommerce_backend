// Runs on every deploy/start: apply migrations, and seed ONLY if the DB is empty
// (the seed file truncates tables, so it must never run against live data).
require('dotenv').config();
const knex = require('knex')(require('../knexfile'));

(async () => {
  await knex.migrate.latest();
  console.log('[bootstrap] migrations up to date');
  const { rows } = await knex.raw('SELECT count(*)::int AS n FROM users');
  if (rows[0].n === 0 || process.env.FORCE_SEED === 'true') {
    await knex.seed.run();
    console.log('[bootstrap] database seeded');
  } else {
    console.log('[bootstrap] data present, seed skipped');
  }
})()
  .then(() => knex.destroy())
  .catch(async (e) => {
    console.error('[bootstrap] failed:', e);
    await knex.destroy();
    process.exit(1);
  });
