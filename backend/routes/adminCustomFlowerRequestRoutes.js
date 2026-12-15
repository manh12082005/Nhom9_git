const express = require("express");
const authenticateMiddleware = require("../middleware/authenticateMiddleware");
const authorizeAdminMiddleware = require("../middleware/authorizeAdminMiddleware");
const customFlowerRequestController = require("../controllers/customFlowerRequestController");

const router = express.Router();

router.use(authenticateMiddleware, authorizeAdminMiddleware);
router.get("/", customFlowerRequestController.getAdminRequests);
router.get("/:id", customFlowerRequestController.getAdminRequestById);
router.patch("/:id/status", customFlowerRequestController.updateRequestStatus);

module.exports = router;
