# Người 3D giống thật (Mixamo)

Chế độ **Ở Lại Quy Nhơn** dùng mô hình người có khung xương và hoạt ảnh từ [Mixamo](https://www.mixamo.com) cho người chơi và 5 nhân vật có tên. Thiếu file nào thì nhân vật đó dùng người dựng bằng khối như cũ, nên game vẫn chạy bình thường.

Mixamo miễn phí (cần tài khoản Adobe), mô hình và hoạt ảnh được dùng trong game, kể cả game thương mại. Không được phân phối lại các file này như một bộ tài nguyên riêng.

## 1. Tải nhân vật

Tab **Characters** → chọn nhân vật → **Download**:
- Format: **FBX Binary (.fbx)**
- Pose: **T-pose**

Lưu vào `public/models/people/raw/` và đổi tên như sau:

| Tên file | Dùng cho | Gợi ý chọn |
|---|---|---|
| `player-1.fbx` … `player-4.fbx` | Người chơi chọn lúc tạo nhân vật | 2–4 người trẻ mặc đồ thường ngày, cả nam và nữ |
| `dibay.fbx` | Dì Bảy, chủ nhà trọ | Phụ nữ trung niên |
| `loc.fbx` | Anh Lộc, chủ quán cà phê | Đàn ông khoảng 30 tuổi |
| `maian.fbx` | Mai An, hướng dẫn viên bảo tàng | Cô gái trẻ, tóc dài |
| `khoi.fbx` | Khôi, dạy chèo SUP | Chàng trai trẻ, dáng thể thao |
| `tuan.fbx` | Tuấn, xe ôm | Chàng trai trẻ, đồ thường ngày |

## 2. Tải hoạt ảnh

Tab **Animations** → chọn động tác (với nhân vật nào cũng được) → **Download**:
- Format: **FBX Binary (.fbx)**
- Skin: **Without Skin**
- Frames per Second: **30**
- Đánh dấu **In Place** nếu động tác có ô này (đi, chạy)

| Tên file | Tìm trên Mixamo | Bắt buộc |
|---|---|---|
| `anim-idle.fbx` | "Breathing Idle" hoặc "Idle" | ✔ |
| `anim-walk.fbx` | "Walking" | ✔ |
| `anim-run.fbx` | "Running" hoặc "Jogging" | |
| `anim-talk.fbx` | "Talking" | |
| `anim-sit.fbx` | "Sitting Idle" (ngồi trên xe máy) | |
| `anim-guitar.fbx` | tìm "guitar" (Khôi đàn ở quảng trường) | |

## 3. Chuyển sang GLB và nén

File FBX của Mixamo nặng 30–90 MB mỗi nhân vật. Cần chuyển và nén còn khoảng 1 MB:

1. `npm run people` để cập nhật danh sách.
2. Chạy `npm run dev` rồi mở `http://localhost:5173/tools/people.html`. Trang này đọc từng `raw/<tên>.fbx`, đổi vật liệu, gộp độ trong suốt của tóc/lông mi vào ảnh màu, thu nhỏ texture còn 1024 px rồi ghi `.cache/people-glb/<tên>.glb`. Chỉ chuyển vài người: `?only=maian,khoi`.
3. `npm run people-compress` để nén meshopt + WebP vào `public/models/people/<tên>.glb`, chép các `anim-*.fbx` (nhẹ) ra ngoài `raw/`, và ghi lại `people.json`.

Tải lại trang là thấy người mới. Nhân vật có `<tên>.glb` thì dùng bản này, không đọc FBX gốc nữa.

## 4. Kiểu tóc và màu đồ

Với người giống thật, màn tạo nhân vật và **Thay đồ** cho:
- **Kiểu tóc:** mượn tóc của nhân vật khác. Tóc được ướm theo khung đầu của người mặc, rồi gắn vào xương đầu. Danh sách kiểu tóc nằm ở `REAL_HAIRS` trong `src/life/creator.js`.
- **Màu tóc, da, áo, quần/váy, giày:** đổi màu ngay trên ảnh gốc, vẫn giữ nếp vải và sợi tóc. Nhân vật có áo và quần chung một mesh thì được tách tại hông.
- **Râu:** để hoặc cạo (chỉ với nhân vật có râu).

Các phần được nhận ra qua tên mesh của Mixamo (`Hair`, `Shirt`, `Pants`, `Sneakers`, `Body`…). Khi thêm nhân vật mới, mở `http://localhost:5173/tools/people-style.html` để xem tóc của từng người đặt lên đầu người khác có khớp không, và `?mode=color` để xem đổi màu.

## Lưu ý

- Thư mục `raw/` không đưa lên git. Các file `.glb`, `anim-*.fbx` và `people.json` thì có, nên bản trên Vercel cũng có người giống thật (tổng khoảng 14 MB, mỗi nhân vật chỉ tải khi cần).
- Đám đông đi dạo ngoài phố vẫn là người khối để game chạy nhẹ trên điện thoại.

## Đang dùng

| File | Nhân vật Mixamo |
|---|---|
| `dibay` | Martha |
| `loc` | Leonard |
| `maian` | Kate |
| `khoi` | Bryce |
| `tuan` | Lewis |
| `player-1` … `player-4` | Megan, Remy, Sophie, Adam |
| `anim-idle`, `anim-walk`, `anim-run` | Breathing Idle, Walking (Male Standard Walk), Standard Run |
| `anim-talk`, `anim-sit`, `anim-guitar` | Talking (General Conversation), Sitting Idle, Guitar Playing |
