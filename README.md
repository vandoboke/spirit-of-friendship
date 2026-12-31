# Tinh thần bằng hữu / Spirit of Friendship

Trang tĩnh song ngữ, dựng lại theo bản thiết kế `SOF_WebDesign.pdf` (2017).

- Xem trang: mở `site/index.html` bằng trình duyệt.
- Sửa nội dung: mỗi nhóm nghệ sĩ là một file trong `content/groups/`. Phần giới thiệu, tiểu luận và dự án nằm trong `content/site.json`, niên biểu trong `content/timeline.json`.
- Ảnh: `assets/images/`. Mỗi ảnh có một bản lớn `.webp` và một bản vuông `-t.webp` (320 x 320).
- Giao diện: `assets/style.css` và `assets/app.js`.
- Sau khi sửa, chạy `node build.mjs` (cần Node 22 trở lên) để tạo lại thư mục `site/`. Không sửa trực tiếp trong `site/`.
- Đưa lên mạng: tải toàn bộ nội dung thư mục `site/` lên máy chủ.
