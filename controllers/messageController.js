const { pool } = require("../db/pool");
const { validationResult } = require("express-validator");
const { deleteMessageById } = require("../db/queries");

const getNewMessage = (req, res) => {
  res.render("new-message", { values: {}, errors: [] });
};

const postNewMessage = async (req, res, next) => {
  const errors = validationResult(req);

  const valueForView = {
    ...req.body,
  };

  if (!errors.isEmpty()) {
    return res.status(400).render("new-message", {
      errors: errors.array(),
      values: valueForView,
    });
  }

  try {
    await pool.query(
      "INSERT INTO messages (user_id, message_title, message_text) VALUES ($1, $2, $3)",
      [req.user.user_id, req.body.message_title, req.body.message_body]
    );

    res.redirect("/");
  } catch (error) {
    console.error(error);
    next(error);
  }
};

const postDeleteMessage = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).send("Bad id");

    const deleted = await deleteMessageById(id);
    if (deleted === 0) {
      return res.status(404).send("Message not found");
    }
    const back = req.get("Referer") || "/";
    return res.redirect(back);
  } catch (err) {
    next(err);
  }
};

module.exports = { getNewMessage, postNewMessage, postDeleteMessage };
