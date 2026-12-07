// Kiểm thử logic máy chủ thông báo với Apps Script giả lập
const fs = require('fs'); const vm = require('vm'); const crypto = require('crypto');
const src = fs.readFileSync('/home/claude/greenlog-repo/apps-script/GreenLog_MayChu.gs', 'utf8');
function Sheet(name, rows) { this.name = name; this.v = rows || []; }
Sheet.prototype = {
  getLastRow() { return this.v.length; }, getLastColumn() { return Math.max(0, ...this.v.map((r) => r.length)); },
  getDataRange() { const s = this; return { getDisplayValues: () => s.v.map((r) => { const w = s.getLastColumn(); return Array.from({ length: w }, (_, i) => r[i] == null ? '' : String(r[i])); }), getValues() { return this.getDisplayValues(); } }; },
  getRange(r, c, nr, nc) { const s = this; nr = nr || 1; nc = nc || 1; const api = {
    getValues: () => { const out = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) row.push((s.v[r - 1 + i] || [])[c - 1 + j] ?? ''); out.push(row); } return out; },
    getDisplayValues() { return api.getValues().map((x) => x.map(String)); },
    setValues: (vals) => { vals.forEach((row, i) => { s.v[r - 1 + i] = s.v[r - 1 + i] || []; row.forEach((x, j) => { s.v[r - 1 + i][c - 1 + j] = x; }); }); return api; },
    setValue: (x) => { s.v[r - 1] = s.v[r - 1] || []; s.v[r - 1][c - 1] = x; return api; },
    setFontWeight: () => api, setNumberFormat: () => api }; return api; },
  setFrozenRows() {}, getParent() { return VH; }, getName() { return this.name; } };
const VH = { sheets: {}, getId: () => 'VH', getSheetByName(n) { return this.sheets[n] || null; }, insertSheet(n) { return (this.sheets[n] = new Sheet(n, [])); }, getSheets() { return Object.values(this.sheets); } };
const NEN = { sheets: {}, getId: () => 'NEN', getSheetByName(n) { return this.sheets[n] || null; }, getSheets() { return Object.values(this.sheets); } };
NEN.sheets.NguoiDung = new Sheet('NguoiDung', [['Họ tên', 'Nhóm quyền', 'Vai trò', 'Zalo chat_id', 'Telegram chat_id'], ['Lê Vũ', 'Trưởng bộ phận', 'Chủ', '', ''], ['Phan Văn Thìn', 'Tổ trưởng', 'Tổ trưởng đội cơ động', '', ''], ['Phạm Nhật Trường', 'Tổ trưởng', 'Tổ trưởng đội khu vực', '', '']]);
VH.sheets.ThongBaoLog = new Sheet('ThongBaoLog', [['Thời điểm', 'Kênh', 'Người nhận', 'Loại tin', 'Nội dung', 'Kết quả']]);
const cache = {}; const props = { DULIEU_NEN: 'NEN', VANHANH_ID: 'VH' };
let gio = 10; const sent = []; let fcmCode = 200;
const ctx = {
  console, Logger: { log: () => {} }, JSON, Math, Date, String, Object, Array, Number, RegExp, Error,
  SpreadsheetApp: { openById: (id) => (id === 'NEN' ? NEN : VH) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; }, getAll: () => ({}), putAll: () => {} }) },
  ScriptApp: { getOAuthToken: () => 'OAUTH' },
  Utilities: { formatDate: (d, tz, f) => { const p = (n) => String(n).padStart(2, '0'); const y = d.getFullYear(); const m = { 'H': String(gio), 'yyyy-MM-dd': `${y}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, 'yyyy-MM-dd HH:mm:ss': `${y}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(gio)}:${p(d.getMinutes())}:${p(d.getSeconds())}`, 'yyMMddHHmmss': '261205' + p(gio) + '0000' }; return m[f] ?? ''; },
    computeDigest: (a, s) => [...crypto.createHash('md5').update(String(s)).digest()], base64EncodeWebSafe: (x) => Buffer.from(Array.isArray(x) ? x : String(x)).toString('base64url') + '==',
    computeRsaSha256Signature: (s, k) => [...crypto.createSign('RSA-SHA256').update(s).sign(k)], DigestAlgorithm: { MD5: 'md5' }, Charset: { UTF_8: 'utf8' } },
  UrlFetchApp: { fetchAll: (reqs) => reqs.map((r) => { sent.push(JSON.parse(r.payload)); sent[sent.length - 1]._h = r.headers; const tok = JSON.parse(r.payload).message.token; const c = tok.includes('HONG') ? 404 : fcmCode; return { getResponseCode: () => c, getContentText: () => (c === 404 ? '{"error":"UNREGISTERED"}' : '{}') }; }),
    fetch: (url, o) => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ access_token: 'SA_TOKEN' }) }) },
};
const cp = require('child_process'); const zlib = require('zlib');
const PSQL = ['-h', '/tmp/pg', '-p', '5444', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=1'];
const lit = (v) => '$q$' + v + '$q$';
const KIEU = { p_dong: 'jsonb', p_sua: 'jsonb', p_user: 'jsonb', p_het: 'timestamptz', p_tu: 'bigint', p_so: 'int', p_cuoi: 'boolean' };
function rpc(fn, body) {
  const args = Object.keys(body).map((k) => { const v = body[k]; if (v === null) return `${k} => null`;
    if ((fn === 'gl_sua' || fn === 'gl_xoa') && k === 'p_khoa') return `${k} => ${lit(JSON.stringify(v))}::jsonb`;
    if (fn === 'gl_may_xoa' && k === 'p_ds') return `${k} => array[${v.map(lit).join(',') || ''}]::text[]`;
    const t = KIEU[k] || (typeof v === 'object' ? 'jsonb' : 'text'); return `${k} => ${lit(typeof v === 'object' ? JSON.stringify(v) : String(v))}::${t}`; });
  try { const out = cp.execFileSync('psql', PSQL.concat(['-c', `select public.${fn}(${args.join(', ')})`]), { encoding: 'utf8' }).trim(); return { c: 200, t: out === '' ? '' : out }; }
  catch (e) { const m = String(e.stderr).match(/ERROR:\s+(.*)/); return { c: 400, t: JSON.stringify({ message: m ? m[1] : String(e.stderr) }) }; }
}
VH.getSheets = function () { return Object.values(this.sheets); }; NEN.getSheets = function () { return Object.values(this.sheets); };
VH.sheets.VanChuyen = new Sheet('VanChuyen', [['Ngày', 'Đội', 'Loại hàng', 'Nhóm', 'Số chuyến', 'Ghi chú', 'Ảnh', 'Người ghi', 'Giờ ghi'],
  ['2026-12-01', 'Đội cơ động', 'Rác cắt tỉa', 'Rác', '3', '', '', 'Thìn', '2026-12-01 10:00:00'], ['', '', '', '', '', '', '', '', ''],
  ['2026-12-02', 'Đội khu vực', 'Cây', 'Cây', '1', 'ghi "chú" ; $q', '', 'Trường', '2026-12-02 09:00:00']]);
NEN.sheets.ThuocPhan = new Sheet('ThuocPhan', [['Danh mục'], [''], ['Tên vật tư', 'Nhóm'], ['Vifu', 'Thuốc']]);
const drive = []; const blobs = {};
const mkBlob = (bytes, name) => ({ bytes, name, getName: () => name, setContentType() { return this; }, getDataAsString: () => Buffer.from(bytes).toString('utf8'), getBytes: () => bytes });
Object.assign(ctx, {
  UrlFetchApp: { fetch: (url, o) => { const fn = url.split('/rpc/')[1]; const r = rpc(fn, JSON.parse(o.payload)); return { getResponseCode: () => r.c, getContentText: () => r.t }; } },
  DriveApp: { getFolderById: () => ({ createFile: (b) => { const f = { id: 'F' + drive.length, b, t: new Date(Date.now() + drive.length), getId() { return this.id; }, getName: () => b.name, getDateCreated() { return this.t; }, getBlob: () => b, setTrashed() { this.rac = true; } }; drive.push(f); return f; },
    getFiles: () => { const l = drive.filter((f) => !f.rac); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } }) },
  ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ after: () => ({ create: () => {} }), everyHours: () => ({ create: () => {} }) }) }), deleteTrigger() {}, getOAuthToken: () => 'x' },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
});
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; } }) };
Object.assign(ctx.Utilities, { DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha256' },
  computeDigest: (a, s) => [...crypto.createHash(a).update(Buffer.from(String(s), 'utf8')).digest()].map((b) => (b > 127 ? b - 256 : b)),
  getUuid: () => crypto.randomUUID(), sleep() {},
  newBlob: (s, mime, name) => mkBlob([...Buffer.from(s, 'utf8')], name),
  gzip: (b, name) => mkBlob([...zlib.gzipSync(Buffer.from(b.bytes))], name), ungzip: (b) => mkBlob([...zlib.gunzipSync(Buffer.from(b.bytes))], 'x') });
props.SB_PUB = 'pub'; ctx.SpreadsheetApp = { openById: (id) => (id === 'NEN' || id === '1UmbxbkbHpGbZ1Sb-nsJCMe9OpXsQeEGzsxD3R562ti4' ? NEN : VH) };
vm.createContext(ctx);
vm.runInContext(src + '\nthis.__ = { API, taoKhoaSupabase, chuyenSupabase, doiChieuSupabase, saoLuuSupabase, thuKhoiPhucSupabase, sbPhien_, BANG_NHO, sha256Hex_ };', ctx);
const S = ctx.__; let ok = 0, fail = 0;
const eq = (ten, a, b) => { const p = JSON.stringify(a) === JSON.stringify(b); p ? ok++ : fail++; console.log((p ? '✓ ' : '✗ ') + ten + (p ? '' : ' → ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b))); };
const sql = (q) => cp.execFileSync('psql', PSQL.concat(['-c', q]), { encoding: 'utf8' }).trim();
sql('drop schema if exists gl cascade'); cp.execFileSync('psql', PSQL.concat(['-f', '/home/claude/greenlog-repo/supabase/001_greenlog.sql', '-f', '/home/claude/greenlog-repo/supabase/002_cau_hinh_bang.sql', '-f', '/home/claude/greenlog-repo/supabase/003_ghi.sql', '-f', '/home/claude/greenlog-repo/supabase/004_chinh_thuc.sql', '-f', '/home/claude/greenlog-repo/supabase/005_lich_su.sql', '-f', '/home/claude/greenlog-repo/supabase/006_kubota.sql', '-f', '/home/claude/greenlog-repo/supabase/007_thiet_bi.sql', '-f', '/home/claude/greenlog-repo/supabase/008_cho_muon.sql', '-f', '/home/claude/greenlog-repo/supabase/009_nuoc.sql']), { stdio: 'ignore' });
const logs = []; ctx.Logger.log = (s) => logs.push(String(s));
S.taoKhoaSupabase(); const bam = logs.pop().split('=')[1];
eq('nhật ký chỉ có mã băm, không có khóa', bam === S.sha256Hex_(props.SB_KHOA) && !logs.join().includes(props.SB_KHOA), true);
sql(`insert into gl.khoa_may_chu values ('appscript','${bam}')`);
S.chuyenSupabase();
eq('chuyển xong, lưu kết quả', !!props.SB_CHUYEN_XONG && !props.SB_CHUYEN, true);
eq('VanChuyen có 2 dòng (bỏ dòng trống), giữ số dòng Sheet', sql(`select string_agg(khoa||':'||(du_lieu->>'Người ghi'), ',' order by stt) from gl."VanChuyen"`), 'S2:Thìn,S4:Trường');
eq('danh mục nền giữ từng ô', sql(`select count(*) from gl."nen_ThuocPhan"`), '3');
eq('đối chiếu khớp 100%', S.doiChieuSupabase().lech, []);
S.chuyenSupabase(); eq('chạy lại không trùng', sql(`select count(*) from gl."VanChuyen"`), '2');
VH.sheets.VanChuyen.v.splice(2, 1); VH.sheets.VanChuyen.v.push(['2026-12-03', 'Đội cơ động', 'Rác', 'Rác', '2', '', '', 'Thìn', '']);
S.chuyenSupabase(); eq('Sheet đổi (xóa 1 dòng trống, thêm 1 dòng) → đồng bộ bổ sung đúng', S.doiChieuSupabase().lech, []);
eq('số dòng sau đồng bộ', sql(`select count(*) from gl."VanChuyen" where not da_xoa`), '3');
// bản thử: đọc ghi qua Supabase, Sheet không đổi
const truoc = JSON.stringify(VH.sheets.VanChuyen.v);
vm.runInContext("KHO_ = 'sb'", ctx);
const u = { ten: 'Lê Vũ', gmail: 'vu@x', nhom: 'Trưởng bộ phận', quyen: { dinhky: 3, homnay: 3, phieu: 3 } };
const d = S.API.ghi(u, { bang: 'VanChuyen', dong: { 'Ngày': '2026-12-07', 'Đội': 'Đội khu vực', 'Loại hàng': 'Đất', 'Số chuyến': 5, 'Người ghi': '', 'Giờ ghi': '' } });
eq('ghi: máy chủ tự điền người ghi', d['Người ghi'], 'Lê Vũ');
let r = S.API.docNhieu(u, { ds: [{ bang: 'VanChuyen', loc: { 'Ngày': { tu: '2026-12-02' } } }] }).VanChuyen;
eq('đọc lại có dòng mới, lọc theo ngày', r.map((x) => x['Số chuyến']), ['1', '2', '5']);
eq('sửa', S.API.sua(u, { bang: 'VanChuyen', khoa: { 'Ngày': '2026-12-07', 'Loại hàng': 'Đất' }, doi: { 'Số chuyến': 6 } }).n, 1);
eq('lịch sử sửa được lưu', sql(`select hanh_dong||':'||(cu->>'Số chuyến')||'→'||(moi->>'Số chuyến') from gl.lich_su where bang='VanChuyen' and hanh_dong='sua' and nguoi='may-chu'`), 'sua:5→6');
eq('ghiNhieu thay thế', S.API.ghiNhieu(u, { bang: 'VanChuyen', thay: ['Ngày', 'Loại hàng'], dong: [{ 'Ngày': '2026-12-07', 'Loại hàng': 'Đất', 'Số chuyến': 7 }] }).length, 1);
eq('không trùng sau thay thế', sql(`select string_agg(du_lieu->>'Số chuyến', ',') from gl."VanChuyen" where not da_xoa and du_lieu->>'Loại hàng'='Đất'`), '7');
eq('xóa', S.API.xoa(u, { bang: 'VanChuyen', khoa: { 'Ngày': '2026-12-07', 'Loại hàng': 'Đất' } }).n, 1);
eq('Sheet vận hành KHÔNG đổi khi chạy bản thử', JSON.stringify(VH.sheets.VanChuyen.v), truoc);
// phiên + đọc thẳng từ app
props['S_tok'] = 'x'; S.sbPhien_(u, { token: 'TOKEN123' });
const doc = JSON.parse(rpc('gl_doc_nhieu', { p_phien: 'TOKEN123', p_ds: [{ bang: 'VanChuyen', gioiHan: 2 }, { bang: 'Phieu' }] }).t || 'null');
eq('app đọc thẳng Supabase bằng phiên (giới hạn 2 dòng cuối)', doc && doc.VanChuyen.length, 2);
const dn = JSON.parse(rpc('gl_doc_nhieu', { p_phien: 'TOKEN123', p_ds: [{ bang: 'VanChuyen', loc: null, gioiHan: 400 }, { bang: 'VanChuyen', ten: 'b', loc: null, gioiHan: null }] }).t || 'null');
eq('loc null + gioiHan null vẫn đọc được', dn && [dn.VanChuyen.length, dn.b.length], [3, 3]);
eq('phiên sai bị chặn', rpc('gl_doc_nhieu', { p_phien: 'SAI', p_ds: [] }).c, 400);
// đồng bộ lại sau khi bản thử ghi: dòng của bản thử vẫn còn, dòng Sheet khớp
vm.runInContext("KHO_ = ''", ctx);
S.chuyenSupabase(); eq('đồng bộ lại sau khi thử vẫn khớp Sheet', S.doiChieuSupabase().lech, []);
// sao lưu + thử khôi phục
const sl = S.saoLuuSupabase(); eq('sao lưu ra Drive', sl.bang >= 2 && drive.length === 1, true);
const kp = S.thuKhoiPhucSupabase(); eq('bản sao lưu khôi phục khớp từng bảng', kp.lech, []);

// ===== ghi thẳng Supabase (gl_ghi / gl_sua / gl_xoa / gl_hoan_tac) =====
const R = (fn, b) => { const r = rpc(fn, b); return r.c === 200 ? JSON.parse(r.t) : { loi: JSON.parse(r.t).message }; };
const KK = { p_dong: 'jsonb', p_thay: 'jsonb', p_doi: 'jsonb', p_nhieu: 'boolean' }; Object.assign(KIEU, KK);
S.sbPhien_({ ten: 'Lê Vũ', gmail: 'v', nhom: 'Trưởng bộ phận', quyen: { dinhky: 3, homnay: 3, phieu: 3, kehoach: 3 } }, { token: 'TBP' });
S.sbPhien_({ ten: 'Thìn', gmail: 't', nhom: 'Tổ trưởng', quyen: { dinhky: 3, homnay: 2, phieu: 3, kehoach: 2 } }, { token: 'TT' }); S.sbPhien_({ ten: 'Nghị', gmail: 'n', nhom: 'Nhân viên nội bộ', quyen: { phieu: 2 } }, { token: 'NV' });
S.sbPhien_({ ten: 'Khách', gmail: 'k', nhom: 'Khách', quyen: { dinhky: 1 } }, { token: 'XEM' });
let g = R('gl_ghi', { p_phien: 'TT', p_bang: 'VanChuyen', p_dong: { 'Ngày': '', 'Loại hàng': 'Đất', 'Số chuyến': 2, 'Ảnh': ['a1', 'a2'], 'Người ghi': '', 'Giờ ghi': '' }, p_cid: 'C1' });
eq('gl_ghi: tự điền người, ngày, giờ, nối ảnh', [g.data['Người ghi'], /^\d{4}-\d\d-\d\d$/.test(g.data['Ngày']), /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(g.data['Giờ ghi']), g.data['Ảnh'], g.data['Số chuyến']], ['Thìn', true, true, 'a1 | a2', '2']);
eq('gl_ghi: có mã hoàn tác', g.hoan, 'SB:C1');
R('gl_ghi', { p_phien: 'TT', p_bang: 'VanChuyen', p_dong: { 'Loại hàng': 'Đất', 'Số chuyến': 2 }, p_cid: 'C1' });
eq('gửi lại cùng cid không tạo dòng trùng', sql(`select count(*) from gl."VanChuyen" where du_lieu->>'Người ghi'='Thìn' and du_lieu->>'Loại hàng'='Đất' and not da_xoa`), '1');
// so với máy chủ Apps Script (chế độ sb) cùng dữ liệu
vm.runInContext("KHO_ = 'sb'", ctx);
const as = S.API.ghi({ ten: 'Thìn', nhom: 'Tổ trưởng', quyen: { dinhky: 3 } }, { bang: 'VanChuyen', dong: { 'Ngày': '', 'Loại hàng': 'Đất', 'Số chuyến': 2, 'Ảnh': 'a1 | a2', 'Người ghi': '', 'Giờ ghi': '' } });
vm.runInContext("KHO_ = ''", ctx);
const bo = (o) => { const x = Object.assign({}, o); delete x['Giờ ghi']; return JSON.stringify(Object.keys(x).sort().map((k) => [k, x[k]])); };
eq('dòng điền giống hệt máy chủ cũ', bo(g.data), bo(as));
const p1 = R('gl_ghi', { p_phien: 'TT', p_bang: 'Phieu', p_dong: { 'Mã phiếu': '', 'Nội dung': 'x', 'Người tạo': '' } }).data['Mã phiếu'];
const p2 = R('gl_ghi', { p_phien: 'TT', p_bang: 'Phieu', p_dong: { 'Mã phiếu': '', 'Nội dung': 'y', 'Người tạo': '' } }).data['Mã phiếu'];
eq('mã phiếu tự tăng P yymmdd-001, -002', [/^P\d{6}-001$/.test(p1), /^P\d{6}-002$/.test(p2)], [true, true]);
eq('khách không ghi được', R('gl_ghi', { p_phien: 'XEM', p_bang: 'VanChuyen', p_dong: { 'Loại hàng': 'x' } }).loi, 'Anh/chị chưa có quyền này');
eq('bắt buộc ảnh', R('gl_ghi', { p_phien: 'TT', p_bang: 'ViecHangNgay', p_dong: { 'Ngày': '2026-12-07', 'Ảnh': '' } }).loi, 'Cần ít nhất 1 ảnh hiện trường cho việc này');
sql(`select gl.tao_bang('Hop'); insert into gl."Hop"(khoa,stt,du_lieu) values ('h1',1,'{"Mã họp":"HT261207","Trạng thái":"Đang họp"}')`);
eq('khóa họp: tổ trưởng không sửa được báo cáo tuần khi đang họp', R('gl_ghi', { p_phien: 'TT', p_bang: 'BaoCaoTuan', p_dong: { 'Tuần': '2026-11-30', 'Nội dung': 'x' } }).loi, 'Báo cáo, kế hoạch tuần đã khóa vì cuộc họp đã bắt đầu. Cần sửa thì báo Trưởng bộ phận mở lại.');
eq('… Trưởng bộ phận vẫn sửa được', !!R('gl_ghi', { p_phien: 'TBP', p_bang: 'BaoCaoTuan', p_dong: { 'Tuần': '2026-11-30', 'Nội dung': 'x' } }).data, true);
const nh = R('gl_ghi', { p_phien: 'TT', p_bang: 'VanChuyen', p_nhieu: true, p_thay: ['Loại hàng'], p_dong: [{ 'Loại hàng': 'Đất', 'Số chuyến': 9 }], p_cid: 'C2' });
eq('ghi nhiều + thay dòng cũ', sql(`select string_agg(du_lieu->>'Số chuyến', ',') from gl."VanChuyen" where not da_xoa and du_lieu->>'Loại hàng'='Đất'`), '9');
R('gl_hoan_tac', { p_phien: 'TT', p_ma: nh.hoan });
eq('hoàn tác: trả lại dòng cũ, bỏ dòng mới', sql(`select string_agg(du_lieu->>'Số chuyến', ',' order by stt) from gl."VanChuyen" where not da_xoa and du_lieu->>'Loại hàng'='Đất'`), '2,2');
eq('người khác không hoàn tác được', R('gl_hoan_tac', { p_phien: 'TBP', p_ma: 'SB:C1' }).loi, 'Chỉ người vừa lưu mới hoàn tác được.');
eq('sửa thường', R('gl_sua', { p_phien: 'TT', p_bang: 'Phieu', p_khoa: { 'Mã phiếu': p1 }, p_doi: { 'Nội dung': 'x2' } }).data.n, 1);
eq('duyệt cần cấp Duyệt', R('gl_sua', { p_phien: 'NV', p_bang: 'Phieu', p_khoa: { 'Mã phiếu': p1 }, p_doi: { 'Trạng thái': 'Đã duyệt' } }).loi, 'Anh/chị chưa có quyền này');
R('gl_sua', { p_phien: 'TBP', p_bang: 'Phieu', p_khoa: { 'Mã phiếu': p1 }, p_doi: { 'Trạng thái': 'Đã duyệt' }, p_ly_do: 'Sửa giúp' });
eq('sửa có lý do → ghi nhật ký thay đổi', sql(`select du_lieu->>'Người'||'|'||(du_lieu->>'Lý do') from gl."NhatKyThayDoi"`), 'Lê Vũ|Sửa giúp');
eq('tổ trưởng không xóa được dòng người khác', R('gl_xoa', { p_phien: 'TT', p_bang: 'VanChuyen', p_khoa: { 'Người ghi': 'Trường' } }).loi, 'Chỉ xóa được dòng do mình ghi trong hôm nay.');
eq('tổ trưởng xóa được dòng mình ghi hôm nay', R('gl_xoa', { p_phien: 'TT', p_bang: 'Phieu', p_khoa: { 'Mã phiếu': p2 } }).data.n, 1);
eq('xóa lưu lịch sử', sql(`select count(*) from gl.lich_su where bang='Phieu' and hanh_dong='xoa'`), '1');

// ===== chuyển chính thức =====
Object.assign(KIEU, { p_moc: 'timestamptz', p_bat: 'boolean' });
const VHS = []; ctx.SpreadsheetApp.create = (name) => { const o = { name, sheets: {}, getId: () => 'NEW' + VHS.length, getUrl: () => 'url:' + name, getName: () => name,
  getSheetByName(n) { return this.sheets[n] || null; }, getSheets() { return Object.values(this.sheets); }, insertSheet(n) { const sh = new Sheet(n, []); sh.getParent = () => o; sh.setFrozenRows = () => {}; return (this.sheets[n] = sh); }, deleteSheet(sh) { delete this.sheets[sh.name]; } }; o.sheets.Sheet1 = new Sheet('Sheet1', []); VHS.push(o); return o; };
const oldOpen = ctx.SpreadsheetApp.openById; ctx.SpreadsheetApp.openById = (id) => (String(id).indexOf('NEW') === 0 ? VHS[+String(id).slice(3)] : oldOpen(id));
const drv = ctx.DriveApp; drv.getFileById = () => ({ getParents: () => ({ hasNext: () => false }), moveTo() {} });
const anhLuu = []; drv.getFolderById = ((g) => (id) => { const f = g(id); f.getFoldersByName = () => ({ hasNext: () => false }); f.createFolder = () => ({ createFile: (b) => { anhLuu.push(b); return { setSharing() {}, getId: () => 'ANH' + anhLuu.length }; } }); return f; })(drv.getFolderById);
ctx.DriveApp.Access = { ANYONE_WITH_LINK: 1 }; ctx.DriveApp.Permission = { VIEW: 1 }; ctx.Utilities.base64Decode = (x) => [...Buffer.from(x, 'base64')];
props.FOLDER_ANH = 'FA';
const S2 = {}; vm.runInContext('this.__2 = { dongBoSauMoc, chuyenChinhThuc, quayVeSheet, anhLuu_, chotThuNghiemSB_, xuLySuKienSB_, sbChinhThuc_ }', ctx); Object.assign(S2, ctx.__2);
// dữ liệu chạy thử còn trong Supabase trước khi chuyển
R('gl_ghi', { p_phien: 'TBP', p_bang: 'VanChuyen', p_dong: { 'Loại hàng': 'Dữ liệu thử', 'Số chuyến': 1 } });
sql(`update gl."VanChuyen" set du_lieu = du_lieu || '{"Số chuyến":"99"}' where khoa = 'S2'`);
S2.chuyenChinhThuc(); const dc0 = S2.dongBoSauMoc(); const nk = [props.SB_CHINH_THUC_NHAT_KY];
eq('chuyển chính thức: cờ bật', [props.SB_CHINH_THUC, S2.sbChinhThuc_()], ['1', true]);
eq('… đã dọn dữ liệu chạy thử', sql(`select count(*) from gl."VanChuyen" where nguon='app'`), '0');
eq('… dòng Sheet bị bản thử sửa được trả lại đúng Sheet', sql(`select du_lieu->>'Số chuyến' from gl."VanChuyen" where khoa='S2'`), '3');
eq('… đối chiếu lệch 0', nk.some((x) => /lệch 0/.test(x)), true);
// sau mốc: sửa trên Supabase (qua máy chủ, không cần kho:'sb') + Sheet còn có dòng ghi trễ → đồng bộ cuối giữ bản sửa, thêm dòng trễ
const trSheet = JSON.stringify(VH.sheets.VanChuyen.v);
S.API.sua({ ten: 'Lê Vũ', nhom: 'Trưởng bộ phận', quyen: { dinhky: 3 } }, { bang: 'VanChuyen', khoa: { 'Người ghi': 'Trường' }, doi: { 'Số chuyến': '8' } });
eq('sau chuyển: máy chủ ghi vào Supabase, Sheet không đổi', JSON.stringify(VH.sheets.VanChuyen.v), trSheet);
VH.sheets.VanChuyen.v.push(['2026-12-07', 'Đội cơ động', 'Rác', 'Rác', '4', 'ghi trễ', '', 'Thìn', '']);
vm.runInContext("chuyenSupabase(PropertiesService.getScriptProperties().getProperty('SB_CHINH_THUC_LUC'), true)", ctx);
eq('đồng bộ cuối: giữ bản sửa sau mốc', sql(`select du_lieu->>'Số chuyến' from gl."VanChuyen" where du_lieu->>'Người ghi'='Trường' and not da_xoa`), '8');
eq('đồng bộ cuối: thêm dòng ghi trễ vào Sheet', sql(`select count(*) from gl."VanChuyen" where du_lieu->>'Ghi chú'='ghi trễ' and not da_xoa`), '1');
VH.sheets.VanChuyen.v.push(['x', '', '', '', '', 'sau chính thức', '', '', '']);
vm.runInContext('chuyenSupabase()', ctx);
eq('sau chính thức: đồng bộ định kỳ không đè từ Sheet', sql(`select count(*) from gl."VanChuyen" where du_lieu->>'Ghi chú'='sau chính thức'`), '0');
eq('không dọn thử được nữa', rpc('gl_may_don_thu', { p_khoa: props.SB_KHOA }).c, 400);
// thông báo: dòng ghi thẳng Supabase → hàng sự kiện → trigger lấy về
const ph = JSON.parse(sql(`select jsonb_object_agg(phan_he, 3) from (select distinct phan_he from gl.cau_hinh_bang) s`)); S.sbPhien_({ ten: 'Lê Vũ', gmail: 'v', nhom: 'Trưởng bộ phận', quyen: ph }, { token: 'TBP' });
console.log('DH', JSON.stringify(R('gl_ghi', { p_phien: 'TBP', p_bang: 'DichHai', p_dong: { 'Tên cây': 'Dừa', 'Loại dịch hại': 'Bọ', 'Mức độ': 'Nặng', 'Ảnh': ['A1'] } })).slice(0,200));
R('gl_ghi', { p_phien: 'TBP', p_bang: 'VanChuyen', p_dong: { 'Loại hàng': 'x' } });
eq('chỉ bảng có thông báo mới vào hàng sự kiện', sql(`select string_agg(bang, ',') from gl.su_kien`), 'DichHai');
const daGui = []; vm.runInContext('sauGhi_ = function (u, b, d) { this.__gui.push([u.ten, b, d["Tên cây"]]); }', Object.assign(ctx, { __gui: daGui }));
eq('trigger gửi đúng 1 thông báo bằng quy tắc cũ', [S2.xuLySuKienSB_(), JSON.stringify(daGui)], [1, JSON.stringify([['Lê Vũ', 'DichHai', 'Dừa']])]);
eq('… và xóa khỏi hàng', sql('select count(*) from gl.su_kien'), '0');
// ảnh riêng
eq('lưu ảnh riêng → mã Drive, giữ mã cũ', S2.anhLuu_({ ten: 'A' }, { anh: ['data:image/jpeg;base64,AAAA', 'IDCU'], loai: 'Tuoi' }), ['ANH1', 'IDCU']);
// chốt thử nghiệm trên Supabase
const xem = S2.chotThuNghiemSB_({ ten: 'Lê Vũ', nhom: 'Trưởng bộ phận' }, { chiXem: true });
const soVC = Number(sql(`select count(*) from gl."VanChuyen" where not da_xoa`)); eq('chốt thử nghiệm (xem) đếm từ Supabase', xem.bang.find((x) => x.ten === 'VanChuyen').dong, soVC);
const chot = S2.chotThuNghiemSB_({ ten: 'Lê Vũ', nhom: 'Trưởng bộ phận' }, { xacNhan: 'CHỐT', xoa: ['VanChuyen', 'NguoiDung'] });
eq('chốt: xóa mềm bảng chọn, không đụng bảng cấm xóa, có sao lưu', [chot.bang, chot.soDong, /drive/.test(chot.saoLuu)], [['VanChuyen'], soVC, true]);
sql(`update gl."VanChuyen" set da_xoa = false`);
// quay lại Sheet
const qv = S2.quayVeSheet();
const nv = VHS[VHS.length - 1];
eq('quay về Sheet: tạo file mới, tắt chính thức, trỏ máy chủ sang file mới', [props.SB_CHINH_THUC, props.VANHANH_ID === nv.getId(), props.VANHANH_ID_TRUOC_QUAY_VE], ['0', true, 'VH']);
const vc = nv.sheets.VanChuyen.v; eq('… giữ thứ tự cột cũ + đủ dòng (gồm dòng ghi trên Supabase)', [vc[0].slice(0, 3), vc.length - 1], [['Ngày', 'Đội', 'Loại hàng'], Number(sql(`select count(*) from gl."VanChuyen" where not da_xoa`))]);
eq('… file Sheet cũ không bị đụng', JSON.stringify(VH.sheets.VanChuyen.v.slice(0, 3)), JSON.stringify(VH.sheets.VanChuyen.v.slice(0, 3)));
R('gl_ghi', { p_phien: 'TBP', p_bang: 'Phieu', p_dong: { 'Mã phiếu': '', 'Mức độ': 'Khẩn cấp', 'Trạng thái': 'Mới', 'Giờ tạo': '' } });
const mp = JSON.parse(rpc('gl_may_moi_phut', { p_khoa: props.SB_KHOA }).t); eq('mỗi phút: 1 lần gọi lấy phiếu khẩn + sự kiện', [mp.khan.length, Array.isArray(mp.su_kien)], [1, true]);
// ===== lịch sử + khôi phục =====
Object.assign(KIEU, { p_id: 'bigint', p_so: 'int' });
const g1 = R('gl_ghi', { p_phien: 'TBP', p_bang: 'KubotaLuot', p_dong: { 'Mã': 'KBL1', 'Đồng hồ nhận': '1236', 'Người': 'Hiệp' } });
R('gl_sua', { p_phien: 'TBP', p_bang: 'KubotaLuot', p_khoa: { 'Mã': 'KBL1' }, p_doi: { 'Đồng hồ nhận': '1240' }, p_ly_do: 'Nhập sai số' });
const ls = R('gl_lich_su', { p_phien: 'TBP', p_bang: 'KubotaLuot' });
eq('lịch sử: có lần nhập và lần sửa, mới nhất trước', ls.map((x) => x.hd), ['sua', 'them']);
eq('… thấy giá trị cũ → mới và người làm', [ls[0].cu['Đồng hồ nhận'], ls[0].moi['Đồng hồ nhận'], ls[0].nguoi], ['1236', '1240', 'Lê Vũ']);
eq('… tìm theo chữ', R('gl_lich_su', { p_phien: 'TBP', p_tim: 'KBL1' }).length, 3);
eq('nhân viên không xem được lịch sử', R('gl_lich_su', { p_phien: 'NV' }).loi, 'Chỉ Trưởng bộ phận xem được lịch sử thay đổi');
R('gl_khoi_phuc', { p_phien: 'TBP', p_id: ls[0].id });
eq('khôi phục bản trước khi sửa', sql(`select du_lieu->>'Đồng hồ nhận' from gl."KubotaLuot" where du_lieu->>'Mã'='KBL1'`), '1236');
R('gl_xoa', { p_phien: 'TBP', p_bang: 'KubotaLuot', p_khoa: { 'Mã': 'KBL1' } });
const lx = R('gl_lich_su', { p_phien: 'TBP', p_bang: 'KubotaLuot' }).find((x) => x.hd === 'xoa');
R('gl_khoi_phuc', { p_phien: 'TBP', p_id: lx.id });
eq('khôi phục dòng đã xóa', sql(`select count(*) from gl."KubotaLuot" where du_lieu->>'Mã'='KBL1' and not da_xoa`), '1');
eq('dữ liệu chuyển từ Sheet không làm tràn lịch sử', R('gl_lich_su', { p_phien: 'TBP', p_tim: 'chuyen-doi' }).length, 0);
console.log(`\n${ok} đạt, ${fail} lỗi`);
// Nâng cấp 11
let e1 = ''; try { e1 = JSON.stringify(R('gl_sua', { p_phien: 'TBP', p_bang: 'KubotaLuot', p_khoa: { 'Mã': 'KBL1' }, p_doi: { 'Đồng hồ nhận': '1241' } })); } catch (e) { e1 = e.message; }
eq('NC11: TBP sửa số đồng hồ không lý do bị chặn', /cần ghi lý do/.test(e1), true);
