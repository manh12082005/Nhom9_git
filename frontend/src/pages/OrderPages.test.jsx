import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { fetchOrder, fetchOrders } from "../services/orderService";
import OrderDetailPage from "./OrderDetailPage";
import OrderHistoryPage from "./OrderHistoryPage";

vi.mock("../services/orderService", () => ({
  createOrder: vi.fn(),
  fetchOrder: vi.fn(),
  fetchOrders: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const sampleOrder = {
  id: "order-1",
  items: [
    {
      productId: "rose-1",
      name: "Hoa hồng theo snapshot",
      price: 250000,
      quantity: 2,
    },
  ],
  totalAmount: 500000,
  recipientName: "Nguyen An",
  recipientPhone: "0901234567",
  shippingAddress: "10 Flower Street, Ha Noi",
  status: "SHIPPING",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-02T10:00:00.000Z",
};

describe("OrderHistoryPage", () => {
  it("shows current order status, saved snapshot, and a detail link", async () => {
    fetchOrders.mockResolvedValue({ orders: [sampleOrder] });
    render(
      <MemoryRouter>
        <OrderHistoryPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Đang giao")).toBeInTheDocument();
    expect(screen.getByText("Hoa hồng theo snapshot × 2")).toBeInTheDocument();
    expect(screen.getAllByText("500.000 đ")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Xem chi tiết" }))
      .toHaveAttribute("href", "/orders/order-1");
  });

  it("shows an empty state and catalog action", async () => {
    fetchOrders.mockResolvedValue({ orders: [] });
    render(
      <MemoryRouter>
        <OrderHistoryPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "Chưa có đơn hàng" }))
      .toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Khám phá hoa" }))
      .toHaveAttribute("href", "/");
  });

  it("shows a clear error and supports retry", async () => {
    fetchOrders
      .mockRejectedValueOnce({ response: { data: { message: "Lỗi tải." } } })
      .mockResolvedValueOnce({ orders: [sampleOrder] });
    render(
      <MemoryRouter>
        <OrderHistoryPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Lỗi tải.");
    fireEvent.click(screen.getByRole("button", { name: "Thử tải lại" }));
    expect(await screen.findByText("Đang giao")).toBeInTheDocument();
  });
});

describe("OrderDetailPage", () => {
  const renderDetail = () =>
    render(
      <MemoryRouter initialEntries={["/orders/order-1"]}>
        <Routes>
          <Route path="/orders/:id" element={<OrderDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

  it("shows the immutable item snapshot, delivery details, and latest status", async () => {
    fetchOrder.mockResolvedValue(sampleOrder);
    renderDetail();

    expect(await screen.findByRole("heading", { name: "Chi tiết đơn hàng" }))
      .toBeInTheDocument();
    expect(screen.getByText("Đang giao")).toBeInTheDocument();
    expect(screen.getByText("Hoa hồng theo snapshot × 2")).toBeInTheDocument();
    expect(screen.getByText("Nguyen An")).toBeInTheDocument();
    expect(screen.getByText("10 Flower Street, Ha Noi")).toBeInTheDocument();
    expect(fetchOrder).toHaveBeenCalledWith("order-1");
  });

  it("uses the not-found state for inaccessible orders", async () => {
    fetchOrder.mockRejectedValue({
      response: { status: 404, data: { message: "Không tìm thấy đơn hàng." } },
    });
    renderDetail();

    expect(await screen.findByRole("heading", { name: "Không tìm thấy đơn hàng" }))
      .toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Về danh sách đơn hàng" }))
      .toHaveAttribute("href", "/orders");
  });
});
