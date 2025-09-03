const { getAllMessages } = require("../db/queries");

const getHomePage = async (req, res, next) => {
  try {
    const canSeeAuthor =
      typeof req.isAuthenticated === "function" &&
      req.isAuthenticated() &&
      req.user?.member_status === true;

    const isAdmin = req.user?.admin === true;

    const messages = await getAllMessages({
      includeAuthor: canSeeAuthor,
    });

    res.render("index", { messages, canSeeAuthor, isAdmin });
  } catch (err) {
    next(err);
  }
};

const getWelcomePage = (req, res) => {
  // 1) read payload
  const payload = req.session.signup;
  const loginFailed = req.query.login === "fail";
  // 2) if missing, redirect home
  if (!payload) {
    return res.render("welcome-guest", {
      first_name: "Friend",
      error: loginFailed ? "Invalid credentials" : undefined,
    });
  }
  // 3) delete req.session.signup
  delete req.session.signup;
  // 4) branch on memberStatus and render the right view, passing { first_name }
  if (payload.memberStatus) {
    return res.render("welcome-member", {
      first_name: payload.first_name,
      error: loginFailed ? "Invalid credentials" : undefined,
    });
  } else {
    return res.render("welcome-guest", {
      first_name: payload.first_name,
      error: loginFailed ? "Invalid credentials" : undefined,
    });
  }
};

const getGuestPage = (req, res) => {
  res.render("guest-page", { first_name: req.user.first_name });
};

const getMemberPage = (req, res) => {
  res.render("member-page", { first_name: req.user.first_name });
};

module.exports = { getHomePage, getWelcomePage, getGuestPage, getMemberPage };
