const express = require("express");
const authenticateMiddleware = require("../../../middleware/authenticateMiddleware");
const authorizeAdminMiddleware = require("../../../middleware/authorizeAdminMiddleware");
const categoryController = require("../../../controllers/categoryController");
const productController = require("../../../controllers/productController");
const adminCustomerController = require("../../../controllers/adminCustomerController");
const orderController = require("../../../controllers/orderController");
const adminDashboardController = require("../../../controllers/adminDashboardController");

const router = express.Router();

router.use(authenticateMiddleware, authorizeAdminMiddleware);
router.get("/categories", categoryController.getAdminCategories);
router.post("/categories", categoryController.createCategory);
router.get("/categories/:categoryId", categoryController.getAdminCategory);
router.put("/categories/:categoryId", categoryController.updateCategory);
router.patch("/categories/:categoryId/status", categoryController.updateCategoryStatus);
router.get("/products", productController.getAdminProducts);
router.post("/products", productController.createProduct);
router.get("/products/:productId", productController.getAdminProduct);
router.put("/products/:productId", productController.updateProduct);
router.delete("/products/:productId", productController.deleteProduct);
router.patch("/products/:productId/availability", productController.updateProductAvailability);
router.get("/customers", adminCustomerController.getCustomers);
router.get("/customers/:customerId", adminCustomerController.getCustomer);
router.patch("/customers/:customerId/status", adminCustomerController.updateCustomerStatus);
router.get("/orders", orderController.getAdminOrders);
router.get("/orders/:orderId", orderController.getAdminOrder);
router.patch("/orders/:orderId/status", orderController.updateOrderStatus);
router.get("/dashboard", adminDashboardController.getAdminDashboard);

module.exports = router;
