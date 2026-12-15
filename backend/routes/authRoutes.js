const express = require("express");
const {
    register,
    sendRegisterOtpHandler,
    verifyRegisterOtpHandler,
    sendForgotPasswordOtpHandler,
    verifyForgotPasswordOtpHandler,
    resetPasswordHandler,
    login,
    loginWithGoogle,
    getCurrentSession,
    logout
} = require("../controllers/authController");
const { authenticate } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/register/send-otp", sendRegisterOtpHandler);
router.post("/register/verify-otp", verifyRegisterOtpHandler);
router.post("/forgot-password/send-otp", sendForgotPasswordOtpHandler);
router.post("/forgot-password/verify-otp", verifyForgotPasswordOtpHandler);
router.post("/forgot-password/reset", resetPasswordHandler);
router.post("/login", login);
router.post("/google", loginWithGoogle);
router.post("/logout", logout);
router.get("/me", authenticate, getCurrentSession);

module.exports = router;
