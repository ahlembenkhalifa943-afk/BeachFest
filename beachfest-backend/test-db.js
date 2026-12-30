
require('dotenv').config();

const pool = require('./config/database');

async function testDatabase() {
  try {
    const result = await pool.query('SELECT NOW() AS current_time');

    console.log('Database connected successfully!');
    console.log('Current time:', result.rows[0].current_time);
  } catch (error) {
    console.error('Database connection failed:', error.message);
  } finally {
    await pool.end();
  }
}

testDatabase();
