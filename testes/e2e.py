"""Teste de ponta a ponta no Chromium (rede externa bloqueada). Uso: python3 testes/e2e.py"""
import sys, os, re
from playwright.sync_api import sync_playwright
from pathlib import Path
URL='file://'+os.path.abspath('index.html')
Path('testes/capturas').mkdir(parents=True, exist_ok=True)
ok=[];bad=[]
def check(n,c,extra=''):
    (ok if c else bad).append(n); print(('OK   ' if c else 'FALHA'),n,extra)
check('raiz e site usam o mesmo build',open('index.html','rb').read()==open('site/index.html','rb').read())
check('viewport bloqueia zoom', 'maximum-scale=1' in open('index.html',encoding='utf-8').read() and 'user-scalable=no' in open('index.html',encoding='utf-8').read())
with sync_playwright() as p:
    b=p.chromium.launch()
    def nova(reduce='no-preference',vp=(390,844)):
        ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]},reduced_motion=reduce,device_scale_factor=1)
        ctx.route(re.compile(r'^https?://'),lambda r:r.abort())
        pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_FAILED' not in m.text and 'Failed to load' not in m.text else None)
        pg.goto(URL); pg.wait_for_selector('[data-do=local]'); return ctx,pg,errs
    def clica(pg,a,v=None):
        if v is None:
            pg.locator(f'[data-do={a}]').first.click()
        else:
            pg.locator(f'[data-do={a}]').evaluate_all('(els,v)=>{const e=els.find(x=>x.dataset.v===v);if(!e)throw new Error("sem botão "+v);e.click()}',v)
    def overflow(pg): return pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
    def vertical_overflow(pg): return pg.evaluate('document.documentElement.scrollHeight-document.documentElement.clientHeight')
    # A long ranking makes sure changing a filter cannot leave its controls scrolled away.
    ctx,pg,errs=nova(vp=(360,740))
    modos=['classico','sobrevivencia','relampago','festa','mimica']
    times={}
    for i in range(18):
        metricas={'matches':i+1,'wins':i % 5,'hits':i*2,'best':i % 8,'top':i*3}
        times[f'equipe{i}']={'name':f'Equipe {i+1}','matches':i+1,'wins':i % 5,'hits':i*2,'best':i % 8,'top':i*3,'run':0,'bestRun':0,'modes':{m:metricas for m in modos}}
    pg.evaluate('(dados)=>localStorage.setItem("des2_dados",JSON.stringify(dados))',{'v':2,'partidas':[],'conquistas':{},'times':times,'total':0,'recentes':[]})
    pg.reload(); pg.wait_for_selector('[data-do=local]')
    check('início: sem rolagem vertical em celular',vertical_overflow(pg)<=0,str(vertical_overflow(pg)))
    check('fundo pontilhado presente','radial-gradient' in pg.evaluate('getComputedStyle(document.body).backgroundImage'))
    clica(pg,'tela','ranking')
    pg.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)')
    check('ranking: teste começa após rolar a lista',pg.evaluate('scrollY')>0)
    clica(pg,'filtro','classico')
    estado=pg.evaluate("""(()=>{const b=document.querySelector('.filtro button[aria-pressed="true"]');if(!b)return null;const s=getComputedStyle(b),r=b.getBoundingClientRect();return {count:document.querySelectorAll('.filtro button').length,top:r.top,bottom:r.bottom,background:s.backgroundColor,color:s.color,scrollY}})()""")
    check('ranking: filtro selecionado continua visível',bool(estado and estado['count']==6 and estado['top']>=0 and estado['bottom']<=740 and estado['scrollY']==0 and estado['background']=='rgb(255, 191, 31)' and estado['color']=='rgb(37, 16, 74)'),str(estado))
    ctx.close()
    for modo in ['classico','sobrevivencia','relampago','festa','mimica']:
        ctx,pg,errs=nova()
        clica(pg,'local'); pg.wait_for_selector('[data-do=start]')
        clica(pg,'cfg',f'["game","{modo}"]')
        # adiciona participantes para ter nomes (opcional) e começa
        clica(pg,'start'); pg.wait_for_selector('[data-do=begin]')
        clica(pg,'begin'); pg.wait_for_selector('.carta')
        check(f'{modo}: carta nova aparece com classe de entrada',pg.locator('.carta.nova').count()==1)
        check(f'{modo}: cronômetro informa os segundos',pg.locator('.relogio small').inner_text().lower()=='segundos')
        rel=pg.evaluate("""(()=>{const c=document.querySelector('.relogio').getBoundingClientRect(),b=document.querySelector('.relogio b').getBoundingClientRect(),s=document.querySelector('.relogio small').getBoundingClientRect();return s.top>=b.top&&s.bottom<=b.bottom&&s.left>=b.left&&s.right<=b.right})()""")
        check(f'{modo}: rótulo segundos fica dentro do mostrador',rel)
        txt=pg.inner_text('.carta')
        if modo=='mimica': check('mimica: carta sem lista de proibidas',pg.locator('.carta ul').count()==0 and 'mímica' in txt.lower())
        else: check(f'{modo}: carta com 5 proibidas',pg.locator('.carta ul li').count()==5)
        palavras=[pg.inner_text('.carta .palavra')]
        clica(pg,'hit'); pg.wait_for_timeout(50)
        check(f'{modo}: animação de saída surge',pg.locator('.fantasma').count()==1)
        for i in range(4):
            clica(pg,'hit'); pg.wait_for_timeout(120)
            if pg.locator('.carta').count(): palavras.append(pg.inner_text('.carta .palavra'))
        check(f'{modo}: palavras sem repetir',len(set(palavras))==len(palavras),str(palavras))
        check(f'{modo}: sem erro de JS',not errs,str(errs[:2]))
        check(f'{modo}: sem rolagem horizontal',overflow(pg)<=0)
        if modo=='classico':
            pg.add_style_tag(content='.confete,.fantasma{display:none!important}')
            pg.wait_for_timeout(550)
            pg.screenshot(path='testes/capturas/turno-classico.png',full_page=True)
            pg.set_viewport_size({'width':320,'height':568}); pg.wait_for_timeout(100)
            check('partida em celular baixo sem rolagem vertical',vertical_overflow(pg)<=0,str(vertical_overflow(pg)))
            check('partida em celular baixo sem rolagem horizontal',overflow(pg)<=0,str(overflow(pg)))
            check('partida em celular baixo mantém ações visíveis',pg.locator('.col-acoes button:visible').count()>=3)
        ctx.close()
    # alertas do cronômetro
    for red in ['no-preference','reduce']:
        ctx,pg,errs=nova(red)
        pg.goto(URL+''); clica(pg,'tela','ajustes'); clica(pg,'testaralerta')
        pg.wait_for_timeout(1800)
        st=pg.evaluate("({p:document.getElementById('pisca').className,a:getComputedStyle(document.getElementById('pisca')).display,al:document.documentElement.dataset.alerta||document.body.dataset.alerta})")
        check(f'alerta visível ({red})','ligado' in st['p'] or 'forte' in st['p'] or 'bate' in st['p'],str(st))
        ctx.close()
    # recuperação
    ctx,pg,errs=nova(); clica(pg,'local'); clica(pg,'start'); clica(pg,'begin'); pg.wait_for_selector('.carta')
    a=pg.inner_text('.carta .palavra'); clica(pg,'hit'); pg.wait_for_timeout(200)
    pg.reload(); pg.wait_for_selector('[data-do=continuar]'); clica(pg,'continuar'); pg.wait_for_timeout(500)
    check('recuperação: tela de jogo volta',pg.locator('[data-do=resume],[data-do=begin],.carta').count()>0)
    if pg.locator('[data-do=menu]').count():
        clica(pg,'menu'); clica(pg,'menu'); pg.wait_for_selector('[data-do=local]')
        pg.set_viewport_size({'width':320,'height':568}); pg.wait_for_timeout(100)
        check('início com partida salva sem rolagem em celular baixo',vertical_overflow(pg)<=0,str(vertical_overflow(pg)))
        check('início com partida salva mantém atalhos visíveis',pg.locator('.atalhos button:visible').count()==6)
    ctx.close()
    # telas e responsividade
    for nome,vp in {'celular':(360,740),'celular-baixo':(320,568),'iphone':(390,844),'paisagem':(844,390),'tablet':(768,1024),'notebook':(1366,768),'desktop':(1920,1080)}.items():
        ctx,pg,errs=nova(vp=vp)
        for t in ['inicio','tutorial','ranking','historico','conquistas','ajustes']:
            if t!='inicio': clica(pg,'tela',t); pg.wait_for_timeout(150)
            if overflow(pg)>0: check(f'{nome}/{t}: sem rolagem horizontal',False,str(overflow(pg)))
            if t=='inicio':
                pg.wait_for_timeout(220)
                check(f'{nome}: início sem rolagem vertical',vertical_overflow(pg)<=0,str(vertical_overflow(pg)))
            if t!='inicio': pg.evaluate('window.scrollTo(0,0)'); clica(pg,'inicio') if pg.locator('[data-do=inicio]').count() else pg.reload()
            if t!='inicio': pg.wait_for_selector('[data-do=local]')
        check(f'{nome}: telas sem rolagem horizontal e sem erro',not errs,str(errs[:2]))
        pg.screenshot(path=f'testes/capturas/inicio-{nome}.png',full_page=True)
        ctx.close()
    b.close()
print('\nPASSOU',len(ok),'FALHOU',len(bad)); sys.exit(1 if bad else 0)
