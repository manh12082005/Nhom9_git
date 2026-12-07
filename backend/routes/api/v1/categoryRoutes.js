const express = require("express");
const categoryController = require("../../../controllers/categoryController");

const router = express.Router();

router.get("/active", categoryController.getActiveCategories);

module.exports = router;
