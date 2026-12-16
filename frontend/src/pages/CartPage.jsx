import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import ProductImage from "../components/ProductImage";
import { useCart } from "../context/CartContext";

const formatPrice = (price) => `${Number(price).toLocaleString("vi-VN")} đ`;

function CartPage() {
  const {
    cart,
    status,
    isMutating,
    errorMessage,
    refreshCart,
    updateItem,
    removeItem,
    confirmPrice,
    clearError,
  } = useCart();
  const [quantityDrafts, setQuantityDrafts] = useState({
    version: null,
    values: {},
  });
  const quantityUpdatesInFlight = useRef(new Set());
  const [notice, setNotice] = useState("");
  const quantities =
    quantityDrafts.version === cart.version ? quantityDrafts.values : {};

  const hasMissingProduct = cart.items.some((item) => item.isMissing);
  const hasUnavailableProduct = cart.items.some(
    (item) => item.product?.status === "Unavailable",
  );
  const hasPriceReview = cart.items.some((item) => item.requiresPriceReview);
  const canCheckout =
    cart.items.length > 0 &&
    !hasMissingProduct &&
    !hasUnavailableProduct &&
    !hasPriceReview;

  const handleMutation = async (mutation) => {
    setNotice("");
    clearError();

    try {
      await mutation();
    } catch (error) {
      if (error.response?.status === 409) {
        try {
          await refreshCart();
          setNotice("Giỏ hàng đã được tải lại. Vui lòng kiểm tra và thử lại.");
        } catch {
          setNotice("");
        }
      }
    }
  };

  const handleQuantityChange = (productId, value) => {
    setQuantityDrafts((current) => ({
      version: cart.version,
      values: {
        ...(current.version === cart.version ? current.values : {}),
        [productId]: value,
      },
    }));
  };

  const updateQuantity = (item, value) => {
    const quantity = Number(value);
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 20 ||
      quantity === item.quantity ||
      item.isMissing ||
      quantityUpdatesInFlight.current.has(item.productId)
    ) {
      return;
    }

    quantityUpdatesInFlight.current.add(item.productId);
    return handleMutation(() =>
      updateItem(item.productId, { quantity, version: cart.version }),
    ).finally(() => {
      quantityUpdatesInFlight.current.delete(item.productId);
    });
  };

  const handleUpdateQuantity = (event, item) => {
    event.preventDefault();
    return updateQuantity(
      item,
      quantities[item.productId] ?? String(item.quantity),
    );
  };

  const handleQuantityBlur = (event, item) => {
    if (event.relatedTarget?.dataset.cartAction === "remove") {
      return;
    }
    return updateQuantity(
      item,
      quantities[item.productId] ?? String(item.quantity),
    );
  };

  const handleRemoveItem = (item) =>
    handleMutation(() => removeItem(item.productId, cart.version));

  const handleConfirmPrice = (item) =>
    handleMutation(() => confirmPrice(item.productId, cart.version));

  if (status === "idle" || status === "loading") {
    return (
      <main className="page cart-page">
        <div className="state-panel" role="status" aria-live="polite">
          Đang tải giỏ hàng...
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="page cart-page">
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

  if (cart.items.length === 0) {
    return (
      <main className="page cart-page">
        <header className="cart-heading">
          <p className="eyebrow">Bloomify</p>
          <h1>Giỏ hàng</h1>
        </header>
        <div className="state-panel">
          <h2>Giỏ hàng đang trống</h2>
          <p>Chọn một bó hoa yêu thích để bắt đầu.</p>
          <Link className="primary-button" to="/">
            Khám phá hoa
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page cart-page">
      <header className="cart-heading">
        <p className="eyebrow">Bloomify</p>
        <h1>Giỏ hàng</h1>
        <p className="cart-heading-note">
          {cart.items.length} sản phẩm đang chờ bạn. Kiểm tra số lượng trước khi
          đặt hàng.
        </p>
      </header>

      {errorMessage ? (
        <p className="cart-feedback is-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      {notice ? (
        <p className="cart-feedback" role="status" aria-live="polite">
          {notice}
        </p>
      ) : null}

      <div className="cart-layout">
        <section className="cart-lines" aria-label="Sản phẩm trong giỏ">
          <div className="cart-lines-heading">
            <h2>Sản phẩm của bạn</h2>
            <span>{cart.items.length} sản phẩm</span>
          </div>
          {cart.items.map((item) => (
            <article className="cart-line" key={item.productId}>
              {item.product ? (
                <ProductImage
                  className="cart-line-image"
                  src={item.product.image}
                  alt={`Hoa ${item.product.name}`}
                />
              ) : (
                <div
                  className="cart-line-image cart-missing-image"
                  role="img"
                  aria-label="Sản phẩm không còn tồn tại"
                >
                  Không có ảnh
                </div>
              )}

              <div className="cart-line-details">
                <h2>{item.product?.name || "Hoa không còn trong danh mục"}</h2>
                {item.product ? (
                  <>
                    <p className="cart-line-price">
                      {formatPrice(item.product.price)}
                    </p>
                    {item.product.status === "Unavailable" ? (
                      <p className="cart-status is-unavailable" role="status">
                        Hiện không có sẵn
                      </p>
                    ) : null}
                    {item.requiresPriceReview ? (
                      <div className="cart-price-review">
                        <p className="cart-status is-review">
                          Giá cần được xác nhận trước khi đặt hàng.
                          {item.reviewedPrice !== null
                            ? ` Giá đã xem: ${formatPrice(item.reviewedPrice)}.`
                            : ""}
                        </p>
                        <button
                          type="button"
                          className="cart-text-button"
                          onClick={() => handleConfirmPrice(item)}
                          disabled={isMutating}
                        >
                          Xác nhận giá mới
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <p className="cart-status is-unavailable" role="status">
                    Sản phẩm đã bị xóa. Bạn có thể xóa dòng này khỏi giỏ.
                  </p>
                )}

                <form
                  className="cart-quantity-form"
                  onSubmit={(event) => handleUpdateQuantity(event, item)}
                  noValidate
                >
                  <label htmlFor={`quantity-${item.productId}`}>Số lượng</label>
                  <input
                    id={`quantity-${item.productId}`}
                    type="number"
                    min="1"
                    max="20"
                    step="1"
                    aria-describedby={`quantity-help-${item.productId}`}
                    value={quantities[item.productId] ?? String(item.quantity)}
                    disabled={isMutating || item.isMissing}
                    onChange={(event) =>
                      handleQuantityChange(item.productId, event.target.value)
                    }
                    onBlur={(event) => handleQuantityBlur(event, item)}
                  />
                  <span
                    className="sr-only"
                    id={`quantity-help-${item.productId}`}
                  >
                    Số lượng sẽ tự động lưu khi bạn rời khỏi ô nhập.
                  </span>
                  <button
                    type="button"
                    className="cart-text-button"
                    data-cart-action="remove"
                    onClick={() => handleRemoveItem(item)}
                    disabled={isMutating}
                  >
                    Xóa
                  </button>
                </form>
              </div>

              <div className="cart-line-total">
                <span>Thành tiền</span>
                <strong className="cart-line-subtotal">
                  {item.lineSubtotal === null
                    ? "Chưa tính được"
                    : formatPrice(item.lineSubtotal)}
                </strong>
              </div>
            </article>
          ))}
        </section>

        <aside className="cart-summary" aria-label="Tóm tắt giỏ hàng">
          <h2>Tóm tắt đơn hàng</h2>
          <p className="cart-summary-row">
            <span>Tạm tính</span>
            <strong>
              {cart.subtotal === null
                ? "Chưa thể tính"
                : formatPrice(cart.subtotal)}
            </strong>
          </p>
          <p className="cart-summary-row is-total">
            <span>Tổng tiền hàng</span>
            <strong>
              {cart.total === null ? "Chưa thể tính" : formatPrice(cart.total)}
            </strong>
          </p>
          <p className="cart-summary-hint">
            Phí giao hàng sẽ được thông báo khi xác nhận thông tin nhận hoa.
          </p>
          {hasMissingProduct ? (
            <p className="cart-status is-unavailable">
              Xóa sản phẩm không còn tồn tại để tính lại tổng tiền.
            </p>
          ) : null}
          {hasUnavailableProduct ? (
            <p className="cart-status is-unavailable">
              Xóa hoa không có sẵn trước khi tiếp tục.
            </p>
          ) : null}
          {hasPriceReview ? (
            <p className="cart-status is-review">
              Xác nhận giá mới trước khi tiếp tục.
            </p>
          ) : null}
          {canCheckout ? (
            <Link
              className="primary-button cart-checkout-button"
              to="/checkout"
              aria-describedby="cart-checkout-note"
            >
              Tiếp tục đặt hàng
            </Link>
          ) : (
            <button
              type="button"
              className="primary-button cart-checkout-button"
              disabled
              aria-describedby="cart-checkout-note"
            >
              Tiếp tục đặt hàng
            </button>
          )}
          <p className="cart-checkout-note" id="cart-checkout-note">
            {!canCheckout
              ? "Hãy xử lý các sản phẩm không khả dụng hoặc giá cần xác nhận trước."
              : "Xác nhận thông tin giao hàng ở bước tiếp theo."}
          </p>
        </aside>
      </div>
    </main>
  );
}

export default CartPage;
