const express = require("express");
const {
    changePassword,
    getProfile,
    updateProfile
} = require("../controllers/accountController");
const {
    authenticate,
    requireRole
} = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate, requireRole("CUSTOMER"));

router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.patch("/password", changePassword);

module.exports = router;
