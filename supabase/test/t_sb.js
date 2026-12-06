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
sql('drop schema if exists gl cascade'); cp.execFileSync('psql', PSQL.concat(['-f', '/home/claude/greenlog-repo/supabase/001_greenlog.sql', '-f', '/home/claude/greenlog-repo/supabase/002_cau_hinh_bang.sql']), { stdio: 'ignore' });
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
console.log(`\n${ok} đạt, ${fail} lỗi`);
