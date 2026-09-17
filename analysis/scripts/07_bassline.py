import numpy as np, librosa, json
sr=22050; hop=512
T=np.load('Tgrid.npy'); f0=np.load('f0bass.npy')
NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
tt=librosa.frames_to_time(np.arange(len(f0)),sr=sr,hop_length=hop)
def note(t0,t1):
    s=int(np.searchsorted(tt,t0)); e=max(int(np.searchsorted(tt,t1)),s+1)
    seg=f0[s:e]; seg=seg[~np.isnan(seg)]
    if len(seg)<2: return None
    return int(round(float(np.median(librosa.hz_to_midi(seg)))))
out={}
for bar in range(1,173):
    i=(bar-1)*4
    if i+4>=len(T): break
    cells=[]
    for k in range(4):
        a=T[i+k]; b=T[i+k+1]
        cells.append(note(a,(a+b)/2)); cells.append(note((a+b)/2,b))
    out[bar]=cells
json.dump(out, open('bassline.json','w'))
# print compactly, name+octave
for bar in sorted(out):
    c=out[bar]
    s=' '.join((NAMES[n%12]+str(n//12-1)) if n else '--' for n in c)
    print(f'{bar:3d}: {s}')
