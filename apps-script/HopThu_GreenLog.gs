/* GreenLog – HỘP THƯ SỰ KIỆN (chạy trong Gmail RIÊNG của GreenLog, KHÔNG phải Gmail của Trưởng bộ phận)
   Cách cài (một lần):
   1. Đăng nhập Gmail riêng của GreenLog → mở script.google.com → Dự án mới, đặt tên "GreenLog Hộp thư".
   2. Dán toàn bộ tệp này, điền 2 dòng URL và KHOA bên dưới, bấm Lưu.
   3. Chọn hàm caiHopThu → Chạy → cho phép (quyền đọc hộp thư CỦA CHÍNH Gmail GreenLog này).
   Từ đó mỗi giờ: email mới trong hộp thư được gửi về app GreenLog (nội dung + file đính kèm), rồi gắn nhãn "GreenLog-DaGui".
   Mã này chỉ đọc hộp thư của tài khoản đang chạy nó. */
const URL = '';   // URL máy chủ GreenLog, kết thúc bằng /exec
const KHOA = '';  // mã khóa hộp thư: chạy caiHopThuSuKien trong dự án GreenLog chính, xem Nhật ký

function caiHopThu() {
  if (!URL || !KHOA) throw new Error('Điền URL và KHOA ở đầu tệp trước');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'guiThuMoi') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('guiThuMoi').timeBased().everyHours(1).create();
  guiThuMoi();
  Logger.log('Đã cài. Mọi người chuyển tiếp email đặt tiệc, sự kiện tới: ' + Session.getEffectiveUser().getEmail());
}

function guiThuMoi() {
  const nhan = GmailApp.getUserLabelByName('GreenLog-DaGui') || GmailApp.createLabel('GreenLog-DaGui');
  const th = GmailApp.search('in:inbox -label:GreenLog-DaGui newer_than:14d', 0, 10); if (!th.length) return;
  th.forEach(function (t) {
    const thu = t.getMessages().map(function (m) {
      const tep = m.getAttachments({ includeInlineImages: false }).filter(function (a) { return a.getSize() <= 8 * 1024 * 1024; }).slice(0, 8).map(function (a) {
        return { ten: a.getName(), mime: a.getContentType(), b64: Utilities.base64Encode(a.getBytes()) }; });
      return { tu: m.getFrom(), tieuDe: m.getSubject(), ngay: Utilities.formatDate(m.getDate(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm'), noiDung: m.getPlainBody().slice(0, 20000), tep: tep };
    });
    const r = UrlFetchApp.fetch(URL, { method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ action: 'email.nhan', khoa: KHOA, thu: thu }) });
    const j = (function () { try { return JSON.parse(r.getContentText()); } catch (e) { return {}; } })();
    if (!j.ok) { console.error('Gửi lỗi: ' + (j.loi || r.getResponseCode())); return; }
    t.addLabel(nhan); t.markRead();
  });
}
