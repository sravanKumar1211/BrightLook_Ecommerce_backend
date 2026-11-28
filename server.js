require('dotenv').config();
const app = require('./src/app');
const { pool } = require('./src/config/db');

const port = process.env.PORT || 5000;
pool
  .query('SELECT 1')
  .then(() => app.listen(port, '0.0.0.0', () => console.log(`API running on http://localhost:${port}`)))
  .catch((e) => {
    console.error('Cannot connect to Postgres:', e.message);
    process.exit(1);
  });
