const express = require("express");
const productController = require("../controllers/publicCatalogController");

const router = express.Router();

router.get("/", productController.getCatalog);
router.get("/:id", productController.getProductDetail);

module.exports = router;
