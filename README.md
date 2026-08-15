# Một lá thư

Trang web mở thư tương tác, viết bằng HTML/CSS/JavaScript thuần và có thể deploy trực tiếp lên Vercel.

## Sửa nội dung thư

Mở `letter-content.js` và thay nội dung bên phải của các trường:

- `recipient`: tên người nhận
- `place`, `date`: nơi và ngày viết thư
- `greeting`: lời chào đầu thư
- `paragraphs`: từng đoạn trong thân thư, mỗi đoạn nằm trong dấu ngoặc kép
- `closing`, `signature`: lời kết và chữ ký
- `postscript`: tái bút; để chuỗi rỗng `""` nếu không dùng
- `music.src`: đường dẫn file nhạc nền; để trống để dùng ambient mặc định
- `music.volume`: âm lượng từ `0` đến `1`, nên giữ trong khoảng `0.15`–`0.3`

Không cần sửa `index.html` khi chỉ thay nội dung.

Để dùng bài hát riêng, đặt file MP3 vào thư mục `assets`, sau đó điền đường dẫn, ví dụ `src: "assets/background-music.mp3"`. Nhạc bắt đầu khi người nhận nhấn con dấu, vì trình duyệt không cho phép tự phát âm thanh trước tương tác đầu tiên.

## Xem thử trên máy

Chạy một web server bất kỳ trong thư mục này, ví dụ:

```bash
npx serve .
```

Sau đó mở địa chỉ được in ra trong terminal.

## Deploy Vercel

Import thư mục/repository này vào Vercel. Không cần Build Command; Output Directory để trống. Mỗi lần cập nhật nội dung, push thay đổi để Vercel deploy lại.
