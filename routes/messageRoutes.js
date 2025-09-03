const express = require("express");
const router = express.Router();

const {
  getNewMessage,
  postNewMessage,
  postDeleteMessage,
} = require("../controllers/messageController");

const {
  ensureAuth,
  ensureMember,
  ensureAdmin,
} = require("../middleware/authGuards");

const { newMessageValidator } = require("../validators/newMessageValidator");

router.get("/new-message", ensureAuth, getNewMessage);
router.post("/new-message", ensureAuth, newMessageValidator, postNewMessage);
router.post(
  "/messages/:id/delete",
  ensureAuth,
  ensureMember,
  ensureAdmin,
  postDeleteMessage
);

module.exports = router;
