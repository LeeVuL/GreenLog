/* GreenLog 0.4.2 · xuất dữ liệu: Excel (.xlsx thật), PDF (in A4), ảnh (.zip) — luôn hỏi người dùng muốn xuất dạng nào */
(function () {
  const G = window.GL; const { esc } = G;
  const xml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const cotChu = (i) => { let s = ''; i++; while (i) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };
  const ten = (s) => String(s).replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80);
  const tai = (blob, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };
  /* 07/12 (nâng cấp 01): Excel .xlsx thật — mỗi trường một cột; số lưu là số, ngày lưu là ngày (hiện dd/mm/yyyy);
     có bộ lọc, cố định tiêu đề, độ rộng cột, tiêu đề màu GreenLog, dòng Tổng cộng (SUBTOTAL, đúng cả khi lọc).
     sheets: [{ ten, hang: [[tiêu đề...], [...], ...], tong: true|false|'tu' (mặc định 'tu' = tự thêm khi có cột số lượng) , chu: [chỉ số cột giữ là chữ] }] */
  const NGAY0 = Date.UTC(1899, 11, 30);
  const soNgay = (y, m, d, h, mi, se) => (Date.UTC(y, m - 1, d, h || 0, mi || 0, se || 0) - NGAY0) / 864e5;
  const COT_CHU = /mã|stt|sđt|số điện thoại|điện thoại|zalo|chat|token|gmail|email|link|số phiếu|biển số|tài khoản|cmnd|cccd/i;
  const COT_TONG = /số lượng|\bsl\b|khối lượng|kg|giờ|công|tiền|chi phí|m³|m3|lít|chuyến|bao|túi|chậu|lượt|số cây|số ảnh|số người|người tham gia|quãng|km|trips|hours|qty|amount|cost/i;
  const KHONG_TONG = /mã|stt|năm|tháng|kỳ|đơn giá|tỷ lệ|%|ngày|giờ bắt đầu|giờ kết thúc|bắt đầu|kết thúc|lúc|thời điểm|đồng hồ|chỉ số|số đầu|số cuối/i;
  /* đổi một ô sang kiểu đúng: { t: 'n'|'d'|'dt'|'s', v } */
  const kieu = (v, giuChu) => {
    if (v == null || v === '') return { t: 's', v: '' };
    if (typeof v === 'number') return isFinite(v) ? { t: 'n', v } : { t: 's', v: '' };
    if (typeof v === 'boolean') return { t: 's', v: v ? 'Có' : 'Không' };
    if (v instanceof Date && !isNaN(v)) return { t: 'dt', v: soNgay(v.getFullYear(), v.getMonth() + 1, v.getDate(), v.getHours(), v.getMinutes(), v.getSeconds()) };
    const s = String(v).trim(); if (giuChu) return { t: 's', v: s };
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) return { t: 'd', v: soNgay(+m[1], +m[2], +m[3]) };
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/); if (m) return { t: 'dt', v: soNgay(+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] || 0)) };
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m && +m[2] <= 12 && +m[1] <= 31) return { t: 'd', v: soNgay(+m[3], +m[2], +m[1]) };
    if (/^-?(0|[1-9]\d{0,11})([.,]\d{1,6})?$/.test(s)) { const n = Number(s.replace(',', '.')); if (isFinite(n)) return { t: 'n', v: n }; }
    if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) { const n = Number(s.replace(/\./g, '').replace(',', '.')); if (isFinite(n)) return { t: 'n', v: n }; } // 1.250.000 hoặc 1.250,5
    return { t: 's', v: s };
  };
  G.xlsxKieu = kieu; // để kiểm thử
  G.xlsx = async (file, sheets) => { if (G.doiTenHien) sheets = (sheets || []).map((sh) => Object.assign({}, sh, { hang: (sh.hang || []).map((h) => (Array.isArray(h) ? h.map((c) => G.doiTenHien(c)) : h)) }));
    if (!window.JSZip) throw new Error('Thiếu thư viện nén');
    const z = new window.JSZip(); const dung = new Set();
    const sh = sheets.map((s, i) => { let t = ten(s.ten || 'Sheet' + (i + 1)).replace(/[[\]]/g, '').slice(0, 31) || 'Sheet' + (i + 1); let k = 2; const goc = t; while (dung.has(t.toLowerCase())) t = goc.slice(0, 28) + ' ' + k++; dung.add(t.toLowerCase());
      return { ten: t, hang: (s.hang || []).map((r) => (Array.isArray(r) ? r : [r])), tong: s.tong == null ? 'tu' : s.tong, chu: s.chu || [] }; });
    z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sh.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sh.map((s, i) => `<sheet name="${xml(s.ten)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${sh.map((s, i) => (s.hang.length > 1 && (s.hang[0] || []).length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xml(s.ten.replace(/'/g, "''"))}'!$A$1:$${cotChu((s.hang[0].length || 1) - 1)}$${s.hang.length}</definedName>` : '')).join('')}</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
    z.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sh.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sh.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    // kiểu: 0 thường · 1 tiêu đề (chữ trắng nền xanh rừng) · 2 ngày · 3 ngày giờ · 4 số · 5 dòng tổng (chữ) · 6 dòng tổng (số)
    z.file('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm"/><numFmt numFmtId="166" formatCode="#,##0.##"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FF123524"/><name val="Arial"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F5132"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE4F2C4"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF1F5132"/></top><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="166" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
    sh.forEach((s, i) => {
      const dau = s.hang[0] || []; const nCot = Math.max(dau.length, ...s.hang.map((r) => r.length), 0);
      const giuChu = Array.from({ length: nCot }, (_, c) => s.chu.includes(c) || COT_CHU.test(String(dau[c] || '')));
      const o = s.hang.map((r, ri) => (ri === 0 ? r.map((v) => ({ t: 's', v: v == null ? '' : String(v) })) : r.map((v, c) => kieu(v, giuChu[c]))));
      // dòng tổng: chỉ khi bảng chưa có dòng tổng riêng và có cột số lượng
      const daCoTong = s.hang.slice(1).some((r) => /^(tổng|cộng|total|thực tế|hợp đồng)/i.test(String(r[0] == null ? '' : r[0]).trim()));
      const cotTong = []; if (s.hang.length > 2 && !daCoTong && s.tong !== false) for (let c = 1; c < nCot; c++) {
        const h = String(dau[c] || ''); const so = o.slice(1).filter((r) => r[c] && r[c].t === 'n').length; const co = o.slice(1).filter((r) => r[c] && r[c].v !== '').length;
        if (co && so / co >= 0.8 && (s.tong === true || (COT_TONG.test(h) && !KHONG_TONG.test(h)))) cotTong.push(c); }
      const cuoi = s.hang.length; // dòng dữ liệu cuối (1-based)
      const w = Array.from({ length: nCot }, (_, c) => Math.min(60, Math.max(9, ...o.slice(0, 300).map((r) => { const x = r[c]; if (!x) return 0; return x.t === 'd' ? 12 : x.t === 'dt' ? 17 : String(x.v).split('\n').reduce((m, l) => Math.max(m, l.length), 0) + 2; }))));
      const cell = (x, ref, hdr) => { if (hdr) return `<c r="${ref}" t="inlineStr" s="1"><is><t xml:space="preserve">${xml(x.v)}</t></is></c>`;
        if (x.t === 'n') return `<c r="${ref}"${Number.isInteger(x.v) ? '' : ' s="4"'}><v>${x.v}</v></c>`;
        if (x.t === 'd') return `<c r="${ref}" s="2"><v>${x.v}</v></c>`; if (x.t === 'dt') return `<c r="${ref}" s="3"><v>${+x.v.toFixed(6)}</v></c>`;
        return x.v === '' ? '' : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(x.v)}</t></is></c>`; };
      let rows = o.map((r, ri) => `<row r="${ri + 1}"${ri === 0 ? ' ht="30" customHeight="1"' : ''}>${r.map((x, ci) => cell(x, cotChu(ci) + (ri + 1), ri === 0)).join('')}</row>`).join('');
      if (cotTong.length) { const rr = cuoi + 1; rows += `<row r="${rr}"><c r="A${rr}" t="inlineStr" s="5"><is><t>Tổng cộng</t></is></c>${Array.from({ length: nCot - 1 }, (_, k) => { const c = k + 1; const ref = cotChu(c) + rr; return cotTong.includes(c) ? `<c r="${ref}" s="6"><f>SUBTOTAL(109,${cotChu(c)}2:${cotChu(c)}${cuoi})</f></c>` : `<c r="${ref}" s="5"/>`; }).join('')}</row>`; }
      const loc = s.hang.length > 1 && nCot ? `<autoFilter ref="A1:${cotChu(nCot - 1)}${cuoi}"/>` : '';
      z.file(`xl/worksheets/sheet${i + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${i === 0 ? ' tabSelected="1"' : ''}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${w.length ? `<cols>${w.map((x, c) => `<col min="${c + 1}" max="${c + 1}" width="${x}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${rows}</sheetData>${loc}</worksheet>`);
    });
    tai(await z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), ten(file) + '.xlsx');
  };
  /* mọi nút "Tải Excel" cũ (trước đây ra CSV, mở bằng Excel tiếng Việt bị dồn một cột) → nay ra .xlsx thật */
  G.taiCSV = (file, hang) => G.chay(() => G.xlsx(file, [{ ten: String(file).replace(/_.*$/, '') || 'DuLieu', hang }]));
  /* ảnh (.zip): ds = [{ ten, url }] */
  G.zipAnh = async (file, ds) => {
    const z = new window.JSZip(); let n = 0; const loi = [];
    for (const [i, a] of ds.entries()) { try { const r = await fetch(a.url); if (!r.ok) throw new Error(r.status); const b = await r.blob(); const duoi = (b.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg'); z.file(`${String(i + 1).padStart(3, '0')}_${ten(a.ten)}.${duoi}`, b); n++; } catch (e) { loi.push(a.ten + ' — ' + a.url); } }
    if (loi.length) z.file('_anh_lay_tu_link.txt', 'Các ảnh sau nằm trên web, mở bằng link:\r\n' + loi.join('\r\n'));
    tai(await z.generateAsync({ type: 'blob' }), ten(file) + '.zip'); return n;
  };
  /* hỏi dạng xuất — o: { ten, tieuDe, cot, dong (mảng mảng), tom (html tóm tắt cho PDF), sheets (thêm), anh: [{ten,url}], pdfHtml } */
  G.xuatChon = (o) => G.hop('⬇ Xuất dữ liệu', `<p class="mo" style="margin-top:0">${esc(o.tieuDe || o.ten)}${o.dong ? ` · ${o.dong.length} dòng` : ''}</p>
    <div class="xuat-chon"><button class="nut rong" data-x="xlsx">📊 Excel (.xlsx)<small>Bảng đầy đủ, lọc và tính được</small></button>
    <button class="nut rong" data-x="pdf">📄 PDF (in A4)<small>Trình bày gọn để gửi, in, trình sếp</small></button>
    ${o.anh && o.anh.length ? `<button class="nut rong" data-x="zip">🖼 Ảnh (.zip)<small>${o.anh.length} ảnh, đặt tên theo nội dung</small></button>` : ''}</div>`, (h, dong) => {
    h.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => G.chay(async () => {
      if (b.dataset.x === 'xlsx') await G.xlsx(o.ten, [{ ten: o.tieuDe || o.ten, hang: [o.cot].concat(o.dong) }].concat(o.sheets || []));
      else if (b.dataset.x === 'pdf') G.inA4(o.tieuDe || o.ten, o.pdfHtml || `${o.tom || ''}<table class="bang"><tr>${o.cot.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${o.dong.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`);
      else { const n = await G.zipAnh(o.ten + '_anh', o.anh); G.bao(`Đã tải ${n}/${o.anh.length} ảnh`); }
      dong(); }, b); });
  });
})();
