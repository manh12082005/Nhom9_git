# Bloomify – Các lát cắt tính năng

Mỗi thư mục feature là một lát cắt dọc, gồm các phần cần thiết ở Backend/API, database, Frontend, tích hợp và nghiệm thu. Cách tổ chức này khác với cách phân công thành viên: một thành viên có thể phụ trách một hoặc nhiều lát cắt.

## Thứ tự phụ thuộc

```text
01-auth ───────────────────────┐
02-catalog ────────────────────┼── 05-cart → 06-order → 07-admin-order-user
03-admin-category → 04-admin-product ─┘
```

| Lát cắt | Phạm vi nghiệp vụ | Phụ thuộc |
|---|---|---|
| [01-auth](./01-auth/spec.md) | `authentication` | — |
| [02-catalog](./02-catalog/spec.md) | `customer-product-browsing`, `product-search-filter`, `product-detail` | — |
| [03-admin-category](./03-admin-category/spec.md) | `category-management` | Có thể làm song song với `02-catalog` |
| [04-admin-product](./04-admin-product/spec.md) | `product-management` | `03-admin-category` |
| [05-cart](./05-cart/spec.md) | `shopping-cart` | `01-auth`, `02-catalog` |
| [06-order](./06-order/spec.md) | `checkout`, `customer-order-tracking` | `05-cart` |
| [07-admin-order-user](./07-admin-order-user/spec.md) | `admin-dashboard`, `inventory-management`, `admin-order-management`, `customer-management` | `06-order` và `01-auth` |

Yêu cầu chung nằm trong [requirements.md](../requirements.md); nguyên tắc kỹ thuật nằm trong [constitution.md](../constitution.md). Các spec này là nguồn đặc tả theo lát cắt dọc; phân công thành viên chỉ là quyết định nhân lực, không làm thay đổi phạm vi slice.
