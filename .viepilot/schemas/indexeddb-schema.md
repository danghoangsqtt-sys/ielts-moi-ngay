# Lược đồ dữ liệu · IndexedDB `ielts-app`

> Thay cho `database-schema.sql` / `api-contracts.yaml` của mẫu ViePilot: app không có SQL, không có API máy chủ.
> Nguồn: `docs/SPEC.md` mục 4.1 và 5, `app.js` hàm `db()`.

## Cơ sở dữ liệu

- Tên: `ielts-app`, phiên bản IndexedDB: `1`
- Kho: `cards`, `texts`, `meta`, đều `keyPath: 'id'`
- **Chưa có** `schemaVersion` → thêm ở Phase 1, task 1.2 (`meta` khoá `schemaVersion`, bắt đầu từ `1`)

## Kho `meta` (mỗi bản ghi `{id: <khoá>, ...}`)

| Khoá | Nội dung |
|---|---|
| `settings` | newPerDay, remindTime, rate, accent, autoOpen, target |
| `log` | theo ngày: reviews, games, grammar, linked, listening, reading, pron, ipa, speak, words, tfbest, boss, bossPerfect, mock, allq, frozen |
| `hero` | name, hair, xp{kỹ năng}, base{kỹ năng} |
| `wallet` | vàng, kim cương |
| `inv`, `owned`, `equip`, `boost` | vật phẩm, đồ đã mua, đồ đang dùng, hạn x2 EXP |
| `questsDone`, `chal`, `weeklyDone`, `achGot`, `totals` | tiến độ nhiệm vụ, thử thách, nhiệm vụ tuần, thành tích, thống kê |
| `placement`, `tests`, `bankExtra` | kết quả kiểm tra đầu vào, ải Band/thi thử, câu hỏi bổ sung |

Khoá dự kiến thêm (luôn qua `migrate()`, không xoá khoá cũ):

| Khoá | Phase | Nội dung |
|---|---|---|
| `schemaVersion` | 1 | số nguyên, tăng mỗi lần đổi cấu trúc |
| `seenCorrect` | 2 | id câu hỏi → ngày làm đúng gần nhất (tránh lặp trong 14 ngày) |
| `writings`, `speakings` | 3 | bài viết + bảng tự chấm; bản ghi âm (blob) + đề |
| `weekPlan`, `reports` | 4 | kế hoạch tuần đang hiệu lực; lịch sử báo cáo + Band ước tính theo tuần |

## Hợp đồng JSON nhập bài (Claude → app)

```json
{
  "lesson": "Tên bài",
  "vocab": [{"word": "", "ipa": "", "pos": "", "meaning": "", "example": "", "example_vi": ""}],
  "collocations": [{"phrase": "", "meaning": "", "example": ""}],
  "grammar": [{"title": "", "rule": "", "examples": [""], "quiz": [{"q": "", "a": "", "explain": ""}]}],
  "reading":   [{"title": "", "text": "", "questions": [{"q": "", "options": [""], "answer": "", "explain": ""}]}],
  "listening": [{"title": "", "text": "", "audio": "(tuỳ chọn)", "questions": []}],
  "bank": "(tuỳ chọn, cùng cấu trúc data/tests.json)"
}
```

## Hợp đồng kế hoạch tuần (Phase 4, dự kiến)

```json
{"week": "2027-W02", "focus": ["listening", "writing"], "quests": [{"id": "", "title": "", "skill": "", "target": 0, "diff": "Vừa"}], "lessons": ["Tên bài"]}
```

Quy tắc: mọi khoá mới đều tuỳ chọn; app bỏ qua khoá lạ; nhập lỗi thì báo rõ, không ghi dở dang.
