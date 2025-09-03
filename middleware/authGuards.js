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

module.exports = { ensureAuth, ensureMember, ensureAdmin };
