const mysql = require('mysql2/promise');
require('dotenv').config();

const missing = [];
if (!process.env.DB_USER) missing.push('DB_USER');
if (!process.env.DB_NAME) missing.push('DB_NAME');
if (process.env.DB_PASSWORD === undefined) missing.push('DB_PASSWORD');

if (missing.length > 0) {
  throw new Error(
    `Missing required database configuration: ${missing.join(', ')}. ` +
    'Copy server/.env.example to server/.env and fill in the values.'
  );
}

if (!process.env.DB_PASSWORD && process.env.NODE_ENV !== 'test') {
  throw new Error(
    'DB_PASSWORD is empty. An empty database password is only allowed when NODE_ENV=test.'
  );
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true,
});

module.exports = pool;
