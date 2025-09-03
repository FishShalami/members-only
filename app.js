const path = require("node:path");
const express = require("express");
const session = require("express-session");
const passport = require("passport");
const { pool } = require("./db/pool");
const PgSession = require("connect-pg-simple")(session);

const authRoutes = require("./routes/authRoutes");
const pageRoutes = require("./routes/pageRoutes");
const messageRoutes = require("./routes/messageRoutes");

const app = express();
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

// Serve static files (CSS/JS/images)
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: process.env.SESSION_SECRET,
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

//--- ROUTERS ---//

app.use("/", authRoutes);
app.use("/", pageRoutes);
app.use("/", messageRoutes);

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
