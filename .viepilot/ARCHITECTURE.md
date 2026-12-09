# IELTS Mỗi Ngày - Architecture

## System Overview

Một PWA chạy trực tiếp trên trình duyệt điện thoại và máy tính, giữ **100% dữ liệu học tập cục bộ trong IndexedDB**. Vercel phục vụ tệp tĩnh kèm 2 Serverless Functions nhẹ không lưu dữ liệu người học: `/api/pulse` (đếm lượt học trực tuyến qua Upstash Redis) và `/api/tts` (tổng hợp giọng đọc Neural HD qua `edge-tts`, trình duyệt tự lưu đệm vào Cache Storage `ielts-tts-v1` để nghe offline). Claude là tác nhân ngoài app, trao đổi qua JSON dán vào và báo cáo sao chép ra.

**Diagram source:** `.viepilot/architecture/system-overview.mermaid`

```mermaid
flowchart TD
  Learner[Người học trên điện thoại] --> UI[PWA: index.html + app.js + styles.css]
  UI --> IDB[(IndexedDB ielts-app: cards, texts, meta)]
  UI --> SW[Service worker sw.js]
  SW --> Cache[(Cache Storage ielts-vN)]
  SW --> Vercel[Vercel static host]
  UI --> Speech[Web Speech API: TTS + nhận giọng]
  UI --> Rec[MediaRecorder]
  UI --> Cal[File .ics / link Google Calendar]
  Claude[Claude ngoài app] -. JSON bài học, bank, kế hoạch tuần .-> Learner
  Learner -. báo cáo dạng chữ .-> Claude
```

## Architecture Diagram Applicability

- **Complexity**: moderate
- **Services/Modules signal**: một PWA dạng ES modules gốc (không bundler): `app.js` + 23 module trong `js/` (gồm `vocab-card.js`, `lesson-loop.js`, `speech.js`, `srs.js`, `path.js`, `world3d.js`, …), 15 module 3D trong `js/w3d/` và 2 Vercel Serverless Functions (`api/pulse.js`, `api/tts.py`)
- **Event-driven signal**: không (chỉ vòng đời service worker, `periodicSync` Android không đảm bảo)
- **Deployment signal**: một môi trường tĩnh trên Vercel
- **User-flow signal**: multi-step, một người học + Claude ngoài app
- **Integration signal**: thấp (API trình duyệt, file .ics, link Google Calendar)

| Diagram type | Status | Reason |
|--------------|--------|--------|
| system-overview | required | Cho thấy ranh giới app / trình duyệt / Claude |
| data-flow | required | Luồng bài học → thẻ → việc đã làm → thưởng → báo cáo là lõi sản phẩm |
| event-flows | N/A | Không có hàng đợi, webhook, cron |
| module-dependencies | required | Định hướng tách `app.js` ở Phase 1 |
| deployment | optional | Đơn giản, nhưng có quy tắc "hỏi trước khi đẩy main" |
| user-use-case | optional | Một tác nhân chính |

## Services

### PWA (`index.html` + `app.js` + `js/*.js` + `js/w3d/*.js` + `styles.css` + `world3d.css`)
- **Purpose**: toàn bộ giao diện, vòng học Deep Vocab v2 (25 chủ đề, 10★), 4 kỹ năng, kiểm tra, kỷ luật học và Thế giới 3D
- **Inputs**: thao tác người học, JSON bài học/kế hoạch tuần, file sao lưu, gói dữ liệu `data/`
- **Outputs**: thay đổi IndexedDB (Schema v7), báo cáo dạng chữ, file `.ics`, xuất CSV/TSV và sao lưu JSON
- **Dependencies**: IndexedDB, Web Speech, MediaRecorder, Cache Storage, Three.js (`vendor/three/`)
- **API**: `/api/tts` (Neural HD TTS có fallback giọng máy), `/api/pulse` (đếm online)
- **Scaling**: không cần (dữ liệu học cục bộ theo từng thiết bị)

### Service worker (`sw.js`)
- **Purpose**: cache-first `ASSETS` (`VERSION = ielts-v67`), kho hình/mô hình 3D tách riêng (`ielts-assets-v2`), kho âm thanh TTS bền vững (`ielts-tts-v1`), huy hiệu số thẻ và `periodicSync`
- **Inputs**: sự kiện `install`, `activate`, `fetch`
- **Outputs**: phản hồi từ cache
- **Dependencies**: Cache Storage

## Data Flow

**Diagram source:** `.viepilot/architecture/data-flow.mermaid`

```mermaid
flowchart LR
  Photo[Ảnh bài học] --> Claude[Claude soạn JSON]
  Claude --> Import[Dán JSON: importLesson]
  Import --> Cards[(cards)]
  Import --> Texts[(texts)]
  Import --> Bank[(meta.bankExtra)]
  Cards --> SRS[Ôn ngắt quãng: schedule, markWeak]
  Cards --> Games[Game + bài tập liên kết]
  Texts --> Skills[Nghe, Đọc, Nói, Viết, Phát âm]
  Bank --> Tests[Kiểm tra đầu vào, ải Band, thi thử]
  SRS --> Log[(meta.log theo ngày)]
  Games --> Log
  Skills --> Log
  Tests --> Results[(meta.placement, meta.tests)]
  Log --> Reward[award / earn: EXP, vàng, chỉ số]
  Reward --> Hero[(meta.hero, wallet)]
  Log --> Report[reportText]
  Results --> Report
  Hero --> Report
  Report --> Claude
```

### Event Flows

- **Status**: N/A
- **Not applicable rationale**: không có hàng đợi, webhook hay tác vụ hẹn giờ phía máy chủ.

### Module Dependencies

Hiện trạng: một file `app.js`. Đích sau Phase 1 (task 1.5), giữ ES module gốc, không bundler:

**Diagram source:** `.viepilot/architecture/module-dependencies.mermaid`

```mermaid
flowchart TD
  app[app.js: boot, router go/render] --> views[views/*.js]
  views --> srs[srs.js]
  views --> games[games.js]
  views --> tests[tests.js]
  views --> economy[economy.js]
  views --> speech[speech.js]
  games --> srs
  games --> economy
  tests --> economy
  srs --> db[db.js]
  economy --> db
  tests --> db
  economy --> balance[balance.js: hằng số cân bằng]
  tests --> balance
  db --> migrate[migrate.js]
```

| Module đích | Nhận các hàm hiện có |
|---|---|
| `db.js` | `db`, `tx`, `settings`, đọc/ghi `meta` |
| `migrate.js` | `migrate()` mới (task 1.2) |
| `balance.js` | `DIFF`, giá vật phẩm, ngưỡng ải, thang SRS (task 1.4) |
| `srs.js` | `rungOf`, `schedule`, `markWeak`, `toggleHard`, `weightedPick`, `queueInfo` |
| `speech.js` | `loadVoices`, `pickVoice`, `sentences`, `speak`, `recognize`, `recorder` |
| `games.js` | `startGame`, `endGame`, `matchGame`, `mcq`, `buildExercise`, `exerciseHTML` |
| `economy.js` | `wallet`, `earn`, `spend`, `inv`, `addItem`, `useItem`, `rollChest`, `openChest`, `award`, `levelOf`, quests/achievements |
| `tests.js` | `testBank`, `buildTest`, `startTest`, `finishTest`, `showTestResult` |
| `views/*.js` | `viewToday`, `viewReview`, `viewGames`, `viewPractice`, `viewHero`, `viewQuests`, `viewShop`, `viewBag`, `viewTest`, `viewRoad`, `viewPron`, `viewIPA`, `viewSpeak`, `viewWrite`, `viewLibrary`, `viewMore` |
| `app.js` | `boot`, `go`, `render`, `nextStep`, `toast`, `modal` |

### User Use-Case Flows

**Diagram source:** `.viepilot/architecture/user-use-case.mermaid`

```mermaid
flowchart TD
  Learner((Người học))
  Claude((Claude ngoài app))
  Learner --> UC1[Nhập bài học JSON]
  Learner --> UC2[Ôn thẻ đến hạn]
  Learner --> UC3[Chơi game, làm bài tập liên kết]
  Learner --> UC4[Luyện Nghe, Đọc, Nói, Viết, Phát âm, IPA]
  Learner --> UC5[Làm kiểm tra đầu vào, ải Band, thi thử]
  Learner --> UC6[Nhận thưởng, mở rương, mua đồ]
  Learner --> UC7[Sao chép báo cáo tuần]
  Learner --> UC8[Sao lưu, khôi phục dữ liệu]
  Claude --> UC1
  UC7 --> Claude
  Claude --> UC9[Kế hoạch tuần JSON, Phase 4]
  UC9 --> Learner
```

## Integration Points

| Service A | Service B | Protocol | Endpoint/Topic |
|-----------|-----------|----------|----------------|
| Claude | PWA | JSON dán tay | ⚙︎ "Thêm bài học"; kế hoạch tuần (Phase 4) |
| PWA | Claude | văn bản sao chép | nút "Báo cáo cho Claude" |
| PWA | Lịch | file .ics / URL | `icsFile`, `gcalLink` |
| PWA | Vercel | HTTPS tĩnh + Serverless | `/`, `/sw.js` (no-cache), `/api/tts` (Python `edge-tts`), `/api/pulse` (Node.js) |

## Technology Decisions

| Decision | Choice | Rationale | Alternatives Considered |
|----------|--------|-----------|------------------------|
| Nền tảng | PWA tĩnh | Cài lên Android/iPhone, không cần store, không cần máy chủ | App native, Expo |
| Ngôn ngữ | JS thuần, ES module | Không bước build; Claude sửa trực tiếp | TypeScript + Vite |
| Lưu trữ | IndexedDB (`cards`, `texts`, `meta`) | Offline, dung lượng lớn, có sẵn | localStorage, máy chủ |
| Offline | Service worker cache-first | Dùng được khi không mạng | network-first |
| Host | Vercel static, tự triển khai từ `main` | Miễn phí, HTTPS | GitHub Pages |
| Kiểm thử | Playwright trên máy phát triển | Có sẵn, mô phỏng khung 390×844 | Kiểm tay |
| Giọng đọc | Neural HD (`/api/tts` `edge-tts`) + Cache API + fallback Web Speech API | Giọng chuẩn bản xứ Anh/Mỹ/Úc, nghe lại 0ms offline, tự hạ về giọng máy khi mất mạng | Chỉ Web Speech API |

## Database Architecture

### Primary Database
- **Type**: IndexedDB `ielts-app`, phiên bản 1, ba kho keyPath `id`
- **Purpose**: thẻ, bài đọc/nghe, toàn bộ trạng thái game và kết quả
- **Schema**: `.viepilot/schemas/indexeddb-schema.md`

### Cache
- **Type**: Cache Storage (`ielts-v67` cho mã nguồn/dữ liệu, `ielts-assets-v2` cho hình/mô hình 3D, `ielts-tts-v1` cho âm thanh Neural HD)
- **Purpose**: chạy offline nhanh và không phải tải lại mô hình/âm thanh mỗi lần đổi phiên bản app

## Security Architecture

### Authentication
Không có (một người dùng, dữ liệu cục bộ).

### Authorization
Không có. Phase 5 nếu có máy chủ: khoá API chỉ ở biến môi trường Vercel, không đưa vào mã phía trình duyệt.

## Deployment Architecture

**Diagram source:** `.viepilot/architecture/deployment.mermaid`

```mermaid
flowchart LR
  Dev[Máy phát triển: python -m http.server 8080 + Playwright] --> Git[GitHub repo, nhánh feat/*]
  Git -->|gộp vào main, người học đồng ý| Vercel[Vercel static]
  Vercel --> Phone[Điện thoại: PWA thêm vào màn hình chính]
  Phone --> SW[Service worker cập nhật theo VERSION]
```

- **Status**: optional
- Quy tắc: làm trên nhánh `feat/<tên>`; gộp vào `main` chỉ khi người học đồng ý, vì `main` tự triển khai.

## Monitoring & Observability

- **Logging**: console trình duyệt; kiểm thử khói bắt lỗi console
- **Metrics**: `meta.log` theo ngày, báo cáo cho Claude
- **Tracing / Alerting**: không áp dụng
