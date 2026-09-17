# -*- coding: utf-8 -*-
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
import re

FONT='IPAG'
pdfmetrics.registerFont(TTFont(FONT,'/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'))

SRC='/home/user/cosmicmerge/analysis/BUMP_OF_CHICKEN_analysis_TAB.txt'
OUT='/home/user/cosmicmerge/analysis/BUMP_OF_CHICKEN_analysis_TAB.pdf'
lines=open(SRC,encoding='utf-8').read().split('\n')

W,H=A4
ML,MR,MT,MB=38,32,54,46
BODY=9.0; LEAD=12.15
maxw=max(pdfmetrics.stringWidth(l,FONT,BODY) for l in lines)
avail=W-ML-MR
if maxw>avail:
    BODY=BODY*avail/maxw; LEAD=BODY*1.4
print('body size',round(BODY,2),'max line pt',round(maxw,1),'avail',round(avail,1))

INK=colors.HexColor('#16181d')
HEAD=colors.HexColor('#0f4c81')
SUB=colors.HexColor('#7a3b12')
RULE=colors.HexColor('#c3c9d4')
MUTE=colors.HexColor('#6b7280')
TABC=colors.HexColor('#1b2430')

def kind(l):
    t=l.strip()
    if not t: return 'blank'
    if set(t)=={'='}: return 'rule'
    if t.startswith('■'): return 'h1'
    if t.startswith('【') or t.startswith('──') and t.endswith('──'): return 'h2'
    if set(t)<={'─'} and len(t)>10: return 'thin'
    if re.match(r'^\s*[eEBGDA]\|', l) or re.match(r'^\s*[eEBGDA]\|', l): return 'tab'
    return 'body'

# group into blocks (consecutive non-blank)
blocks=[]; cur=[]
for l in lines:
    if l.strip()=='' :
        if cur: blocks.append(cur); cur=[]
        blocks.append([''])
    else:
        cur.append(l)
if cur: blocks.append(cur)

c=canvas.Canvas(OUT, pagesize=A4)
c.setTitle('音源解析レポート ＋ TAB譜')
c.setAuthor('waveform analysis')
c.setSubject('chord chart / guitar & bass tab')

state={'page':0,'y':0,'sec':'','rules':0}
def newpage():
    if state['page']>0: c.showPage()
    state['page']+=1
    c.setFont(FONT,7.2); c.setFillColor(MUTE)
    if state['sec']:
        c.drawString(ML, H-MT+26, state['sec'])
    c.drawRightString(W-MR, H-MT+26, '音源解析 ＋ TAB譜')
    c.setStrokeColor(RULE); c.setLineWidth(0.5)
    c.line(ML, H-MT+21, W-MR, H-MT+21)
    c.setFont(FONT,7.2); c.setFillColor(MUTE)
    c.drawCentredString(W/2, MB-24, f'- {state["page"]} -')
    state['y']=H-MT
newpage()

def emit(l):
    k=kind(l)
    y=state['y']
    if k=='blank':
        state['y']-=LEAD*0.55; return
    if k=='rule':
        state['rules']+=1
        c.setStrokeColor(HEAD); c.setLineWidth(1.1)
        c.line(ML, y-LEAD*0.35, W-MR, y-LEAD*0.35)
        state['y']-=LEAD*0.8; return
    if k=='thin':
        c.setStrokeColor(RULE); c.setLineWidth(0.6)
        c.line(ML+6, y-LEAD*0.35, W-MR-6, y-LEAD*0.35)
        state['y']-=LEAD*0.8; return
    if k=='h1':
        state['sec']=l.strip()
        if state['y'] < H-MT-LEAD:
            state['y']-=LEAD*0.8; y=state['y']
        c.setFont(FONT, BODY+2.4); c.setFillColor(HEAD)
        c.drawString(ML, y-LEAD, l)
        c.setStrokeColor(HEAD); c.setLineWidth(0.7)
        tw=pdfmetrics.stringWidth(l,FONT,BODY+2.4)
        c.line(ML, y-LEAD-3.5, ML+tw, y-LEAD-3.5)
        state['y']-=LEAD*1.7; return
    if k=='h2':
        c.setFont(FONT, BODY+0.9); c.setFillColor(SUB)
        c.drawString(ML, y-LEAD, l)
        state['y']-=LEAD*1.25; return
    if state['rules']==1:
        size = BODY+5.0 if l.strip().startswith('音源解析レポート') else BODY+0.6
        c.setFont(FONT, size); c.setFillColor(HEAD if size>BODY+1 else MUTE)
        c.drawString(ML, y-LEAD-(2.5 if size>BODY+1 else 0), l)
        state['y']-=LEAD*(1.9 if size>BODY+1 else 1.1); return
    c.setFont(FONT, BODY)
    c.setFillColor(TABC if k=='tab' else INK)
    c.drawString(ML, y-LEAD, l)
    state['y']-=LEAD

def height_of(block):
    h=0
    for l in block:
        k=kind(l)
        h += LEAD*0.55 if k=='blank' else (LEAD*0.8 if k in ('rule','thin') else
             (LEAD*2.5 if k=='h1' else (LEAD*1.25 if k=='h2' else LEAD)))
    return h

for blk in blocks:
    need=height_of(blk)
    if kind(blk[0])=='h1':
        state['sec']=blk[0].strip()
    if blk!=[''] and state['y']-need < MB and need < (H-MT-MB):
        newpage()
    if kind(blk[0])=='h1' and state['y'] < H-MT-LEAD*4 and state['y']-need-LEAD*3 < MB+LEAD*6:
        newpage()
    for l in blk:
        if state['y']-LEAD < MB: newpage()
        emit(l)
c.showPage(); c.save()
print('pages', state['page'])
