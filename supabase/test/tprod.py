import json
from playwright.sync_api import sync_playwright
def chay(chinh):
  seen=[]
  with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('http://localhost:8765/kiemtra-thongbao.html'); 
    pg.evaluate("""()=>{localStorage.clear(); localStorage.setItem('gl_token','"TOK"');localStorage.setItem('gl_che_do','"that"')}""")
    api=[None]
    def apis(route):
      bd=json.loads(route.request.post_data); seen.append(('as',bd['action'],bd.get('kho'), len(bd.get('anh') or [])))
      if bd['action']=='sb.phien': return route.fulfill(json={'ok':True,'data':{'het':'x','chinhThuc':chinh}})
      if bd['action']=='anh.luu': return route.fulfill(json={'ok':True,'data':['DRIVE_'+bd['anh'][0][-4:]]})
      if bd['action']=='khoiDong': return route.fulfill(json={'ok':True,'data':{'user':{'ten':'A','quyen':{}}},'bam':'b'})
      route.fulfill(json={'ok':True,'data':{'qua':'may-chu'}})
    pg.route('https://script.google.com/**', apis)
    def sbr(route):
      bd=json.loads(route.request.post_data); fn=route.request.url.split('/rpc/')[1]; seen.append(('sb',fn,json.dumps(bd.get('p_dong'),ensure_ascii=False)[:80] if bd.get('p_dong') else ''))
      route.fulfill(json={'VanChuyen':[]} if fn=='gl_doc_nhieu' else {'data':{'ok':1}})
    pg.route('https://dnbnxawaoivzqmzscmuu.supabase.co/**', sbr)
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const A=GL_CONFIG.API_URL; const P=(b)=>fetch(A,{method:'POST',body:JSON.stringify(Object.assign({token:'TOK'},b))}).then(r=>r.json());
      const a=await P({action:'docNhieu',ds:[{bang:'VanChuyen'}]}); const g=await P({action:'ghi',cid:'c1',bang:'Tuoi',dong:{'Ảnh':['data:image/jpeg;base64,AAA1','data:image/jpeg;base64,AAA2'],'Ghi chú':'x'}});
      const d=await P({action:'diemDanh.gui',ds:[]}); return [a.ok, g.ok, d.data] }""")
    print('chinhThuc=',chinh, r); print([x for x in seen if x[1] not in ('khoiDong',)][-8:]); print('ERR',errs); b.close()
chay(False); chay(True)
