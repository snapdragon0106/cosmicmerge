import numpy as np, soundfile as sf, librosa
y2,sr0=sf.read('src.opus',dtype='float32')
sr=22050
L=librosa.resample(y2[:,0],orig_sr=sr0,target_sr=sr)
R=librosa.resample(y2[:,1],orig_sr=sr0,target_sr=sr)
mid=(L+R)/2; side=(L-R)/2
def band_rms(x,lo,hi):
    S=np.abs(librosa.stft(x,n_fft=2048,hop_length=1024))
    f=librosa.fft_frequencies(sr=sr,n_fft=2048); m=(f>=lo)&(f<=hi)
    return np.sqrt((S[m]**2).mean(axis=0))
vm=band_rms(mid,250,4000); vs=band_rms(side,250,4000)
t=librosa.frames_to_time(np.arange(len(vm)),sr=sr,hop_length=1024)
voc=np.maximum(vm-1.35*vs,0)
voc=voc/voc.max()
T=np.load('Tgrid.npy')
print('bar   time    vocal-activity')
prev=None
for bar in range(1,173):
    i=(bar-1)*4
    if i+4>=len(T): break
    m=(t>=T[i])&(t<T[i+4])
    v=float(voc[m].mean()) if m.sum() else 0
    flag='VOC ' if v>0.20 else ('~   ' if v>0.11 else '    ')
    if bar%1==0:
        print(f'{bar:3d} {int(T[i]//60)}:{T[i]%60:05.2f} {flag}{"#"*int(v*50)} {v:.3f}')
