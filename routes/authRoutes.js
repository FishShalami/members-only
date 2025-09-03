const express = require("express");
const router = express.Router();

const {
  getSignUp,
  postSignUp,
  postLogIn,
  getAfterLogIn,
} = require("../controllers/authController");

const { signUpValidators } = require("../validators/authValidators");
const { secretMessageValidator } = require("../validators/secretMessage");
const { ensureAuth } = require("../middleware/authGuards");

router.get("/sign-up", getSignUp);

router.post("/sign-up", signUpValidators, secretMessageValidator, postSignUp);

router.post("/log-in", postLogIn);

router.get("/after-login", ensureAuth, getAfterLogIn);

module.exports = router;
