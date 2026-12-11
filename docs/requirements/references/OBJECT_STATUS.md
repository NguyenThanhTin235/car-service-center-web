# TỪ ĐIỂN TRẠNG THÁI VÀ CHUYỂN ĐỔI NGHIỆP VỤ

Tài liệu này định nghĩa chi tiết vòng đời, các trạng thái hiển thị nghiệp vụ và các sự kiện chuyển đổi trạng thái đối với các thực thể cốt lõi trong hệ thống quản lý Trung tâm dịch vụ Ô tô.

---

## 1. Lịch hẹn (Appointment)
Dùng để theo dõi quá trình từ khi khách hàng có nhu cầu đặt lịch đến khi mang xe tới xưởng.

### 1.1. Định nghĩa trạng thái
| Trạng thái nghiệp vụ | Ý nghĩa |
|:---:|---|
| **Chờ xác nhận** | Khách hàng đã đặt lịch trực tuyến hoặc Nhân viên quầy tạo tạm. Đang chờ xác nhận từ xưởng. |
| **Đã xác nhận** | Nhân viên quầy đã xác nhận thời gian lịch hẹn và năng lực tiếp nhận của xưởng. |
| **Đã dời lịch** | Khách hàng hoặc Nhân viên quầy thay đổi thời gian so với lịch gốc. |
| **Đã hủy** | Khách hàng chủ động hủy hoặc Nhân viên quầy hủy do khách thay đổi kế hoạch. |
| **Đã đến xưởng** | Khách đã mang xe đến xưởng và được đưa vào hàng đợi tiếp nhận. |

### 1.2. Chuyển đổi trạng thái
| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện |
|---|---|---|---|
| *(Khởi tạo)* | **Chờ xác nhận** | Tạo lịch hẹn mới trên hệ thống | Khách hàng / Nhân viên quầy |
| **Chờ xác nhận** | **Đã xác nhận** | Nhấn xác nhận lịch hẹn sau khi liên hệ xác minh | Nhân viên quầy |
| **Chờ xác nhận** / **Đã xác nhận** | **Đã dời lịch** | Đổi thời gian lịch hẹn | Khách hàng / Nhân viên quầy |
| **Đã dời lịch** | **Đã xác nhận** | Nhấn xác nhận lại lịch trình mới | Nhân viên quầy |
| **Chờ xác nhận** / **Đã xác nhận** | **Đã hủy** | Chọn hủy lịch hẹn kèm lý do | Khách hàng / Nhân viên quầy |
| **Đã xác nhận** / **Đã dời lịch** | **Đã đến xưởng** | Đánh dấu khách đã đưa xe đến xưởng | Nhân viên quầy |

---

## 2. Phiếu công việc (Work Order)
Đây là thực thể trung tâm của hệ thống, quản lý toàn bộ vòng đời của một lượt xe vào xưởng.

### 2.1. Định nghĩa trạng thái
| Trạng thái nghiệp vụ | Ý nghĩa |
|:---:|---|
| **Tiếp nhận (Bản nháp)** | Đang trong quá trình ghi nhận thông tin hiện trạng xe ban đầu (số km, mức nhiên liệu, tư trang, ảnh hiện trạng). |
| **Đang lập kế hoạch** | Đưa xe lên kiểm tra, chẩn đoán, đánh dấu vết lỗi, lập công việc và khai báo phụ tùng/nhân công dự kiến. |
| **Chờ duyệt báo giá** | Đã gửi báo giá cho khách hàng và đang chờ phản hồi phê duyệt. |
| **Đã duyệt** | Khách hàng đã đồng ý báo giá. Hệ thống tự động giữ chỗ phụ tùng trong kho và cho phép bắt đầu thi công. |
| **Đang sửa chữa** | Thợ đang thi công sửa chữa, hoặc đang kiểm định chất lượng / thực hiện sửa lại lỗi. |
| **Chờ thanh toán** | Đã hoàn tất 100% công việc, đạt kiểm định chất lượng và gửi yêu cầu lập hóa đơn sang Quầy dịch vụ. |
| **Đã quyết toán tài chính** | Hóa đơn đã được thanh toán đủ 100% (hoặc quyết toán bảo hành 0 đồng). Khóa các thay đổi về chi phí, sẵn sàng giao xe. |
| **Đã bàn giao** | Đã hoàn tất biên bản bàn giao và xuất xưởng xe cho khách hàng. |
| **Đã đóng hồ sơ** | Phiếu công việc đã được đóng vĩnh viễn sau khi thỏa mãn Cổng đóng hồ sơ, ghi nhận vào Lịch sử dịch vụ xe. |
| **Đã hủy** | Hủy phiếu công việc trước khi xuất kho vật tư và trước khi bắt đầu thi công. |

### 2.2. Chuyển đổi trạng thái
| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện | Cổng kiểm soát nghiệp vụ |
|---|---|---|---|---|
| *(Khởi tạo)* | **Tiếp nhận (Bản nháp)** | Tạo Phiếu công việc từ Hàng đợi tiếp nhận | Cố vấn dịch vụ / Quản trị viên | Hồ sơ tiếp nhận đang ở trạng thái **Đang chờ tiếp nhận** |
| **Tiếp nhận (Bản nháp)** | **Đang lập kế hoạch** | Lưu / Xác nhận thông tin tình trạng xe | Cố vấn dịch vụ / Quản trị viên | **Cổng tiếp nhận:** Có số km đồng hồ và mức nhiên liệu |
| **Đang lập kế hoạch** | **Chờ duyệt báo giá** | Gửi báo giá cho khách hàng qua hệ thống/email | Cố vấn dịch vụ / Quản trị viên | **Cổng báo giá:** Có ít nhất 1 dịch vụ & 1 công việc, tổng tiền > 0 |
| **Chờ duyệt báo giá** | **Đã duyệt** | Khách hàng hoặc Cố vấn xác nhận phê duyệt báo giá | Khách hàng / Cố vấn dịch vụ / Quản trị viên | **Cổng phê duyệt:** Tự động chuyển phụ tùng sang **Đang giữ chỗ** |
| **Chờ duyệt báo giá** | **Đang lập kế hoạch** | Khách hàng từ chối báo giá & yêu cầu điều chỉnh (hoặc hủy báo giá nháp) | Khách hàng / Cố vấn dịch vụ / Quản trị viên | Mở lại Phiếu công việc cho phép sửa đổi kế hoạch dịch vụ |
| **Chờ duyệt báo giá** / **Đang lập kế hoạch** | **Đã bàn giao** | Khách hàng từ chối làm dịch vụ & nhận lại xe sớm | Cố vấn dịch vụ / Quản trị viên | **Cổng xuất trả xe sớm:** Hoàn trả toàn bộ phụ tùng về kho, lập biên bản bàn giao |
| **Đã duyệt** | **Đang sửa chữa** | Kích hoạt bắt đầu thi công / Tự động xuất kho phụ tùng cho công việc | Cố vấn dịch vụ / Quản trị viên | **Cổng thi công:** Báo giá đã duyệt, phụ tùng sẵn sàng trong kho |
| **Đang sửa chữa** | **Đang sửa chữa** (Vòng lặp) | Hoàn thành công việc → Kiểm định Không đạt → Sửa lại → Kiểm định Đạt | Thợ / Nhân viên kiểm định / Cố vấn | Vòng lặp khắc phục lỗi kỹ thuật đến khi đạt kiểm định 100% |
| **Đang sửa chữa** | **Chờ thanh toán** | Gửi yêu cầu thanh toán sang quầy Thu ngân / Lễ tân | Cố vấn dịch vụ / Quản trị viên | **Cổng kiểm định & thanh toán:** 100% công việc hoàn thành & đạt kiểm định |
| **Chờ thanh toán** | **Đã quyết toán tài chính** | Xác nhận hóa đơn đã thanh toán đủ tiền hoặc phát hành hóa đơn bảo hành 0 đồng | Hệ thống (Tự động) | **Cổng tài chính:** Công nợ còn lại = 0 đồng, hóa đơn **Đã thanh toán** |
| **Đã quyết toán tài chính** | **Đã bàn giao** | Khách đối chiếu tài sản, ký biên bản bàn giao và xuất xưởng | Cố vấn / Nhân viên quầy / Quản trị viên | **Cổng bàn giao xe:** Công nợ = 0 đồng, hoàn tất biên bản bàn giao |
| **Đã bàn giao** | **Đã đóng hồ sơ** | Cố vấn kiểm tra điều kiện đóng hồ sơ hoặc hệ thống tự động đóng sau khi bàn giao | Cố vấn dịch vụ / Quản trị viên / Hệ thống | **Cổng đóng hồ sơ:** Xe đã bàn giao + Không còn việc mở/sửa lại + Không còn phụ tùng giữ chỗ + Hóa đơn **Đã thanh toán** |
| **Tiếp nhận (Bản nháp)** / **Đang lập kế hoạch** / **Chờ duyệt báo giá** | **Đã hủy** | Hủy phiếu công việc trước khi xuất kho *(thực tế hủy giữa chừng đi qua luồng xuất trả xe sớm sang Đã bàn giao / Đã đóng hồ sơ)* | Cố vấn dịch vụ / Quản trị viên | **Cổng hủy phiếu:** Chưa có phụ tùng nào bị xuất kho |

> **Lưu ý phân quyền Quản lý dịch vụ trên Phiếu công việc:** Quản lý dịch vụ chỉ có quyền **xem ở chế độ chỉ đọc** đối với thông tin chi tiết Phiếu công việc trên Bảng điều hành xưởng, không có quyền tạo, sửa, hủy, bàn giao hay đóng hồ sơ Phiếu công việc.

---

## 3. Vết lỗi phát hiện & Công việc

### 3.1. Vết lỗi phát hiện
| Trạng thái nghiệp vụ | Ý nghĩa |
|:---:|---|
| **Mới phát hiện** | Mới được đánh dấu trên sơ đồ xe hoặc tạo ghi chú hư hỏng. |
| **Đã gắn công việc** | Đã được liên kết vào ít nhất 1 công việc sửa chữa để xử lý. |
| **Đã xử lý** | Công việc liên kết đã hoàn thành và đạt kiểm định chất lượng. |

**Chuyển đổi trạng thái vết lỗi:**
- *(Tạo mới)* → **Mới phát hiện**: Khi Cố vấn đánh dấu vết lỗi phát hiện.
- **Mới phát hiện** → **Đã gắn công việc**: Khi Cố vấn tạo hoặc gán công việc sửa chữa vào vết lỗi này.
- **Đã gắn công việc** → **Đã xử lý**: Trạng thái hoàn tất xử lý khi công việc liên kết hoàn thành và đạt kiểm định chất lượng.

### 3.2. Công việc sửa chữa
| Trạng thái nghiệp vụ | Ý nghĩa |
|:---:|---|
| **Đã lên kế hoạch** | Đã lập kế hoạch dự trù giờ công, thợ phụ trách và phụ tùng. |
| **Đang thực hiện** | Đang được kỹ thuật viên thi công. |
| **Hoàn thành** | Đã hoàn tất thi công, chờ kiểm định chất lượng. |
| **Cần sửa lại** | Phải khắc phục lại do chưa đạt tiêu chuẩn kiểm định chất lượng. |
| **Đạt kiểm định** | Đạt toàn bộ tiêu chí kiểm định chất lượng cuối cùng. |

**Chuyển đổi trạng thái công việc:**
| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện |
|---|---|---|---|
| *(Khởi tạo)* | **Đã lên kế hoạch** | Tạo công việc từ Vết lỗi / Mẫu dịch vụ / AI Gợi ý / Thủ công | Cố vấn dịch vụ / Quản trị viên |
| **Đã lên kế hoạch** | **Đang thực hiện** | Bắt đầu thi công hoặc xuất kho phụ tùng cho công việc | Cố vấn dịch vụ / Quản trị viên |
| **Đang thực hiện** | **Hoàn thành** | Đánh dấu hoàn thành công việc, ghi nhận số lượng phụ tùng thực dùng | Cố vấn dịch vụ / Quản trị viên |
| **Hoàn thành** | **Cần sửa lại** | Đánh giá Không đạt trong bước kiểm định chất lượng | Cố vấn / Nhân viên kiểm định / Quản trị viên |
| **Cần sửa lại** | **Đang thực hiện** | Bắt đầu thi công khắc phục lỗi | Hệ thống / Cố vấn dịch vụ |
| **Hoàn thành** | **Đạt kiểm định** | Đánh giá Đạt trong bước kiểm định chất lượng | Cố vấn / Nhân viên kiểm định / Quản trị viên |

---

## 4. Báo giá
Quản lý sự đồng thuận về chi phí giữa Trung tâm và Khách hàng.

### 4.1. Định nghĩa trạng thái
| Trạng thái nghiệp vụ | Ý nghĩa |
|:---:|---|
| **Bản nháp** | Đang soạn thảo, điều chỉnh chiết khấu hoặc kiểm tra lại các khoản nhân công/phụ tùng. |
| **Đã gửi khách** | Đã gửi cho khách hàng xem và chờ phản hồi. |
| **Đã duyệt** | Khách xác nhận thực hiện. Khóa cố định đơn giá các hạng mục và giữ chỗ phụ tùng. |
| **Bị từ chối** | Khách không đồng ý phương án báo giá. |

### 4.2. Chuyển đổi trạng thái
| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện |
|---|---|---|---|
| *(Khởi tạo)* | **Bản nháp** | Tính toán chi phí và tạo Báo giá (lần đầu hoặc bổ sung) | Cố vấn dịch vụ / Quản trị viên |
| **Bản nháp** / **Bị từ chối** | **Đã gửi khách** | Gửi báo giá qua hệ thống/email cho khách hàng | Cố vấn dịch vụ / Quản trị viên |
| **Bản nháp** / **Đã gửi khách** / **Bị từ chối** | **Đã duyệt** | Xác nhận Khách hàng đồng ý báo giá (cố định đơn giá & giữ chỗ phụ tùng) | Cố vấn dịch vụ / Khách hàng / Quản trị viên |
| **Bản nháp** / **Đã gửi khách** / **Bị từ chối** | **Bị từ chối** | Ghi nhận Khách hàng từ chối báo giá (yêu cầu chỉnh sửa hoặc hủy làm dịch vụ) | Cố vấn dịch vụ / Khách hàng / Quản trị viên |

---

## 5. Hóa đơn
Quản lý công nợ và quá trình thanh toán.

### 5.1. Định nghĩa trạng thái
| Trạng thái nghiệp vụ | Ý nghĩa |
|:---:|---|
| **Bản nháp** | Nhận yêu cầu lập hóa đơn từ Cố vấn, đang kiểm tra trước khi phát hành. |
| **Đã phát hành** | Hóa đơn chính thức được phát hành, ghi nhận số tiền cần thanh toán. |
| **Đã thanh toán** | Khách đã thanh toán đủ tiền (số tiền còn lại bằng 0 đồng), hoặc tự động đạt khi phát hành hóa đơn bảo hành 0 đồng. |
| **Đã hủy** | Hủy hóa đơn do sai sót (chỉ áp dụng khi chưa có thanh toán thành công). |

### 5.2. Chuyển đổi trạng thái
| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện |
|---|---|---|---|
| *(Khởi tạo)* | **Bản nháp**| Nhận yêu cầu thanh toán từ Phiếu công việc (**Chờ thanh toán**) | Nhân viên quầy / Quản trị viên |
| **Bản nháp**| **Đã phát hành** | Nhấn Phát hành hóa đơn (khi tổng tiền > 0 đồng) | Nhân viên quầy / Quản trị viên |
| **Bản nháp** | **Đã thanh toán** | Nhấn Phát hành hóa đơn bảo hành 0 đồng | Nhân viên quầy / Quản trị viên / Hệ thống |
| **Đã phát hành** | **Đã thanh toán** | Xác nhận thanh toán đủ tiền (Tiền mặt / Thẻ / VietQR) | Nhân viên quầy / Hệ thống / Khách hàng (QR) |
| **Bản nháp** / **Đã phát hành** | **Đã hủy** | Hủy hóa đơn (đưa Phiếu công việc trở lại hàng đợi lập hóa đơn mới) | Nhân viên quầy / Quản lý / Quản trị viên |

---

## 6. Trạng thái Vật tư trong Công việc
Quản lý số lượng và trạng thái của phụ tùng được sử dụng cho từng công việc cụ thể.

| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện |
|---|---|---|---|
| *(Khởi tạo)* | **Dự kiến** | Thêm phụ tùng vào công việc (dự trù số lượng) | Cố vấn dịch vụ / Quản trị viên |
| **Dự kiến** | **Đang giữ chỗ** | Báo giá (chứa công việc này) chuyển sang trạng thái **Đã duyệt** | Cố vấn dịch vụ / Khách hàng / Hệ thống |
| **Đang giữ chỗ** | **Đã xuất kho** | Bắt đầu thi công Phiếu công việc/Công việc, trừ tồn thực tế và ghi Thẻ kho | Cố vấn dịch vụ / Quản trị viên |
| **Đã xuất kho** | **Đã sử dụng** / **Đã hoàn trả kho**| Khi công việc hoàn tất: ghi nhận số lượng thực dùng và hoàn trả phần dư về kho; nếu thực dùng bằng 0 chuyển thẳng **Đã hoàn trả kho** | Cố vấn dịch vụ / Quản trị viên |
| **Dự kiến** / **Đang giữ chỗ** / **Đã xuất kho** | **Đã hoàn trả kho** | Hủy dịch vụ giữa chừng và xuất trả xe sớm, hoàn kho nếu đã xuất | Cố vấn dịch vụ / Quản trị viên |

---

## 7. Tiếp nhận xe tại xưởng
Quản lý hàng đợi xe vào xưởng từ lịch hẹn đã đến, khách vãng lai, xe cứu hộ hoặc tiếp nhận bảo hành.

| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện |
|---|---|---|---|
| *(Khởi tạo)* | **Đang chờ tiếp nhận** | Đánh dấu khách có hẹn đã đến hoặc tạo phiếu tiếp nhận Vãng lai / Cứu hộ / Bảo hành | Nhân viên quầy / Cố vấn / Quản trị viên |
| **Đang chờ tiếp nhận** | **Đã tạo phiếu công việc** | Khởi tạo Phiếu công việc từ hồ sơ trong hàng đợi | Cố vấn dịch vụ / Quản trị viên |
| **Đang chờ tiếp nhận** | **Đã hủy** | Hủy hồ sơ tiếp nhận trước khi tạo Phiếu công việc | Nhân viên quầy / Cố vấn / Quản lý / Quản trị viên |

---

## 8. Phiếu nhập kho phụ tùng
Quản lý chứng từ nhập kho mua hàng từ nhà cung cấp và nhập tồn đầu kỳ.

| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện |
|---|---|---|---|
| *(Khởi tạo)* | **Bản nháp** | Lưu bản nháp phiếu nhập kho để kiểm đếm thực tế (chưa tăng tồn kho và chưa đổi giá vốn) | Quản lý dịch vụ / Quản trị viên |
| *(Khởi tạo)* / **Bản nháp** | **Đã ghi sổ** | Xác nhận ghi sổ nhập kho: tăng tồn kho thực tế, tính lại giá vốn bình quân di động, ghi Thẻ kho | Quản lý dịch vụ / Quản trị viên |
| **Bản nháp** / **Đã ghi sổ** | **Đã hủy** | Hủy phiếu nhập kho; nếu đã ghi sổ phải còn đủ tồn kho thực tế để hoàn trừ và khôi phục giá vốn | Quản lý dịch vụ / Quản trị viên |

---

## 9. Giao dịch thanh toán
Theo dõi từng giao dịch thu tiền mặt, thẻ ngân hàng hoặc chuyển khoản VietQR.

| Từ trạng thái | Trạng thái tiếp theo | Sự kiện kích hoạt | Đối tượng thực hiện |
|---|---|---|---|
| *(Khởi tạo)* | **Chờ thanh toán** | Khởi tạo giao dịch chuyển khoản VietQR chờ đối soát (hiệu lực 15 phút) | Nhân viên quầy / Khách hàng / Quản lý / Quản trị viên |
| *(Khởi tạo)* / **Chờ thanh toán** | **Thanh toán thành công** | Ghi nhận thu tiền mặt/thẻ hoặc nhận xác nhận tự động qua cổng VietQR khớp công nợ | Nhân viên quầy / Quản trị viên / Hệ thống |
| **Chờ thanh toán** | **Thanh toán thất bại** | Hết hạn 15 phút, người dùng hủy giao dịch QR, tạo mã QR mới thay thế, hoặc hủy hóa đơn liên quan | Nhân viên quầy / Khách hàng / Hệ thống |
