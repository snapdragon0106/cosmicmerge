import numpy as np, librosa
sr=22050; hop=512
bt=np.load('beats.npy'); f0=np.load('f0bass.npy')
NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
t=librosa.frames_to_time(np.arange(len(f0)), sr=sr, hop_length=hop)
pc=np.full(len(f0),-1); ok=~np.isnan(f0)
pc[ok]=np.round(librosa.hz_to_midi(f0[ok])).astype(int)%12
# median filter to remove blips
import scipy.ndimage as ndi
pcf=pc.copy()
for i in range(3,len(pc)-3):
    w=pc[i-3:i+4]; w=w[w>=0]
    if len(w): pcf[i]=np.bincount(w,minlength=12).argmax()
# change times: require stable 5 frames before/after
ch=[]
for i in range(6,len(pcf)-6):
    a=pcf[i-5:i]; b=pcf[i:i+5]
    if len(set(a))==1 and len(set(b))==1 and a[0]!=b[0] and a[0]>=0 and b[0]>=0:
        if not ch or t[i]-ch[-1][0] > 0.25:
            ch.append((t[i], NAMES[a[0]], NAMES[b[0]]))
print('bass changes detected:', len(ch))

per=float(np.median(np.diff(bt)))
def phase(tc, off):
    i=np.searchsorted(bt,tc)-1
    i=max(0,min(i,len(bt)-2))
    fr=(tc-bt[i])/(bt[i+1]-bt[i])
    return ((i-off)%4)+fr
for off in range(4):
    ph=np.array([phase(c[0],off) for c in ch])
    h,_=np.histogram(ph,bins=16,range=(0,4))
    print(f'off{off}: ' + ' '.join(f'{v:3d}' for v in h) + f'   (bins of 1/4 beat, beat1..beat4)')
# absolute phase histogram (independent of off)
ph0=np.array([phase(c[0],0) for c in ch])
print('\nfine phase within 4-beat frame (off0), 1/8-beat bins:')
h,_=np.histogram(ph0,bins=32,range=(0,4))
for i,v in enumerate(h):
    print(f'  beat {1+i/8:5.3f} {"#"*int(v/max(h.max(),1)*50)} {v}')
