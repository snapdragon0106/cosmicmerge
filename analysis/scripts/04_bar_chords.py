import numpy as np, librosa, json
sr=22050; hop=512
bt=np.load('beats.npy'); f0=np.load('f0bass.npy'); ch36=np.load('ch36.npy')
NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
d=np.diff(bt); d=np.append(d,d[-1])
T = bt + 0.73*d          # corrected beat positions
DB = 0                   # downbeat at index i%4==1
np.save('Tgrid.npy', T)

tt=librosa.frames_to_time(np.arange(len(f0)),sr=sr,hop_length=hop)
def seg_frames(t0,t1):
    s=int(np.searchsorted(tt,t0)); e=int(np.searchsorted(tt,t1)); return s,max(e,s+1)

def bass_pc(t0,t1):
    s,e=seg_frames(t0,t1); seg=f0[s:e]; seg=seg[~np.isnan(seg)]
    if len(seg)<3: return -1, None
    mid=librosa.hz_to_midi(seg)
    pcs=np.round(mid).astype(int)%12
    c=np.bincount(pcs,minlength=12)
    return int(c.argmax()), float(np.median(mid))

def chroma_seg(t0,t1):
    s,e=seg_frames(t0,t1)
    v=ch36[:,s:e].mean(axis=1)
    return v/(v.sum()+1e-9)

def quality(root, v):
    m3=v[(root+3)%12]; M3=v[(root+4)%12]; p5=v[(root+7)%12]
    b7=v[(root+10)%12]; M7=v[(root+11)%12]; n2=v[(root+2)%12]; p4=v[(root+5)%12]; n6=v[(root+9)%12]
    q = 'm' if m3 > M3*1.15 else ('' if M3 > m3*1.15 else '?')
    ext=''
    if q=='' and M7 > max(M3,p5)*0.9 and M7>0.06: ext='M7'
    elif q=='' and b7 > M3*0.9 and b7>0.06: ext='7'
    elif q=='m' and b7 > m3*0.9 and b7>0.06: ext='7'
    if q=='?' and p4>max(m3,M3)*1.2: q, ext = 'sus4',''
    return q, ext, dict(m3=m3,M3=M3,p5=p5,b7=b7,M7=M7,n2=n2,p4=p4,n6=n6)

# downbeat indices
dbs=[i for i in range(len(T)-4) if i%4==DB]
rows=[]
for bar,i in enumerate(dbs, start=1):
    t0=T[i]; t4=T[i+4] if i+4<len(T) else T[-1]
    beats=[]
    for k in range(4):
        a=T[i+k]; b=T[i+k+1]
        pc,mid=bass_pc(a,b)
        beats.append((pc,mid))
    v=chroma_seg(t0,t4)
    roots=[p for p,_ in beats if p>=0]
    root = int(np.bincount(roots,minlength=12).argmax()) if roots else -1
    lab='?'
    if root>=0:
        q,ext,dbg=quality(root,v); lab=NAMES[root]+(q if q!='?' else '')+ext
    rows.append(dict(bar=bar, t=float(t0), beats=[(NAMES[p] if p>=0 else '-') for p,_ in beats], label=lab, root=root))
json.dump(rows, open('bars.json','w'))
for r in rows:
    t=r['t']
    print(f"{r['bar']:3d} | {int(t//60)}:{t%60:05.2f} | " + ' '.join(f'{x:>3s}' for x in r['beats']) + f" | {r['label']}")
