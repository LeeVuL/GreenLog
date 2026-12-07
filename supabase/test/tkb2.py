import json
from playwright.sync_api import sync_playwright
rows=[{"Mã":"KB1","Ngày":"2026-12-06","Người":"Hiệp","Số giờ":"2","Giờ trả":"16:01","Giờ nhận":"14:17","Trạng thái":"Đã trả","Đồng hồ trả":"1238","Đồng hồ nhận":"1236"}]
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':420,'height':900}); errs=[]
  pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
  pg.goto('http://localhost:8765/kiemtra-thongbao.html')
  pg.evaluate("""()=>{localStorage.clear(); localStorage.setItem('gl_sb_mc', JSON.stringify({chinhThuc:true, het: Date.now()+3600e3}))}""")
  pg.route('https://script.google.com/**', lambda r: r.fulfill(json={'ok':True,'data':{}}))
  pg.route('https://dnbnxawaoivzqmzscmuu.supabase.co/**', lambda r: r.fulfill(json={'KubotaLuot':rows}))
  pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
  print('THU TU:', pg.evaluate("""async()=>{ const j = await fetch(GL_CONFIG.API_URL,{method:'POST',body:JSON.stringify({action:'docNhieu',token:'T',ds:[{bang:'KubotaLuot'}]})}).then(r=>r.json()); return Object.keys(j.data.KubotaLuot[0]).join(', ') }"""))
  # thẻ Kubota (chế độ thử của app)
  pg.evaluate("""()=>{localStorage.clear();localStorage.setItem('gl_che_do','"thu"');localStorage.setItem('gl_thu_i','0');localStorage.setItem('gl_thu_user','true');localStorage.setItem('gl_da_chuyen_that','1');}""")
  pg.goto('http://localhost:8765/index.html?3#/nb/may'); pg.wait_for_timeout(4000)
  pg.evaluate("""async()=>{ const k = await GL.kubota(); const t = new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
     await GL_API.goi('ghi',{bang:'KubotaLuot',dong:{'Mã':'KBX','Ngày':t,'Người':'Nguyễn Tấn Hiệp','Giờ nhận':'09:30','Đồng hồ nhận':k.dongHo+74,'Trạng thái':'Đang dùng','Giờ chạy không ghi':74,'Ảnh nhận':'x'}}); }""")
  pg.goto('http://localhost:8765/index.html?4#/nb/may'); pg.wait_for_timeout(4000)
  t=pg.inner_text('#noiDung'); i=t.find('74 giờ'); print('KUBOTA:', t[max(0,i-60):i+300].replace('\n',' | '))
  pg.click('[data-sdh="KBX"]'); pg.wait_for_timeout(700)
  print('FORM:', pg.inner_text('.lop-phu')[:250].replace('\n',' | '))
  dh=pg.evaluate("GL.kubota().then(k=>k.luot.filter(x=>x['Mã']!=='KBX').map(x=>+x['Đồng hồ trả']||+x['Đồng hồ nhận']||0).reduce((a,b)=>Math.max(a,b),0))")
  pg.fill('.lop-phu input[type=number] >> nth=0', str(dh+1)); pg.click('.lop-phu #l'); pg.wait_for_timeout(1500)
  print('SAU SUA:', pg.evaluate("GL.kubota().then(k=>{const x=k.luot.find(y=>y['Mã']==='KBX'); return [x['Đồng hồ nhận'], x['Giờ chạy không ghi']]})"), 'dongHo truoc', dh)
  print('ERR', errs); b.close()
