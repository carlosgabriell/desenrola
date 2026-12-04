"""Lê pacotes/*.txt, valida e gera src/cartas.js. Um pacote novo = um .txt novo."""
import glob,os,re,json,sys,unicodedata
def chave(s): return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
CATS=[('profissoes','Profissões','👷','#b45309','Quem faz o quê.'),('personagens','Personagens','🦸','#7e22ce','Da ficção, dos desenhos e dos contos.'),('famosos','Famosos','⭐','#a16207','Pessoas conhecidas, de ontem e de hoje.'),
('filmes','Filmes e séries','🎬','#be123c','Histórias e bastidores das telas.'),('objetos','Objetos do cotidiano','🧰','#475569','Coisas que a gente usa.'),('musicas','Músicas','🎵','#a21caf','Ritmos, instrumentos e palcos.'),
('lugares','Lugares e viagens','🌎','#0369a1','Países, estados e passeios.'),('comidas','Comidas e bebidas','🍔','#c2410c','Pratos, petiscos e bebidas.'),('esportes','Esportes','⚽','#166534','Modalidades, lances e regras.'),
('games','Games','🎮','#1d4ed8','Jogos e brincadeiras eletrônicas.'),('animais','Animais','🐾','#15803d','Bichos de todo tipo.'),('ciencia','Ciência e tecnologia','🔬','#0f766e','Do espaço ao celular.'),
('brasil','Cultura brasileira','🌴','#047857','O que é a nossa cara.'),('memes','Memes e internet','🤳','#9d174d','A vida online.'),('girias','Gírias brasileiras','🗣️','#6d28d9','O jeito que a gente fala.'),('variedades','Variedades','💭','#4338ca','Sentimentos, ideias e situações que não cabem nas outras.')]
ORDEM=['classico','bichos','comidas','brasil','gente','mundo','esportes','futebol','telas','musica','geek','games','retro','memes','girias','extremo']
def ler(pasta='pacotes'):
    P=[];W=[];erros=[];donos={}
    arqs={os.path.basename(a)[:-4]:a for a in glob.glob(pasta+'/*.txt')}
    for pid in [o for o in ORDEM if o in arqs]+sorted(set(arqs)-set(ORDEM)):
        meta={'id':pid};nivel=0;por={}
        for n,l in enumerate(open(arqs[pid],encoding='utf-8').read().split('\n'),1):
            l=l.strip()
            if not l: continue
            if l[0]=='@': k,v=l[1:].split(' ',1);meta[k]=v;continue
            if l[0]=='#': nivel=int(l[1]);continue
            c=l.split('|'); w=c[0];f=c[1].split(',');cat=c[2] if len(c)>2 else meta['categoria']
            onde=f'{pid}:{n} {w}'
            if nivel not in (1,2,3): erros.append(onde+' sem nível')
            if cat not in {x[0] for x in CATS}: erros.append(onde+' categoria '+cat)
            if len(f)!=5 or len({chave(x) for x in f})!=5 or not all(chave(x) for x in f): erros.append(onde+' precisa de 5 proibidas diferentes')
            if chave(w) in {chave(x) for x in f}: erros.append(onde+' proibida igual à palavra')
            if chave(w) in donos: erros.append(f'{onde} repetida (já em {donos[chave(w)]})')
            donos[chave(w)]=onde
            por.setdefault(nivel,[]).append((w,f,cat))
        num=0
        for lv,ws in sorted(por.items()):
            if len(ws)%2: erros.append(f'{pid} nível {lv}: número ímpar de lados ({len(ws)})')
            for i,(w,f,cat) in enumerate(ws):
                if i%2==0: num+=1
                W.append({'id':f'{pid}-{num:03d}-{"AB"[i%2]}','w':w,'f':f,'l':lv,'p':pid,'c':cat})
        meta.pop('categoria');P.append(meta)
    return P,W,erros
if __name__=='__main__':
    P,W,e=ler()
    if e: print('\n'.join(e));sys.exit(1)
    cats=[dict(zip(('id','nome','icone','cor','desc'),c)) for c in CATS]
    os.makedirs('src',exist_ok=True)
    open('src/cartas.js','w',encoding='utf-8').write('/* GERADO por montar_cartas.py a partir de pacotes/*.txt */\n(function(r){const B='+json.dumps({'categorias':cats,'pacotes':P,'palavras':W},ensure_ascii=False,separators=(',',':'))+';if(typeof module!=="undefined")module.exports=B;else r.BANCO=B;})(this);\n')
    from collections import Counter
    cp=Counter(w['p'] for w in W);cc=Counter(w['c'] for w in W)
    print('cartas físicas',len(W)//2,'| palavras',len(W))
    print('pacotes',{k:v//2 for k,v in cp.items()});print('categorias (palavras)',{c[0]:cc[c[0]] for c in CATS});print('níveis',Counter(w['l'] for w in W))
