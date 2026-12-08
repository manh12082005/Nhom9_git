const express = require("express");
const {
    register,
    login,
    loginWithGoogle,
    getCurrentSession,
    logout
} = require("../controllers/authController");
const { authenticate } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/google", loginWithGoogle);
router.post("/logout", logout);
router.get("/me", authenticate, getCurrentSession);

module.exports = router;
