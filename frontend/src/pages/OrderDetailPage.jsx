import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import OrderStatus from "../components/OrderStatus";
import { fetchOrder } from "../services/orderService";

const formatPrice = (price) => `${Number(price).toLocaleString("vi-VN")} đ`;

const formatDate = (date) => new Date(date).toLocaleString("vi-VN");

function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadOrder = async () => {
      try {
        const response = await fetchOrder(id);
        if (cancelled) {
          return;
        }
        setOrder(response);
        setStatus("loaded");
      } catch (error) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error?.response?.data?.message ||
            "Không thể tải chi tiết đơn hàng. Vui lòng thử lại.",
        );
        setStatus(error?.response?.status === 404 ? "not-found" : "error");
      }
    };

    loadOrder();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleRetry = async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      setOrder(await fetchOrder(id));
      setStatus("loaded");
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.message ||
          "Không thể tải chi tiết đơn hàng. Vui lòng thử lại.",
      );
      setStatus(error?.response?.status === 404 ? "not-found" : "error");
    }
  };

  if (status === "loading") {
    return (
      <main className="page order-page">
        <div className="state-panel" role="status" aria-live="polite">
          Đang tải chi tiết đơn hàng...
        </div>
      </main>
    );
  }

  if (status === "error" || status === "not-found") {
    return (
      <main className="page order-page">
        <div className="state-panel" role={status === "error" ? "alert" : undefined}>
          <h1>
            {status === "not-found"
              ? "Không tìm thấy đơn hàng"
              : "Không thể tải đơn hàng"}
          </h1>
          <p>{errorMessage}</p>
          {status === "error" ? (
            <button
              type="button"
              className="primary-button"
              onClick={handleRetry}
            >
              Thử tải lại
            </button>
          ) : null}
          <Link className="secondary-button" to="/orders">
            Về danh sách đơn hàng
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page order-page">
      <header className="order-heading">
        <p className="eyebrow">Bloomify</p>
        <h1>Chi tiết đơn hàng</h1>
      </header>
      <article className="order-detail">
        <header className="order-card-header">
          <div>
            <p className="order-number">Mã đơn {order.id}</p>
            <time dateTime={order.createdAt}>{formatDate(order.createdAt)}</time>
          </div>
          <OrderStatus status={order.status} />
        </header>

        <section className="order-detail-section">
          <h2>Sản phẩm</h2>
          <ul className="order-summary-items">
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
          <p className="order-summary-total">
            <span>Tổng tiền hàng</span>
            <strong>{formatPrice(order.totalAmount)}</strong>
          </p>
        </section>

        <section className="order-detail-section">
          <h2>Thông tin giao hàng</h2>
          <dl className="order-address">
            <div>
              <dt>Người nhận</dt>
              <dd>{order.recipientName || "Chưa có thông tin"}</dd>
            </div>
            <div>
              <dt>Số điện thoại</dt>
              <dd>{order.recipientPhone || "Chưa có thông tin"}</dd>
            </div>
            <div>
              <dt>Địa chỉ</dt>
              <dd>{order.shippingAddress}</dd>
            </div>
          </dl>
        </section>
      </article>
      <Link className="secondary-button order-back-link" to="/orders">
        Về danh sách đơn hàng
      </Link>
    </main>
  );
}

export default OrderDetailPage;
