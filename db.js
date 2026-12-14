const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// ვამოწმებთ კავშირს გაშვებისთანავე
pool.getConnection((err, connection) => {
  if (err) {
    console.error('ბაზასთან კავშირის შეცდომა:', err.message);
  } else {
    console.log('MySQL ბაზასთან კავშირი წარმატებულია!');
    connection.release();
  }
});

module.exports = pool.promise();