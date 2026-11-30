/* GreenLog 0.4.17
   Mục 196: tài khoản khách (1) Khách xem số liệu thật: link có hạn, thu hồi được, chỉ xem, ẩn bảng công, tiền, số điện thoại, ghi chú riêng; ghi nhật ký xem
                            (2) Khách tham quan: link cố định ?thamquan=1, chạy dữ liệu mẫu trên máy khách (không qua máy chủ)
   Mục 189: sự kiện từ ảnh, file (PDF, Excel, Word) và từ email chuyển tiếp (Gmail của tài khoản chạy Apps Script, địa chỉ có đuôi +sukien) */

/* ---------------- 196 khách xem ---------------- */
const KHACH_AN_PH = ['diemdanh', 'congnhan', 'ai'];
const KHACH_AN_BANG = ['DiemDanh', 'DuyetCong', 'PhieuSuaCong', 'TangCa', 'GhiChu', 'MamHoc', 'NguoiDung', 'KhachXem', 'KhachXemLog', 'ChuKy', 'DuAnNTThanhToan', 'CaiDat'];
const KHACH_AN_COT = /SĐT|Điện thoại|Gmail|Email|Đơn giá|Thành tiền|Giá trị|Số tiền|Lương|Chữ ký|Ký KS|Ký NT/i;
function khachVao_(req) {
  const ma = String(req.ma || '').trim(); if (!ma) throw new Error('Thiếu mã khách');
  const r = khachHopLe_(ma); if (!r) throw new Error('Link khách đã hết hạn hoặc đã bị thu hồi');
  const token = 'K' + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('S_' + token, JSON.stringify({ khach: ma, het: Math.min(Date.now() + 864e5, new Date(r['Hết hạn'] + 'T23:59:59+07:00').getTime()) }));
  ghiLo_(vh_(), 'KhachXemLog', [{ 'Mã khách': ma, 'Tên': r['Tên'], 'Giờ': bayGio_(), 'Việc': 'Mở link' }]);
  return { token: token };
}
function khachHopLe_(ma) {
  const r = bang_(vh_(), 'KhachXem').filter(function (x) { return String(x['Mã']) === ma; })[0];
  if (!r || String(r['Thu hồi']) === 'Có' || String(r['Hết hạn']) < ngay_()) return null; return r;
}
function nguoiKhach_(ma) {
  const r = khachHopLe_(ma); if (!r) return null; const q = {};
  PHAN_HE.forEach(function (p) { q[p[0]] = KHACH_AN_PH.indexOf(p[0]) >= 0 ? 0 : 1; });
  return { ten: 'Khách: ' + r['Tên'], gmail: '', nhom: 'Khách', vaiTro: 'Khách xem', doi: '', quyen: q, khach: true, maKhach: ma };
}
/* gọi từ doPost: khách chỉ được đọc, dữ liệu nhạy cảm bị bỏ */
function khachLoc_(u, action, data) {
  if (!u || !u.khach) return data;
  if (['khoiDong', 'docNhieu', 'thoiTiet'].indexOf(action) < 0) throw new Error('Tài khoản khách chỉ được xem');
  if (action === 'docNhieu') {
    Object.keys(data).forEach(function (b) { if (KHACH_AN_BANG.indexOf(b) >= 0) { data[b] = []; return; }
      data[b] = (data[b] || []).map(function (row) { const o = {}; Object.keys(row).forEach(function (k) { if (!KHACH_AN_COT.test(k)) o[k] = row[k]; }); return o; }); });
  }
  if (action === 'khoiDong') { try { ghiLo_(vh_(), 'KhachXemLog', [{ 'Mã khách': u.maKhach, 'Tên': u.ten, 'Giờ': bayGio_(), 'Việc': 'Xem app' }]); } catch (e) { /* bỏ qua */ }
    if (data && data.congnhan) data.congnhan = data.congnhan.map(function (x) { const o = {}; Object.keys(x).forEach(function (k) { if (!/sdt|dienThoai|gmail/i.test(k)) o[k] = x[k]; }); return o; }); }
  return data;
}

/* ---------------- 189 sự kiện từ ảnh, file, email ---------------- */
const SK_PROMPT = 'Bạn đọc tài liệu đặt tiệc, sự kiện của resort Mövenpick Resort Waverly Phu Quoc (BEO, email của Sales, F&B, Marketing). '
  + 'Tìm TẤT CẢ sự kiện trong tài liệu. Trả về JSON mảng, mỗi phần tử: {"ten":"","loai":"Tiệc cưới|Team building|BBQ|Romantic|Hội nghị|Khác","batDau":"YYYY-MM-DD HH:mm","ketThuc":"YYYY-MM-DD HH:mm",'
  + '"diaDiem":"","soKhach":0,"yeuCau":"yêu cầu về cây, hoa, trang trí, dọn dẹp, cắt cỏ, che chắn… ghi ngắn","nguonTin":"người, bộ phận gửi","tinCay":{"ten":0-1,"batDau":0-1,"diaDiem":0-1,"soKhach":0-1}}. '
  + 'Năm hiện tại ' + new Date().getFullYear() + '. Không có thông tin thì để chuỗi rỗng và tinCay thấp. Không bịa. Chỉ trả JSON.';
function skGemini_(parts) {
  const key = prop_('GEMINI_KEY', true); if (!key) throw new Error('Chưa có mã Gemini. Trưởng bộ phận điền GEMINI_KEY trong caiDat().');
  const model = prop_('GEMINI_MODEL', true) || 'gemini-2.5-flash';
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ contents: [{ parts: [{ text: SK_PROMPT }].concat(parts) }], generationConfig: { responseMimeType: 'application/json', temperature: 0.1 } }), muteHttpExceptions: true });
  if (res.getResponseCode() === 429) throw new Error('Gemini hết lượt hôm nay (429)');
  if (res.getResponseCode() >= 400) throw new Error('Gemini lỗi ' + res.getResponseCode());
  const tx = ((((JSON.parse(res.getContentText()).candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('');
  let ds = []; try { ds = JSON.parse(tx.replace(/^```json|```$/g, '').trim()); } catch (e) { ds = []; } return Array.isArray(ds) ? ds : [ds];
}
/* r.tep: [{ten, mime, data(base64)}] (ảnh, PDF) · r.chu: chữ đã rút từ Excel, Word, email */
function aiSuKien_(u, r) {
  can_(u, 'sukien', 2);
  const parts = []; if (r.chu) parts.push({ text: String(r.chu).slice(0, 30000) });
  (r.tep || []).slice(0, 4).forEach(function (t) { if (/^(image\/|application\/pdf)/.test(t.mime)) parts.push({ inline_data: { mime_type: t.mime, data: t.data } }); });
  if (!parts.length) throw new Error('Không có nội dung để đọc');
  return { suKien: skGemini_(parts) };
}
function chuTuZip_(blob, re) { try { return Utilities.unzip(blob.setContentType('application/zip')).filter(function (f) { return re.test(f.getName()); }).map(function (f) { return f.getDataAsString().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); }).join('\n'); } catch (e) { return ''; } }
/* chạy mỗi giờ (cài bằng caiEmailSuKien): đọc email gửi tới <gmail>+sukien@…, đọc đính kèm, đưa vào hàng chờ duyệt */
function quetEmailSuKien() {
  const me = Session.getEffectiveUser().getEmail(); const den = me.replace('@', '+sukien@');
  const nhan = GmailApp.getUserLabelByName('GreenLog-SuKien') || GmailApp.createLabel('GreenLog-SuKien');
  const th = GmailApp.search('to:' + den + ' -label:GreenLog-SuKien newer_than:14d', 0, 20); if (!th.length) return;
  const vh = vh_(); const fol = DriveApp.getFolderById(prop_('FOLDER_ANH'));
  th.forEach(function (t) { t.getMessages().forEach(function (m) {
    try { const parts = [{ text: 'Email từ: ' + m.getFrom() + '\nTiêu đề: ' + m.getSubject() + '\nNgày: ' + m.getDate() + '\n\n' + m.getPlainBody().slice(0, 20000) }]; const tep = [];
      m.getAttachments().forEach(function (a) { const mime = a.getContentType(); const ten = a.getName();
        const f = fol.createFile(a.copyBlob()).setName('SK_' + ten); f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); tep.push(f.getUrl());
        if (/^(image\/|application\/pdf)/.test(mime)) parts.push({ inline_data: { mime_type: mime, data: Utilities.base64Encode(a.getBytes()) } });
        else if (/wordprocessingml|\.docx$/i.test(mime + ten)) parts.push({ text: 'File ' + ten + ':\n' + chuTuZip_(a.copyBlob(), /word\/document\.xml$/).slice(0, 20000) });
        else if (/spreadsheetml|\.xlsx$/i.test(mime + ten)) parts.push({ text: 'File ' + ten + ':\n' + chuTuZip_(a.copyBlob(), /sharedStrings\.xml$|sheet\d+\.xml$/).slice(0, 20000) }); });
      const ds = skGemini_(parts);
      ghiLo_(vh, 'SuKienCho', [{ 'Mã': 'SKC' + Date.now().toString(36).toUpperCase(), 'Người gửi': m.getFrom(), 'Tiêu đề': m.getSubject(), 'Ngày nhận': Utilities.formatDate(m.getDate(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm'),
        'Sự kiện (JSON)': JSON.stringify(ds), 'File': tep.join(' | '), 'Trạng thái': 'Chờ duyệt', 'Người duyệt': '', 'Giờ duyệt': '' }]);
    } catch (e) { console.error(e); } }); t.addLabel(nhan); t.markRead(); });
}
/* Trưởng bộ phận chạy 1 lần: cấp quyền Gmail, tạo lịch quét mỗi giờ, ghi địa chỉ nhận vào Cài đặt */
function caiEmailSuKien() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'quetEmailSuKien'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('quetEmailSuKien').timeBased().everyHours(1).create();
  const den = Session.getEffectiveUser().getEmail().replace('@', '+sukien@');
  ghiLo_(vh_(), 'CaiDat', [{ 'Khóa': 'Email nhận sự kiện', 'Giá trị': den }]);
  Logger.log('Đã cài. Nhờ Sales, F&B, Marketing chuyển tiếp email đặt tiệc tới: ' + den);
}


/* ===== 30/11 · Ghi chú là của riêng từng người: máy chủ chỉ trả ghi chú của chính người gọi, không ai sửa, xóa được ghi chú của người khác (kể cả Trưởng bộ phận) ===== */
const BANG_RIENG = { GhiChu: { cot: 'Người ghi', khoa: 'Mã GC' } };
function riengLoc_(u, action, data) {
  if (action !== 'docNhieu' || !data || !u) return data;
  Object.keys(BANG_RIENG).forEach(function (b) { if (data[b]) data[b] = data[b].filter(function (r) { return String(r[BANG_RIENG[b].cot] || '') === u.ten; }); });
  return data;
}
function riengKiem_(u, req) {
  const cf = req && BANG_RIENG[req.bang]; if (!cf || !u) return;
  if (u.khach) throw new Error('Tài khoản khách không xem được ghi chú');
  if (req.action === 'ghi' && req.dong) { req.dong[cf.cot] = u.ten; return; }
  const cu = function () { return bang_(vh_(), req.bang); };
  const cuaNguoiKhac = function (r) { return String(r[cf.cot] || '') && String(r[cf.cot]) !== u.ten; };
  if (req.action === 'ghiNhieu') {
    const ds = [].concat(req.dong || []); ds.forEach(function (d) { d[cf.cot] = u.ten; });
    const ma = ds.map(function (d) { return String(d[cf.khoa] || ''); }).filter(String);
    if (ma.length && cu().some(function (r) { return ma.indexOf(String(r[cf.khoa])) >= 0 && cuaNguoiKhac(r); })) throw new Error('Đây là ghi chú của người khác');
    return;
  }
  if (req.action === 'sua' || req.action === 'xoa') {
    if (req.doi && cf.cot in req.doi) req.doi[cf.cot] = u.ten;
    if (cu().some(function (r) { return khop_(r, req.khoa) && cuaNguoiKhac(r); })) throw new Error('Đây là ghi chú của người khác');
  }
}


/* ===== 30/11 · Thử nghiệm từ 30/11, dữ liệu thật từ 20/12/2026: Trưởng bộ phận bấm "Chốt thử nghiệm" một lần =====
   Sao lưu cả file vận hành sang 04_SaoLuu, xóa số liệu phát sinh của các bảng được chọn, giữ danh mục. */
const NGAY_THAT_MAC_DINH = '2026-12-20';
const GIU_KHI_CHOT = ['CayDacBiet', 'KhoVatTu', 'DungCu', 'KhuPhuTrach', 'ThuVienSOP', 'SOPDoc', 'CongThucPha', 'PhanQuyen', 'UyQuyen', 'ViecLapLai',
  'GhiChu', 'MamHoc', 'KhachXem', 'AnhDaiDien', 'DeXuatThuoc', 'DeXuatCay', 'GopY', 'KyDinhKy', 'KhoThuoc', 'CaiDat', 'NguoiDung'];
const KHONG_BAO_GIO_XOA = ['CaiDat', 'NguoiDung', 'PhanQuyen', 'UyQuyen', 'KhachXem', 'GhiChu'];
function thuNghiemTT_() { const p = PropertiesService.getScriptProperties();
  return { ngayThat: p.getProperty('NGAY_THAT') || NGAY_THAT_MAC_DINH, chot: p.getProperty('THU_NGHIEM_CHOT') || '', saoLuu: p.getProperty('THU_NGHIEM_SAO_LUU') || '' }; }
function laTBP_(u) { return u && !u.khach && u.nhom === 'Trưởng bộ phận'; }
function chotThuNghiem_(u, r) {
  if (!laTBP_(u)) throw new Error('Chỉ Trưởng bộ phận được chốt thử nghiệm');
  if (r.chiXem) { return { bang: vh_().getSheets().map(function (sh) { return { ten: sh.getName(), dong: Math.max(0, sh.getLastRow() - 1), giu: GIU_KHI_CHOT.indexOf(sh.getName()) >= 0, khoa: KHONG_BAO_GIO_XOA.indexOf(sh.getName()) >= 0 }; }), tt: thuNghiemTT_() }; }
  if (String(r.xacNhan || '').trim().toUpperCase() !== 'CHỐT') throw new Error('Gõ đúng chữ CHỐT để xác nhận');
  return voiKhoa_(function () {
    const vh = vh_(); const tz = Session.getScriptTimeZone();
    const ten = vh.getName() + ' – Thử nghiệm đến ' + Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm');
    const ban = DriveApp.getFileById(vh.getId()).makeCopy(ten, DriveApp.getFolderById(CFG.FOLDER_SAOLUU));
    let soDong = 0; const da = [];
    [].concat(r.xoa || []).forEach(function (tenBang) {
      if (KHONG_BAO_GIO_XOA.indexOf(tenBang) >= 0) return; const sh = vh.getSheetByName(tenBang); if (!sh) return;
      const n = sh.getLastRow() - 1; if (n <= 0) return;
      sh.deleteRows(2, n); quenBang_(vh, tenBang); soDong += n; da.push(tenBang);
    });
    const p = PropertiesService.getScriptProperties();
    p.setProperty('THU_NGHIEM_CHOT', bayGio_()); p.setProperty('THU_NGHIEM_SAO_LUU', ban.getUrl());
    ghi_(vh, 'NhatKyThayDoi', { 'Thời điểm': bayGio_(), 'Người': u.ten, 'Trang': '(nhiều trang)', 'Mã bản ghi': 'CHOT_THU_NGHIEM', 'Trường': da.join(', '), 'Giá trị cũ': soDong + ' dòng', 'Giá trị mới': '0', 'Lý do': 'Chốt thử nghiệm · sao lưu: ' + ban.getUrl() });
    return { saoLuu: ban.getUrl(), soDong: soDong, bang: da, tt: thuNghiemTT_() };
  });
}
/* tồn kho đầu kỳ sau khi chốt: mỗi vật tư một dòng Kiểm kê với số đếm thực tế */
function dauKyKho_(u, r) {
  if (!laTBP_(u)) throw new Error('Chỉ Trưởng bộ phận nhập tồn đầu kỳ');
  const ds = [].concat(r.ds || []).filter(function (x) { return x && x.ma && +x.sl >= 0; }); if (!ds.length) return { n: 0 };
  const gio = bayGio_();
  ghiLo_(vh_(), 'KhoGiaoDich', ds.map(function (x, i) { return { 'Mã GD': 'GD-DK-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMddHHmm') + '-' + i, 'Ngày': ngay_(), 'Giờ': gio,
    'Mã VT': x.ma, 'Tên VT': x.ten || '', 'Loại': 'Kiểm kê', 'Số lượng': +x.sl, 'Việc': 'Tồn đầu kỳ', 'Người': u.ten, 'Ghi chú': 'Tồn đầu kỳ dữ liệu thật' }; }));
  return { n: ds.length };
}

/* ===== Chạy MỘT LẦN khi cài lần đầu: tạo file dữ liệu vận hành, đủ các trang, lưu mã, cài lịch nhắc và hộp thư sự kiện ===== */
function khoiTaoTatCa() {
  khoiTao(); khoiTao04(); caiDat(); caiTrigger(); caiEmailSuKien();
  const thieu = bang_(nen_(), 'NguoiDung').filter(function (r) { return r['Họ tên'] && !String(r['Gmail'] || '').trim(); }).map(function (r) { return r['Họ tên']; });
  if (thieu.length) Logger.log('⚠ CHƯA CÓ GMAIL (chưa đăng nhập được): ' + thieu.join(', ') + ' → điền vào trang NguoiDung của GreenLog_DuLieuNen.');
  if (!PropertiesService.getScriptProperties().getProperty('CLIENT_ID')) Logger.log('⚠ CHƯA CÓ CLIENT_ID → điền trong hàm caiDat rồi chạy caiDat.');
  Logger.log('XONG. Bước tiếp: Triển khai → Tùy chọn triển khai mới → Ứng dụng web.');
}
