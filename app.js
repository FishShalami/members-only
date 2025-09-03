const path = require("node:path");
const express = require("express");
const session = require("express-session");
const { validationResult } = require("express-validator");
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const { pool } = require("./db/pool");
const routes = require("./routes");
// const { env } = require("node:process");
// const { log } = require("node:console");
const bcrypt = require("bcryptjs");
const { signUpValidators } = require("./validators/authValidators");
const { secretMessageValidator } = require("./validators/secretMessage");
const { newMessageValidator } = require("./validators/newMessageValidator");
const { getAllMessages, deleteMessageById } = require("./db/queries");
const PgSession = require("connect-pg-simple")(session);

const app = express();
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(
  session({
    secret: "dolphin",
    resave: false,
    saveUninitialized: false,
    store: new PgSession({
      pool,
      tableName: "session",
      createTableIfMissing: true,
    }),
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // Equals 1 day (1 day * 24 hr/1 day * 60 min/1 hr * 60 sec/1 min * 1000 ms / 1 sec)
    },
  })
);

require("./db/passport");

app.use(passport.initialize());
app.use(passport.session());
app.use(express.urlencoded({ extended: false }));

//---HELPER FUNCTIONS---//
function ensureAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  res.redirect("/");
}

function ensureMember(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated() && req.user?.member_status) {
    return next();
  }
  // Not a member → send to guest landing (or 403 if you prefer)
  return res.redirect("/guest-page");
}

function ensureAdmin(req, res, next) {
  if (
    req.isAuthenticated &&
    req.isAuthenticated() &&
    req.user?.admin === true
  ) {
    return next();
  }
  return res.status(403).send("Admins only");
}

//---GET ROUTES---//

app.get("/", async (req, res, next) => {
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
});

app.get("/sign-up", (req, res) => {
  res.render("sign-up-form", { values: {}, errors: [] });
});

app.get("/welcome", (req, res) => {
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
});

app.get("/after-login", ensureAuth, (req, res) => {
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
});

app.get("/guest-page", ensureAuth, (req, res) => {
  res.render("guest-page", { first_name: req.user.first_name });
});

app.get("/member-page", ensureAuth, ensureMember, (req, res) => {
  res.render("member-page", { first_name: req.user.first_name });
});

app.get("/new-message", ensureAuth, (req, res) => {
  res.render("new-message", { values: {}, errors: [] });
});

//---POST ROUTES---//

app.post(
  "/sign-up",
  signUpValidators,
  secretMessageValidator,
  async (req, res, next) => {
    const errors = validationResult(req);

    const valueForView = {
      ...req.body,
    };

    if (!errors.isEmpty()) {
      return res.status(400).render("sign-up-form", {
        errors: errors.array(),
        values: valuesForView,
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
  }
);

app.post("/log-in", (req, res, next) => {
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
});

app.post(
  "/new-message",
  ensureAuth,
  newMessageValidator,
  async (req, res, next) => {
    const errors = validationResult(req);

    const valueForView = {
      ...req.body,
    };

    if (!errors.isEmpty()) {
      return res.status(400).render("new-message", {
        errors: errors.array(),
        values: valuesForView,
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
  }
);

app.post(
  "/messages/:id/delete",
  ensureAuth,
  ensureMember,
  ensureAdmin,
  async (req, res, next) => {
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
  }
);

//---LISTENING---//
const PORT = process.env.PORT || 3000;

app.listen(PORT, (err) => {
  if (err) {
    throw err;
  }
  console.log(`app listening on ${PORT}!`);
});

//---ERROR HANDLING---//
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send("Something went wrong.");
});
