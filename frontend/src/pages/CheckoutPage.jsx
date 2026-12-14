import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { fetchAccountProfile } from "../services/accountService";
import { createOrder } from "../services/orderService";

const INITIAL_VALUES = {
  recipientName: "",
  recipientPhone: "",
  shippingAddress: "",
};

const formatPrice = (price) => `${Number(price).toLocaleString("vi-VN")} đ`;

const validateDeliveryDetails = (values) => {
  const errors = {};
  const recipientName = values.recipientName.trim();
  const recipientPhone = values.recipientPhone.trim();
  const shippingAddress = values.shippingAddress.trim();

  if (recipientName.length < 2 || recipientName.length > 100) {
    errors.recipientName = "Tên người nhận phải có từ 2 đến 100 ký tự.";
  }
  if (recipientPhone.length < 8 || recipientPhone.length > 30) {
    errors.recipientPhone = "Số điện thoại phải có từ 8 đến 30 ký tự.";
  }
  if (shippingAddress.length < 5 || shippingAddress.length > 300) {
    errors.shippingAddress = "Địa chỉ phải có từ 5 đến 300 ký tự.";
  }

  return errors;
};

const createIdempotencyKey = () => {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) {
    throw new Error("Secure random generation is unavailable.");
  }

  return Array.from(cryptoApi.getRandomValues(new Uint8Array(16)))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
};

function CheckoutPage() {
  const {
    cart,
    status,
    errorMessage,
    refreshCart,
  } = useCart();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [cartReloadError, setCartReloadError] = useState("");
  const [changedItems, setChangedItems] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const idempotencyRequest = useRef(null);

  useEffect(() => {
    let active = true;

    fetchAccountProfile()
      .then((data) => {
        if (!active || !data?.user) {
          return;
        }
        setValues((current) => ({
          recipientName: current.recipientName || data.user.fullName || "",
          recipientPhone: current.recipientPhone || data.user.phone || "",
          shippingAddress: current.shippingAddress || data.user.address || "",
        }));
      })
      .catch(() => {
        // Best-effort prefill; checkout continues normally if profile fails to load
      });

    return () => {
      active = false;
    };
  }, []);

  const hasMissingProduct = cart.items.some((item) => item.isMissing);
  const hasUnavailableProduct = cart.items.some(
    (item) => item.product?.status === "Unavailable",
  );
  const hasPriceReview = cart.items.some((item) => item.requiresPriceReview);
  const isCartReady =
    cart.items.length > 0 &&
    !hasMissingProduct &&
    !hasUnavailableProduct &&
    !hasPriceReview;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
    setSubmitError("");
    setChangedItems([]);
    setCartReloadError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting || !isCartReady) {
      return;
    }

    const validationErrors = validateDeliveryDetails(values);
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setSubmitError("Vui lòng kiểm tra lại thông tin giao hàng.");
      return;
    }

    const payload = {
      recipientName: values.recipientName.trim(),
      recipientPhone: values.recipientPhone.trim(),
      shippingAddress: values.shippingAddress.trim(),
    };
    const payloadFingerprint = JSON.stringify(payload);
    if (idempotencyRequest.current?.payloadFingerprint !== payloadFingerprint) {
      try {
        idempotencyRequest.current = {
          payloadFingerprint,
          key: createIdempotencyKey(),
        };
      } catch {
        setSubmitError("Không thể tạo mã đặt hàng an toàn. Vui lòng tải lại trang.");
        return;
      }
    }

    setIsSubmitting(true);
    setSubmitError("");
    setChangedItems([]);
    setCartReloadError("");

    try {
      const order = await createOrder(payload, idempotencyRequest.current.key);
      setCreatedOrder(order);
    } catch (error) {
      const response = error?.response?.data;
      setSubmitError(
        response?.message ||
          "Không thể đặt hàng lúc này. Vui lòng thử lại.",
      );

      if (response?.error?.code === "CART_NOT_READY") {
        setChangedItems(response.changedItems || []);
        try {
          await refreshCart();
        } catch (reloadError) {
          setCartReloadError(
            reloadError?.response?.data?.message ||
              "Không thể tải lại giỏ hàng. Vui lòng thử lại.",
          );
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === "idle" || status === "loading") {
    return (
      <main className="page order-page">
        <div className="state-panel" role="status" aria-live="polite">
          Đang tải giỏ hàng...
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="page order-page">
        <div className="state-panel" role="alert">
          <h1>Không thể tải giỏ hàng</h1>
          <p>{errorMessage || "Máy chủ hoặc kết nối đang gặp sự cố."}</p>
          <button
            type="button"
            className="primary-button"
            onClick={() => refreshCart().catch(() => {})}
          >
            Thử tải lại
          </button>
        </div>
      </main>
    );
  }

  if (createdOrder) {
    return (
      <main className="page order-page">
        <header className="order-heading">
          <p className="eyebrow">Bloomify</p>
          <h1>Đặt hàng thành công</h1>
        </header>
        <section className="order-confirmation" role="status" aria-live="polite">
          <p>
            Đơn hàng <strong>{createdOrder.id}</strong> đã được ghi nhận và đang
            chờ xác nhận.
          </p>
          <p>Giỏ hàng của bạn vẫn được giữ nguyên sau khi đặt hàng.</p>
          <div className="order-actions">
            <Link className="primary-button" to={`/orders/${createdOrder.id}`}>
              Xem đơn hàng
            </Link>
            <Link className="secondary-button" to="/cart">
              Quay lại giỏ hàng
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (cart.items.length === 0) {
    return (
      <main className="page order-page">
        <header className="order-heading">
          <p className="eyebrow">Bloomify</p>
          <h1>Hoàn tất đặt hàng</h1>
        </header>
        <div className="state-panel">
          <h2>Giỏ hàng đang trống</h2>
          <p>Thêm hoa vào giỏ trước khi đặt hàng.</p>
          <Link className="primary-button" to="/">
            Khám phá hoa
          </Link>
        </div>
      </main>
    );
  }

  if (!isCartReady) {
    return (
      <main className="page order-page">
        <header className="order-heading">
          <p className="eyebrow">Bloomify</p>
          <h1>Hoàn tất đặt hàng</h1>
        </header>
        <div className="state-panel">
          <h2>Giỏ hàng cần được kiểm tra</h2>
          <p>
            Có hoa không khả dụng, đã bị xóa hoặc cần xác nhận giá mới. Hãy xử
            lý giỏ hàng trước khi đặt.
          </p>
          <Link className="primary-button" to="/cart">
            Kiểm tra giỏ hàng
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page order-page">
      <header className="order-heading">
        <p className="eyebrow">Bloomify</p>
        <h1>Thông tin giao hàng</h1>
      </header>

      {submitError ? (
        <div className="order-alert" role="alert">
          <p>{submitError}</p>
          {changedItems.length > 0 ? (
            <ul>
              {changedItems.map((item) => (
                <li key={item.productId}>
                  {item.name}
                  {item.currentPrice !== null
                    ? ` — giá hiện tại ${formatPrice(item.currentPrice)}`
                    : ""}
                  {item.reason === "unavailable"
                    ? " — hiện không có sẵn"
                    : item.reason === "missing"
                      ? " — sản phẩm không còn tồn tại"
                      : item.reason === "price_changed"
                        ? " — cần xác nhận giá mới"
                        : ""}
                </li>
              ))}
            </ul>
          ) : null}
          {cartReloadError ? <p>{cartReloadError}</p> : null}
          <Link to="/cart">Mở giỏ hàng để kiểm tra</Link>
        </div>
      ) : null}

      <div className="order-layout">
        <form
          className="order-form"
          onSubmit={handleSubmit}
          aria-busy={isSubmitting}
        >
          <div className="order-field">
            <label htmlFor="recipientName">Tên người nhận</label>
            <input
              id="recipientName"
              name="recipientName"
              autoComplete="name"
              value={values.recipientName}
              minLength={2}
              maxLength={100}
              required
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.recipientName)}
              aria-describedby={
                fieldErrors.recipientName ? "recipientName-error" : undefined
              }
              onChange={handleChange}
            />
            {fieldErrors.recipientName ? (
              <p id="recipientName-error" className="order-field-error" role="status">
                {fieldErrors.recipientName}
              </p>
            ) : null}
          </div>

          <div className="order-field">
            <label htmlFor="recipientPhone">Số điện thoại</label>
            <input
              id="recipientPhone"
              name="recipientPhone"
              type="tel"
              autoComplete="tel"
              value={values.recipientPhone}
              minLength={8}
              maxLength={30}
              required
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.recipientPhone)}
              aria-describedby={
                fieldErrors.recipientPhone ? "recipientPhone-error" : undefined
              }
              onChange={handleChange}
            />
            {fieldErrors.recipientPhone ? (
              <p id="recipientPhone-error" className="order-field-error" role="status">
                {fieldErrors.recipientPhone}
              </p>
            ) : null}
          </div>

          <div className="order-field">
            <label htmlFor="shippingAddress">Địa chỉ giao hàng</label>
            <textarea
              id="shippingAddress"
              name="shippingAddress"
              autoComplete="street-address"
              value={values.shippingAddress}
              minLength={5}
              maxLength={300}
              rows={4}
              required
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.shippingAddress)}
              aria-describedby={
                fieldErrors.shippingAddress ? "shippingAddress-error" : undefined
              }
              onChange={handleChange}
            />
            {fieldErrors.shippingAddress ? (
              <p id="shippingAddress-error" className="order-field-error" role="status">
                {fieldErrors.shippingAddress}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            className="primary-button order-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang đặt hàng..." : "Xác nhận đặt hàng"}
          </button>
        </form>

        <aside className="order-summary" aria-label="Tóm tắt đơn hàng">
          <h2>Đơn hàng của bạn</h2>
          <ul className="order-summary-items">
            {cart.items.map((item) => (
              <li key={item.productId}>
                <span>
                  {item.product.name} × {item.quantity}
                </span>
                <strong>{formatPrice(item.lineSubtotal)}</strong>
              </li>
            ))}
          </ul>
          <p className="order-summary-total">
            <span>Tổng tiền hàng</span>
            <strong>{formatPrice(cart.total)}</strong>
          </p>
          <p className="order-summary-note">
            Chưa bao gồm phí giao hàng. Thanh toán không thuộc phạm vi hiện tại.
          </p>
        </aside>
      </div>
    </main>
  );
}

export default CheckoutPage;
