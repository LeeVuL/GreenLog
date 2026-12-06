import json
from playwright.sync_api import sync_playwright
log=[]; state={'mat':True}
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(); errs=[]
  pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
  pg.goto('http://localhost:8765/index.html'); api=pg.evaluate("GL_CONFIG.API_URL")
  pg.evaluate("""()=>{localStorage.setItem('gl_token','"TOK"');localStorage.setItem('gl_che_do','"that"')}""")
  def apis(route):
    bd=json.loads(route.request.post_data)
    if bd['action']=='sb.phien': return route.fulfill(json={'ok':True,'data':{}})
    if bd['action']=='khoiDong': return route.fulfill(json={'ok':True,'data':{'user':{'ten':'Lê Vũ','nhom':'Trưởng bộ phận','gmail':'v@x','quyen':{'dinhky':3,'homnay':3,'phieu':3,'baocao':3,'kehoach':3,'diemdanh':3}},'ky':{'ten':'T12','tu':'2026-11-20','den':'2026-12-19'},'vitri':[],'dauviec':[],'cay':[],'thuoc':[],'congnhan':[],'nguoi':[]}})
    route.fulfill(json={'ok':False,'loi':'bo-qua'})
  pg.route(api, apis)
  def sbr(route):
    if state['mat']: return route.abort('internetdisconnected')
    bd=json.loads(route.request.post_data); fn=route.request.url.split('/rpc/')[1]; log.append((fn,bd.get('p_cid'),bd.get('p_bang')))
    if fn=='gl_doc_nhieu': return route.fulfill(json={})
    route.fulfill(json={'data':{'ok':1}})
  pg.route('https://dnbnxawaoivzqmzscmuu.supabase.co/**', sbr)
  pg.goto('http://localhost:8765/sb/index.html'); pg.wait_for_timeout(2500)
  pg.wait_for_timeout(2000)
  r1=pg.evaluate("""async()=>{ try { const r = await GL_API.goi('ghi',{bang:'VanChuyen',dong:{'Ngày':'2026-12-07','Loại hàng':'Rác','Ghi chú':'mat song','Người ghi':'','Giờ ghi':''}}); return 'tra ve: '+JSON.stringify(r).slice(0,80) } catch(e){ return 'loi:'+e.message } }""")
  hang=pg.evaluate("""async()=>{ const dbs=await indexedDB.databases(); return dbs.map(d=>d.name) }""")
  pg.reload(); pg.wait_for_timeout(2000)   # đóng mở lại app khi vẫn mất sóng
  state['mat']=False
  pg.evaluate("window.dispatchEvent(new Event('online'))"); pg.wait_for_timeout(2000); print('guiHang', pg.evaluate('async()=>{ try { return JSON.stringify(await GL_API.guiHang()) } catch(e){ return "loi "+e.message } }')); pg.wait_for_timeout(1500)
  print(r1, hang); print([x for x in log if x[0]!='gl_doc_nhieu']); print('ERR',errs); b.close()
