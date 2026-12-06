import json, time
from playwright.sync_api import sync_playwright
calls=[]
with sync_playwright() as p:
  b=p.chromium.launch(); ctx=b.new_context(); pg=ctx.new_page(); errs=[]
  pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
  pg.goto('http://localhost:8765/index.html'); api=pg.evaluate("GL_CONFIG.API_URL")
  pg.evaluate("""()=>{localStorage.setItem('gl_token','"TOK"');localStorage.setItem('gl_che_do','"that"')}""")
  n={'kd':0}
  def apis(route):
    bd=json.loads(route.request.post_data); calls.append(bd['action'])
    if bd['action']=='sb.phien': return route.fulfill(json={'ok':True,'data':{}})
    if bd['action']=='khoiDong':
      n['kd']+=1; time.sleep(2)
      return route.fulfill(json={'ok':True,'data':{'lan':n['kd']},'bam':'B%d'%n['kd']})
    route.fulfill(json={'ok':False,'loi':'x'})
  pg.route(api, apis); pg.route('https://dnbnxawaoivzqmzscmuu.supabase.co/**', lambda r: r.fulfill(json={}))
  pg.goto('http://localhost:8765/sb/index.html'); pg.wait_for_timeout(500)
  q="""async()=>{const t=performance.now(); const j=await fetch(GL_CONFIG.API_URL,{method:'POST',body:JSON.stringify({action:'khoiDong',token:'TOK'})}).then(r=>r.json()); return [Math.round(performance.now()-t), j.data]}"""
  print('lần 1', pg.evaluate(q)); pg.wait_for_timeout(300)
  print('lần 2', pg.evaluate(q)); pg.wait_for_timeout(2500)
  print('lần 3', pg.evaluate(q)); print('ERR', errs); b.close()
