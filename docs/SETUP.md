# Cài đặt dự án welth

Các bước để chạy app trên một máy mới hoặc một project Supabase mới.

## 1. Yêu cầu

- Node.js 22.13+, 24.3+ hoặc 26+
- Android Studio và Android SDK (iOS cần macOS và Xcode)
- Tài khoản [Clerk](https://dashboard.clerk.com), [Supabase](https://supabase.com/dashboard) và một Gemini API key

```bash
npm install
```

## 2. Biến môi trường

Có hai file, cả hai đều được git bỏ qua. Không commit key vào repo.

**`.env`** ở thư mục gốc, dùng cho app:

```
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_KEY=
```

`EXPO_PUBLIC_SUPABASE_KEY` là **publishable key** (`sb_publishable_...`), không phải secret key.

**`supabase/functions/.env`**, dùng cho Edge Function:

```
GEMINI_API_KEY=
```

> Mọi biến `EXPO_PUBLIC_*` đều bị nhúng vào app và người khác đọc được.
> Không đặt Gemini key, secret key của Supabase hay của Clerk vào đó.

## 3. Clerk

1. Tạo application, bật đăng nhập bằng email và mật khẩu, xác minh email bằng mã.
2. Bật **Native API** (mục Native applications).
3. Mở trang [Connect with Supabase](https://dashboard.clerk.com/setup/supabase) và kích hoạt tích hợp.
4. Chép publishable key vào `.env`.

## 4. Supabase

### 4.1. Kết nối Clerk

Mở trang [Third-Party Auth](https://supabase.com/dashboard/project/_/auth/third-party) của project, thêm **Clerk** với domain lấy ở bước 3.

### 4.2. Database

Chạy các script trong **SQL Editor**. Chọn đúng một trường hợp.

#### Project mới (database còn trống)

Chạy toàn bộ [`scripts/schema.sql`](../scripts/schema.sql) một lần. File này đã gồm bảng, RLS, quyền, index, hàm onboarding, trigger số dư và các ràng buộc. Không cần chạy thêm script nào.

`schema.sql` không chạy lại được trên database đã có bảng.

#### Database đã có dữ liệu (tạo từ bản schema cũ)

**Bước 1.** Chạy [`scripts/balance-trigger.sql`](../scripts/balance-trigger.sql). Script này:

- tạo trigger cập nhật số dư và hàm onboarding mới;
- chỉ cho phép `type` là `INCOME` hoặc `EXPENSE`;
- đổi category của các dòng "Starting balance" cũ;
- **tính lại số dư của mọi account** từ các giao dịch đã hoàn tất.

**Bước 2.** Chặn số tiền âm hoặc bằng 0:

```sql
alter table public.transactions drop constraint if exists transactions_amount_check;
alter table public.transactions
  add constraint transactions_amount_check check (amount > 0);
```

Cả hai bước chạy lại được.

#### Dữ liệu mẫu (chỉ cho môi trường dev)

[`scripts/seed.sql`](../scripts/seed.sql) tạo account và giao dịch mẫu.

> **Cảnh báo:** script **xóa toàn bộ** giao dịch, ngân sách và account của user được chọn trước khi tạo dữ liệu mới.

Đăng ký một tài khoản trong app trước, rồi đổi `target_clerk_id` trong script thành Clerk user id của bạn (xem ở Clerk Dashboard → Users).

### 4.3. Edge Function `extract-transaction`

Function đọc ảnh hóa đơn hoặc ghi âm bằng Gemini. Gemini key chỉ nằm trên Supabase. Luồng xử lý chi tiết: [AI_EXTRACTION.md](AI_EXTRACTION.md).

Function thứ hai, `ask-assistant`, trả lời câu hỏi ở tab Assistant. Nó dùng chung secret `GEMINI_API_KEY`. Luồng xử lý chi tiết: [AI_ASSISTANT.md](AI_ASSISTANT.md).

`<ref>` là mã project, lấy từ địa chỉ Dashboard: `supabase.com/dashboard/project/<ref>`.

```bash
npx supabase login
npx supabase secrets set --env-file supabase/functions/.env --project-ref <ref>
npx supabase functions deploy extract-transaction --project-ref <ref> --use-api
npx supabase functions deploy ask-assistant --project-ref <ref> --use-api
```

- Chỉ truyền `supabase/functions/.env` cho `--env-file`. File `.env` ở gốc repo chứa các biến không được đưa lên function.
- Sửa code function thì chạy lại lệnh `deploy`. Đổi key thì chạy lại lệnh `secrets set`.
- [`supabase/config.toml`](../supabase/config.toml) đặt `verify_jwt = false` vì bước kiểm tra JWT của nền tảng không chắc nhận token Clerk. Function tự kiểm tra: phải đọc được dòng `users` của người gọi bằng token đó, nếu không trả 401.

**Kiểm tra sau khi deploy.** Gọi không kèm token:

```bash
curl -X POST https://<ref>.supabase.co/functions/v1/extract-transaction \
  -H 'Content-Type: application/json' -d '{}'
```

Kết quả đúng là `{"error":"Not signed in"}` (HTTP 401). Lệnh này chưa kiểm tra Gemini key.

Log của function xem ở **Dashboard → Edge Functions → extract-transaction → Logs**.

## 5. Chạy app

App dùng development build, không chạy trên Expo Go.

```bash
npm run rebuild:android   # lần đầu, hoặc sau khi thêm thư viện native
npx expo start            # các lần sau, khi chỉ sửa JavaScript
```

Kiểm tra code:

```bash
npx tsc --noEmit
npx expo lint
```

## 6. Lưu ý

- Số dư account do trigger trong database cập nhật. Code app không được tự cộng hoặc trừ số dư.
- Danh sách category trong Edge Function là bản sao của [`src/constants/categories.ts`](../src/constants/categories.ts). Sửa category thì sửa cả hai và deploy lại function.
- Chưa giới hạn số lần gọi function cho mỗi người dùng. Nên thêm trước khi phát hành.
