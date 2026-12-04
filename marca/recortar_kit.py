"""Recorta do kit de adesivos enviado pelo usuário as expressões do mascote e ícones, removendo o fundo escuro."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
LIMPAR={'pronto','festa','aponta','pensa','dorme','rindo','pisca'}
LIM={'pronto':70,'pisca':165,'pensa':150}
def recorta(img,box,nome,w=420,limite=135):
    limite=LIM.get(nome,limite)
    c=img.crop(box).convert('RGB'); a=np.asarray(c).astype(int)
    escuro=a.max(axis=2)<limite
    lab,n=nd.label(escuro)
    borda=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    fundo=np.isin(lab,list(borda))
    alfa=(~fundo).astype(np.uint8)*255
    # remove restos soltos (ilhas pequenas) e suaviza a borda
    l2,n2=nd.label(alfa>0); 
    if n2>1:
        tam=nd.sum(alfa>0,l2,range(1,n2+1)); keep=1+int(np.argmax(tam)); alfa=np.where(l2==keep,255,0).astype(np.uint8)
    alfa=nd.binary_fill_holes(alfa>0).astype(np.uint8)*255
    from PIL import ImageFilter
    if nome in LIMPAR:
        a=np.asarray(c).astype(int); r,g,bb=a[...,0],a[...,1],a[...,2]
        borda=(alfa>0)&~nd.binary_erosion(alfa>0,iterations=14)
        lixo=borda&((bb>g+10)|((r>185)&(g>150)&(bb>185)))
        alfa=np.where(lixo,0,alfa).astype(np.uint8)
        l3,n3=nd.label(alfa>0)
        if n3>1:
            tam=nd.sum(alfa>0,l3,range(1,n3+1)); alfa=np.where(l3==1+int(np.argmax(tam)),255,0).astype(np.uint8)
        alfa=nd.binary_opening(alfa>0,iterations=1).astype(np.uint8)*255
    al=Image.fromarray(alfa).filter(ImageFilter.GaussianBlur(.8))
    al=al.point(lambda v:255 if v>200 else (0 if v<60 else v)); o=c.convert('RGBA'); o.putalpha(al); o=o.crop(o.getbbox())
    o.resize((w,round(o.height*w/o.width)),Image.LANCZOS).save(f'expr/{nome}.webp',quality=88,method=6)
    print(nome,o.size)
k1=Image.open('kit1.webp'); k2=Image.open('kit2.webp')
for nome,box in {'pronto':(20,335,215,560),'festa':(222,340,470,560),'aponta':(470,345,670,560),'pensa':(680,340,880,560),'ama':(890,345,1095,560),'dorme':(1090,380,1315,555),'prancheta':(1320,345,1510,560)}.items(): recorta(k1,box,nome)
for nome,box in {'rindo':(15,545,280,810),'pisca':(270,550,540,810)}.items(): recorta(k2,box,nome)
for nome,box in {'trofeu':(20,570,215,700),'estrela':(225,570,360,700),'moeda':(380,570,500,700),'raio':(520,570,630,700),'medalha':(660,570,790,700),'alvo':(1105,570,1235,700),'presente':(1250,570,1375,700)}.items(): recorta(k1,box,nome,w=160)
