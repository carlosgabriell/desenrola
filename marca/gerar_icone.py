"""Ícone do app: desenhado em vetor (icone.svg, letra D! da marca). Rode: python3 gerar_icone.py"""
from PIL import Image
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1024,'height':1024})
    pg.goto('file://'+os.path.abspath('icone.svg')); pg.wait_for_timeout(500); pg.screenshot(path='icone-1024.png'); b.close()
g=Image.open('icone-1024.png').convert('RGB')
for n,t in {'icone-512.png':512,'icone-192.png':192,'apple-touch-icon.png':180,'icone-maskable.png':512,'favicon.png':64}.items(): g.resize((t,t),Image.LANCZOS).save(n)
