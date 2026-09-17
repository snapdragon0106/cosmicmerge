import numpy as np, librosa, json
y=np.load('y22.npy'); sr=22050; hop=512

oenv = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
# force tempo near 161.5
tempo, beats = librosa.beat.beat_track(onset_envelope=oenv, sr=sr, hop_length=hop, start_bpm=161.5, trim=False)
bt = librosa.frames_to_time(beats, sr=sr, hop_length=hop)
print('tempo', float(np.atleast_1d(tempo)[0]), 'n_beats', len(bt))
ibi = np.diff(bt)
print('median IBI', round(float(np.median(ibi)),4), '-> bpm', round(60/float(np.median(ibi)),2))
np.save('beats.npy', bt)

# structure: MFCC + chroma self-similarity, agglomerative segmentation
mfcc = librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=20)
chroma = np.load('chroma.npy')
rms = librosa.feature.rms(y=y, hop_length=hop, frame_length=2048)[0]
Msync = librosa.util.sync(mfcc, beats, aggregate=np.median)
Csync = librosa.util.sync(chroma, beats, aggregate=np.median)
Rsync = librosa.util.sync(rms[None,:], beats, aggregate=np.median)[0]
feat = np.vstack([librosa.util.normalize(Msync,axis=0), librosa.util.normalize(Csync,axis=0)])
for k in (6,8,10,12):
    bounds = librosa.segment.agglomerative(feat, k)
    bt_b = bt[np.clip(bounds,0,len(bt)-1)]
    print(f'k={k}:', [f'{x:.1f}' for x in bt_b])

# energy profile every 2s for eyeballing sections
print('\n--- RMS per 2s ---')
t = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
for s in range(0,266,2):
    m = (t>=s)&(t<s+2)
    if m.sum()==0: continue
    v = float(rms[m].mean())
    print(f'{s//60}:{s%60:02d} {v:.4f} ' + '#'*int(v*400))
