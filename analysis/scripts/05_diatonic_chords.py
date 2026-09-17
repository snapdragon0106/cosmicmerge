import numpy as np, librosa, json
sr=22050; hop=512
T=np.load('Tgrid.npy'); ch36=np.load('ch36.npy'); f0=np.load('f0bass.npy')
NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
tt=librosa.frames_to_time(np.arange(ch36.shape[1]),sr=sr,hop_length=hop)
# key C# major. diatonic + common borrowed
VOC = {
 'C#'    :[1,5,8],   'C#add9':[1,3,5,8],  'C#M7':[1,5,8,0],
 'D#m'   :[3,6,10],  'D#m7'  :[3,6,10,1],
 'Fm'    :[5,8,0],   'Fm7'   :[5,8,0,3],
 'F#'    :[6,10,1],  'F#M7'  :[6,10,1,5], 'F#add9':[6,8,10,1],
 'G#'    :[8,0,3],   'G#sus4':[8,1,3],    'G#7'   :[8,0,3,6],
 'A#m'   :[10,1,5],  'A#m7'  :[10,1,5,8],
 'B'     :[11,3,6],  'G#/C'  :[0,8,3],    'C#/F'  :[5,1,8],
 'F#/A#' :[10,6,1],  'A#m/C#':[1,10,5],
}
def score(v, iv):
    t=np.zeros(12)
    for k,p in enumerate(iv): t[p%12] = 1.2 if k==0 else 1.0
    t=t/np.linalg.norm(t)
    return float(v@t/ (np.linalg.norm(v)+1e-9))
def bass_of(t0,t1):
    s=int(np.searchsorted(tt,t0)); e=max(int(np.searchsorted(tt,t1)),s+1)
    seg=f0[s:e]; seg=seg[~np.isnan(seg)]
    if len(seg)<3: return None
    return int(np.bincount((np.round(librosa.hz_to_midi(seg)).astype(int)%12),minlength=12).argmax())
out=[]
for bar in range(1, len(T)//4):
    i=(bar-1)*4
    if i+4>=len(T): break
    t0,t1=T[i],T[i+4]
    s=int(np.searchsorted(tt,t0)); e=max(int(np.searchsorted(tt,t1)),s+1)
    v=ch36[:,s:e].mean(axis=1)
    b=bass_of(t0,t1)
    cand=[]
    for name,iv in VOC.items():
        sc=score(v,iv)
        if b is not None and iv[0]%12==b: sc+=0.10
        elif b is not None and b in [x%12 for x in iv]: sc+=0.03
        elif b is not None: sc-=0.05
        cand.append((sc,name))
    cand.sort(reverse=True)
    out.append((bar, float(t0), cand[0][1], round(cand[0][0],3), cand[1][1], round(cand[1][0],3)))
json.dump(out, open('chart.json','w'))
for bar,t,c1,s1,c2,s2 in out:
    mark=' *' if bar in range(19,27) or bar in range(128,133) or bar in range(1,5) else ''
    print(f'{bar:3d} {int(t//60)}:{t%60:05.2f}  {c1:8s} ({s1:.2f})   alt={c2:8s}({s2:.2f}){mark}')
