const { body } = require("express-validator");

const secretMessageValidator = [
  body("code_word")
    // .trim()
    // .notEmpty()
    // .withMessage("You must enter a guess!")
    // .isLength({ min: 3 })
    // .withMessage("Too few characters!")
    // .isLength({ max: 5 })
    // .withMessage("Too many characters!")
    .customSanitizer((value, { req }) => {
      const guess = (value ?? "").toString();
      const correct = guess.toLowerCase() === "good";
      return { correct };
    }),
];

module.exports = { secretMessageValidator };
