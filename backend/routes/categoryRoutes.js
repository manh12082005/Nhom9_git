const express = require("express");
const productController = require("../controllers/publicCatalogController");

const router = express.Router();

router.get("/", productController.getCategories);

module.exports = router;
