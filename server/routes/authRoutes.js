// routes/authRoutes.js
// Maps authentication URLs to controller functions.
// Both endpoints are public because users don't have a JWT yet.

const express = require("express");
const { register, login } = require("../controllers/authController");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

module.exports = router;
