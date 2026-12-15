const db = require('../../db');

async function findAll() {
  const [rows] = await db.query('SELECT * FROM news');
  return rows;
}

async function findById(id) {
  const [rows] = await db.query('SELECT * FROM news WHERE id = ?', [id]);
  return rows[0] || null;
}

async function create({ title, content, imageUrl }) {
  const [result] = await db.query(
    'INSERT INTO news (title, content, image_url) VALUES (?, ?, ?)',
    [title, content, imageUrl]
  );

  return {
    id: result.insertId,
    title,
    content,
    image_url: imageUrl,
  };
}

async function updateById(id, { title, content }) {
  const [result] = await db.query(
    'UPDATE news SET title = ?, content = ? WHERE id = ?',
    [title, content, id]
  );
  return result.affectedRows > 0;
}

async function deleteById(id) {
  const [result] = await db.query('DELETE FROM news WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  create,
  updateById,
  deleteById,
};