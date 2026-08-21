const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  registerUser,
  registerNGO,
  login,
  me,
} = require("../controllers/authController");

router.post("/register/user", registerUser);
router.post("/register/ngo", registerNGO);
router.post("/login", login);
router.get("/me", authMiddleware, me);

module.exports = router;
