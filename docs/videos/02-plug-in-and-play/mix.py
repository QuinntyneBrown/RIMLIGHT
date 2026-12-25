"""Arranges the score, places narration, synthesises effects and writes the master mix (needs numpy)."""
import json, os, subprocess, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + "/../../..")
W = ROOT + "/.cache/video/02-plug-in-and-play"; MUS = ROOT + "/frontend/public/music/lemme-see-yo-hands-"
SR, BAR, BEAT, LEN = 48000, 2.5, .625, 140.0
N = int(SR * LEN); rng = np.random.default_rng(7)
def load(p, ch=2):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()
def onepole(x, hz, high=False):
    """FFT-domain gentle filter, zero phase."""
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / (1 + (f / hz) ** 4) if not high else (f / hz) ** 4 / (1 + (f / hz) ** 4)
    return np.fft.irfft(X * (g[:, None] if x.ndim > 1 else g), len(x), axis=0).astype(np.float32)
def add(buf, x, t, g=1., pan=0.):
    if x.ndim == 1: x = np.stack([x * min(1, 1 - pan), x * min(1, 1 + pan)], 1)
    i = int(t * SR); n = min(len(x), N - i)
    if n > 0: buf[i:i + n] += x[:n] * g

# ---- score: (piece, first bar, bars, timeline bar) ----
pieces = {k: load(MUS + v)[int(.24 * SR):] for k, v in dict(v1="01.b6f88b.mp3", h1="02.6d504d.mp3", br="03.44bc7e.mp3", h2="04.d2a9ea.mp3", v2="05.0d352a.mp3").items()}
arr = [("br", 0, 3, 0), ("h1", 0, 8, 3), ("v1", 0, 8, 11), ("br", 0, 7, 19), ("v2", 0, 5, 26), ("br", 5, 2, 31), ("h2", 0, 8, 33), ("v2", 0, 5, 41), ("h1", 0, 8, 46), ("h2", 0, 1, 54)]
music = np.zeros((N, 2), np.float32); fade = int(.012 * SR)
for p, a, n, at in arr:
    s = pieces[p][int(a * BAR * SR):int((a + n) * BAR * SR) + fade].copy()
    r = np.linspace(0, 1, fade)[:, None]; s[:fade] *= r; s[-fade:] *= r[::-1]; add(music, s, at * BAR - 0)
t = np.arange(N) / SR
def curve(*pts): return np.interp(t, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)[:, None]
low = onepole(music, 260); mid = onepole(music, 1400)
k = curve((0, 0), (5.2, .15), (7.2, 1), (7.5, 1), (140, 1)); m2 = curve((0, 0), (3, .5), (7.4, .2), (7.5, 0), (77.4, 0), (77.6, .9), (81.7, .9), (82.49, 1), (82.5, 0), (140, 0))
music = (music * k + low * (1 - k) * 1.2) * (1 - m2) + mid * m2
music *= curve((0, 0), (1.5, .8), (6.9, 1), (7.0, .0), (7.49, 0), (7.5, 1), (81.75, 1), (81.8, 0), (82.49, 0), (82.5, 1), (134.9, 1), (135.0, 1), (137.5, 0), (140, 0))

# ---- narration ----
place = [(0, .7), (1, 10.0), (2, 20.0), (3, 30.1), (4, 35.0), (5, 47.6), (6, 60.1), (7, 65.2), (8, 77.7), ("9a", 85.2), ("9b", 88.2), (10, 95.3), (11, 100.2), (12, 105.1), (13, 115.9), (14, 128.4)]
vo = np.zeros((N, 2), np.float32)
def voice(i):
    x = load(f"{W}/vo/{int(str(i)[:1] if str(i)[-1] in 'ab' else i):02d}.wav", 1)[:, 0]
    x = onepole(x, 75, True); x = x + .25 * onepole(x, 3500, True)     # rumble out, presence in
    rms = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)); x *= .115 / rms
    env = np.sqrt(np.convolve(x * x, np.ones(960) / 960, "same") + 1e-9); x *= np.minimum(1, (.12 / np.maximum(env, 1e-4)) ** .45) # gentle compression
    if i == "9a": x = x[:int(1.98 * SR)]
    if i == "9b": x = x[int(1.98 * SR):]
    e = int(.008 * SR); x[:e] *= np.linspace(0, 1, e); x[-e:] *= np.linspace(1, 0, e)
    return x
words = []
for i, at in place: v = voice(i); add(vo, v, at); words.append([str(i), at, at + len(v) / SR])
room = np.zeros(int(.5 * SR), np.float32); d = len(room); room[:] = rng.normal(0, 1, d) * np.exp(-np.arange(d) / SR * 13); room = onepole(room, 5000)
wet = np.fft.irfft(np.fft.rfft(vo[:, 0], N + d) * np.fft.rfft(room, N + d), N + d)[:N].astype(np.float32)
vo += np.stack([wet, np.roll(wet, 420)], 1) * .012

# ---- effects ----
fx = np.zeros((N, 2), np.float32)
def noise(d): return rng.normal(0, 1, int(d * SR)).astype(np.float32)
def tt(d): return np.arange(int(d * SR)) / SR
def whoosh(d=.7, lo=300, hi=5000, peak=.6):
    x = noise(d); T = tt(d) / d; e = np.where(T < peak, (T / peak) ** 2.5, ((1 - T) / (1 - peak)) ** 1.6)
    out = np.zeros_like(x); bands = np.geomspace(lo, hi, 7)
    for j, b in enumerate(bands): out += (onepole(x, b * 1.5) - onepole(x, b * .7)) * np.exp(-((np.abs(T - peak) * 6 + j - 6) / 1.8) ** 2 * .5)
    return out * e * .9
def boom(d=1.6, f=48): T = tt(d); return (np.sin(2 * np.pi * (f * T + 60 / 9 * (1 - np.exp(-9 * T)))) * np.exp(-T * 2.6) * .9 + onepole(noise(d), 900) * np.exp(-T * 14) * .7).astype(np.float32)
def click(f=2400, d=.05, k=110): T = tt(d); return (np.sin(2 * np.pi * f * T) * np.exp(-T * k) * .5 + onepole(noise(d), 1500, True) * np.exp(-T * k * 1.6) * .35).astype(np.float32)
def clunk(f=130, d=.35): T = tt(d); return (np.sin(2 * np.pi * f * T * (1 - .25 * T)) * np.exp(-T * 20) + click(1700, d, 70) + np.sin(2 * np.pi * f * 5.3 * T) * np.exp(-T * 45) * .4).astype(np.float32)
def tone(f, d=.9, k=5): T = tt(d); return (sum(np.sin(2 * np.pi * f * h * T) * a for h, a in ((1, 1), (2, .3), (3, .12))) * np.exp(-T * k) * np.minimum(1, T * 200) * .4).astype(np.float32)
def riser(d): T = tt(d); return (onepole(noise(d), 2500, True) * (T / d) ** 3 * .35 + np.sin(2 * np.pi * (110 * T + 220 / d * T ** 2 / 2)) * (T / d) ** 3 * .16).astype(np.float32)
def buzz(d): T = tt(d); return (np.sign(np.sin(2 * np.pi * 60 * T)) * np.exp(-T * 9) * .12 + onepole(noise(d), 3000, True) * np.exp(-T * 25) * .3).astype(np.float32)
F = lambda x, at, g=1, pan=0: add(fx, x, at, g, pan)
for at, p in ((1.2, -.6), (2.45, .6), (4.35, 0)): F(clunk(90, .5), at, .55, p); F(buzz(.4), at, .6, p)
F(riser(2.0), 5.0, .9); F(boom(2.4, 42), 7.5, 1.0); F(whoosh(.8), 9.45, .5)
F(whoosh(1.5, 150, 1800, .5), 10.9, .8); F(tone(311, 1.6, 3), 11.3, .22); F(whoosh(.8), 12.6, .6); F(whoosh(.55, 400, 6000), 14.7, .4, .5); F(whoosh(.55, 400, 6000), 14.95, .4, .7)
F(whoosh(.9, 200, 3000), 20.15, .55); F(whoosh(.5, 900, 7000), 21.45, .45); F(clunk(210), 21.6, .4); F(whoosh(.6), 22.0, .35, -.5)
F(clunk(170), 24.38, .75, .15); F(click(3100), 24.4, .6); F(clunk(185), 25.63, .75, -.15); F(click(3300), 25.65, .6); F(whoosh(.7, 300, 3500), 27.5, .45); F(clunk(150), 28.85, 1.0); F(click(2500, .06), 28.86, .9)
F(clunk(240, .2), 31.7, .45); F(tone(523, 1.3, 3.4), 32.75, .38); F(tone(784, 1.5, 3), 32.87, .34); F(boom(1.2, 55), 32.75, .35)
F(whoosh(.9), 34.6, .5); F(clunk(260, .2), 39.85, .6)
for q in range(8): F(tone(1175, .12, 32), 41.32 + q / 3.4, .13, (-1) ** q * .3)
F(whoosh(1.4, 150, 2500), 43.9, .45); F(whoosh(1.4, 200, 5000, .8), 47.7, .7)
for at in (50.0, 51.45, 52.6, 57.35): F(click(2800), at, .75)
F(tone(880, .5, 9), 55.0, .2); F(tone(587, .8, 5), 58.3, .3); F(tone(880, 1.1, 4), 58.45, .32); F(whoosh(.7), 59.65, .5)
F(tone(659, 1.6, 2.6), 62.62, .4); F(tone(988, 1.8, 2.4), 62.74, .36); F(boom(1.8, 46), 62.62, .6); F(whoosh(.7), 64.6, .5)
import math
for a, b, n in ((68.4, 70.3, 27), (72.0, 73.3, 30), (74.0, 74.9, 14)):
    for q in range(n): F(click(rng.uniform(1700, 2700), .035, 150), a + (b - a) * q / n + rng.uniform(-.012, .012), rng.uniform(.28, .5), rng.uniform(-.2, .2))
for at in (70.45, 73.45, 75.05): F(clunk(300, .12), at, .5)
F(whoosh(.8), 77.0, .5); F(click(2800), 78.85, .8); F(tone(988, .8, 6), 81.23, .28)
F(clunk(80, .8), 82.5, 1.1); F(boom(2.6, 40), 82.5, 1.0); F(buzz(.7), 82.5, .9)
for at in (86.75, 88.3, 90.0, 91.9): F(whoosh(.5, 400, 6500, .7), at - .33, .55); F(clunk(220, .15), at - .02, .4)
F(whoosh(.8), 94.5, .5)
hits = [100, 102.5, 105, 110]
for at in hits: F(whoosh(.5, 400, 6500, .7), at - .35, .5)
for at in (100.95, 102.95 + .4, 106.46, 111.4): F(clunk(330, .1), at, .4)
def swish(): T = tt(.4); return onepole(noise(.4), 2600, True) * np.sin(np.pi * np.minimum(1, T / .4)) ** 2 * .5
F(swish(), 108.42, .9, .3)
F(boom(2.0, 44), 112.5, 1.0); F(riser(1.6), 113.4, .7); F(boom(2.4, 42), 115.0, .8)
for q in range(16): F(click(1500, .06, 60), 116 + q * BEAT / 4 * 0 + q * .0, 0)
for at in (120.625, 121.875, 123.125, 124.375, 125.3, 125.92, 126.55, 127.1): F(boom(.9, 50), at, .5)
F(riser(1.2), 126.3, .8); F(boom(3, 40), 127.5, 1.1); F(boom(3.2, 38), 135.0, .9)

# ---- mix ----
env = np.abs(vo).max(1); win = int(.03 * SR); env = np.convolve(env, np.ones(win) / win, "same")
gate = (env > .012).astype(np.float32)
def smooth(x, up, down, hop=480):
    y = np.empty(len(x) // hop + 1, np.float32); v = 0
    for i in range(len(y)):
        s = x[min(i * hop, len(x) - 1)]; v += (s - v) * (1 - np.exp(-hop / SR / (up if s > v else down))); y[i] = v
    return np.interp(np.arange(len(x)), np.arange(len(y)) * hop, y).astype(np.float32)
duck = smooth(gate, .05, .38)[:, None]
music = music / np.sqrt(np.mean(music[int(83 * SR):int(100 * SR)] ** 2)) * .102
body = onepole(onepole(music, 350, True), 4200)                      # carve only the speech band
music = music * (1 - .64 * duck) - body * duck * .2
fx = np.tanh(fx * .9) * .27 * (1 - .5 * duck)
mix = music + vo * 1.32 + fx
mix = np.tanh(mix * 1.15) / 1.15
import wave
raw = f"{W}/mix-raw.wav"
with wave.open(raw, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())
probe = subprocess.run(["ffmpeg", "-i", raw, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
loud = float(probe.rsplit("I:", 1)[1].split("LUFS")[0])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"volume={-14 - loud:.2f}dB,aresample=192000,alimiter=limit=0.82:level=false:attack=2:release=60,aresample=48000", "-ar", "48000", W + "/mix.wav"], check=True)
json.dump(words, open(W + "/words.json", "w"))
def rms(x, a, b): return round(float(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1)
for a, b in ((1, 5), (10.3, 17), (20.3, 28), (48, 57), (66, 75), (105.5, 111)): print(a, "voice", rms(vo, a, b), "bed", rms(music + fx, a, b))
