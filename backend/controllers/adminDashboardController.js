const Product = require("../models/Product");
const Order = require("../models/Order");
const User = require("../models/User");
const CustomFlowerRequest = require("../models/CustomFlowerRequest");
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

    let deliveredOrderRevenue = null;
    try {
        const revenueGroups = await Order.aggregate([
            { $match: { status: "COMPLETED" } },
            { $group: { _id: null, total: { $sum: "$totalAmount" } } }
        ]);
        deliveredOrderRevenue = revenueGroups[0]?.total ?? 0;
    } catch (error) {
        console.error("Admin dashboard delivered order revenue metric failed:", error.message);
    }

    let completedCustomRequestValue = null;
    try {
        const customRequestGroups = await CustomFlowerRequest.aggregate([
            { $match: { status: "COMPLETED" } },
            {
                $project: {
                    requestValue: {
                        $sum: {
                            $map: {
                                input: "$items",
                                as: "item",
                                in: { $multiply: ["$$item.unitPrice", "$$item.quantity"] }
                            }
                        }
                    }
                }
            },
            { $group: { _id: null, total: { $sum: "$requestValue" } } }
        ]);
        completedCustomRequestValue = customRequestGroups[0]?.total ?? 0;
    } catch (error) {
        console.error("Admin dashboard completed custom request metric failed:", error.message);
    }

    const totalRevenue = deliveredOrderRevenue === null || completedCustomRequestValue === null
        ? null
        : deliveredOrderRevenue + completedCustomRequestValue;

    let pendingCustomFlowerRequests = null;
    try {
        pendingCustomFlowerRequests = await CustomFlowerRequest.countDocuments({ status: "PENDING" });
    } catch (error) {
        console.error("Admin dashboard custom flower request metric failed:", error.message);
    }

    return sendSuccess(res, 200, {
        products: { AVAILABLE: available, UNAVAILABLE: unavailable },
        orders,
        revenue: {
            deliveredOrders: deliveredOrderRevenue,
            completedCustomRequests: completedCustomRequestValue,
            total: totalRevenue
        },
        customers: { ACTIVE: activeCustomers, INACTIVE: inactiveCustomers },
        customFlowerRequests: { PENDING: pendingCustomFlowerRequests }
    }, { generatedAt: new Date().toISOString() });
};

module.exports = { getAdminDashboard };
