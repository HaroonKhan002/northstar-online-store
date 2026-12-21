const mysql = require("mysql2/promise");
require("dotenv").config();

// A connection pool reuses database connections.
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "ecommerce_store",
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = pool;
