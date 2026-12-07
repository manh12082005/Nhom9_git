const STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
};

function OrderStatus({ status }) {
  return (
    <span className="order-status" data-status={status || "unknown"}>
      {STATUS_LABELS[status] || status || "Không xác định"}
    </span>
  );
}

export default OrderStatus;
