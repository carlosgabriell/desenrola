"""Gera site/ (para publicar) e previa/desenrola.html (arquivo único). Uso: python3 montar.py"""
import os,base64,json,hashlib,shutil,subprocess,sys
subprocess.run([sys.executable,'montar_cartas.py'],check=True)
r=lambda f:open(f,encoding='utf-8').read()
uri=lambda f:'data:image/%s;base64,%s'%(f.rsplit('.',1)[1],base64.b64encode(open(f,'rb').read()).decode())
import glob
ex={os.path.basename(f)[:-5]:uri(f) for f in glob.glob('marca/expr/*.webp') if os.path.basename(f)[:-5] in ('trofeu','medalha','estrela','moeda','raio','alvo')}
marca='window.MARCA='+json.dumps({'logo':uri('marca/logo-900.webp'),'expr':ex})+';\n'
JS=['cartas.js','jogo.js','progresso.js','efeitos.js','telas.js','app.js']
fontes='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800&display=swap">\n'
relogio='''<svg viewBox="0 0 200 200" aria-hidden="true" stroke="#25104a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M60 168l-18 22M140 168l18 22" fill="none"/><g class="sino"><path d="M22 66q-8-44 46-42z" fill="#ffbf1f"/><path d="M178 66q8-44-46-42z" fill="#ffbf1f"/></g><path d="M100 38V18M82 16h36" fill="none"/><circle cx="100" cy="108" r="74" fill="#ff2f6d"/><circle cx="100" cy="108" r="54" fill="#fff"/><path d="M100 108V70M100 108l26 16" fill="none"/><circle cx="100" cy="108" r="5" fill="#25104a"/></svg>'''
corpo=f'''<main id="app"></main>
<div id="pisca" aria-hidden="true"></div><div id="carimbo" aria-hidden="true"></div>
<div id="alarme" role="alertdialog" aria-label="Tempo esgotado" hidden>{relogio}<h2>TEMPO ESGOTADO!</h2><button type="button" class="b-manga" data-do="fecharalarme">Ver o resultado</button></div>
<div id="aviso" role="status" hidden></div><div id="narrador" class="so-leitor" aria-live="assertive"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
'''
js=''.join('<script>\n'+r('src/'+f)+'</script>\n' for f in JS)
estilo='<style>\n'+r('src/estilo.css')+'</style>\n'
os.makedirs('previa',exist_ok=True);shutil.rmtree('site',ignore_errors=True);os.makedirs('site')
open('previa/desenrola.html','w',encoding='utf-8').write('<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<title>DESENROLA!</title>\n'+fontes+estilo+'</head>\n<body>\n'+corpo+'<script>'+marca+'</script>\n'+js+'</body>\n</html>')
icones=['icone-192.png','icone-512.png','icone-maskable.png','apple-touch-icon.png','favicon.png','logo.png']
for i in icones: shutil.copy('marca/'+i,'site/'+i)
index=('<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<title>DESENROLA!</title>\n'
 '<meta name="description" content="O jogo em que falar é fácil… até não poder!">\n<meta name="theme-color" content="#6d28d9">\n<link rel="icon" href="favicon.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<link rel="manifest" href="manifest.webmanifest">\n'
 +fontes+estilo+'</head>\n<body>\n'+corpo+'<script src="config.js"></script>\n<script>window.DESENROLA_PWA=true;'+marca+'</script>\n'+js+'</body>\n</html>\n')
open('site/index.html','w',encoding='utf-8').write(index)
shutil.copy('src/config.js','site/config.js')
for f in os.listdir('extras'): shutil.copy('extras/'+f,'site/'+f)
json.dump({'name':'DESENROLA!','short_name':'Desenrola','description':'O jogo em que falar é fácil… até não poder!','lang':'pt-BR','start_url':'./','scope':'./','display':'standalone','background_color':'#451a8a','theme_color':'#6d28d9',
 'icons':[{'src':'icone-192.png','sizes':'192x192','type':'image/png'},{'src':'icone-512.png','sizes':'512x512','type':'image/png'},{'src':'icone-maskable.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open('site/manifest.webmanifest','w',encoding='utf-8'),ensure_ascii=False,indent=1)
ver=hashlib.sha1(index.encode()).hexdigest()[:10]
open('site/sw.js','w').write(f'''/* Funciona sem internet depois da primeira visita (modo um celular). Rede primeiro, para receber atualizações. */
const V='desenrola-{ver}',A=['./','index.html','config.js','manifest.webmanifest','icone-192.png','icone-512.png','favicon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{{if(r.ok){{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));}}return r;}}).catch(()=>caches.match(e.request,{{ignoreSearch:true}})));}});
''')
shutil.copy('LEIA-ME.txt','site/LEIA-ME.txt') if os.path.exists('LEIA-ME.txt') else None
for f in os.listdir('site'):
    path=os.path.join('site',f)
    if os.path.isfile(path): shutil.copy(path,f)
print('previa',os.path.getsize('previa/desenrola.html')//1024,'KB')
