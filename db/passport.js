const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const bcrypt = require("bcryptjs");
const { pool } = require("../db/pool");

// --- PASSPORT CONFIG --- //
passport.use(
  new LocalStrategy(
    {
      usernameField: "username", // your login form field name
      passwordField: "password",
    },
    async (username, password, done) => {
      try {
        // 1) Look up user by username (email)
        const { rows } = await pool.query(
          `SELECT
             user_id,
             first_name,
             last_name,
             username,
             password AS password_hash,
             admin,
             member_status
           FROM users
           WHERE username = $1`,
          [username]
        );

        if (rows.length === 0) {
          // Avoid leaking which field was wrong
          return done(null, false, { message: "Invalid credentials" });
        }

        const user = rows[0];

        // 2) Compare password
        const ok = await bcrypt.compare(password, user.password_hash);
        if (!ok) {
          return done(null, false, { message: "Invalid credentials" });
        }

        // 3) Never keep the hash on the user object
        delete user.password_hash;

        // 4) Success
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

// How the user is stored in the session cookie (by id)
passport.serializeUser((user, done) => {
  done(null, user.user_id);
});

// How the full user is rehydrated on every request
passport.deserializeUser(async (id, done) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         user_id,
         first_name,
         last_name,
         username,
         admin,
         member_status
       FROM users
       WHERE user_id = $1`,
      [id]
    );

    if (rows.length === 0) return done(null, false);

    const user = rows[0];

    return done(null, user); // becomes req.user
  } catch (err) {
    return done(err);
  }
});
