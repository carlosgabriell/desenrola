"""Gera as versões da marca a partir da logo oficial, sem redesenhá-la."""
import sys
from PIL import Image, ImageDraw
im=Image.open(sys.argv[1]).convert('RGBA')
im.putalpha(im.getchannel('A').point(lambda a:255 if a>=238 else (0 if a<16 else a)))
im=im.crop(im.getbbox()); im.save('logo.png',optimize=True)
W,H=im.size
im.resize((900,round(H*900/W)),Image.LANCZOS).save('logo-900.webp',quality=88,method=6)
# mascote: o próprio cachorro da logo, recortado pela borda de cima das letras
o=Image.open(sys.argv[1]).convert('RGBA'); o.putalpha(o.getchannel('A').point(lambda a:255 if a>=238 else (0 if a<16 else a)))
poly=[(478,0),(1345,0),(1345,250),(1296,330),(1290,380),(1180,424),(1080,432),(960,434),(840,448),(720,462),(590,456),(500,470),(478,466),(478,0)]
m=Image.new('L',o.size,0); ImageDraw.Draw(m).polygon(poly,fill=255)
d=Image.new('RGBA',o.size,(0,0,0,0)); d.paste(o,(0,0),m); d=d.crop(d.getbbox()); d.save('mascote.png',optimize=True)
d.resize((520,round(d.height*520/d.width)),Image.LANCZOS).save('mascote-520.webp',quality=88,method=6)
# ícone: a cabeça de óculos, centralizada num quadrado roxo
cab=o.crop((488,25,1055,462))
def icone(n,margem,nome,raio=True):
    base=Image.new('RGBA',(1024,1024),(0,0,0,0)); dr=ImageDraw.Draw(base)
    dr.rounded_rectangle((0,0,1023,1023),230 if raio else 0,fill=(109,40,217,255))
    dr.ellipse((120,120,904,904),fill=(255,208,40,255))
    w=int(1024*(1-2*margem)); c=cab.resize((w,round(cab.height*w/cab.width)),Image.LANCZOS)
    cam=Image.new('RGBA',(1024,1024),(0,0,0,0)); cam.alpha_composite(c,((1024-w)//2,(1024-c.height)//2+30))
    corte=Image.new('L',(1024,1024),0); ImageDraw.Draw(corte).ellipse((120,120,904,904),fill=255)
    vazio=Image.new('RGBA',(1024,1024),(0,0,0,0)); vazio.paste(cam,(0,0),corte); base.alpha_composite(vazio)
    base.resize((n,n),Image.LANCZOS).save(nome,optimize=True)
icone(512,.10,'icone-512.png'); icone(192,.10,'icone-192.png'); icone(180,.10,'apple-touch-icon.png',False); icone(512,.18,'icone-maskable.png',False); icone(64,.03,'favicon.png')
print('ok',im.size,d.size)
