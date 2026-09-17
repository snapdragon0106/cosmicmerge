import numpy as np, soundfile as sf, librosa, json

y, sr0 = sf.read('src.opus', dtype='float32')
y = y.mean(axis=1)
sr = 22050
y = librosa.resample(y, orig_sr=sr0, target_sr=sr)
np.save('y22.npy', y); 
print('dur', len(y)/sr)

# RMS envelope for structure
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=512)[0]
t = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=512)

# tempo
oenv = librosa.onset.onset_strength(y=y, sr=sr, hop_length=512)
tempo, beats = librosa.beat.beat_track(onset_envelope=oenv, sr=sr, hop_length=512, trim=False)
print('tempo(est)', float(np.atleast_1d(tempo)[0]))
tg = librosa.feature.tempogram(onset_envelope=oenv, sr=sr, hop_length=512)
ac = librosa.autocorrelate(oenv, max_size=1000)
# tempo candidates via fourier tempogram
ftg = np.abs(librosa.feature.fourier_tempogram(onset_envelope=oenv, sr=sr, hop_length=512))
freqs = librosa.fourier_tempo_frequencies(sr=sr, hop_length=512)
prof = ftg.mean(axis=1)
idx = np.argsort(prof)[::-1][:12]
print('tempo candidates:', sorted([round(float(freqs[i]),2) for i in idx if freqs[i]>50 and freqs[i]<220]))

# key via chroma
chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=512, bins_per_octave=36)
np.save('chroma.npy', chroma)
cmean = chroma.mean(axis=1)
names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
print('chroma mean:', {names[i]: round(float(cmean[i]),3) for i in np.argsort(cmean)[::-1]})

# Krumhansl-Schmuckler
maj = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88])
mnr = np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
def corr(a,b):
    a=a-a.mean(); b=b-b.mean()
    return float((a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum()))
res=[]
for i in range(12):
    res.append((corr(cmean, np.roll(maj,i)), names[i]+' major'))
    res.append((corr(cmean, np.roll(mnr,i)), names[i]+' minor'))
res.sort(reverse=True)
print('key candidates:', [(k, round(v,3)) for v,k in res[:6]])
np.save('rms.npy', rms)
