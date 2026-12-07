import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { CartContext } from "../context/CartContext";
import { createOrder } from "../services/orderService";
import CheckoutPage from "./CheckoutPage";

vi.mock("../services/orderService", () => ({
  createOrder: vi.fn(),
  fetchOrder: vi.fn(),
  fetchOrders: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const readyCart = {
  items: [
    {
      productId: "rose-1",
      product: { name: "Hoa hồng", price: 250000, status: "Available" },
      quantity: 2,
      lineSubtotal: 500000,
      isMissing: false,
      requiresPriceReview: false,
    },
  ],
  totalQuantity: 2,
  subtotal: 500000,
  total: 500000,
  version: 3,
};

const renderCheckout = (overrides = {}) => {
  const context = {
    cart: readyCart,
    status: "loaded",
    errorMessage: "",
    refreshCart: vi.fn().mockResolvedValue(readyCart),
    ...overrides,
  };

  render(
    <MemoryRouter>
      <CartContext.Provider value={context}>
        <CheckoutPage />
      </CartContext.Provider>
    </MemoryRouter>,
  );

  return context;
};

const fillDeliveryDetails = () => {
  fireEvent.change(screen.getByLabelText("Tên người nhận"), {
    target: { value: "Nguyen An" },
  });
  fireEvent.change(screen.getByLabelText("Số điện thoại"), {
    target: { value: "0901234567" },
  });
  fireEvent.change(screen.getByLabelText("Địa chỉ giao hàng"), {
    target: { value: "10 Flower Street, Ha Noi" },
  });
};

describe("CheckoutPage", () => {
  it("submits server-owned cart checkout and confirms the cart remains", async () => {
    createOrder.mockResolvedValue({
      id: "order-1",
      status: "PENDING",
      totalAmount: 500000,
    });
    const context = renderCheckout();
    fillDeliveryDetails();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận đặt hàng" }));

    expect(await screen.findByRole("heading", { name: "Đặt hàng thành công" }))
      .toBeInTheDocument();
    expect(createOrder).toHaveBeenCalledOnce();
    const [payload, idempotencyKey] = createOrder.mock.calls[0];
    expect(payload).toEqual({
      recipientName: "Nguyen An",
      recipientPhone: "0901234567",
      shippingAddress: "10 Flower Street, Ha Noi",
    });
    expect(idempotencyKey).toMatch(/^[a-f0-9]{32}$/);
    expect(context.cart.items).toHaveLength(1);
    expect(screen.getByText(/Giỏ hàng của bạn vẫn được giữ nguyên/))
      .toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem đơn hàng" }))
      .toHaveAttribute("href", "/orders/order-1");
  });

  it("reuses the same idempotency key when retrying the same payload", async () => {
    createOrder
      .mockRejectedValueOnce({ response: { data: { message: "Tạm thời lỗi." } } })
      .mockResolvedValueOnce({ id: "order-2", status: "PENDING" });
    renderCheckout();
    fillDeliveryDetails();

    const submitButton = screen.getByRole("button", {
      name: "Xác nhận đặt hàng",
    });
    fireEvent.click(submitButton);
    expect(await screen.findByRole("alert")).toHaveTextContent("Tạm thời lỗi.");
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận đặt hàng" }));

    await screen.findByRole("heading", { name: "Đặt hàng thành công" });
    expect(createOrder.mock.calls[1][1]).toBe(createOrder.mock.calls[0][1]);
  });

  it("validates delivery details before requesting an order", async () => {
    renderCheckout();
    fireEvent.change(screen.getByLabelText("Tên người nhận"), {
      target: { value: "A" },
    });
    fireEvent.change(screen.getByLabelText("Số điện thoại"), {
      target: { value: "123" },
    });
    fireEvent.change(screen.getByLabelText("Địa chỉ giao hàng"), {
      target: { value: "x" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận đặt hàng" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng kiểm tra lại thông tin giao hàng.",
    );
    expect(createOrder).not.toHaveBeenCalled();
    expect(screen.getByText("Tên người nhận phải có từ 2 đến 100 ký tự."))
      .toBeInTheDocument();
  });

  it("refreshes the cart and guides the customer after a stale or unavailable conflict", async () => {
    createOrder.mockRejectedValue({
      response: {
        status: 409,
        data: {
          message: "Giỏ hàng cần được kiểm tra.",
          error: { code: "CART_NOT_READY" },
          changedItems: [
            {
              productId: "rose-1",
              name: "Hoa hồng",
              currentPrice: 300000,
              reason: "price_changed",
            },
          ],
        },
      },
    });
    const context = renderCheckout();
    fillDeliveryDetails();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận đặt hàng" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "cần xác nhận giá mới",
    );
    await waitFor(() => expect(context.refreshCart).toHaveBeenCalledOnce());
    expect(screen.getByRole("link", { name: "Mở giỏ hàng để kiểm tra" }))
      .toHaveAttribute("href", "/cart");
  });

  it("prevents checkout when the cart contains an unavailable flower", () => {
    renderCheckout({
      cart: {
        ...readyCart,
        items: [
          {
            ...readyCart.items[0],
            product: { ...readyCart.items[0].product, status: "Unavailable" },
          },
        ],
      },
    });

    expect(screen.getByRole("heading", { name: "Giỏ hàng cần được kiểm tra" }))
      .toBeInTheDocument();
    expect(createOrder).not.toHaveBeenCalled();
  });
});
