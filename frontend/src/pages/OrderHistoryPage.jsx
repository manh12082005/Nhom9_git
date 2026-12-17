import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import OrderStatus from "../components/OrderStatus";
import CustomerOrderActions from "../components/CustomerOrderActions";
import RequestStatusBadge from "../components/custom-flower-order/RequestStatusBadge";
import CustomerRequestActions from "../components/custom-flower-order/CustomerRequestActions";
import { fetchOrders } from "../services/orderService";
import { getMyCustomFlowerRequests } from "../services/customFlowerRequestService";

const formatPrice = (price) => `${Number(price).toLocaleString("vi-VN")} đ`;
const getCustomRequestTotal = (request) => {
  if (request.totalAmount !== undefined && request.totalAmount !== null) {
    return request.totalAmount;
  }
  const subtotal = request.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  return subtotal + Math.round(subtotal * 0.2);
};

const formatDate = (date) => new Date(date).toLocaleString("vi-VN");

const fetchAllCustomRequests = async () => {
  const limit = 100;
  const firstPage = await getMyCustomFlowerRequests({ page: 1, limit });
  const remainingPages = Math.max(0, (firstPage.pagination?.totalPages || 1) - 1);
  if (!remainingPages) return firstPage.items;
  const laterPages = await Promise.all(Array.from({ length: remainingPages }, (_, index) => (
    getMyCustomFlowerRequests({ page: index + 2, limit })
  )));
  return [...firstPage.items, ...laterPages.flatMap((page) => page.items)];
};

function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [customRequests, setCustomRequests] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;

    const loadTracking = async () => {
      const [ordersResult, requestsResult] = await Promise.allSettled([
        fetchOrders(),
        fetchAllCustomRequests(),
      ]);
      if (cancelled) return;

      if (ordersResult.status === "fulfilled") {
        setOrders(ordersResult.value.orders || []);
      }
      if (requestsResult.status === "fulfilled") {
        setCustomRequests(requestsResult.value || []);
      }

      if (ordersResult.status === "rejected" && requestsResult.status === "rejected") {
        setErrorMessage("Không thể tải đơn hàng và yêu cầu hoa. Vui lòng thử lại.");
        setStatus("error");
        return;
      }

      const failedList = ordersResult.status === "rejected"
        ? "đơn hàng"
        : requestsResult.status === "rejected" ? "yêu cầu hoa theo yêu cầu" : "";
      setErrorMessage(failedList ? `Không thể tải ${failedList}; các mục còn lại vẫn được hiển thị.` : "");
      setStatus("loaded");
    };

    loadTracking();
    return () => {
      cancelled = true;
    };
  }, [retry]);

  const handleRetry = async () => {
    setStatus("loading");
    setErrorMessage("");
    setRetry((value) => value + 1);
  };

  const trackingEntries = [
    ...orders.map((order) => ({ ...order, entryType: "order" })),
    ...customRequests.map((request) => ({ ...request, entryType: "custom-request" })),
  ].sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));
  const getStatusGroup = (entry) => {
    if (entry.status === "COMPLETED") return "completed";
    if (["CANCELLED", "REJECTED"].includes(entry.status)) return "cancelled";
    return "processing";
  };
  const filteredEntries = trackingEntries.filter((entry) => (
    (typeFilter === "all"
      || (typeFilter === "orders" && entry.entryType === "order")
      || (typeFilter === "requests" && entry.entryType === "custom-request"))
    && (statusFilter === "all" || getStatusGroup(entry) === statusFilter)
  ));
  const activeCount = trackingEntries.filter((entry) => !["COMPLETED", "CANCELLED", "REJECTED"].includes(entry.status)).length;
  const completedCount = trackingEntries.filter((entry) => entry.status === "COMPLETED").length;
  const closedCount = trackingEntries.filter((entry) => ["CANCELLED", "REJECTED"].includes(entry.status)).length;

  if (status === "loading") {
    return (
      <main className="page order-page">
        <div className="state-panel" role="status" aria-live="polite">
          Đang tải đơn hàng và yêu cầu hoa...
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="page order-page">
        <div className="state-panel" role="alert">
          <h1>Không thể tải nội dung theo dõi</h1>
          <p>{errorMessage}</p>
          <button
            type="button"
            className="primary-button"
            onClick={handleRetry}
          >
            Thử tải lại
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="page order-page">
      <header className="order-heading">
        <p className="eyebrow">Bloomify</p>
        <h1>Theo dõi đơn hàng</h1>
        <p>Đơn mua hoa và yêu cầu đặt hoa theo yêu cầu của bạn.</p>
      </header>

      {status === "loaded" && errorMessage && (
        <p className="state-panel" role="status">{errorMessage}</p>
      )}

      {trackingEntries.length === 0 ? (
        <div className="state-panel order-empty-state">
          <h2>Chưa có đơn hàng hoặc yêu cầu hoa</h2>
          <p>Các đơn bạn mua và yêu cầu đặt hoa sẽ xuất hiện tại đây.</p>
          <div className="order-empty-actions">
            <Link className="primary-button" to="/">
              Khám phá hoa
            </Link>
            <Link to="/custom-flower-order">Đặt hoa theo yêu cầu</Link>
          </div>
        </div>
      ) : (
        <>
          <section className="tracking-overview" role="group" aria-label="Lọc theo trạng thái">
            {[
              ["processing", "Đang xử lý", activeCount],
              ["completed", "Hoàn thành", completedCount],
              ["cancelled", "Đã hủy", closedCount],
            ].map(([value, label, count]) => (
              <button
                className={statusFilter === value ? "is-active" : ""}
                type="button"
                key={value}
                aria-pressed={statusFilter === value}
                onClick={() => setStatusFilter((current) => current === value ? "all" : value)}
              >
                <span>{label}</span><strong>{count}</strong>
              </button>
            ))}
          </section>
          <section className="tracking-content" aria-label="Lọc và danh sách đơn hàng">
            <div className="tracking-toolbar">
              <div className="tracking-filters" role="group" aria-label="Lọc loại đơn">
                {[
                  ["all", "Tất cả", trackingEntries.length],
                  ["orders", "Đơn mua", orders.length],
                  ["requests", "Hoa theo yêu cầu", customRequests.length],
                ].map(([value, label, count]) => (
                  <button
                    type="button"
                    key={value}
                    className={typeFilter === value ? "is-active" : ""}
                    aria-pressed={typeFilter === value}
                    onClick={() => setTypeFilter(value)}
                  >
                    {label}<span>{count}</span>
                  </button>
                ))}
              </div>
              <p>{filteredEntries.length} mục</p>
            </div>
            {filteredEntries.length ? (
              <section className="order-list" aria-label="Danh sách đơn hàng">
                {filteredEntries.map((order) => order.entryType === "custom-request" ? (
            <article className="order-card" key={`custom-${order.id}`}>
              <header className="order-card-header">
                <div>
                  <span className="tracking-type tracking-type--request">Hoa theo yêu cầu</span>
                  <p className="order-number">Mã yêu cầu {order.requestCode}</p>
                  <time dateTime={order.createdAt}>{formatDate(order.createdAt)}</time>
                </div>
                <RequestStatusBadge status={order.status} />
              </header>
              <ul className="order-card-items">
                {order.items.map((item) => (
                  <li key={item.productId}>
                    <span>{item.productName} × {item.quantity}</span>
                    <strong>{formatPrice(item.unitPrice * item.quantity)}</strong>
                  </li>
                ))}
              </ul>
              <footer className="order-card-footer">
                <p>
                  Tổng tạm tính <strong>{formatPrice(getCustomRequestTotal(order))}</strong>
                </p>
                <Link to={`/custom-orders/${order.id}`}>Xem chi tiết</Link>
              </footer>
              <CustomerRequestActions
                request={order}
                onUpdated={(updatedRequest) => setCustomRequests((current) => current.map((request) => (
                  request.id === updatedRequest.id ? updatedRequest : request
                )))}
              />
            </article>
          ) : (
            <article className="order-card" key={`order-${order.id}`}>
              <header className="order-card-header">
                <div>
                  <span className="tracking-type">Đơn mua</span>
                  <p className="order-number">Mã đơn {order.id}</p>
                  <time dateTime={order.createdAt}>
                    {formatDate(order.createdAt)}
                  </time>
                </div>
                <OrderStatus status={order.status} />
              </header>
              <ul className="order-card-items">
                {order.items.map((item, index) => (
                  <li key={`${item.productId || item.name}-${index}`}>
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <strong>
                      {formatPrice(item.price * item.quantity)}
                    </strong>
                  </li>
                ))}
              </ul>
              <footer className="order-card-footer">
                <p>
                  Tổng tiền hàng <strong>{formatPrice(order.totalAmount)}</strong>
                </p>
                <Link to={`/orders/${order.id}`}>Xem chi tiết</Link>
              </footer>
              <CustomerOrderActions
                order={order}
                onOrderUpdated={(updatedOrder) => {
                  setOrders((currentOrders) => currentOrders.map((currentOrder) =>
                    currentOrder.id === updatedOrder.id ? updatedOrder : currentOrder,
                  ));
                }}
              />
            </article>
                ))}
              </section>
            ) : (
              <div className="tracking-filter-empty">
                <p>Không có đơn hàng hoặc yêu cầu hoa phù hợp với bộ lọc này.</p>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default OrderHistoryPage;
