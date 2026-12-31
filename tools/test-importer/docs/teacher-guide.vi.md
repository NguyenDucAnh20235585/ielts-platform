# Hướng dẫn dùng công cụ nhập đề IELTS từ sách

Công cụ đọc sách luyện thi (PDF, kể cả bản scan) và file nghe, rồi tạo **bản nháp** đề trên web.
Mọi thứ chạy trên máy của bạn, không gửi dữ liệu ra ngoài, không cần tài khoản hay khoá API.

Máy chỉ làm lượt đầu. **Bạn luôn là người kiểm tra cuối cùng**: máy đánh dấu những chỗ nó không chắc,
bạn xem và sửa trên một trang web chạy ngay trên máy.

> Sách Cambridge có bản quyền: chỉ dùng nội bộ, không chia sẻ file kết quả, ảnh trang hay nội dung đề ra ngoài.

## 1. Cài đặt (nhờ bộ phận kỹ thuật làm một lần)

1. Cài **Docker Desktop** (Windows) và mở nó một lần cho đến khi hiện "Running".
2. Bộ phận kỹ thuật đặt mã nguồn tại `D:\IELTS_Web_Reading_Listening\ielts-platform`.
3. Thư mục kết quả: `D:\IELTS_Web_Reading_Listening\ocr-output` (tự tạo khi dùng lần đầu).
4. (Tuỳ chọn) AI kiểm tra lần hai: xem mục 7.

## 2. Mỗi lần dùng

- Mở Docker Desktop (đợi "Running").
- Vào `ielts-platform\tools\test-importer`, bấm đúp **`start.bat`**. Trình duyệt mở trang
  `http://127.0.0.1:8765/`. Lần đầu có thể mất vài phút.
- Làm xong: bấm đúp **`stop.bat`**. Các file đã lưu vẫn còn nguyên.

## 3. Quy trình 5 bước

1. **Tải sách lên.** Ở "Thêm sách mới", chọn file PDF và các file nghe (mỗi test một file), bấm
   "Tải lên và phân loại trang". Máy đọc từng trang (sách scan dày có thể mất 10–20 phút).
2. **Kiểm tra bản đồ trang.** Máy liệt kê trang của từng Part/Passage và trang đáp án. Bấm vào một ô để
   xem trang bên phải. Nếu sai, gõ lại số trang (ví dụ `12, 13` hoặc `12-14`) rồi bấm "Lưu bản đồ trang".
3. **Quét từng test.** Ở thư viện, bấm "Quét" cho Reading hoặc Listening của từng test.
4. **Xem lại và sửa** (mục 4).
5. **Xuất bản cuối.** Bấm "Xuất bản cuối". Máy chỉ cho xuất khi không còn **lỗi chặn** và (với Listening)
   đã xác nhận chỗ cắt audio. Kết quả nằm trong `ocr-output\_ready\<sách>-t<số>-<kỹ năng>`. Gửi thư mục đó
   cho bộ phận kỹ thuật để đưa lên web dưới dạng bản nháp; bạn xem lại và đăng trên trang quản trị.

## 4. Trang xem lại

- **Bên trái:** ảnh trang sách. Bấm **số câu** (bên phải) để nhảy tới đúng dòng của câu đó trên trang.
- **Bên phải:** mọi trường đều sửa được: tiêu đề, bài đọc, hướng dẫn, nội dung câu, lựa chọn, đáp án.
- **"Những chỗ cần kiểm tra":**
  - **Lỗi chặn** (đỏ): phải sửa, ví dụ thiếu đáp án, hai lần đọc đáp án ra khác nhau, đáp án không có trong
    các lựa chọn, thiếu câu trong dãy 1–40.
  - **Cần xem** (cam): máy không chắc, ví dụ chỉ một lần đọc thấy đáp án. Xem lại trên trang; nếu đúng thì
    tích "Đã xem".
  - **Ghi chú** (xám): thông tin, ví dụ máy bỏ cách viết "thirty five" vì vượt giới hạn số từ và giữ "35".
- Sửa xong bấm **"Lưu"** (máy tự kiểm tra lại). "Kiểm tra lại" chỉ kiểm tra, không lưu.
- Bản máy quét đầu tiên luôn được giữ riêng (`test.ocr.json`), nên có thể so sánh hoặc quét lại.

**Cách nhập đáp án**

| Kiểu đáp án | Gõ như sau |
|---|---|
| Điền chữ | `harbour` — nhiều cách đúng: `35 / thirty five` |
| Chọn 1 | `B`, `TRUE`, `NOT GIVEN`, `YES`, hoặc số La Mã chữ thường `iv` |
| Chọn nhiều | `B, D` |

Lựa chọn (A, B, C…): mỗi dòng một lựa chọn, dạng `A. nội dung`. Ô trống trong ghi chú/bảng viết `{{gap:12}}`.

## 5. Audio Listening

Máy đề xuất 3 điểm cắt để chia file nghe thành 4 phần. Với mỗi điểm, bấm **"Nghe"**: đoạn phát ra phải bắt
đầu bằng lời giới thiệu kiểu "Part 2…" ("Section 2…" ở sách cũ). Nếu lệch, sửa thời gian (phút:giây, ví dụ
`7:54.5`) rồi bấm **"Xác nhận và cắt"**. Cắt không làm giảm chất lượng âm thanh.

## 6. Ảnh minh hoạ (sơ đồ, bản đồ, bảng)

Ở nhóm câu cần ảnh, bấm "Chọn vùng ảnh trên trang" (hoặc "Thêm ảnh minh hoạ từ trang"), rồi kéo chuột trên
trang bên trái để khoanh vùng. Esc để huỷ.

## 7. AI kiểm tra lần hai (tuỳ chọn)

Một mô hình AI nhỏ chạy ngay trên máy có thể gợi ý lỗi chính tả do quét, đáp án không khớp chỗ trống.
Nó **chỉ gợi ý** (hiện thành mục "Cần xem"), không tự sửa gì, và đôi khi gợi ý sai.

- Cần máy có **từ 6 GB RAM** (khuyên dùng 12 GB trở lên). Máy yếu hơn thì bỏ qua: công cụ vẫn chạy đủ.
- Cài [Ollama](https://ollama.com), rồi mở PowerShell và chạy một lệnh theo RAM của máy:
  `ollama pull qwen2.5:1.5b` (6–12 GB), `ollama pull qwen2.5:3b` (12–20 GB), `ollama pull qwen2.5:7b` (từ 20 GB).
- Mở lại công cụ: nút "AI kiểm tra" sẽ hiện. Nếu chưa, rê chuột lên "AI cục bộ: chưa có" để xem lý do.

## 8. Sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `start.bat` báo Docker chưa chạy | Mở Docker Desktop, đợi "Running", chạy lại. |
| Trang không mở | Đợi thêm 1 phút rồi mở `http://127.0.0.1:8765/`. |
| Máy tìm sai trang của một Part | Sửa ở "Bản đồ trang", lưu, rồi "Quét lại" test đó. |
| Nhiều lỗi ở sách scan mờ | Bình thường hơn sách gốc điện tử; kiểm tra kỹ các mục đỏ và cam. |
| Quét lại làm mất chỉnh sửa | Quét lại ghi đè bản đang sửa; chỉ dùng khi bản đồ trang đã đổi. |
| Báo lỗi lạ | Chụp màn hình, gửi bộ phận kỹ thuật. |
