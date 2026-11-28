require('dotenv').config();

const connection = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL, ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false } }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'buildrun',
    };

module.exports = {
  client: 'pg',
  connection,
  migrations: { directory: './db/migrations' },
  seeds: { directory: './db/seeds' },
};
