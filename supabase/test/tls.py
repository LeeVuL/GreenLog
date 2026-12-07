import json
from playwright.sync_api import sync_playwright
LS=[{"id":5,"luc":"2026-12-07 10:12:00","bang":"KubotaLuot","khoa":"k1","hd":"sua","nguoi":"Lê Vũ","cu":{"Mã":"KB1","Đồng hồ nhận":"1312"},"moi":{"Mã":"KB1","Đồng hồ nhận":"1240"}},
    {"id":4,"luc":"2026-12-07 09:30:10","bang":"KubotaLuot","khoa":"k1","hd":"them","nguoi":"Nguyễn Tấn Hiệp","cu":None,"moi":{"Mã":"KB1","Ngày":"2026-12-07","Đồng hồ nhận":"1312","Ảnh nhận":"x"}}]
calls=[]
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':420,'height':900}); errs=[]
  pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on('dialog', lambda d: d.accept())
  pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
  pg.goto('http://localhost:8765/kiemtra-thongbao.html')
  pg.evaluate("""()=>{localStorage.clear();localStorage.setItem('gl_che_do','"thu"');localStorage.setItem('gl_thu_i','0');localStorage.setItem('gl_thu_user','true');localStorage.setItem('gl_da_chuyen_that','1');localStorage.setItem('gl_token','"TOK"');localStorage.setItem('gl_sb_mc', JSON.stringify({chinhThuc:true, het: Date.now()+3600e3}))}""")
  def sbr(route):
    fn=route.request.url.split('/rpc/')[1]; calls.append((fn, json.loads(route.request.post_data)))
    route.fulfill(json=LS if fn=='gl_lich_su' else {'data':{'n':1}})
  pg.route('https://dnbnxawaoivzqmzscmuu.supabase.co/**', sbr)
  pg.goto('http://localhost:8765/index.html#/baocao'); pg.wait_for_timeout(3500)
  print('LOI VAO:', pg.query_selector('.vao-lichsu') is not None)
  pg.goto('http://localhost:8765/index.html?2#/lichsu'); pg.wait_for_timeout(3500)
  print(pg.inner_text('#noiDung')[:600].replace('\n',' | '))
  pg.click('[data-kp="0"]'); pg.wait_for_timeout(1200)
  print('GOI:', [(c[0], c[1].get('p_id')) for c in calls])
  pg.goto('http://localhost:8765/index.html?3#/dulieu/KubotaLuot'); pg.wait_for_timeout(3000)
  pg.evaluate("GL.lichSuCua({'Mã':'KB-M1','Ngày':'2026-12-06'}, 'KubotaLuot')"); pg.wait_for_timeout(6000)
  print('POPUP:', [x.inner_text()[:160].replace(chr(10),' | ') for x in pg.query_selector_all('.lop-phu')])
  print('ERR', errs); b.close()
