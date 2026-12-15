const express = require("express");
const { authenticate, requireRole } = require("../middlewares/authMiddleware");
const customFlowerRequestController = require("../controllers/customFlowerRequestController");

const router = express.Router();

router.use(authenticate, requireRole("CUSTOMER"));
router.get("/available-flowers", customFlowerRequestController.getAvailableFlowers);
router.post("/", customFlowerRequestController.createRequest);
router.get("/my-requests", customFlowerRequestController.getMyRequests);
router.get("/my-requests/:id", customFlowerRequestController.getMyRequestById);

module.exports = router;
