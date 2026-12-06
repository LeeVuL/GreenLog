import json
from playwright.sync_api import sync_playwright
seen=[]
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':420,'height':900}); errs=[]
  pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
  pg.goto('http://localhost:8765/index.html'); api=pg.evaluate("GL_CONFIG.API_URL")
  pg.evaluate("""()=>{localStorage.setItem('gl_token','"TOK"');localStorage.setItem('gl_che_do','"that"');localStorage.setItem('gl_hang','[1]')}""")
  def apis(route):
    bd=json.loads(route.request.post_data); seen.append(('as',bd.get('action'),bd.get('kho')))
    if bd['action']=='sb.phien': return route.fulfill(json={'ok':True,'data':{}})
    if bd['action']=='khoiDong': return route.fulfill(json={'ok':False,'loi':'test-dung'})
    route.fulfill(json={'ok':True,'data':{}})
  pg.route(api, apis)
  n={'c':0}
  def sbr(route):
    bd=json.loads(route.request.post_data); n['c']+=1; seen.append(('sb',route.request.url.split('/rpc/')[1],bd.get('p_phien'), route.request.headers.get('apikey','')[:15]))
    if n['c']==1: return route.fulfill(status=400,json={'message':'HET_PHIEN'})
    route.fulfill(json={'VanChuyen':[{'Ngày':'2026-12-07'}]} if 'doc_nhieu' in route.request.url else {'data':{'x':1},'hoan':'SB:c1'})
  pg.route('https://dnbnxawaoivzqmzscmuu.supabase.co/**', sbr)
  pg.goto('http://localhost:8765/sb/index.html'); pg.wait_for_timeout(2500)
  r=pg.evaluate("""async()=>{ const x = await fetch(GL_CONFIG.API_URL,{method:'POST',body:JSON.stringify({action:'docNhieu',token:'TOK',ds:[{bang:'VanChuyen'}]})}).then(r=>r.json());
     await fetch(GL_CONFIG.API_URL,{method:'POST',body:JSON.stringify({action:'ghi',token:'TOK',bang:'VanChuyen',dong:{a:1},cid:'c1'})});
     await fetch(GL_CONFIG.API_URL,{method:'POST',body:JSON.stringify({action:'ghi',token:'TOK',bang:'VanChuyen',dong:{'Ảnh':['data:image/jpeg;base64,xx']},cid:'c2'})});
     const h = await fetch(GL_CONFIG.API_URL,{method:'POST',body:JSON.stringify({action:'hoanTac',token:'TOK',ma:'SB:c1'})}).then(r=>r.json());
     const dbs = await indexedDB.databases(); return {x, ls:Object.keys(localStorage).sort(), dbs:dbs.map(d=>d.name), hang: localStorage.getItem('gl_hang'), base: document.baseURI, title: document.title, band: document.body.innerText.includes('BẢN THỬ SUPABASE')} }""")
  print(json.dumps(r,ensure_ascii=False)); print(seen); print('ERR',errs); b.close()
