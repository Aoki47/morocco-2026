import os, json, re, datetime
from PIL import Image, ImageDraw, ImageFont
HERE=os.path.dirname(os.path.abspath(__file__)); SITE=os.path.dirname(HERE)
txt=open(os.path.join(SITE,'data','photos.js'),encoding='utf-8').read()
body=txt[txt.index('['):txt.index('];')+1]
P=json.loads(body)
P.sort(key=lambda p:(p['ts'],p['id']))
def t(p): return datetime.datetime.fromisoformat(p['ts']).timestamp()
def feats(p):
    im=Image.open(os.path.join(SITE,'img','thumb',p['id']+'.jpg')).convert('L').resize((17,16),Image.BILINEAR)
    d=list(im.getdata()); bits=0
    for y in range(16):
        for x in range(16):
            bits=(bits<<1)|(1 if d[y*17+x]>d[y*17+x+1] else 0)
    c=Image.open(os.path.join(SITE,'img','thumb',p['id']+'.jpg')).convert('RGB').resize((4,4),Image.BILINEAR)
    return bits,list(c.getdata())
F={p['id']:feats(p) for p in P}
def hd(a,b): return bin(a^b).count('1')
def cd(a,b): return sum(abs(x[i]-y[i]) for x,y in zip(a,b) for i in range(3))/48
par={p['id']:p['id'] for p in P}
def f(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
for i,p in enumerate(P):
    for j in range(i+1,min(i+8,len(P))):
        q=P[j]
        if p['date']!=q['date'] or t(q)-t(p)>180: break
        if (p['w']>p['h'])!=(q['w']>q['h']): continue
        h=hd(F[p['id']][0],F[q['id']][0]); c=cd(F[p['id']][1],F[q['id']][1])
        if h<=80 and c<45: par[f(q['id'])]=f(p['id'])
cl={}
for p in P: cl.setdefault(f(p['id']),[]).append(p)
cl=[v for v in cl.values() if len(v)>1]
print(len(cl),'clusters',sum(len(v) for v in cl),'photos')
font=ImageFont.load_default(size=18)
CW=300; C=6
rows=[]  # each row: list of photos with cluster idx
for k,v in enumerate(cl):
    for s in range(0,len(v),C): rows.append((k,v[s:s+C]))
RH=CW+30; per=5
json.dump([[p['id'] for p in v] for v in cl],open(os.path.join(HERE,'dupe_clusters.json'),'w'))
for n,s in enumerate(range(0,len(rows),per)):
    ch=rows[s:s+per]
    sh=Image.new('RGB',(C*CW,len(ch)*RH),(25,25,25)); d=ImageDraw.Draw(sh)
    for r,(k,ps) in enumerate(ch):
        for c,p in enumerate(ps):
            im=Image.open(os.path.join(SITE,'img','thumb',p['id']+'.jpg')); im.thumbnail((CW-6,CW-6))
            sh.paste(im,(c*CW+3,r*RH+3))
            d.text((c*CW+4,r*RH+CW),f"C{k} {p['id'][4:]} {p['ts'][11:19]}",fill=(255,255,0),font=font)
    sh.save(os.path.join(HERE,'dupe_sheets',f'dup_{n:02d}.jpg'),quality=80)
print('sheets',(len(rows)+per-1)//per)
