const express = require("express");
const aiChatController = require("../controllers/aiChatController");
const { aiGuestSessionMiddleware } = require("../middleware/aiGuestSessionMiddleware");
const { aiRateLimitMiddleware } = require("../middleware/aiRateLimitMiddleware");

const router = express.Router();

router.use(aiGuestSessionMiddleware);
router.post("/conversations", aiChatController.createConversation);
router.get("/conversations", aiChatController.listConversations);
router.get("/conversations/:conversationId/messages", aiChatController.listMessages);
router.post(
    "/conversations/:conversationId/messages",
    aiRateLimitMiddleware,
    aiChatController.sendMessage
);

module.exports = router;
