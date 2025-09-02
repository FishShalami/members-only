const { body } = require("express-validator");

const signUpValidators = [
  body("first_name")
    .trim()
    .notEmpty()
    .withMessage("First name is required.")
    .isLength({ max: 80 })
    .withMessage("First name must be under 80 chars.")
    .escape(),

  body("last_name")
    .trim()
    .notEmpty()
    .withMessage("Last name is required.")
    .isLength({ max: 80 })
    .withMessage("Last name must be under 80 chars.")
    .escape(),

  body("username")
    .trim()
    .isEmail()
    .withMessage("Please enter a valid email address."),
  // Optional uniqueness check (see Step 7 for DB version)

  body("password")
    .isLength({ min: 4 })
    .withMessage("Password must be at least 4 characters.")
    .matches(/[a-z]/)
    .withMessage("Password must include a lowercase letter."),

  // Optional: confirm password field named "password2"
  body("confirm_password").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match.");
    }
    return true;
  }),

  // Convert checkbox/radio “on”/“true” to boolean
  body("admin_yn").toBoolean(),

  body("membership_status").toBoolean(),
];

module.exports = { signUpValidators };
