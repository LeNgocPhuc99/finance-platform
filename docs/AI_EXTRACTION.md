# Scan hóa đơn và nhập bằng giọng nói

Tài liệu mô tả app giao tiếp với AI model như thế nào để điền form thêm giao dịch từ ảnh hóa đơn hoặc giọng nói.

## 1. Tổng quan

```mermaid
flowchart LR
    A["App (Expo)"] -- "ảnh / ghi âm (base64)<br/>+ Clerk token" --> F["Edge Function<br/>extract-transaction"]
    F -- "kiểm tra người gọi" --> DB[("Supabase<br/>bảng users")]
    F -- "prompt + file + schema<br/>+ Gemini key" --> G["Gemini<br/>gemini-3.1-flash-lite"]
    G -- "JSON" --> F
    F -- "JSON" --> A
    A -- "người dùng kiểm tra rồi bấm Save" --> T[("bảng transactions")]
```

Ba nguyên tắc:

- **App không gọi Gemini trực tiếp.** Gemini key là secret `GEMINI_API_KEY` trên Supabase, không nằm trong app.
- **AI chỉ điền form.** Không có giao dịch nào được lưu cho tới khi người dùng bấm **Save transaction**.
- **Kết quả của model là dữ liệu chưa tin cậy.** App kiểm tra lại từng field, field nào sai thì bỏ.

Một function dùng chung cho cả hai tính năng, phân biệt bằng `kind`: `receipt` hoặc `voice`.

## 2. Luồng scan hóa đơn

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant M as ReceiptScannerModal
    participant S as Màn Add transaction
    participant F as Edge Function
    participant G as Gemini

    U->>M: Chụp ảnh hoặc chọn từ thư viện
    M->>M: Thu nhỏ (cạnh dài ≤ 1600px), JPEG 0.6, base64
    M->>S: onCaptured(base64, "image/jpeg")
    Note over S: Đóng modal, hiện "Reading receipt…"
    S->>F: kind="receipt", data, mimeType, today
    F->>G: prompt đọc hóa đơn + ảnh + response schema
    G-->>F: JSON
    F-->>S: JSON
    S->>S: Kiểm tra bằng Zod, điền form
    U->>S: Sửa nếu cần, bấm Save
```

Ghi chú:

- Chụp bằng camera cần quyền camera. Chọn từ thư viện dùng photo picker của hệ thống, không cần quyền.
- Ảnh được thu nhỏ trước khi gửi vì ảnh gốc quá lớn, upload bị hết thời gian chờ.
- Hóa đơn luôn là `EXPENSE`.

## 3. Luồng nhập bằng giọng nói

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant M as VoiceRecorderModal
    participant S as Màn Add transaction
    participant F as Edge Function
    participant G as Gemini

    U->>M: Bấm mic
    M->>M: Xin quyền micro, bắt đầu ghi
    U->>M: Bấm dừng (hoặc tự dừng sau 60 giây)
    M->>M: Đọc file ghi âm thành base64
    M->>F: kind="voice", data, "audio/m4a", today
    F->>G: prompt + audio + response schema
    G-->>F: JSON kèm transcript
    F-->>M: JSON
    M->>S: onExtracted(result), đóng modal
    S->>S: Điền form, giữ lại transcript
    U->>S: Sửa nếu cần, bấm Save
```

Ghi chú:

- Ghi âm mono, 64 kbps, tối đa 60 giây để file nhỏ.
- Gemini vừa chép lời (`transcript`) vừa tách thông tin trong một lần gọi.
- `today` là ngày theo máy người dùng, để model đổi "hôm qua", "thứ Hai" thành ngày cụ thể. Giờ của server là UTC nên không dùng được.
- Nếu người dùng bấm Cancel trong lúc chờ, kết quả về sau bị bỏ qua.

## 4. Giao tiếp giữa app và function

App gọi bằng `supabase.functions.invoke("extract-transaction")`. Supabase client tự gắn publishable key và Clerk session token.

### Request

```json
{
  "kind": "receipt",
  "data": "<nội dung file, base64>",
  "mimeType": "image/jpeg",
  "today": "2026-12-13"
}
```

| Field | Giá trị chấp nhận |
|---|---|
| `kind` | `receipt`, `voice` |
| `data` | base64, tối đa 10.000.000 ký tự |
| `mimeType` | Ảnh: jpeg, png, webp, heic. Âm thanh: m4a, mp4, mpeg, mp3, wav, aac, ogg, webm, flac |
| `today` | `yyyy-MM-dd` |

### Response (HTTP 200)

```json
{
  "type": "EXPENSE",
  "amount": 450,
  "category": "food",
  "description": "Highlands Coffee",
  "date": "2026-12-12",
  "transcript": null
}
```

Field nào model không chắc thì trả `null`, prompt yêu cầu không đoán. Với hóa đơn, `transcript` luôn là `null`.

### Lỗi

| HTTP | Ý nghĩa |
|---|---|
| 400 | Request sai định dạng |
| 401 | Chưa đăng nhập, hoặc không đọc được dòng `users` của người gọi |
| 405 | Không phải `POST` |
| 413 | File quá lớn |
| 429 | Gemini hết quota hoặc bị giới hạn tần suất |
| 500 | Chưa đặt `GEMINI_API_KEY` |
| 502 | Gemini lỗi, quá 30 giây hoặc trả về không đọc được |

App chỉ nhận thông báo chung. Chi tiết lỗi của Gemini nằm trong log của function (**Dashboard → Edge Functions → extract-transaction → Logs**).

## 5. Function gọi Gemini

- **Model:** `gemini-3.1-flash-lite`, API `generateContent`.
- **Key:** gửi qua header `x-goog-api-key`, không đặt trên URL để tránh lọt vào log.
- **Nội dung:** một phần text (prompt) và một phần `inlineData` (ảnh hoặc âm thanh).
- **Ép định dạng:** `responseMimeType: "application/json"` và `responseSchema`. `category` bị giới hạn trong danh sách key cho sẵn.
- **Prompt:** có hai bản, trong `buildPrompt`. Bản hóa đơn yêu cầu lấy tổng tiền phải trả, tên cửa hàng, ngày in trên hóa đơn. Bản giọng nói thêm ngày hôm nay và hai danh sách category (chi và thu).

## 6. App xử lý kết quả

**Kiểm tra** (`extract.ts`): mỗi field được kiểm tra riêng bằng Zod, sai thì thành `null`.

- `amount` phải từ 0,01 đến dưới 10¹².
- `description` tối đa 200 ký tự.
- `date` phải đúng dạng `yyyy-MM-dd`.
- `category` phải khớp với `type`, ví dụ `salary` không đi với `EXPENSE`.

**Điền form** (`applyExtraction` trong `add-transaction.tsx`): kết quả thay toàn bộ nội dung form, chỉ giữ lại account đang chọn.

| Field bị `null` | Form dùng |
|---|---|
| `type` | Loại đang chọn |
| `amount` | Để trống |
| `category` | `food` (chi) hoặc `salary` (thu) |
| `description` | Để trống |
| `date` | Hôm nay |

Ngày ở tương lai cũng được đổi thành hôm nay. Thiếu `amount` hoặc `category` thì app hiện cảnh báo "Review before saving".

**Khi lưu:** cột `input_method` ghi `RECEIPT_SCAN` hoặc `VOICE` (nhập tay là `MANUAL`). `voice_transcript` chỉ được lưu với `VOICE`. Ảnh và file ghi âm không được app hay function lưu lại.

## 7. Thời gian chờ

| Nơi | Giới hạn |
|---|---|
| Function chờ Gemini | 30 giây |
| App chờ function (gồm cả thời gian upload) | 90 giây |

Nếu app báo `FunctionsFetchError ... Fetch request has been canceled` thì request đã quá 90 giây, thường do upload chậm.

## 8. Vị trí code

| File | Vai trò |
|---|---|
| [`supabase/functions/extract-transaction/index.ts`](../supabase/functions/extract-transaction/index.ts) | Xác thực, prompt, gọi Gemini |
| [`src/features/transaction/extract.ts`](../src/features/transaction/extract.ts) | Gọi function, kiểm tra kết quả |
| [`src/features/transaction/use-extract-transaction.ts`](../src/features/transaction/use-extract-transaction.ts) | Hook `fromReceipt`, `fromVoice` |
| [`receipt-scanner-modal.tsx`](../src/features/transaction/components/receipt-scanner-modal.tsx) | Chụp, chọn và thu nhỏ ảnh |
| [`voice-recorder-modal.tsx`](../src/features/transaction/components/voice-recorder-modal.tsx) | Ghi âm và gửi |
| [`src/app/(root)/add-transaction.tsx`](<../src/app/(root)/add-transaction.tsx>) | Điền form, lưu giao dịch |

Cách cài đặt và deploy function: [SETUP.md](SETUP.md#43-edge-function-extract-transaction).

## 9. Hạn chế hiện tại

- Chưa giới hạn số lần gọi cho mỗi người dùng. Nên thêm trước khi phát hành.
- Không có nút hủy khi đang đọc hóa đơn.
- Danh sách category trong function là bản sao của [`src/constants/categories.ts`](../src/constants/categories.ts). Sửa một nơi thì phải sửa cả hai và deploy lại.
