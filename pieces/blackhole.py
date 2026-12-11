import math
import os
import sys

os.environ.setdefault("ASCII_W", "1280")
os.environ.setdefault("ASCII_H", "720")
os.environ.setdefault("ASCII_FONT", "8")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import numpy as np

from engine import ss, part, run

TYPED = "collapse()"
MESSAGE = "event horizon "
DURATION = 12.0
RS = 0.42
RIN, ROUT = RS * 1.7, RS * 6.2
TILT = math.radians(13)
STAR_R = 0.6
COLLAPSE, FORM, SWALLOW = 3.2, 4.0, 10.0

rng = np.random.default_rng(42)

ND = 70000
DU = rng.random(ND) ** 1.6
DR = RIN + (ROUT - RIN) * DU
DT0 = rng.random(ND) * 2 * math.pi
DH = rng.random(ND)
DY = rng.normal(size=ND) * 0.012 * (DR / RIN)

TEMP = np.array([[1.0, 0.97, 0.9], [1.0, 0.82, 0.5], [1.0, 0.5, 0.16], [0.85, 0.2, 0.05], [0.45, 0.06, 0.03]])


def temp(u):
    u = np.clip(u, 0, 1) * (len(TEMP) - 1)
    i = np.minimum(u.astype(int), len(TEMP) - 2)
    f = (u - i)[:, None]
    return TEMP[i] * (1 - f) + TEMP[i + 1] * f


NS = 9000
_k = np.arange(NS) + 0.5
_phi = np.arccos(1 - 2 * _k / NS)
_th = math.pi * (1 + 5 ** 0.5) * _k
SPH = np.stack([np.sin(_phi) * np.cos(_th), np.cos(_phi), np.sin(_phi) * np.sin(_th)], -1)
GRAN = rng.random(NS)

NB = 1600
BX = rng.uniform(-2.7, 2.7, NB)
BY = rng.uniform(-1.5, 1.5, NB)
BL = rng.random(NB) ** 3
BP = rng.random(NB) * 6.28
BC = np.where(rng.random(NB)[:, None] < 0.3, np.array([0.7, 0.8, 1.0]), np.array([1.0, 0.92, 0.85]))

JN = 5000
JY = rng.random(JN)
JS = rng.choice([-1.0, 1.0], JN)
JX = rng.normal(size=JN) * 0.02
JP = rng.random(JN) * 6.28


def stars(t):
    hole = ss(COLLAPSE + 0.2, COLLAPSE + 0.6, t)
    x, y = BX.copy(), BY.copy()
    r = np.hypot(x, y) + 1e-6
    push = 1 + hole * (RS * 1.6) ** 2 / r ** 2
    x, y = x * push, y * push
    lum = BL * (0.6 + 0.4 * np.sin(t * 2.2 + BP)) * 0.55
    lum = lum * (np.hypot(x, y) > RS * 1.3 * hole)
    return part(np.stack([x, y, np.full(NB, -2.0)], -1), BC, lum, glow=True)


def star(t):
    grow = ss(1.1, 1.9, t)
    crush = 1 - ss(COLLAPSE - 0.35, COLLAPSE, t)
    rad = STAR_R * grow * crush * (1 + 0.03 * math.sin(t * 7) * ss(2.2, 2.8, t))
    if rad <= 0.004:
        return []
    yaw = t * 0.35
    c, s = math.cos(yaw), math.sin(yaw)
    p = SPH @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]).T
    mu = np.clip(p[:, 2], 0, 1)
    boil = 0.75 + 0.25 * np.sin(GRAN * 40 + t * 3 + p[:, 1] * 9)
    lum = (0.35 + 0.65 * mu ** 0.6) * boil * (p[:, 2] > -0.05)
    heat = 1 - ss(COLLAPSE - 0.5, COLLAPSE, t)
    col = np.array([1.0, 0.86, 0.6]) * heat + np.array([0.75, 0.88, 1.0]) * (1 - heat)
    out = [part(p * rad, col, np.clip(lum * 0.86, 0, 0.92))]
    corona = 0.06 * grow * crush
    out.append(part(p * rad * 1.25, col, np.full(NS, corona * 0.12), glow=True))
    return out


def flash(t):
    out = []
    dt = t - COLLAPSE
    if 0 <= dt < 1.6:
        a = rng.normal(size=(2400, 2)) * 0.12
        out.append(part(np.c_[a, np.zeros(2400)], [0.85, 0.92, 1.0], np.full(2400, 0.25 * math.exp(-dt / 0.18)), glow=True))
        ang = np.linspace(0, 2 * math.pi, 1400)
        rad = 0.15 + 2.6 * dt ** 0.75
        ring = np.c_[rad * np.cos(ang), rad * np.sin(ang) * 0.92, np.zeros(1400)]
        out.append(part(ring, [0.45, 0.72, 1.0], np.full(1400, 0.5 * math.exp(-dt / 0.55)), glow=True))
    return out


def disk(t):
    form = ss(FORM + DH * 1.6, FORM + 1.2 + DH * 1.6, t)
    if form.max() <= 0:
        return []
    omega = 1.5 * (RIN / DR) ** 1.5
    th = DT0 + omega * t * 2.2 - (1 - form) * 4.5
    r = DR * (1 + 2.2 * (1 - form) ** 2)
    eat = ss(SWALLOW + DH * 0.6, SWALLOW + 1.0 + DH * 0.6, t)
    r = RS * 0.85 + (r - RS * 0.85) * (1 - eat)
    th = th + eat * 6
    x, z = r * np.cos(th), r * np.sin(th)
    y = DY
    ct, st = math.cos(TILT), math.sin(TILT)
    Y, Z = y * ct - z * st, y * st + z * ct
    toward = np.cos(th) * ct
    dop = np.clip(1 + 0.45 * toward, 0.55, 1.6)
    u = (r - RIN) / (ROUT - RIN)
    swirl = 0.5 + 0.5 * np.sin(th * 3 - np.log(r / RIN) * 9 + t * 0.6 + DH * 2)
    fine = 0.75 + 0.25 * np.sin(th * 17 + DH * 40 - np.log(r / RIN) * 31)
    lum = (1.25 - 0.8 * np.clip(u, 0, 1) ** 0.7) * (0.45 + 0.55 * swirl) * fine * dop
    lum = lum * form * (1 - ss(SWALLOW + 1.2, SWALLOW + 1.6, t))
    col = temp(u * 1.05 - (dop - 1) * 0.35)
    col = col * (1 + 0.25 * (dop[:, None] - 1) * np.array([-0.3, 0.05, 0.6]))
    raw = lum
    hidden = (Z < 0) & (np.hypot(x, Y) < RS * 1.02)
    lum = lum * ~hidden
    flying = eat > 0.25
    pos = np.stack([x, Y, Z], -1)
    out = [part(pos, np.clip(col, 0, 1), np.clip(lum * 0.82, 0, 0.95), letters=flying)]
    out.append(part(pos[::5], np.clip(col[::5], 0, 1), lum[::5] * 0.05, glow=True))
    ring_r = RS * (1.1 + 1.25 * np.clip(u, 0, 1) ** 0.85)
    back = np.sin(th) < 0
    a = np.arccos(np.clip(np.cos(th), -1, 1))
    lx = ring_r * np.cos(a)
    ly = ring_r * np.sin(a)
    lens = raw * (1 - 0.5 * np.clip(u, 0, 1)) * back
    lpos = np.concatenate([np.stack([lx, ly, np.full(ND, -0.03)], -1), np.stack([lx, -ly * 0.92, np.full(ND, -0.03)], -1)])
    lcol = np.clip(np.concatenate([col, col * 0.9]), 0, 1)
    llum = np.concatenate([np.clip(lens * 0.9, 0, 0.9), np.clip(lens * 0.5, 0, 0.9)])
    out.append(part(lpos, lcol, llum, letters=np.concatenate([flying, flying])))
    return out


def photon(t):
    k = ss(FORM, FORM + 1.5, t) * (1 - ss(SWALLOW + 1.2, SWALLOW + 1.7, t))
    if k <= 0:
        return []
    ang = np.linspace(0, 2 * math.pi, 1800)
    wob = 1 + 0.01 * np.sin(ang * 5 + t * 3)
    p = np.c_[RS * 1.05 * wob * np.cos(ang), RS * 1.05 * wob * np.sin(ang), np.full(1800, -0.01)]
    side = 0.65 + 0.35 * np.cos(ang)
    return [part(p, [1.0, 0.9, 0.75], np.full(1800, 0.0) + 0.12 * k * side, glow=True),
            part(p, [1.0, 0.95, 0.85], 0.7 * k * side)]


def jets(t):
    k = ss(6.0, 7.2, t) * (1 - ss(SWALLOW, SWALLOW + 0.8, t))
    if k <= 0:
        return []
    h = RS * 1.1 + JY ** 1.4 * 1.4
    flick = 0.6 + 0.4 * np.sin(JP + t * 9 - JY * 14)
    x = JX * (1 + JY * 3) + 0.03 * np.sin(JY * 8 + t * 2)
    p = np.stack([x, JS * h * math.cos(TILT), -JS * h * math.sin(TILT)], -1)
    lum = k * 0.05 * flick * (1 - JY) ** 1.5
    return [part(p, [0.55, 0.78, 1.0], lum, glow=True)]


def finale(t):
    dt = t - (SWALLOW + 1.25)
    if dt < 0 or dt > 1.2:
        return []
    a = rng.normal(size=(3000, 2)) * (0.05 + dt * 0.6)
    return [part(np.c_[a, np.zeros(3000)], [1.0, 0.9, 0.8], np.full(3000, 0.18 * math.exp(-dt / 0.25)), glow=True)]


def scene(t):
    if t < 1.0:
        return []
    out = [stars(t)]
    out += star(t)
    out += flash(t)
    out += disk(t)
    out += photon(t)
    out += jets(t)
    out += finale(t)
    return out


if __name__ == "__main__":
    run(scene, TYPED, MESSAGE, "blackhole", duration=DURATION, scale=1.0, glitch_until=2.6,
        ramp=" .:-=+*xo%#&@")
