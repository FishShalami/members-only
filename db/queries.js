const { pool } = require("../db/pool");

async function getAllMessages({ includeAuthor = false } = {}) {
  if (includeAuthor) {
    const { rows } = await pool.query(`
      SELECT
        m.message_id,
        m.message_title,
        m.message_text,
        to_char(m."timestamp", 'Dy Mon DD YYYY HH24:MI:SS') AS posted_at,
        COALESCE(u.first_name, '') AS author_first,
        COALESCE(u.last_name, '')  AS author_last
      FROM messages m
      LEFT JOIN users u ON u.user_id = m.user_id
      ORDER BY m."timestamp" DESC
    `);
    return rows;
  } else {
    const { rows } = await pool.query(`
      SELECT
        m.message_id,
        m.message_title,
        m.message_text,
        to_char(m."timestamp", 'Dy Mon DD YYYY HH24:MI:SS') AS posted_at
      FROM messages m
      ORDER BY m."timestamp" DESC
    `);
    return rows;
  }
}

async function deleteMessageById(messageId) {
  const { rowCount } = await pool.query(
    `DELETE FROM messages WHERE message_id = $1`,
    [messageId]
  );
  return rowCount; // 1 if deleted, 0 if not found
}

module.exports = { getAllMessages, deleteMessageById };
