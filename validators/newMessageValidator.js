const { body } = require("express-validator");

const newMessageValidator = [
  body("message_title")
    .trim()
    .notEmpty()
    .withMessage("Message title is required.")
    .isLength({ max: 100 })
    .withMessage("Title must be under 100 chars.")
    .escape(),

  body("message_body")
    .trim()
    .notEmpty()
    .withMessage("Message body is required!")
    .escape(),
];

module.exports = { newMessageValidator };
