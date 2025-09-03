const express = require("express");
const router = express.Router();
const {
  getHomePage,
  getWelcomePage,
  getGuestPage,
  getMemberPage,
} = require("../controllers/pageController");
const { ensureAuth, ensureMember } = require("../middleware/authGuards");

router.get("/", getHomePage);
router.get("/welcome", getWelcomePage);
router.get("/guest-page", ensureAuth, getGuestPage);
router.get("/member-page", ensureAuth, ensureMember, getMemberPage);

module.exports = router;
