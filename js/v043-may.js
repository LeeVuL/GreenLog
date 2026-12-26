/* GreenLog 0.4.3 – mục 87: Kubota ghi theo lượt (nhận máy → chạm chuyến → trả máy, nhận bàn giao có báo), Sand Man tính giờ theo sàng
   Bảng KubotaLuot: một lượt mượn máy · KubotaChuyen: mỗi chạm = 1 chuyến · MaySangCat: dòng "Vận hành" của Sand Man (giờ bắt đầu/kết thúc) */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, bao } = G;
  const hn = () => API.ngay();
  const gio = () => API.bayGio().slice(11, 16);
  Object.assign(API.BANG, { KubotaLuot: ['homnay', 2], KubotaChuyen: ['homnay', 2] });
  const HANG = ['Rác cắt tỉa', 'Rác bãi biển', 'Rác hữu cơ về khu ủ', 'Cây, chậu', 'Vật tư, đất, cát', 'Đồ sự kiện', 'Hỗ trợ bộ phận khác', 'Khác'];
  G.KUBOTA_HANG = HANG;
  const MOC_BT = 50; // giờ máy giữa 2 lần bảo trì
  const phut = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
  const soGio = (a, b) => { const p = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; }; return Math.max(0, Math.round((p(b) - p(a)) / 6) / 10); };
  const duocDung = () => S.u && S.u.nhom !== 'Quản lý nhà thầu' && (G.laAnhVu() || S.u.nhom === 'Nhân viên nội bộ' || S.u.nhom === 'Tổ trưởng');

  /* trạng thái máy: lượt đang mở (nếu có), các lượt hôm nay, số đồng hồ cuối */
  G.kubota = async () => {
    const [luot, chuyen, sc] = await Promise.all([G.doc('KubotaLuot', { 'Ngày': { tu: G.congNgay(hn(), -120) } }).catch(() => []), G.doc('KubotaChuyen', { 'Ngày': hn() }).catch(() => []),
      G.doc('MaySangCat', { 'Ngày': { tu: G.congNgay(hn(), -120) } }).catch(() => [])]);
    if (G.DH) await G.DH.nap().catch(() => {}); if (G.cmNap) await G.cmNap().catch(() => {});
    const ds = G.kbChuan ? G.kbChuan(luot, sc) : luot; // nâng cấp 11: số đồng hồ đọc theo cấu hình (0,1 giờ), tính chênh lệch, bất thường
    const mo = ds.filter((x) => x['Trạng thái'] === 'Đang dùng').slice(-1)[0] || null;
    const homNay = ds.filter((x) => x['Ngày'] === hn());
    const ht = G.kbHienTai ? G.kbHienTai(ds) : null;
    return { mo, homNay, luot: ds, chuyen, sc, ht, dongHo: ht ? ht.tich : 0 };
  };
  /* dòng ngắn cho nơi khác (Hôm nay của anh Pháp, Tổng quan) */
  G.kubotaNgan = async () => { const k = await G.kubota(); return k.mo ? `🔴 Đang dùng · ${String(k.mo['Người']).split(' ').slice(-1)[0]} · từ ${k.mo['Giờ nhận']}` : '🟢 Máy rảnh'; };

  /* nâng cấp 11: nhận/trả máy — chụp trực tiếp đồng hồ, ghi số có dấu chấm, đối chiếu lần trả trước, cho lưu tạm khi thiếu ảnh (đánh dấu thiếu minh chứng) */
  async function nhanMay(k) {
    const DH = G.DH; const v = await G.kbForm({ tieuDe: k.mo ? 'Nhận bàn giao Kubota từ ' + k.mo['Người'] : 'Nhận máy Kubota', loai: 'nhan', nhanTu: k.mo ? k.mo['Người'] : '', truoc: k.mo && isFinite(k.mo._nhan) ? { h: k.mo._nhan, raw: k.mo._nhanRaw, luc: k.mo._luc, r: k.mo } : k.ht }); if (!v) return;
    const g = gio(); const ngay = hn(); const raw = v.raw; const hFmt = DH.fmt('KB', v.h);
    if (k.mo) { // bàn giao: lượt trước tự đóng bằng số đồng hồ của người nhận (ảnh là ảnh của người nhận, ghi rõ nguồn)
      await API.goi('sua', { bang: 'KubotaLuot', khoa: { 'Mã': k.mo['Mã'] }, doi: { 'Trạng thái': 'Đã trả', 'Ngày trả': ngay, 'Giờ trả': g, 'Người trả': k.mo['Người'], 'Đồng hồ trả': raw, 'Giờ máy trả': hFmt, 'Ảnh trả': v.anh,
        'Nguồn ảnh trả': v.anh.length ? 'Bàn giao: ảnh lúc ' + S.u.ten + ' nhận máy' : '', 'Số giờ': isFinite(k.mo._nhan) ? DH.fmt('KB', v.h - k.mo._nhan) : '', 'Bàn giao cho': S.u.ten, 'Thiếu minh chứng': v.thieu ? v.thieu.replace('nhận', 'trả (bàn giao)') : '' } });
    }
    const tr = k.mo ? null : k.ht; const lech = tr ? v.h - tr.h : NaN;
    await API.goi('ghi', { bang: 'KubotaLuot', dong: { 'Mã': G.ma('KB'), 'Ngày': ngay, 'Người': S.u.ten, 'Giờ nhận': g, 'Thiết bị': 'KB', 'Đồng hồ nhận': raw, 'Giờ máy nhận': hFmt, 'Ảnh nhận': v.anh, 'Nguồn ảnh nhận': v.nguon, 'Dấu ảnh nhận': v.dau || '',
      'Trạng thái': 'Đang dùng', 'Nhận bàn giao từ': k.mo ? k.mo['Người'] : '', 'Đồng hồ trước': tr ? String(tr.raw) : '', 'Giờ máy trước': tr ? DH.fmt('KB', tr.h) : '', 'Chênh lệch trước lượt': isFinite(lech) ? DH.fmt('KB', lech) : '',
      'Ghi chú nhận': v.gc || '', 'Thiếu minh chứng': v.thieu || '' } });
    bao(k.mo ? `Đã nhận bàn giao · đã báo ${k.mo['Người']} và tổ trưởng` : isFinite(lech) && lech > DH.res('KB') + 1e-9 ? `Đã nhận máy · chênh ${DH.hien('KB', lech)} giờ so với lần trả trước, Trưởng bộ phận sẽ xem` : 'Đã nhận máy'); G.taiLai();
  }
  async function traMay(k) {
    const DH = G.DH; const v = await G.kbForm({ tieuDe: 'Trả máy Kubota', loai: 'tra', nhan: k.mo, truoc: { h: k.mo._nhan, raw: k.mo._nhanRaw, luc: k.mo._luc, r: k.mo },
      them: [{ k: 'cv', nhan: 'Công việc đã làm', loai: 'nhieu', ds: HANG.concat(['Kéo máy sàng H.Barber', 'Bảo trì, chạy thử']), gt: [...new Set(k.chuyen.filter((x) => x['Mã lượt'] === k.mo['Mã']).map((x) => x['Loại hàng']))] },
        { k: 'tt', nhan: 'Tình trạng máy khi trả', loai: 'chips', ds: ['Bình thường', 'Cần kiểm tra', 'Hỏng, không chạy được'], bb: true, gt: 'Bình thường' },
        { k: 'dau', nhan: 'Đổ dầu diesel (lít, nếu có)', loai: 'so' }] }); if (!v) return;
    const g = gio();
    await API.goi('sua', { bang: 'KubotaLuot', khoa: { 'Mã': k.mo['Mã'] }, doi: { 'Trạng thái': 'Đã trả', 'Ngày trả': hn(), 'Giờ trả': g, 'Người trả': S.u.ten, 'Đồng hồ trả': v.raw, 'Giờ máy trả': DH.fmt('KB', v.h), 'Ảnh trả': v.anh,
      'Nguồn ảnh trả': v.nguon, 'Dấu ảnh trả': v.dau || '', 'Số giờ': DH.fmt('KB', v.h - k.mo._nhan), 'Dầu (lít)': v.dau || '', 'Công việc': (v.cv || []).join(', '), 'Tình trạng máy': v.tt, 'Ghi chú trả': v.gc || '',
      'Thiếu minh chứng': [k.mo['Thiếu minh chứng'], v.thieu].filter(Boolean).join(' · ') } });
    if (v.tt === 'Hỏng, không chạy được') bao('Đã trả máy · nhớ báo máy hỏng ở Kho & tài sản', true); else bao('Đã trả máy · lượt này ' + DH.hien('KB', v.h - k.mo._nhan) + ' giờ máy'); G.taiLai();
  }
  /* mục 101: sàng cát là phần riêng, 2 máy sàng Sand Man và H.Barber; Kubota chỉ ghi vận chuyển */
  const MAY_SANG = ['Sand Man', 'H.Barber'];
  G.MAY_SANG = MAY_SANG;

  async function manMay() {
    const m = G.khung('Máy bãi biển', 'Sàng cát · Kubota vận chuyển', '#/viec');
    if (G.scChoMuon) await G.scChoMuon(await G.doc('MaySangCat', { 'Ngày': hn() }).catch(() => [])); // 0.26: Sand Man đang cho mượn → tự ghi không sàng trước khi vẽ
    const [k, sc] = await Promise.all([G.kubota(), G.doc('MaySangCat', { 'Ngày': { tu: G.congNgay(hn(), -90) } })]);
    const dung = duocDung(); const toi = k.mo && k.mo['Người'] === S.u.ten;
    const laSang = (x) => MAY_SANG.includes(x['Máy']) && x['Bảo trì'] === 'Vận hành';
    const dangSang = sc.filter((x) => x['Ngày'] === hn() && laSang(x) && x['Giờ bắt đầu'] && !x['Giờ kết thúc']);
    const sangNay = sc.filter((x) => x['Ngày'] === hn() && laSang(x));
    const ch = k.mo ? k.chuyen.filter((x) => x['Mã lượt'] === k.mo['Mã']) : [];
    const dem = (h) => ch.filter((x) => x['Loại hàng'] === h).length;
    const btCuoi = (may) => sc.filter((x) => x['Máy'] === may && /Bảo trì|Sửa/.test(x['Bảo trì'] || '')).slice(-1)[0];
    /* nâng cấp 11: giờ máy chuẩn hóa, tích lũy (không đặt lại sau sửa chữa) */
    const DH = G.DH; const btK = btCuoi('Kubota');
    const ht = k.ht; const truocBT = btK ? k.luot.filter((x) => String(x['Ngày']) <= btK['Ngày'] && isFinite(x._tra)).pop() : null; const dau = k.luot.find((x) => isFinite(x._nhan));
    const dhBT = truocBT ? DH.tichLuy('KB', truocBT._tra) : dau ? DH.tichLuy('KB', dau._nhan) : NaN;
    const gioK = isFinite(dhBT) && ht ? Math.round((ht.tich - dhBT) * 10) / 10 : 0; const cbK = G.kbCanhBao(k.luot);
    const gioS = (may) => { const b = btCuoi(may); return Math.round(sc.filter((x) => x['Máy'] === may && laSang(x) && (!b || x['Ngày'] > b['Ngày'])).reduce((a, x) => a + (+x['Số giờ'] || 0), 0) * 10) / 10; };
    const khong = sc.find((x) => x['Ngày'] === hn() && x['Loại'] === 'Không sàng');
    const luotHTML = k.homNay.map((x) => { const c = k.chuyen.filter((y) => y['Mã lượt'] === x['Mã']); const tom = HANG.map((h) => [h, c.filter((y) => y['Loại hàng'] === h).length]).filter((y) => y[1]).map((y) => y[0] + ' ' + y[1]).join(', ');
      const bt = x._bt.filter((b) => !/^Thiếu /.test(b));
      return `<button type="button" class="muc kb-hn" data-ma="${esc(x['Mã'])}" style="text-align:left;width:100%"><div class="gian"><b>${esc(x['Giờ nhận'])}–${esc(x['Giờ trả'] || 'đang dùng')} · ${esc(x['Người'])}</b> <span class="chip ${x._xm === 'Có bất thường' ? 'do' : x._daXM ? 'xanh' : ''}">${esc(x._xm)}</span>
        <div class="mo">${esc(DH.so('KB', x._nhan))} → ${x._mo ? '…' : esc(DH.so('KB', x._tra))}${isFinite(x._gio) ? ' · <b>' + esc(DH.hien('KB', x._gio)) + ' giờ máy</b>' : ''} · ${esc(tom || 'chưa ghi chuyến')}${x['Bàn giao cho'] ? ' · giao cho ' + esc(x['Bàn giao cho']) : ''}${x._thieu.length ? ' · thiếu ' + esc(x._thieu.join(', ')) : ''}</div>
        ${bt.length ? `<div class="mo" style="color:var(--do)">⚠ ${esc(bt.join(' · '))}</div>` : ''}</div>›</button>`; }).join('');
    m.innerHTML = `<div class="luoi2 may2">
      <div class="the may-the"><div class="hang"><h2 class="gian" style="margin:0">🏖 Sàng cát</h2><span class="chip ${dangSang.length ? 'cam' : sangNay.length ? 'xanh' : ''}">${dangSang.length ? 'Đang sàng' : sangNay.length ? 'Đã sàng' : khong ? 'Không sàng' : 'Chưa sàng'}</span></div>
        ${dangSang.map((x) => `<div class="the the-mo" style="margin:8px 0"><b>${esc(x['Máy'])} ${x['Tạm dừng từ'] ? 'đang tạm dừng' : 'đang sàng'}</b><div class="mo">${esc(x['Đoạn bãi'] || '')} · từ ${esc(x['Giờ bắt đầu'])} · ${esc(x['Người ghi'] || '')}${x['Tạm dừng từ'] ? ' · ⏸ dừng từ ' + esc(x['Tạm dừng từ']) : ''}${+x['Tạm dừng (phút)'] ? ' · đã dừng ' + esc(x['Tạm dừng (phút)']) + ' phút' : ''}</div>${dung ? `<div class="nhom-nut" style="margin-top:8px"><button class="nut chinh gian" data-kts="${esc(x['Máy'])}|${esc(x['Giờ bắt đầu'])}">■ Kết thúc sàng ${esc(x['Máy'])}</button><button class="nut" data-tam="${esc(x['Máy'])}|${esc(x['Giờ bắt đầu'])}">${x['Tạm dừng từ'] ? '▶ Chạy tiếp' : '⏸ Tạm dừng'}</button></div>` : ''}</div>`).join('')}
        ${sangNay.filter((x) => x['Giờ kết thúc']).map((x) => `<div class="mo">✓ ${esc(x['Máy'])} ${esc(x['Giờ bắt đầu'])}–${esc(x['Giờ kết thúc'])} · ${esc(x['Đoạn bãi'] || '')}</div>`).join('')}
        ${dung && !khong ? '<button class="nut chinh rong" id="bdSang" style="min-height:56px;margin-top:8px">▶ Bắt đầu sàng cát</button>' : ''}
        <div class="may-trangthai" style="margin-top:8px"></div>
        <div class="mo">Bảo trì: ${MAY_SANG.map((x) => `${x} ${gioS(x)} giờ`).join(' · ')} từ lần trước · lịch ngày 10, 20, 30</div>
        ${dung ? '<button class="nut nho" id="xangS" style="margin-top:8px">⛽ Ghi đổ xăng máy sàng</button>' : ''}</div>
      <div class="the may-the" id="theKubota"><div class="hang"><h2 class="gian" style="margin:0">🚜 Kubota · vận chuyển</h2><span class="chip ${k.mo ? 'do' : 'xanh'}">${k.mo ? '🔴 Đang dùng' : '🟢 Máy rảnh'}</span></div>
        ${k.mo ? `<div class="mo" style="margin:4px 0 8px">${esc(k.mo['Người'])} · từ ${esc(k.mo['Giờ nhận'])} · ${ch.length} chuyến${k.mo['Nhận bàn giao từ'] ? ' · nhận bàn giao từ ' + esc(k.mo['Nhận bàn giao từ']) : ''}</div>` : `<div class="mo" style="margin:4px 0 8px">Đồng hồ: <b>${ht ? esc(DH.so('KB', ht.h)) : '—'}</b>${ht ? ` · trả lần cuối ${esc(G.ngayVN(ht.luc.slice(0, 10)).slice(0, 5))} ${esc(ht.luc.slice(11))}` : ''}</div>`}
        ${dung && !k.mo ? '<button class="nut chinh rong" id="nhan" style="min-height:56px">Nhận máy</button>' : ''}
        ${dung && k.mo && !toi ? `<button class="nut rong" id="nhan" style="min-height:56px">Nhận bàn giao từ ${esc(String(k.mo['Người']).split(' ').slice(-1)[0])}</button>` : ''}
        ${toi ? `<div class="mo" style="margin:6px 0">Chạm 1 lần = 1 chuyến · bấm − nếu lỡ tay:</div><div class="luoi-chuyen">${HANG.map((h) => `<div class="o-chuyen-boc"><button type="button" class="o-chuyen" data-h="${esc(h)}"><b>${dem(h)}</b><span>${esc(h)}</span></button>${dem(h) ? `<button type="button" class="o-tru" data-tru="${esc(h)}" aria-label="Bớt 1 chuyến">−</button>` : ''}</div>`).join('')}</div>
          <button class="nut chinh rong" id="tra" style="margin-top:10px">Trả máy</button>` : ''}
        <div class="mo" style="margin-top:10px">Bảo trì: ${gioK} / ${MOC_BT} giờ máy từ lần trước${gioK >= MOC_BT ? ' · <b style="color:var(--do)">đến hạn</b>' : ''} · lịch ngày 9, 19, 29</div>${cbK ? `<div class="mo" style="color:var(--do)">${esc(cbK)}</div>` : ''}
        <a class="nut rong" href="#/kbnk" style="margin-top:8px">📒 Nhật ký vận hành</a></div></div>
      ${k.homNay.length ? `<h3 class="tieu-nhom">Kubota hôm nay (${k.homNay.length} lượt)</h3><div class="ds">${luotHTML}</div>` : ''}
      ${dung ? '<button class="nut" id="bt" style="margin-top:10px">🔧 Ghi bảo trì</button>' : ''}`;
    const q1 = (sel) => m.querySelector(sel);
    if (q1('#nhan')) q1('#nhan').onclick = () => nhanMay(k);
    if (q1('#tra')) q1('#tra').onclick = () => traMay(k);
    m.querySelectorAll('[data-h]').forEach((b) => { b.onclick = () => chay(async () => {
      let bp = ''; if (b.dataset.h === 'Hỗ trợ bộ phận khác') { const x = await G.chonDS('Bộ phận nào? (bỏ qua cũng được)', S.dm.boPhan || []); bp = x ? x.ten : ''; }
      await API.goi('ghi', { bang: 'KubotaChuyen', dong: { 'Mã': G.ma('CH'), 'Ngày': hn(), 'Giờ': gio(), 'Mã lượt': k.mo['Mã'], 'Loại hàng': b.dataset.h, 'Bộ phận': bp, 'Người ghi': S.u.ten } });
      bao('+1 chuyến · ' + b.dataset.h); G.taiLai(); }, b); });
    m.querySelectorAll('[data-tru]').forEach((b) => { b.onclick = () => chay(async () => { const c = ch.filter((x) => x['Loại hàng'] === b.dataset.tru).slice(-1)[0]; if (!c) return;
      await API.goi('xoa', { bang: 'KubotaChuyen', khoa: { 'Mã': c['Mã'] } }); bao('−1 chuyến · ' + b.dataset.tru); G.taiLai(); }, b); });
    if (q1('#bdSang')) q1('#bdSang').onclick = () => G.hop('▶ Bắt đầu sàng cát', '<div id="f"></div><button class="nut chinh rong" id="l">▶ Bắt đầu lúc này</button>', (o, dong) => {
      const ranh = MAY_SANG.filter((x) => !dangSang.some((y) => y['Máy'] === x)); const chon = G._sangChon && ranh.includes(G._sangChon) ? G._sangChon : ranh[0]; G._sangChon = '';
      const cb = ranh.map((x) => (G.TB && G.TB.canhBaoDung ? G.TB.canhBaoDung(x) : '')).filter(Boolean); // nâng cấp 11: máy đang sửa, bảo trì → cảnh báo, không chặn
      if (cb.length) o.querySelector('#f').insertAdjacentHTML('beforebegin', `<div class="the the-do" style="padding:8px 10px;margin:0 0 8px">${cb.map((t) => '⚠ ' + esc(t)).join('<br>')}</div>`);
      const lay = G.form(o.querySelector('#f'), [{ k: 'may', nhan: 'Máy sàng', loai: 'chips', ds: ranh, bb: true, gt: chon }, { k: 'bai', nhan: 'Khu vực bãi', loai: 'nhieu', ds: (S.dm.diemkhac || []).filter((x) => x.loai === 'Bãi biển').map((x) => x.ten), bb: true }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await API.goi('ghi', { bang: 'MaySangCat', dong: { 'Mã': G.ma('VH'), 'Ngày': '', 'Máy': v.may, 'Bảo trì': 'Vận hành', 'Giờ bắt đầu': gio(), 'Giờ kết thúc': '', 'Đoạn bãi': v.bai, 'Người ghi': '' } }); dong(); bao('Đã bắt đầu sàng · ' + v.may); G.taiLai(); }, e.target); });
    /* nâng cấp 11: bấm một lượt → chi tiết (ảnh phóng to, xác minh, giải trình, điều chỉnh có lý do) */
    m.querySelectorAll('.kb-hn').forEach((b) => { b.onclick = () => { const x = k.luot.find((y) => y['Mã'] === b.dataset.ma); if (x) G.kbChiTiet(x, { chuyen: k.chuyen }); }; });
    m.querySelectorAll('[data-kts]').forEach((b) => { b.onclick = () => { const [may, gbd] = b.dataset.kts.split('|');
      G.hop('■ Kết thúc sàng · ' + may, '<div id="f"></div><button class="nut chinh rong" id="l">■ Kết thúc lúc này</button>', (o, dong) => {
        const lay = G.form(o.querySelector('#f'), [{ k: 'anh', nhan: 'Ảnh bãi sau khi sàng', loai: 'anh', toiDa: 3 }]);
        o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const kt = gio(); const x = dangSang.find((y) => y['Máy'] === may && y['Giờ bắt đầu'] === gbd) || {};
          const dung = (+x['Tạm dừng (phút)'] || 0) + (x['Tạm dừng từ'] ? Math.max(0, phut(kt) - phut(x['Tạm dừng từ'])) : 0); // nâng cấp 11: trừ thời gian tạm dừng
          await API.goi('sua', { bang: 'MaySangCat', khoa: { 'Ngày': hn(), 'Máy': may, 'Giờ bắt đầu': gbd }, doi: Object.assign({ 'Giờ kết thúc': kt, 'Số giờ': Math.max(0, Math.round((soGio(gbd, kt) - dung / 60) * 10) / 10), 'Ảnh': v.anh.join(' | ') }, dung || x['Tạm dừng từ'] ? { 'Tạm dừng (phút)': dung, 'Tạm dừng từ': '' } : {}) }); dong(); bao('Đã kết thúc sàng'); G.taiLai(); }, e.target); }); }; });
    m.querySelectorAll('[data-tam]').forEach((b) => { b.onclick = () => chay(async () => { const [may, gbd] = b.dataset.tam.split('|'); const x = dangSang.find((y) => y['Máy'] === may && y['Giờ bắt đầu'] === gbd); if (!x) return; const g = gio();
      const doi = x['Tạm dừng từ'] ? { 'Tạm dừng từ': '', 'Tạm dừng (phút)': (+x['Tạm dừng (phút)'] || 0) + Math.max(0, phut(g) - phut(x['Tạm dừng từ'])) } : { 'Tạm dừng từ': g };
      await API.goi('sua', { bang: 'MaySangCat', khoa: { 'Ngày': hn(), 'Máy': may, 'Giờ bắt đầu': gbd }, doi }); bao(x['Tạm dừng từ'] ? 'Chạy tiếp · ' + may : 'Đã tạm dừng · ' + may); G.taiLai(); }, b); });
    if (q1('#xangS')) q1('#xangS').onclick = () => G.hop('⛽ Đổ xăng máy sàng', '<div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'may', nhan: 'Máy', loai: 'chips', ds: MAY_SANG, bb: true, gt: MAY_SANG[0] }, { k: 'l', nhan: 'Số lít xăng', loai: 'so', bb: true }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await API.goi('ghi', { bang: 'MaySangCat', dong: { 'Ngày': '', 'Máy': v.may, 'Bảo trì': 'Đổ xăng', 'Nhiên liệu (lít)': v.l, 'Người ghi': '' } }); dong(); bao('Đã ghi đổ xăng'); }, e.target); });
    if (q1('#bt')) q1('#bt').onclick = () => G.hop('🔧 Ghi bảo trì', '<div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'Máy', nhan: 'Máy', loai: 'chips', ds: MAY_SANG.concat(['Kubota']), bb: true }, { k: 'Bảo trì', nhan: 'Loại', loai: 'chips', ds: ['Bảo trì định kỳ', 'Sửa chữa'], bb: true }, { k: 'Ảnh', nhan: 'Ảnh', loai: 'anh', toiDa: 3 }, { k: 'Ghi chú', nhan: 'Ghi chú', loai: 'mota' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await API.goi('ghi', { bang: 'MaySangCat', dong: Object.assign({ 'Ngày': '', 'Người ghi': '' }, v) }); dong(); bao('Đã lưu'); G.taiLai(); }, e.target); });
    if (G.ganKhongSang) G.ganKhongSang(m.querySelector('.may-trangthai'), dung && !dangSang.length && !sangNay.length);
  }

  /* thay màn máy cũ; anh Pháp không vào được việc nội bộ (mục 92) */
  const nbCu = G.man.nb.fn;
  G.man.nb.fn = (loai, ...r) => (loai === 'may' ? manMay() : nbCu(loai, ...r));

  /* chuông: 17:30 nhắc người giữ máy, 18:00 báo tổ trưởng / Trưởng bộ phận; bàn giao → báo người trước */
  const chuong = G.dsChuong;
  G.dsChuong = async () => { const out = await chuong(); try {
    if (!duocDung()) return out; const k = await G.kubota(); const g = gio();
    if (k.mo && k.mo['Người'] === S.u.ten && g >= '17:30') out.push({ ten: '🚜 Nhớ trả máy Kubota', phu: 'Chụp đồng hồ giờ máy khi trả', link: 'nb/may' });
    if (k.mo && k.mo['Người'] !== S.u.ten && g >= '18:00' && (G.laAnhVu() || S.u.nhom === 'Tổ trưởng')) out.push({ ten: '🚜 Kubota chưa trả: ' + k.mo['Người'], phu: 'Từ ' + k.mo['Giờ nhận'], link: 'nb/may' });
    k.homNay.filter((x) => x['Bàn giao cho'] && (x['Người'] === S.u.ten || S.u.nhom === 'Tổ trưởng' || G.laAnhVu())).forEach((x) => out.push({ ten: `🚜 ${x['Bàn giao cho']} đã nhận Kubota lúc ${x['Giờ trả']}`, phu: 'Bàn giao từ ' + x['Người'], link: 'nb/may' }));
    if (G.laAnhVu()) k.luot.filter((x) => x['Ngày'] >= G.congNgay(hn(), -7) && !x._daXM && x._xm !== 'Đã giải trình' && x._bt.some((b) => !/^Thiếu /.test(b)))
      .forEach((x) => out.push({ ten: `⚠ Kubota: ${x._chuaGT ? 'chênh lệch giờ máy ' + G.DH.hien('KB', x._chuaGT) + ' giờ chưa giải trình' : 'nhật ký có bất thường'}`, phu: `Lượt ${G.ngayVN(x['Ngày']).slice(0, 5)} ${x['Giờ nhận']} · ${x['Người']} · bấm để xem ảnh, xác minh`, link: 'kbnk/' + encodeURIComponent(x['Mã']) }));
    if (G.laAnhVu()) k.luot.filter((x) => x._xm === 'Đã giải trình').forEach((x) => out.push({ ten: '✍️ Kubota: đã có giải trình, chờ xác minh', phu: `Lượt ${G.ngayVN(x['Ngày']).slice(0, 5)} ${x['Giờ nhận']} · ${x['Người']}`, link: 'kbnk/' + encodeURIComponent(x['Mã']) }));
    k.luot.filter((x) => x['Xác minh'] === 'Chờ giải trình').forEach((x) => out.push({ ten: '❓ Kubota: Trưởng bộ phận cần giải trình', phu: `Lượt ${G.ngayVN(x['Ngày']).slice(0, 5)} ${x['Giờ nhận']} · ${x['Yêu cầu giải trình'] || ''}`.slice(0, 120), link: 'kbnk/' + encodeURIComponent(x['Mã']) }));
  } catch (e) { /* bỏ qua */ } return out; };

  /* báo cáo riêng (mục 72/3): Kubota theo lượt, chuyến theo loại hàng */
  const bang = (o, a, b) => `<table class="bang"><tr><th>${esc(a)}</th><th>${esc(b)}</th></tr>${Object.keys(o).sort((x, y) => o[y] - o[x]).map((k) => `<tr><td>${esc(k)}</td><td>${o[k]}</td></tr>`).join('')}</table>`;
  if (G.BC_VIEC) G.BC_VIEC.push({ k: 'kubota', ten: 'Kubota: giờ máy, chuyến', nhom: 'Bãi biển', bang: 'KubotaLuot', extra: [{ bang: 'KubotaChuyen' }], gt: (r) => +r['Số giờ'] || 0, dvt: 'giờ máy',
    cs: (d, ct, x) => { const ch = (x.KubotaChuyen || []).filter((c) => d.some((r) => r['Mã'] === c['Mã lượt']));
      return [['Số lượt', d.length], ['Giờ máy', Math.round(d.reduce((a, r) => a + (+r['Số giờ'] || 0), 0) * 10) / 10], ['Số chuyến', ch.length], ['Chuyến rác cắt tỉa', ch.filter((c) => c['Loại hàng'] === 'Rác cắt tỉa').length], ['Hỗ trợ bộ phận khác', ch.filter((c) => c['Loại hàng'] === 'Hỗ trợ bộ phận khác').length], ['Dầu (lít)', d.reduce((a, r) => a + (+r['Dầu (lít)'] || 0), 0)]]; },
    them: (d, ct, x) => { const ch = (x.KubotaChuyen || []).filter((c) => d.some((r) => r['Mã'] === c['Mã lượt'])); const o = {}; ch.forEach((c) => { o[c['Loại hàng']] = (o[c['Loại hàng']] || 0) + 1; }); const n = {}; d.forEach((r) => { n[r['Người']] = Math.round(((n[r['Người']] || 0) + (+r['Số giờ'] || 0)) * 10) / 10; });
      return bang(o, 'Loại hàng', 'Số chuyến') + bang(n, 'Người', 'Giờ máy'); },
    cot: ['Ngày', 'Người', 'Giờ nhận', 'Giờ trả', 'Đồng hồ nhận', 'Đồng hồ trả', 'Số giờ', 'Dầu (lít)', 'Nhận bàn giao từ', 'Bàn giao cho', 'Đồng hồ trước', 'Giờ chạy không ghi', 'Giờ kéo sàng cát'] });
})();
