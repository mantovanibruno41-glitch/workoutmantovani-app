"""Trilha instrumental original do tutorial (gerada por código: sem licença de terceiros).
Lo-fi calmo, 84 BPM: pad quente, baixo suave, arpejo de piano e um chimbal bem baixo.
Uso: python3 music/trilha.py public/music/trilha.wav [segundos]"""
import sys, wave
import numpy as np

SR = 44100
out = sys.argv[1] if len(sys.argv) > 1 else 'trilha.wav'
SECS = float(sys.argv[2]) if len(sys.argv) > 2 else 360
BPM = 84; beat = 60 / BPM; bar = beat * 4
rng = np.random.default_rng(7)
n = int(SECS * SR); L = np.zeros(n); R = np.zeros(n)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# Am9 · Fmaj7 · C(add9) · G6  (2 compassos cada)
CH = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 69], [48, 55, 60, 62, 64], [55, 59, 62, 64, 67]]
BASS = [45, 41, 48, 43]

def add(buf, start, sig, g=1.0):
    i = int(start * SR)
    if i >= n: return
    e = min(n, i + len(sig)); buf[i:e] += sig[:e - i] * g

def pad(m, dur):
    t = np.arange(int(dur * SR)) / SR
    f = hz(m); s = np.zeros_like(t)
    for k, a in [(1, 1), (2, .28), (3, .12), (4, .05)]:
        s += a * (np.sin(2 * np.pi * f * k * t) + np.sin(2 * np.pi * f * k * 1.003 * t + 1.3)) / 2
    env = np.minimum(1, t / 1.6) * np.minimum(1, (dur - t) / 1.8).clip(0)
    return s * env * (1 + .08 * np.sin(2 * np.pi * .23 * t))

def piano(m, dur=2.2):
    t = np.arange(int(dur * SR)) / SR; f = hz(m)
    s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.2 + k * 1.3)) for k, a in [(1, 1), (2, .45), (3, .18), (4, .08)])
    return s * np.minimum(1, t / .004)

def bass(m, dur):
    t = np.arange(int(dur * SR)) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * 2 * f * t)
    return s * np.minimum(1, t / .03) * np.exp(-t * .5) * np.minimum(1, (dur - t) / .2).clip(0)

def hat(dur=.08):
    t = np.arange(int(dur * SR)) / SR
    s = rng.standard_normal(len(t)); s = np.diff(s, prepend=0)  # brilho
    return s * np.exp(-t * 60)

ARP = [0, 2, 1, 3, 4, 3, 2, 1]
t0, k = 0.0, 0
while t0 < SECS:
    c = CH[k % 4]; d = bar * 2
    for m in c[1:]:
        p = pad(m, d + 1.2); add(L, t0, p, .05); add(R, t0 + .012, p, .05)
    add(L, t0, bass(BASS[k % 4], d), .16); add(R, t0, bass(BASS[k % 4], d), .16)
    if k >= 1:  # o arpejo entra depois da introdução
        for j in range(16):
            m = c[ARP[j % 8]] + 12
            pz = piano(m); pan = .5 + .3 * np.sin(j * .9)
            add(L, t0 + j * beat / 2, pz, .07 * (1 - pan) * 2); add(R, t0 + j * beat / 2, pz, .07 * pan * 2)
    if k >= 2:
        for j in range(16):
            g = .012 if j % 2 else .02
            add(L, t0 + j * beat / 2 + .01, hat(), g); add(R, t0 + j * beat / 2, hat(), g)
    t0 += d; k += 1

# eco simples + normalização suave
for buf in (L, R):
    d = int(beat * .75 * SR); buf[d:] += buf[:-d] * .18
mx = max(np.abs(L).max(), np.abs(R).max()); L /= mx; R /= mx
fade = int(3 * SR); ramp = np.linspace(0, 1, fade)
for buf in (L, R): buf[:fade] *= ramp; buf[-fade:] *= ramp[::-1]
st = (np.stack([L, R], 1) * .7 * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
print('ok', out, SECS, 's')
