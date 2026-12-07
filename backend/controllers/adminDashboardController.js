const Product = require("../models/Product");
const Order = require("../models/Order");
const User = require("../models/User");
const { sendSuccess } = require("../utils/apiResponse");

const getAdminDashboard = async (_req, res) => {
    const [available, unavailable, orderGroups, activeCustomers, inactiveCustomers] = await Promise.all([
        Product.countDocuments({ availability: "AVAILABLE" }),
        Product.countDocuments({ availability: "UNAVAILABLE" }),
        Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        User.countDocuments({ role: "CUSTOMER", status: "ACTIVE" }),
        User.countDocuments({ role: "CUSTOMER", status: "INACTIVE" })
    ]);

    const orders = { PENDING: 0, CONFIRMED: 0, SHIPPING: 0, COMPLETED: 0, CANCELLED: 0 };
    for (const group of orderGroups) {
        if (Object.hasOwn(orders, group._id)) orders[group._id] = group.count;
    }

    return sendSuccess(res, 200, {
        products: { AVAILABLE: available, UNAVAILABLE: unavailable },
        orders,
        customers: { ACTIVE: activeCustomers, INACTIVE: inactiveCustomers }
    }, { generatedAt: new Date().toISOString() });
};

module.exports = { getAdminDashboard };
