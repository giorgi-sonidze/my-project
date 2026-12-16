const db = require('../../db');

async function findByEmail(email) {
  const [rows] = await db.query('SELECT * FROM admin WHERE email = ?', [email]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await db.query(
    'SELECT id, name, email, created_at FROM admin WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

async function create({ name, email, passwordHash }) {
  const [result] = await db.query(
    'INSERT INTO admin (name, email, password_hash) VALUES (?, ?, ?)',
    [name, email, passwordHash]
  );

  return {
    id: result.insertId,
    name,
    email,
  };
}

module.exports = {
  findByEmail,
  findById,
  create,
};