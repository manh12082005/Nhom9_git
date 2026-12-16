const express = require("express");
const { authenticate, requireRole } = require("../middlewares/authMiddleware");
const customFlowerRequestController = require("../controllers/customFlowerRequestController");

const router = express.Router();

router.use(authenticate, requireRole("CUSTOMER"));
router.get("/available-flowers", customFlowerRequestController.getAvailableFlowers);
router.post("/", customFlowerRequestController.createRequest);
router.get("/my-requests", customFlowerRequestController.getMyRequests);
router.get("/my-requests/:id", customFlowerRequestController.getMyRequestById);
router.patch("/my-requests/:id/cancel", customFlowerRequestController.cancelMyRequest);
router.patch("/my-requests/:id/received", customFlowerRequestController.confirmMyRequestReceived);

module.exports = router;
