const { pool } = require("../db/pool");
const { validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const passport = require("passport");

const getSignUp = (req, res) => {
  res.render("sign-up-form", { values: {}, errors: [] });
};

const postSignUp = async (req, res, next) => {
  const errors = validationResult(req);

  const valueForView = {
    ...req.body,
  };

  if (!errors.isEmpty()) {
    return res.status(400).render("sign-up-form", {
      errors: errors.array(),
      values: valueForView,
    });
  }

  try {
    const memberStatus = Boolean(req.body?.code_word?.correct);
    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    await pool.query(
      "INSERT INTO users (first_name, last_name, username, password, admin,member_status) VALUES ($1, $2, $3, $4, $5, $6)",
      [
        req.body.first_name,
        req.body.last_name,
        req.body.username,
        hashedPassword,
        req.body.admin_yn,
        memberStatus,
      ]
    );
    req.session.signup = {
      memberStatus: Boolean(req.body?.code_word?.correct),
      first_name: req.body.first_name, // <-- match your EJS variable
    };
    res.redirect("/welcome");
  } catch (error) {
    console.error(error);
    next(error);
  }
};

const postLogIn = (req, res, next) => {
  const returnTo = req.body.returnTo || "/";

  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      // failed login → go back to the page that rendered the form
      return res.redirect(returnTo + "?login=fail");
    }
    req.logIn(user, (err) => {
      if (err) return next(err);
      return res.redirect("/after-login");
    });
  })(req, res, next); // <-- invoke the authenticator with req/res/next
};

const getAfterLogIn = (req, res) => {
  console.log("after-login user:", {
    id: req.user.user_id,
    username: req.user.username,
    member_status: req.user.member_status,
    type: typeof req.user.member_status,
  });
  if (req.user.member_status) {
    return res.redirect("/member-page");
  } else {
    return res.redirect("/guest-page");
  }
};

module.exports = { getSignUp, postSignUp, postLogIn, getAfterLogIn };
