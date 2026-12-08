# Ôn thi TMĐT

Web ôn cuối kỳ môn Nhập môn Thương mại điện tử. Học liệu gồm 5 chương lý thuyết, 6 buổi thực hành và 439 ảnh slide. Mỗi bài có phần cần nhớ, tóm tắt theo chủ đề, ghi chú từng slide và bảng được trích từ PowerPoint. Trang tìm kiếm nhận từ khóa tiếng Việt có dấu hoặc không dấu.

## Mở web

Bản phát hành cho sinh viên ở [GitHub Pages](https://thaianhh14.github.io/on-thi-tmdt/).

Trên Windows, bấm đúp `Mo-web.cmd`. Nút mở sử dụng cổng 4173. Trên máy mới cần Node.js từ 22.13 và npm để tải thư viện lần đầu.

```sh
npm ci
npm run dev -- --port 4173
```

Web chạy tại [127.0.0.1:4173](http://127.0.0.1:4173/). Dùng `npm run build` để xuất thư mục tĩnh `dist`. Khi triển khai, đưa toàn bộ nội dung của `dist` lên máy chủ tĩnh. Liên kết dùng hash để mở đúng bài, kể cả khi web nằm trong thư mục con.

Nếu khôi phục từ bản sao Git, chạy `git clone "Ôn thi TMĐT - Git backup.bundle" on-thi-tmdt` trong thư mục chứa file backup, rồi mở launcher trong thư mục mới.

## Các chế độ ôn

- **Luyện trắc nghiệm** có 1.250 câu. Luyện từng câu hiện đáp án và đoạn slide liên quan ngay. Thi thử hiện điểm sau khi nộp.
- **Flashcard** có 663 thẻ theo slide. Sinh viên có thể lưu thẻ vào bộ riêng và đánh dấu đã thuộc hoặc cần ôn lại.
- **Tạo bộ đề** cho phép trộn ngẫu nhiên hoặc chọn từng câu có dẫn nguồn. Bộ đề cũ lưu từ phiên bản trước có thể mở để chọn lại câu hỏi.
- **Tiến độ** ghi bài đã đánh dấu, vị trí vừa học và tối đa 50 lượt làm đề gần nhất. Dữ liệu nằm trong trình duyệt và không đồng bộ giữa thiết bị.

## Nguồn và cập nhật

Học liệu được biên soạn từ 11 tệp PowerPoint do người dùng cung cấp. Ngân hàng lấy đáp án từ chính slide được dẫn, còn phương án nhiễu cũng trích từ bộ slide. Thẻ học chép các ý nhìn thấy trong slide, bảng và sơ đồ đã đối chiếu. Thông tin liên hệ cá nhân trên một số trang bìa và trang kết đã được ẩn trong bản chia sẻ.

Trang bìa dùng `public/study-hero.webp`, tạo bằng ImageGen tích hợp. Prompt tạo ảnh được ghi bên dưới. Font Source Serif 4 có giấy phép đi kèm trong `public/fonts`.

> Wide landscape 3:2 crop-safe editorial still-life photograph for the right half of a Vietnamese university e-commerce study dashboard. Moody but warm studio scene on a deep wine burgundy seamless paper table/backdrop, left quarter empty and smoothly dark burgundy so a web gradient can blend it. On the right, a handsome upright cream hardcover book without text, half open cream notebook, three stacked study books with ochre and wine cloth binding, a small kraft cardboard e-commerce shipping box, and a brushed silver small shopping cart resting on the books. A few subtly placed blank study index cards, amber highlights, realistic finely grained materials, directional afternoon light, slightly elevated three-quarter viewpoint. Sophisticated editorial art, deep dark maroon shadows, strong silhouette, modern university visual identity. No typography, no labels, no people, no graphic overlays, no logos, no watermarks.

`src/data/lessons.json` và `src/data/memory-notes.json` chứa tóm tắt và các ý cần nhớ. `src/data/slides.json` lưu văn bản, bảng và ghi chú trích từ PowerPoint. `src/data/visual-notes.json` lưu mô tả cho một số hình và sơ đồ. Ảnh nằm trong `public/slides/<mã-bài>/<số-slide>.jpg`. Lệnh `npm run study` tạo lại đề, thẻ và dữ liệu tra cứu từ học liệu hiện có.

Hai script trong `scripts` hỗ trợ dựng lại học liệu từ PPTX:

```powershell
python scripts/extract-course.py 'C:/Users/Admin/Desktop/NHẬP MÔN TMĐT' src/data/slides.json
./scripts/export-slides.ps1 -Source 'C:/Users/Admin/Desktop/NHẬP MÔN TMĐT'
```

Script xuất ảnh cần PowerPoint trên Windows. Nó bỏ qua ảnh đã có để tiếp tục một lần xuất gián đoạn. Nếu thay nội dung của một bộ slide, dùng thư mục xuất mới để tạo lại ảnh của bộ đó.

```sh
npm run check
npm run build
npx astryx doctor --built dist
```

## GitHub Pages

Nhánh `main` chứa mã nguồn. Nhánh `gh-pages` chứa thư mục `dist` đã build và được chọn làm nguồn xuất bản. Khi cập nhật, chạy các bước kiểm tra trên rồi đưa bản build mới lên nhánh `gh-pages`, giữ file `.nojekyll`.
