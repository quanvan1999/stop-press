<img src="public/icon.svg" width="64" height="64" alt="">

# STOP PRESS

Game web 2D học từ vựng cho người Việt, có hai khóa: **tiếng Anh** (khoảng IELTS 4.5–5.0 muốn lên 5.5) và **tiếng Trung giản thể** (khoảng HSK 3–4). Giao diện luôn là tiếng Việt. Bạn là biên tập viên ca đêm của một tờ báo (năm 1954 ở khóa tiếng Anh, thời Đường tưởng tượng ở khóa tiếng Trung): viết tin đúng dữ kiện, nghe các cuộc gọi, và tìm ra vì sao cây cầu mới đóng cửa chỉ sau ba tuần.

Chương 1 gồm 5 số báo và 1 hồ sơ phá án, mỗi khóa dạy 15 từ/cụm từ. Mỗi từ quay lại trong Hộp thư độc giả sau 1, 3 và 7 ngày.

Chọn khóa ngay ở bìa hoặc trong Cài đặt. Mỗi khóa giữ tiến độ và sổ từ riêng, đổi qua lại không mất gì. Chạm vào từ bất kỳ trong bài để nghe đọc và xem phiên âm: IPA cho tiếng Anh, pinyin kèm thanh điệu cho tiếng Trung. Với thẻ từ thì nhấn giữ.

Tiến độ nằm trong `localStorage` của trình duyệt, không có máy chủ. Trong Cài đặt có **Xuất bản lưu** (một tệp JSON gồm mọi khóa đã chơi) và **Nhập bản lưu** (kiểm tra cả tệp, cho so với bản đang chơi rồi mới thay). Định dạng và phần kiểm tra ở `src/engine/backup.ts`; đổi cấu trúc bản lưu thì tăng `FORMAT` và viết bước chuyển từ bản cũ.

## Chạy

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # kiểm tra nội dung và lịch ôn
pnpm e2e        # tự chơi trọn chương 1 (lần đầu cần: npx playwright install chromium)
pnpm build      # bản phát hành trong dist/
```

Mỗi số báo mở vào một ngày thật. Khi chơi thử, bấm **“Chơi thử: sang ngày mai luôn”** ở bàn làm việc để đi tiếp ngay.

## Sửa ở đâu

| Muốn đổi | Mở |
|---|---|
| Từ vựng và câu ôn | `src/content/en/words.ts`, `src/content/zh/words.ts` |
| Tin, cuộc gọi, manh mối từng ngày | `issues.ts` trong cùng thư mục |
| Hồ sơ phá án, đoạn kết | `casefile.ts` |
| Cách đọc và nghĩa của từng từ khi chạm vào | `lexicon.ts` |
| Lỗi hay gặp khi viết bài | `slips.ts` |
| Tên báo, chữ trên bìa và phong bì | `paper.ts` |
| Lịch ôn 1/3/7 ngày | `src/engine/srs.ts` |
| Kiểu chuyển động (giấy, dấu, chì), lò xo, mực chuyển cảnh | `src/motion/` |
| Nhân vật mặc gì, đêm nào | `src/content/wardrobe.ts` |
| Lưới chấm in, cảnh bến cảng | `src/gfx/` |

Sửa nội dung xong hãy chạy `pnpm test`: bài kiểm tra sẽ báo nếu thiếu phản hồi cho một thẻ, gợi ý chữ cái lệch, một từ chưa có cách đọc, hoặc một từ chưa được luyện đủ.

## Chuyển động

Dùng [GSAP](https://gsap.com) cho mọi màn diễn có kịch bản, và lò xo tự viết (`Spring`) cho mọi thứ cầm trên tay. Mỗi chất liệu có đúng một kiểu chuyển động, đặt tên trong `src/motion/core.ts`: `paper`, `slam`, `lead`, `sway`, `jolt`.

- Màn mới thì dùng `useEnter`: nó đặt trạng thái đầu trước khi trình duyệt vẽ, và chờ mực mở ra rồi mới diễn.
- Sang màn khác thì dùng `travel()`. Bấm giữa chừng vẫn được: mực dâng ngược lại từ chỗ đang dở.
- Mực và giấy không bao giờ trong suốt. Cần cho hiện ra thì dùng `appear()`.
- Người chơi bật “giảm chuyển động” trong máy thì `calm()` là đúng, và mọi thứ đứng sẵn ở chỗ cuối.

## Tạo lại tài nguyên

- **Nhân vật ghép lớp:** đầu và thân trên nền xanh ở `art/rig`, điểm nối cổ ở `art/rig/rig.json`. Chạy `python tools/rig.py`, rồi soi chỗ nối bằng `python tools/rigsheet.py <tên> <ảnh ra>`. `dye.json` in lại một bộ đồ bằng màu khác cho đêm chưa có tranh.
- **Nhịp giọng đọc:** `python tools/timing.py en|zh [mã đoạn]` sau mỗi lần đổi giọng, để chữ sáng lên đúng lúc được đọc.
- **Quay từng khung hình để soi chuyển động:** `node tools/frames.mjs <thư mục> phone|wide [cảnh]` khi máy chủ dev đang chạy ở cổng 5199.
- **Tranh:** ảnh gốc ở `art/raw`, chạy `python tools/art.py` (cần numpy, scipy, pillow).
- **Bối cảnh của từng khóa:** khóa tiếng Anh ở năm 1954, khóa tiếng Trung ở thành Hải Châu mang dáng thời Đường. Tên người, đồ vật và lời trên nút nằm ở `src/content/<khóa>/world.ts`. Tranh thời Đường đặt tên `tang_<tên tranh cũ>.png` trong `art/raw`, nhân vật thì khóa `tang_<tên>` trong `art/rig/rig.json`. Thiếu tranh nào thì khóa tiếng Trung dùng tạm tranh cũ, chưa đủ bộ đồ thì mặc lại lần lượt những bộ đã có.
- **Giọng đọc:** `python tools/voices.py <thư mục model> en|zh [mã đoạn hoặc từ]`, dùng Kokoro-82M (Apache-2.0) chạy trên máy. Không ghi mã thì chỉ tạo file còn thiếu.
- **Phông chữ Hán:** `python tools/fonts.py <thư mục phông>` sau khi thêm chữ mới vào khóa tiếng Trung.
- **Điện thoại nhấc máy được:** `python tools/phone.py` tách thân máy và ống nghe.
- **Tiếng động và nhạc:** `python tools/sounds.py`, tổng hợp hoàn toàn bằng code.
- **Chụp mọi màn để soi:** `node tools/shots.mjs <thư mục> phone|small|laptop|wide|desktop`. Thêm `LANG_ID=zh` ở đầu để chụp khóa tiếng Trung; `frames.mjs` cũng vậy.

## Nguồn và giấy phép của tài nguyên

- **Phông chữ:** Newsreader, Courier Prime, League Gothic, Mansalva và UnifrakturCook qua [Fontsource](https://fontsource.org); Noto Serif SC và Ma Shan Zheng đã cắt gọn, nằm ở `src/styles`. Tất cả theo SIL Open Font License 1.1, bản đầy đủ của hai phông chữ Hán ở `src/styles/licenses`.
- **Chuyển động:** GSAP, theo [giấy phép tiêu chuẩn của GSAP](https://gsap.com/standard-license).
- **Giọng đọc:** tạo bằng Kokoro-82M (Apache-2.0).
- **Tranh:** tạo bằng AI rồi xử lý lại bằng các script trong `tools`.
- **Nội dung tiếng Anh và tiếng Trung:** mới được soát bằng AI, chưa có giáo viên hay người bản xứ duyệt.
