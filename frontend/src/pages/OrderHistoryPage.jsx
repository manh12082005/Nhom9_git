import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import OrderStatus from "../components/OrderStatus";
import { fetchOrders } from "../services/orderService";

const formatPrice = (price) => `${Number(price).toLocaleString("vi-VN")} đ`;

const formatDate = (date) => new Date(date).toLocaleString("vi-VN");

function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadOrders = async () => {
      try {
        const response = await fetchOrders();
        if (cancelled) {
          return;
        }
        setOrders(response.orders);
        setStatus("loaded");
      } catch (error) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error?.response?.data?.message ||
            "Không thể tải đơn hàng. Vui lòng thử lại.",
        );
        setStatus("error");
      }
    };

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRetry = async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const response = await fetchOrders();
      setOrders(response.orders);
      setStatus("loaded");
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.message ||
          "Không thể tải đơn hàng. Vui lòng thử lại.",
      );
      setStatus("error");
    }
  };

  if (status === "loading") {
    return (
      <main className="page order-page">
        <div className="state-panel" role="status" aria-live="polite">
          Đang tải đơn hàng...
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="page order-page">
        <div className="state-panel" role="alert">
          <h1>Không thể tải đơn hàng</h1>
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
        <h1>Đơn hàng của tôi</h1>
      </header>

      {orders.length === 0 ? (
        <div className="state-panel">
          <h2>Chưa có đơn hàng</h2>
          <p>Đơn hàng bạn đặt sẽ xuất hiện tại đây.</p>
          <Link className="primary-button" to="/">
            Khám phá hoa
          </Link>
        </div>
      ) : (
        <section className="order-list" aria-label="Danh sách đơn hàng">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <header className="order-card-header">
                <div>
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
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default OrderHistoryPage;
