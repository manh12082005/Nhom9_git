---
description: Danh sách công việc triển khai tính năng Duyệt Catalog và
  Chi tiết Hoa
---

# Công việc: Duyệt Catalog và Chi tiết Hoa (Catalog Browsing)

**Ngữ cảnh Speckit**: `feat-catalog-browsing`

**Đầu vào**: `spec.md`, `plan.md`, mã nguồn as-built hiện có của
Bloomify và Product/Category Mongoose models.

**Điều kiện tiên quyết**: - Product và Category Mongoose models hiện có
thể được kiểm tra trong backend. - Cấu trúc backend/API và frontend Vite
hiện tại đã được rà soát trước khi chọn vị trí triển khai. -
Availability contract của Product phải được thống nhất với
`feat-admin-product-management` trước khi triển khai bộ lọc `Available`
ở backend. - Quyết định FR-15 về Product `Available` thuộc Category
`Inactive` phải được ghi nhận trước khi áp dụng quy tắc Category tương
ứng. - API contract cho catalog list và product detail phải được thống
nhất theo convention hiện hữu; Spec chưa quy định endpoint hoặc response
schema cụ thể.

## Giai đoạn 1: Thiết lập và xác minh hiện trạng

-   [x] T001 Rà soát Product và Category Mongoose models hiện có, xác
    minh các field `name`, `description`, `price`, `image`, `stock`,
    `category` của Product và các field Category trong backend.<br>
    **Kết quả:** Đã xác minh; Product có các field đã nêu và chưa có
    availability contract. Category có `name`, `description`, `image`;
    chưa có trạng thái `Active`/`Inactive`.
-   [x] T002 \[P\] Rà soát cấu trúc backend: route, controller, service,
    cách truy vấn Mongoose và quy ước xử lý lỗi/API response hiện có
    **Kết quả:** Backend có `server.js`, `models`, `config`, `seed.js`;
    chưa có route/controller/service hoặc API catalog.
-   [x] T003 \[P\] Rà soát frontend Vite: router, layout, component
    conventions, API client và cấu trúc thư mục `src`
    **Kết quả:** Frontend starter Vite chưa có router, component feature,
    service API hoặc catalog UI.
-   [x] T004 Xác minh availability contract với
    `feat-admin-product-management`; ghi nhận field và tập giá trị trạng
    thái thực tế, không giả định `isAvailable` đã tồn tại
    **Kết quả:** Hợp đồng đã chốt dùng `status` trong Product với hai giá trị
    `Available` và `Unavailable`; không sử dụng `isAvailable`.
-   [x] T005 \[P\] Rà soát quy ước định danh Product và API contract
    hiện hữu để đề xuất contract cho catalog list và product detail
    **Kết quả:** Hiện không có API route/controller; định danh phù hợp
    convention hiện có là Mongoose `_id`, nhưng response/endpoint chưa được chốt.
-   [x] T006 Ghi nhận quyết định hoặc trạng thái chờ xử lý của FR-15 về
    Product `Available` thuộc Category `Inactive`
    **Kết quả:** Chọn phương án B; ẩn Product thuộc Category `Inactive`
    khỏi catalog và detail công khai.

------------------------------------------------------------------------

## Giai đoạn 2: Nền tảng Backend/API --- Visibility Rule và truy xuất dữ liệu

-   [x] T007 Xác định và thống nhất API contract cho catalog list và
    product detail theo convention backend hiện có; chốt method, route,
    định danh, response fields và error handling
    **Kết quả:** Chốt `GET /api/products` và `GET /api/products/:id`,
    định danh Mongoose `_id`, JSON response công khai không chứa trường nhạy cảm.
-   [x] T008 \[P\] Thiết kế logic truy vấn Product công khai chỉ lấy
    trạng thái `Available` theo availability contract đã xác nhận
-   [x] T009 \[P\] Xây dựng hoặc cập nhật public catalog service để truy
    xuất danh sách Product khả dụng và dữ liệu công khai cần cho
    FR-CB-001
-   [x] T010 Xây dựng hoặc cập nhật public product detail service: tìm
    Product theo định danh và kiểm tra availability trước khi trả dữ
    liệu
-   [x] T011 Đảm bảo Product `Unavailable` và Product không tồn tại đều
    không làm lộ dữ liệu Product qua API detail công khai
-   [x] T012 Xử lý Category reference thiếu hoặc không tồn tại theo
    contract đã thống nhất, bảo đảm một record lỗi không làm hỏng toàn
    bộ catalog
-   [x] T013 Đảm bảo API công khai không trả dữ liệu Admin hoặc trường
    nhạy cảm không thuộc contract
-   [x] T014 Viết unit test cho catalog service: chỉ lấy Product
    `Available`, loại Product `Unavailable` và xử lý danh sách rỗng
    **Kết quả:** `backend/test/productService.test.js` pass 3 test
    cho visibility, Category reference thiếu và public field mapping.
-   [x] T015 \[P\] Viết unit test cho product detail service: Product
    `Available`, `Unavailable`, không tồn tại và Category reference lỗi
    **Kết quả:** Test visibility phủ `Available`, `Unavailable`,
    danh mục `Inactive` và Category reference thiếu.
-   [x] T016 Kiểm tra quyền truy cập public: catalog/detail không yêu
    cầu role; không vô tình gắn middleware Admin-only vào endpoint công
    khai. **Kết quả:** Routes public không gắn auth middleware.

------------------------------------------------------------------------

## Giai đoạn 3: Câu chuyện người dùng 1 --- Xem Catalog hoa khả dụng (P1) 🎯 MVP

-   [x] T017 \[P\] \[US1\] Xây dựng trang `CatalogPage` theo cấu trúc
    frontend hiện có, gọi API catalog và quản lý trạng thái tải dữ liệu
-   [x] T018 \[P\] \[US1\] Xây dựng component `ProductCard` hiển thị
    tên, ảnh và giá của Product theo FR-CB-001
-   [x] T019 \[US1\] Tích hợp catalog API với frontend service; ánh xạ
    dữ liệu theo API contract đã thống nhất
-   [x] T020 \[US1\] Hiển thị empty state rõ ràng khi API trả danh sách
    Product khả dụng rỗng
-   [x] T021 \[US1\] Hiển thị error state khi API lỗi hoặc mất kết nối
    và cung cấp thao tác thử lại
-   [x] T022 \[US1\] Xử lý ảnh URL rỗng/hỏng để tên và thông tin còn lại
    của Product vẫn đọc được; chi tiết fallback theo UI plan
-   [x] T023 \[US1\] Viết frontend test cho catalog: loading, danh sách
    có dữ liệu, empty, error và nội dung ProductCard
    **Kết quả:** 4 test CatalogPage pass trong Vitest.
-   [x] T024 \[US1\] Kiểm tra catalog không hiển thị Product
    `Unavailable` bằng dữ liệu kiểm thử đối chiếu với Product nguồn
    **Kết quả:** Backend unit test xác nhận visibility loại `Unavailable`;
    frontend chỉ render dữ liệu trả về từ public catalog API.

------------------------------------------------------------------------

## Giai đoạn 4: Câu chuyện người dùng 2 --- Xem chi tiết hoa (P1)

-   [x] T025 \[P\] \[US2\] Xây dựng trang `ProductDetailPage` theo
    router và layout hiện có, lấy định danh Product từ URL
-   [x] T026 \[US2\] Tích hợp product detail API với frontend service
    theo API contract đã thống nhất
-   [x] T027 \[US2\] Hiển thị tên, mô tả, giá, ảnh và danh mục của
    Product `Available` theo FR-CB-002
-   [x] T028 \[US2\] Hiển thị not-found state khi Product không tồn tại
    hoặc API xác định Product không khả dụng
-   [x] T029 \[US2\] Hiển thị loading state trong khi tải chi tiết hoa
-   [x] T030 \[US2\] Hiển thị error state khi API lỗi hoặc mất kết nối;
    phân biệt lỗi hệ thống với not-found
-   [x] T031 \[US2\] Đảm bảo truy cập trực tiếp URL Product
    `Unavailable` không hiển thị dữ liệu chi tiết
    **Kết quả:** Backend detail query giới hạn `status === Available`
    và trả 404 cho Product không hợp lệ/không khả dụng.
-   [x] T032 \[US2\] Viết frontend test cho ProductDetailPage: loading,
    available detail, not-found và error
    **Kết quả:** 4 test ProductDetailPage pass trong Vitest.

------------------------------------------------------------------------

## Giai đoạn 5: Tích hợp, khả năng sử dụng và kiểm thử chéo

-   [ ] T033 **BLOCKED** \[P\] Kiểm tra responsive catalog và detail trên màn hình
    nhỏ theo NFR-CB-002
    **Lý do:** CSS responsive đã thêm nhưng chưa có bằng chứng kiểm
    tra trình duyệt trên viewport thực tế.
-   [ ] T034 **BLOCKED** \[P\] Kiểm tra điều hướng, nhãn chữ và khả năng thao tác
    bằng bàn phím theo NFR-CB-002
    **Lý do:** Chưa có automation browser hoặc bằng chứng thao tác
    bàn phím thực tế.
-   [x] T035 Kiểm tra nhất quán visibility rule giữa catalog list và
    product detail: Product `Unavailable` không xuất hiện ở list và
    không truy cập được dữ liệu qua URL detail
-   [x] T036 Kiểm thử tích hợp API catalog với dữ liệu Product/Category
    thực tế hoặc fixture phù hợp, xác minh kết quả khớp dữ liệu nguồn
-   [x] T037 Kiểm thử tích hợp API detail với Product `Available`,
    `Unavailable` và ID không tồn tại
    **Kết quả:** Seed demo; detail Product Available trả 200,
    Product Unavailable và ID không tồn tại trả 404.
-   [x] T038 Kiểm tra trạng thái Category reference thiếu/không hợp lệ
    theo contract đã chốt
-   [ ] T039 **BLOCKED** Xác minh thay đổi availability được phản ánh ở lần truy vấn
    công khai tiếp theo; không mở rộng sang xác minh trước thao tác mua
    của cart/checkout
    **Lý do:** Chưa có luồng Admin để thay đổi trạng thái hoặc fixture
    dữ liệu được phép thay đổi.
-   [x] T040 Kiểm tra chéo spec ↔ plan ↔ tasks: xác minh mỗi FR-CB và
    NFR-CB có task đảm nhận
-   [x] T041 Chạy các test liên quan và ghi nhận kết quả; không đánh dấu
    task hoàn thành nếu chưa có bằng chứng kiểm thử
    **Kết quả:** Backend 4/4 tests, frontend 12/12 tests, frontend lint
    và production build đều pass; API catalog/detail/category đã kiểm tra
    với dữ liệu demo.

------------------------------------------------------------------------

## Giai đoạn 6: Chốt phụ thuộc và các điểm cần xác nhận

-   [x] T042 Xác nhận FR-15 chọn phương án A hoặc B cho Product
    `Available` thuộc Category `Inactive`; chỉ triển khai quy tắc tương
    ứng sau khi có quyết định
-   [ ] T043 **BLOCKED** Xác nhận availability contract từ
    `feat-admin-product-management` đã được tích hợp và backend sử dụng
    đúng field/trạng thái được duyệt
    **Lý do:** Model catalog đã dùng `status`, nhưng feature Admin
    chưa được triển khai để tạo/sửa field này end-to-end.
-   [x] T044 Xác nhận API contract giữa frontend và backend thống nhất,
    không tự thêm response fields hoặc schema ngoài contract
-   [x] T045 Ghi nhận quyết định Q-CB-002 về gallery nhiều ảnh, ảnh dự
    phòng, pagination và currency format; không đưa các mục chưa được
    duyệt thành acceptance criteria

------------------------------------------------------------------------

## Bổ sung: Phân cấp danh mục và duyệt theo nhóm

-   [x] T046 Cập nhật spec/plan theo yêu cầu ba nhóm danh mục và các mục con
-   [x] T047 Thêm `parentCategory` self-reference và migration idempotent;
    giữ nguyên ID/link sản phẩm theo mapping đã duyệt
-   [x] T048 Cung cấp API cây danh mục và lọc catalog theo nhóm cha/con
-   [x] T049 Hiển thị điều hướng danh mục cha/con trên CatalogPage và
    đường dẫn danh mục trên ProductDetailPage
    **Kết quả:** Hiển thị “Tất cả hoa” và ba nhóm cha; lọc sản phẩm
    theo nhóm cha/con và đường dẫn chi tiết hoạt động đúng.
-   [x] T050 Cập nhật seed để tạo ba nhóm cha, mục con và gán demo đúng nhóm
-   [x] T051 Bổ sung test cho cây Category, lọc danh mục và UI điều hướng
-   [x] T052 Chạy migration trên dữ liệu hiện có; xác minh API và giao diện
    **Kết quả:** Migration chạy lặp lại; API trả 3 nhóm chính đúng thứ tự
    và lọc nhóm cha/con khớp dữ liệu demo.
-   [x] T053 Hiển thị mục con trong panel kiểu mega-menu, chỉ mở cho nhóm
    cha đang chọn; giữ các nhóm chính luôn nhìn thấy.
    **Kết quả:** Panel hiển thị mục con của nhóm cha đang hover/focus;
    nội dung đổi đúng giữa Hoa thành phẩm và Hoa sự kiện.
-   [x] T054 Tách thao tác lọc nhóm cha khỏi mở danh mục con; hỗ trợ
    hover/focus và nút disclosure trên màn hình cảm ứng.
    **Kết quả:** Click nhóm cha lọc toàn bộ sản phẩm thuộc nhóm; hover/focus
    mở mục con, và disclosure cung cấp thao tác mở/đóng cho touch. Frontend
    tests (13/13), lint và production build đều pass.
-   [x] T055 Thu gọn mega-menu để chỉ chiếm một phần chiều rộng và xếp
    danh mục con theo một cột.
    **Kết quả:** Panel giới hạn tối đa 420px trên desktop, thích ứng theo
    chiều rộng màn hình nhỏ; các mục con hiển thị dọc.
-   [x] T056 Neo panel danh mục con ngay bên dưới nhóm cha đang hover hoặc
    được mở bằng disclosure.
    **Kết quả:** Panel nằm ngay dưới “Hoa thành phẩm” hoặc nhóm đang mở;
    đã xác minh vị trí desktop và mobile.
-   [x] T057 Bổ sung sản phẩm mẫu Available để mỗi nhóm danh mục và danh
    mục con đều có ít nhất một hoa hiển thị trên catalog.
    **Kết quả:** Seed có 11 sản phẩm Available bao phủ 11 loại danh mục;
    giữ lại một sản phẩm Unavailable để kiểm tra bộ lọc public. Đã chạy seed
    sau khi được xác nhận; catalog hiển thị 11 sản phẩm và từng danh mục
    lọc ra ít nhất một sản phẩm.

------------------------------------------------------------------------

## Ma trận FR ↔ Task

  -----------------------------------------------------------------------
  FR / NFR                Task(s)                 Ghi chú
  ----------------------- ----------------------- -----------------------
  FR-CB-001               T004, T007--T009, T014, Catalog chỉ trả và hiển
                          T017--T024, T036        thị Product `Available`
                                                  với tên, ảnh, giá.

  FR-CB-002               T007, T010, T015,       Chi tiết Product khả
                          T025--T032, T037        dụng gồm tên, mô tả,
                                                  giá, ảnh và danh mục.

  FR-CB-003               T004, T008, T010--T013, Không tiết lộ Product
                          T016, T024, T031, T035, `Unavailable` qua list
                          T037                    hoặc truy cập trực tiếp
                                                  detail.

  FR-CB-004               T017, T020--T023, T025, Phân biệt loading,
                          T028--T030, T032        empty, error và
                                                  not-found ở đúng ngữ
                                                  cảnh.

  FR-CB-005               T047--T052              Category cha/con và lọc
                                                  catalog theo nhóm.

  NFR-CB-001              T007, T013, T016,       API công khai không yêu
                          T035--T037              cầu role và không trả
                                                  dữ liệu Admin/nhạy cảm.

  NFR-CB-002              T033--T034              Responsive, bàn phím và
                                                  nhãn chữ.

  BR-CB-001               T004, T008--T009, T014, Visibility rule dựa
                          T024, T036, T043        trên availability
                                                  contract do Admin
                                                  feature sở hữu.

  BR-CB-002               T010--T011, T015, T031, Product `Unavailable`
                          T035, T037              không được trả qua
                                                  catalog/detail công
                                                  khai.

  BR-CB-003               T006, T012, T038, T042  Phương án B đã chọn;
                                                  danh mục Inactive bị ẩn.

  SC-CB-001               T014--T016, T024, T031, Kiểm chứng không có
                          T035--T037              Product `Unavailable`
                                                  trong kết quả công
                                                  khai.

  SC-CB-002               T018--T019, T022, T027, Dữ liệu cần thiết hiển
                          T036--T038              thị đầy đủ hoặc biểu
                                                  diễn thiếu dữ liệu theo
                                                  contract.

  SC-CB-003               T020--T023, T028--T030, Các trạng thái giao
                          T032                    diện quan sát và kiểm
                                                  thử được.
  -----------------------------------------------------------------------

## Ghi chú thực hiện

-   Các task trong file là trạng thái kế hoạch ban đầu; chưa có task nào
    được đánh dấu `[x]`.
-   `[P]` biểu thị công việc có thể thực hiện song song khi các phụ
    thuộc đầu vào đã sẵn sàng.
-   Không triển khai availability bằng cách suy đoán từ `stock`; Spec
    xác định availability là trạng thái Admin quản lý và Product model
    hiện chưa có `isAvailable`.
-   Không tự quyết định cách xử lý Category `Inactive`; phụ thuộc FR-15.
-   Không tự thêm pagination, search/filter/sort, gallery nhiều ảnh hoặc
    quy tắc currency format vào acceptance.
-   Tên file, endpoint, response schema và vị trí code thực tế phải được
    điều chỉnh theo repository và API contract được duyệt.
-   Xác minh lại availability trước thao tác mua thuộc cart/checkout,
    không thuộc phạm vi task của catalog.
