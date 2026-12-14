/* GreenLog 0.18.0 · 14/12/2026 · YÊU CẦU 3: Trưởng bộ phận toàn quyền cập nhật dữ liệu
   Trên mọi bản ghi (Báo cáo theo từng việc, Xem-lọc-xuất dữ liệu, ảnh trong ngày…), kể cả bản ghi người khác tạo:
   ✏️ Sửa dòng (mọi ô, kể cả người ghi, ngày) · 🖼 Sửa ảnh (xóa riêng ảnh sai, thêm ảnh đúng, giữ số liệu và ảnh còn lại) · 🗑 Xóa dòng
   ＋ Nhập bổ sung thay nhân viên: chọn đúng người thực hiện, đúng ngày thực hiện (ngày đã qua được) → nhật ký và báo cáo tính cho người đó, ngày đó.
   Mọi thay đổi có lý do và lưu lịch sử. Các vai trò khác giữ nguyên phân quyền (máy chủ vẫn kiểm tra quyền). */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, bao } = G;
  const laTBP = () => G.laAnhVu && G.laAnhVu();
  const anhCot = (k) => /^Ảnh|Ảnh |Hóa đơn|^File/.test(k) && !/^Nguồn ảnh|^Dấu ảnh/.test(k);
  const COT_NGUOI = ['Người ghi', 'Người', 'Người đọc', 'Người tick', 'Người phun', 'Người báo', 'Người tạo', 'Người thêm', 'Người chấm', 'Người dùng', 'Họ tên', 'Người trả', 'Người giữ'];
  const COT_TU = ['Giờ ghi', 'Giờ tick', 'Lúc xác minh', 'Thời điểm'];

  /* khóa duy nhất của dòng: cột "Mã …" duy nhất; không có thì mọi ô đơn (không ảnh) */
  const khoaDong = (r, rows) => {
    const ma = Object.keys(r).filter((k) => /^Mã/.test(k) && r[k] !== '' && r[k] != null && !/Mã vị trí|Mã việc|Mã cây|Mã đồng hồ|Mã CN|Mã KH$|Mã vườn/.test(k));
    for (const k of ma) if (!rows || rows.filter((x) => String(x[k]) === String(r[k])).length <= 1) return { [k]: r[k] };
    const kh = {}; Object.keys(r).forEach((k) => { if (!/^_/.test(k) && !anhCot(k) && r[k] !== '' && r[k] != null && typeof r[k] !== 'object') kh[k] = String(r[k]); }); return kh;
  };
  G.khoaDong = khoaDong;
  const nhatKy = (bang, r, truong, cu, moi, lyDo) => API.goi('ghi', { bang: 'NhatKyThayDoi', imLang: true, dong: { 'Thời điểm': '', 'Người': '', 'Trang': bang, 'Mã bản ghi': Object.values(khoaDong(r)).slice(0, 3).join(' · ').slice(0, 120), 'Trường': truong, 'Giá trị cũ': String(cu).slice(0, 500), 'Giá trị mới': String(moi).slice(0, 500), 'Lý do': lyDo } }).catch(() => {});

  /* nút trên thẻ một bản ghi */
  G.nutTBP = {
    html: (bang, r) => (laTBP() && bang ? `<button class="nut" data-tbp="sua">✏️ Sửa số liệu</button>${Object.keys(r).some(anhCot) || bang ? '<button class="nut" data-tbp="anh">🖼 Sửa ảnh</button>' : ''}<button class="nut" data-tbp="xoa" style="color:#B23A2B">🗑 Xóa dòng</button>` : ''),
    gan: (o, dong, bang, r, opt) => { if (!laTBP()) return; opt = opt || {};
      const f = (k, fn) => { const b = o.querySelector(`[data-tbp="${k}"]`); if (b) b.onclick = () => { dong(); fn(); }; };
      f('sua', () => G.suaDong(bang, r, { rows: opt.rows, ten: opt.ten, khoa: khoaDong(r, opt.rows) }));
      f('anh', () => G.suaAnhDong(bang, r, opt)); f('xoa', () => G.xoaDong(bang, r, opt)); },
  };

  /* 🖼 sửa ảnh: bấm ảnh sai để đánh dấu xóa, thêm ảnh đúng; số liệu và ảnh còn lại giữ nguyên */
  G.suaAnhDong = (bang, r, opt) => {
    opt = opt || {}; if (!laTBP()) return bao('Chỉ Trưởng bộ phận sửa được', true);
    const cotA = [...new Set(Object.keys(r).filter(anhCot).concat(((window.GL_SB_COT || {})[bang] || []).filter(anhCot)))];
    if (!cotA.length) cotA.push('Ảnh');
    const bo = new Set();
    G.hop('🖼 Sửa ảnh · ' + (opt.ten || bang), `<p class="mo" style="margin-top:0">Chạm vào ảnh sai để đánh dấu <b style="color:#B23A2B">xóa</b> (chạm lại để giữ). Thêm ảnh đúng ở dưới. Số liệu và các ảnh khác giữ nguyên.</p>
      ${cotA.map((c, ci) => { const ds = API.dsAnh(r[c]); return `<div class="o"><b>${esc(c)}</b> <span class="mo">· ${ds.length} ảnh</span><div class="luoi-anh" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${ds.map((a, i) => `<button type="button" class="anh-nho" data-a="${ci}|${i}" style="position:relative;border:3px solid transparent;border-radius:8px;padding:0;background:none"><img src="${esc(API.anhUrl(a))}" alt="" style="width:92px;height:92px;object-fit:cover;border-radius:6px"><b data-x style="display:none;position:absolute;inset:0;background:#B23A2Bb0;color:#fff;align-items:center;justify-content:center;font-size:13px;border-radius:6px">Xóa</b></button>`).join('') || '<span class="mo">Chưa có ảnh</span>'}</div></div>`; }).join('')}
      ${cotA.length > 1 ? `<label class="o"><span>Ảnh mới thêm vào</span><select id="cotMoi">${cotA.map((c) => `<option>${esc(c)}</option>`).join('')}</select></label>` : ''}
      <div class="o"><span class="nhan-o">Thêm ảnh đúng (không bắt buộc)</span><div id="anhMoi"></div></div>
      <label class="o"><span>Lý do *</span><input id="lyDo" placeholder="VD: ảnh đồng hồ đăng nhầm"></label>
      <div class="nhom-nut"><button class="nut" id="huy">Hủy</button><button class="nut chinh" id="luu">Lưu ảnh</button></div>`, (o, dong) => {
      const anh = G.oAnh(o.querySelector('#anhMoi'), { tuyChon: true, batBuoc: false, toiDa: 8 });
      o.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const k = b.dataset.a; const x = b.querySelector('[data-x]'); if (bo.has(k)) { bo.delete(k); b.style.borderColor = 'transparent'; x.style.display = 'none'; } else { bo.add(k); b.style.borderColor = '#B23A2B'; x.style.display = 'flex'; } }; });
      o.querySelector('#huy').onclick = dong;
      o.querySelector('#luu').onclick = (e) => chay(async () => {
        const moi = anh.ds(); if (!bo.size && !moi.length) throw new Error('Chưa chọn ảnh để xóa hoặc thêm ảnh mới');
        const lyDo = o.querySelector('#lyDo').value.trim(); if (!lyDo) throw new Error('Ghi lý do');
        const cm = o.querySelector('#cotMoi') ? o.querySelector('#cotMoi').value : cotA[0]; const doi = {};
        cotA.forEach((c, ci) => { const ds = API.dsAnh(r[c]); const con = ds.filter((a, i) => !bo.has(ci + '|' + i)); const them = c === cm ? moi : [];
          if (con.length !== ds.length || them.length) doi[c] = Array.isArray(r[c]) ? con.concat(them) : con.concat(them).join(' | '); });
        const khoa = khoaDong(r, opt.rows); cotA.forEach((c) => { delete khoa[c]; });
        await API.goi('sua', { bang, khoa, doi, lyDo: 'Sửa ảnh: ' + lyDo });
        dong(); bao(`Đã lưu: xóa ${bo.size} ảnh, thêm ${moi.length} ảnh`); G.taiLai(); }, e.target);
    }, true);
  };

  /* 🗑 xóa dòng (có lý do, ghi nhật ký thay đổi) */
  G.xoaDong = (bang, r, opt) => {
    opt = opt || {}; if (!laTBP()) return bao('Chỉ Trưởng bộ phận xóa được', true);
    G.hop('🗑 Xóa dòng · ' + (opt.ten || bang), `<div class="canh-bao do">Dòng này sẽ bị xóa khỏi báo cáo, số tổng, biểu đồ và file xuất. Lịch sử vẫn giữ để đối chiếu.</div>
      <table class="bang">${Object.keys(r).filter((k) => !anhCot(k) && !/^_/.test(k) && r[k] !== '' && r[k] != null).slice(0, 10).map((k) => `<tr><td class="mo">${esc(k)}</td><td>${esc(String(r[k]).slice(0, 80))}</td></tr>`).join('')}</table>
      <label class="o"><span>Lý do xóa *</span><input id="lyDo" placeholder="VD: ghi trùng"></label><div class="nhom-nut"><button class="nut" id="huy">Hủy</button><button class="nut chinh" id="xoa" style="background:#B23A2B;border-color:#B23A2B">Xóa dòng</button></div>`, (o, dong) => {
      o.querySelector('#huy').onclick = dong;
      o.querySelector('#xoa').onclick = (e) => chay(async () => { const lyDo = o.querySelector('#lyDo').value.trim(); if (!lyDo) throw new Error('Ghi lý do xóa');
        await API.goi('xoa', { bang, khoa: khoaDong(r, opt.rows) }); await nhatKy(bang, r, '(xóa dòng)', JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !anhCot(k)))), '', lyDo);
        dong(); bao('Đã xóa dòng'); G.taiLai(); }, e.target);
    }, true);
  };

  /* ---------- ＋ NHẬP BỔ SUNG thay nhân viên ---------- */
  const dsNguoi = () => { const a = (S.dm.nguoi || []).map((x) => x.ten).concat((S.dm.congnhan || []).filter((x) => !/nghỉ/i.test(x.tt || '')).map((x) => x.ten)); return [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, 'vi')); };
  G.dsNguoiTBP = dsNguoi;
  /* mẫu riêng cho bảng có cấu trúc đặc biệt; bảng khác tự sinh từ cột */
  const MAU = {
    /* máy cày Kubota: giờ máy app tự tính từ số đồng hồ (ghi đúng số trên đồng hồ, vd 2680,5) như lượt thường */
    KubotaLuot: { cot: ['Ngày', 'Người', 'Giờ nhận', 'Giờ trả', 'Đồng hồ nhận', 'Đồng hồ trả', 'Công việc', 'Dầu (lít)', 'Ghi chú nhận'], co: { 'Trạng thái': 'Đã trả', 'Thiết bị': 'KB' }, bb: ['Giờ nhận', 'Giờ trả'], so: ['Đồng hồ nhận', 'Đồng hồ trả', 'Dầu (lít)'], gio: ['Giờ nhận', 'Giờ trả'],
      tinh: (d) => { d['Ngày trả'] = d['Ngày']; d['Người trả'] = d['Người']; d['Thiếu minh chứng'] = 'Trưởng bộ phận nhập bổ sung'; } },
    VanChuyen: { cot: ['Ngày', 'Người ghi', 'Đội', 'Loại hàng', 'Nhóm', 'Số chuyến', 'Ghi chú'], so: ['Số chuyến'], bb: ['Đội', 'Loại hàng', 'Số chuyến'] },
    DongHoNuoc: { cot: ['Ngày', 'Mã đồng hồ', 'Chỉ số', 'Người đọc', 'Ghi chú'], so: ['Chỉ số'], bb: ['Mã đồng hồ', 'Chỉ số'] },
    ThuHoach: { cot: ['Ngày', 'Người ghi', 'Tên cây', 'kg', 'Bếp nhận'], so: ['kg'], bb: ['Tên cây', 'kg'] },
    RacHuuCo: { cot: ['Ngày', 'Người ghi', 'kg rác thu gom'], so: ['kg rác thu gom'], bb: ['kg rác thu gom'] },
    VeSinhBien: { cot: ['Ngày', 'Người ghi', 'Buổi', 'kg rác'], so: ['kg rác'], bb: ['kg rác'] },
  };
  G.MAU_NHAP_THAY = MAU;
  G.nhapThay = (bang, opt) => {
    opt = opt || {}; if (!laTBP()) return bao('Chỉ Trưởng bộ phận nhập bổ sung', true);
    const rows = opt.rows || []; const mau = MAU[bang] || {};
    const cotSB = ((window.GL_SB_COT || {})[bang] || []).concat([...new Set(rows.slice(-200).flatMap((r) => Object.keys(r)))]);
    const cot = (mau.cot || [...new Set(cotSB)]).filter((k) => k && !anhCot(k) && !COT_TU.includes(k) && !/^_|^Dấu|^Nguồn ảnh|Lịch sử|Xác minh|gốc$|^Lúc |^Người xác minh|^Mã KHT$/.test(k));
    const maCot = cot.find((k) => /^Mã (NK|GD|PS|ĐX|DH|phiếu|KT)$|^Mã$/.test(k));
    const cotA = ((window.GL_SB_COT || {})[bang] || []).filter(anhCot)[0] || (rows.some((r) => r['Ảnh']) ? 'Ảnh' : '');
    const nguoi = dsNguoi();
    const kieuO = (k) => { if (/^Ngày/.test(k) && !/Ngày giờ/.test(k)) return 'ngay'; if (k === 'Ngày giờ' || k === 'Thời gian') return 'ngaygio'; if (COT_NGUOI.includes(k)) return 'nguoi'; if (k === 'Mã vị trí') return 'vitri'; if (k === 'Mã việc') return 'viec';
      if ((mau.gio || []).includes(k) || /^Giờ|^Bắt đầu$|^Kết thúc$/.test(k)) return 'gio'; if ((mau.so || []).includes(k) || (G.kieuCot && rows.length && G.kieuCot(rows, k) === 'so')) return 'so';
      const vs = [...new Set(rows.map((r) => r[k]).filter((v) => v !== '' && v != null).map(String))]; return vs.length && vs.length <= 25 ? 'goi' : 'chu'; };
    const goi = (k) => [...new Set(rows.map((r) => r[k]).filter((v) => v !== '' && v != null).map(String))].slice(0, 25);
    const truoc = opt.gt || {};
    G.hop('＋ Nhập bổ sung · ' + (opt.ten || bang), `<p class="mo" style="margin-top:0">Nhập thay nhân viên: chọn <b>đúng người thực hiện</b> và <b>đúng ngày thực hiện</b>. Báo cáo, tổng và biểu đồ tính cho người đó, ngày đó. App ghi lại là Trưởng bộ phận nhập bổ sung.</p>
      ${cot.filter((k) => k !== maCot).map((k, i) => { const t = kieuO(k); const v = truoc[k] != null ? truoc[k] : ''; const id = `nt${i}`;
        const nhan = `<span>${esc(k === 'Mã vị trí' ? 'Vị trí' : k === 'Mã việc' ? 'Việc' : k)}${/^(Ngày|Người|Người ghi|Người đọc|Người tick)$/.test(k) || (mau.bb || []).includes(k) ? ' *' : ''}</span>`;
        if (t === 'ngay') return `<label class="o">${nhan}<input type="date" data-k="${esc(k)}" value="${esc(v || API.ngay())}" max="${API.ngay()}"></label>`;
        if (t === 'ngaygio') return `<label class="o">${nhan}<input type="datetime-local" data-k="${esc(k)}" value="${esc(String(v || API.ngay() + 'T08:00').replace(' ', 'T').slice(0, 16))}"></label>`;
        if (t === 'gio') return `<label class="o">${nhan}<input type="time" data-k="${esc(k)}" value="${esc(v)}"></label>`;
        if (t === 'nguoi') return `<label class="o">${nhan}<select data-k="${esc(k)}"><option value="">— Chọn người thực hiện —</option>${nguoi.map((n) => `<option ${n === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
        if (t === 'viec') return `<label class="o">${nhan}<select data-k="${esc(k)}"><option value="">— Chọn —</option>${(S.dm.dauviec || []).map((d) => `<option value="${esc(d.ma)}" ${d.ma === v ? 'selected' : ''}>${esc(d.ten)}</option>`).join('')}</select></label>`;
        if (t === 'vitri') return `<div class="o">${nhan}<div data-vt="${esc(k)}" id="${id}"></div></div>`;
        if (t === 'so') return `<label class="o">${nhan}<input type="number" step="any" inputmode="decimal" data-k="${esc(k)}" value="${esc(v)}"></label>`;
        if (t === 'goi') return `<label class="o">${nhan}<input data-k="${esc(k)}" list="dl${id}" value="${esc(v)}"><datalist id="dl${id}">${goi(k).map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>`;
        return `<label class="o">${nhan}<input data-k="${esc(k)}" value="${esc(v)}"></label>`; }).join('')}
      ${cotA ? '<div class="o"><span class="nhan-o">Ảnh (không bắt buộc khi nhập bổ sung)</span><div id="ntAnh"></div></div>' : ''}
      <label class="o"><span>Lý do nhập bổ sung *</span><input id="ntLy" placeholder="VD: nhân viên quên ghi"></label>
      <div class="nhom-nut"><button class="nut" id="huy">Hủy</button><button class="nut chinh" id="luu">Lưu bản ghi bổ sung</button></div>`, (o, dong) => {
      const anh = cotA ? G.oAnh(o.querySelector('#ntAnh'), { tuyChon: true, batBuoc: false, toiDa: 6 }) : null;
      const vt = {}; o.querySelectorAll('[data-vt]').forEach((el) => { vt[el.dataset.vt] = G.oChon(el, 'Bấm để chọn vị trí (cụm → vị trí)', () => G.chonViTri(), truoc[el.dataset.vt] ? { ma: truoc[el.dataset.vt], ten: G.tenVT(truoc[el.dataset.vt]) } : null); });
      o.querySelector('#huy').onclick = dong;
      o.querySelector('#luu').onclick = (e) => chay(async () => {
        const d = {}; o.querySelectorAll('[data-k]').forEach((el) => { d[el.dataset.k] = String(el.value || '').replace('T', el.type === 'datetime-local' ? ' ' : 'T').trim(); });
        Object.keys(vt).forEach((k) => { const g = vt[k].gt || vt[k].v || (vt[k].lay && vt[k].lay()); d[k] = g && g.ma ? g.ma : ''; if (g && !g.ma && g.ten && cot.includes('Vị trí khác')) d['Vị trí khác'] = g.ten; });
        const ly = o.querySelector('#ntLy').value.trim(); if (!ly) throw new Error('Ghi lý do nhập bổ sung');
        const ngayK = cot.find((k) => /^Ngày/.test(k)) || cot.find((k) => k === 'Thời gian'); if (ngayK && !d[ngayK]) throw new Error('Chọn ngày thực hiện');
        if (ngayK && String(d[ngayK]).slice(0, 10) > API.ngay()) throw new Error('Ngày thực hiện không được sau hôm nay');
        const ngK = cot.find((k) => COT_NGUOI.includes(k)); if (ngK && !d[ngK]) throw new Error('Chọn người thực hiện');
        (mau.bb || []).forEach((k) => { if (cot.includes(k) && d[k] === '') throw new Error('Nhập ' + k); });
        if (maCot) d[maCot] = ''; Object.assign(d, mau.co || {}); if (mau.tinh) mau.tinh(d);
        if (cotA && anh && anh.ds().length) d[cotA] = anh.ds().join(' | ');
        if (!cot.includes('Người ghi') && ((window.GL_SB_COT || {})[bang] || []).includes('Người ghi')) d['Người ghi'] = d[ngK] || '';
        d['Nhập bổ sung'] = 'Trưởng bộ phận nhập thay'; d['Người nhập'] = S.u.ten; d['Lúc nhập'] = API.bayGio(); d['Lý do nhập bổ sung'] = ly;
        await API.goi('ghi', { bang, dong: d });
        dong(); bao(`Đã nhập bổ sung cho ${d[ngK] || ''} ngày ${G.ngayVN(String(d[ngayK] || '').slice(0, 10))}`); G.taiLai(); }, e.target);
    }, true);
  };
})();
