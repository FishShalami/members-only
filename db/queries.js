const { pool } = require("../db/pool");

async function getAllMessages() {
  const { rows } = await pool.query(
    `SELECT user_id, to_char("timestamp", 'Dy Mon DD YYYY HH24:MI:SS') AS posted_at, message_title, message_text FROM messages ORDER BY timestamp DESC`
  );
  return rows;
}

module.exports = { getAllMessages };
