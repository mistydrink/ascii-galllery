import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import numpy as np

from engine import COLS, ROWS, W, H, CAM, cw, ch, ss, shade, part, run

TYPED = "freeze()"
MESSAGE = "stay frozen "
IRIS = [0.10, 0.45, 1.0]
IRIS_HOT = [0.55, 0.90, 1.0]
FROST = [0.88, 0.97, 1.0]
SCLERA = [0.86, 0.90, 0.96]
LID = [0.92, 0.95, 1.0]
GLOW = [0.25, 0.65, 1.0]
AURA = [0.30, 0.70, 1.0]
AURA_TIP = [0.85, 0.95, 1.0]
RING_COL = np.array([0.75, 0.92, 1.0])
ARMS = 6
TOP_SPIN = 0.55
OPEN, WAKE, BLINK1, SPIN_UP, BLINK2, CLOSE, DISSOLVE = 1.6, 2.9, 4.6, 5.1, 6.9, 8.3, 8.75

rng = np.random.default_rng(7)

GX, GY = [a.reshape(-1) for a in np.broadcast_arrays(np.linspace(-1, 1, 230)[None, :],
                                                      np.linspace(-0.42, 0.64, 90)[:, None])]
ON = GX ** 2 + GY ** 2 < 0.995
BALL = np.stack([GX[ON], GY[ON], np.sqrt(1 - GX[ON] ** 2 - GY[ON] ** 2)], -1)
LIGHT_B = shade(BALL, 0.35, 0.05, 0.25)
IRIS_R, PUPIL_R, RING_R = 0.46, 0.10, 0.30
SOFT = 0.02
BRANCHES = [(0.42, 0.34), (0.62, 0.28), (0.8, 0.18)]


def seg(px, py, x0, y0, x1, y1):
    dx, dy = x1 - x0, y1 - y0
    t = np.clip(((px - x0) * dx + (py - y0) * dy) / max(dx * dx + dy * dy, 1e-9), 0, 1)
    return np.hypot(px - x0 - t * dx, py - y0 - t * dy)


def crystal(px, py, spin, grown, burst):
    lit = np.zeros(px.shape)
    reach = RING_R + 0.06 + 0.1 * burst
    for k in range(ARMS):
        g = grown[k]
        if g <= 0:
            continue
        a = spin + 2 * math.pi * k / ARMS
        ca, sa = math.cos(a), math.sin(a)
        r0, r1 = PUPIL_R + 0.02, PUPIL_R + 0.02 + (reach - PUPIL_R) * g
        d = seg(px, py, r0 * ca, r0 * sa, r1 * ca, r1 * sa)
        w = 0.016 + 0.006 * burst
        for f, length in BRANCHES:
            if g < f:
                continue
            bl = length * (reach - PUPIL_R) * min(1, (g - f) / 0.25)
            bx, by = (r0 + (reach - PUPIL_R) * f) * ca, (r0 + (reach - PUPIL_R) * f) * sa
            for side in (-1, 1):
                b = a + side * math.pi / 3
                d = np.minimum(d, seg(px, py, bx, by, bx + bl * math.cos(b), by + bl * math.sin(b)))
        lit = np.maximum(lit, np.clip((w - d) / SOFT + 0.5, 0, 1))
    hexr = np.clip((0.01 - np.abs(np.hypot(px, py) - (PUPIL_R + 0.03))) / SOFT + 0.5, 0, 1) * min(1, sum(grown) / 2)
    return np.maximum(lit, hexr)


HALF = 1.0


def lids(x, b):
    u = np.clip(x / HALF, -1, 1)
    shut = -0.12 * (1 - u ** 2) + 0.03 * u
    top = 0.56 * (1 - u ** 2) ** 0.7 - 0.06 * u
    bot = -0.34 * (1 - u ** 2) ** 0.95 + 0.02 * u
    return shut + b * (top - shut), shut + b * (bot - shut)


LS = np.linspace(-HALF - 0.04, HALF + 0.04, 500)[:, None]
LW = np.linspace(-1, 1, 7)[None, :]
TAPER = np.clip(1 - (LS / (HALF + 0.04)) ** 2, 0, 1) ** 0.5
FLICK_S = np.linspace(0, 1, 80)[:, None]
FLICKS = [(0.78, 0.30, 0.40), (0.90, 0.26, 0.15), (0.97, 0.18, -0.05)]


def opened(t):
    b = ss(OPEN, OPEN + 1.3, t) * (1 - ss(CLOSE, CLOSE + 0.45, t))
    for at in (BLINK1, BLINK2):
        b *= 1 - ss(at - 0.2, at, t) * (1 - ss(at, at + 0.3, t))
    return float(b)


def spin_speed(t):
    up = ss(SPIN_UP, BLINK2 - 0.3, t) * (1 - ss(BLINK2, BLINK2 + 0.8, t))
    return 0.08 * ss(WAKE, WAKE + 1.5, t) + TOP_SPIN * up + 0.06 * ss(BLINK2, BLINK2 + 0.8, t)


TS = np.linspace(0, 10, 4001)
SPIN = np.concatenate([[0], np.cumsum((spin_speed(TS[1:]) + spin_speed(TS[:-1])) / 2 * np.diff(TS))])

NB = len(BALL)
JIT = rng.normal(size=(NB + 20000, 3))
PICK = rng.random(NB + 20000)
GR = np.linspace(IRIS_R - 0.02, IRIS_R + 0.22, 24)[:, None]
GA = np.linspace(0, 2 * math.pi, 240)[None, :]

SCALE = 1.15
_k = CAM / (CAM - 0.95) * min(W, H) * 0.35 * SCALE
AX, AY = [a.reshape(-1) for a in np.broadcast_arrays(((np.arange(COLS) + 0.5) * cw - W / 2)[None, :] / _k,
                                                      (H / 2 - (np.arange(ROWS) + 0.5) * ch)[:, None] / _k)]
_near = (np.abs(AX) < 1.9) & (AY > -1.0) & (AY < 1.6)
AX, AY = AX[_near], AY[_near]
A_POS = np.stack([AX, AY, np.full(AX.shape, 0.95)], -1)
A_DX, A_DY = AX, AY - 0.07
A_ANG = np.arctan2(A_DY, A_DX)
A_UP = np.clip(A_DY / (np.hypot(A_DX, A_DY) + 1e-6), 0, 1)
BURST = BLINK2 + 0.12
LOCK = WAKE + 0.25 * (ARMS - 1) + 0.6


def strength(t):
    s = 0.3 * ss(WAKE, LOCK, t) + 0.5 * ss(SPIN_UP, BLINK2 - 0.3, t)
    s += 0.6 * math.exp(-max(0, t - BURST) / 0.7) * ss(BURST - 0.1, BURST + 0.15, t)
    return s * (1 - ss(CLOSE - 0.1, CLOSE + 0.4, t))


def aura(t, b):
    k = strength(t)
    rings = [(t - at, size) for at, size in ((LOCK, 0.45), (BURST, 1.0)) if 0 <= t - at < 1.3]
    if k <= 0.01 and not rings:
        return None
    ry = 0.2 + 0.38 * b
    r = np.hypot(A_DX / 1.05, A_DY / ry)
    d = np.maximum(0, r - 1) * np.hypot(A_DX, A_DY) / np.maximum(r, 1e-6)
    shards = (0.5 + 0.5 * np.cos(A_ANG * 6 + 0.4 * np.sin(t * 0.5))) ** 6
    mist = 0.6 + 0.4 * np.sin(A_ANG * 13 - t * 0.8 + 2 * np.sin(d * 7 + t * 0.4))
    reach = 0.08 + (0.14 + 0.55 * k) * (0.35 + 0.65 * shards) * mist
    drift = 0.7 + 0.3 * np.sin(d * 16 - t * 2.2 + 2 * np.sin(A_ANG * 5))
    lum = k * 1.1 * np.exp(-d / reach) * drift * (r > 1) * (0.55 + 0.45 * shards)
    mix = np.clip(d / np.maximum(1.4 * reach, 1e-3), 0, 1)[:, None]
    col = np.array(AURA) * (1 - mix) + np.array(AURA_TIP) * mix
    for dt, size in rings:
        rad = 0.5 + 2.4 * size * dt ** 0.7
        ring = 0.7 * size * math.exp(-dt / 0.4) * np.exp(-((np.hypot(A_DX, A_DY / 0.75) - rad) / 0.05) ** 2)
        col = (col * lum[:, None] + RING_COL * ring[:, None]) / np.maximum(lum + ring, 1e-6)[:, None]
        lum = lum + ring
    top, bot = lids(AX, b)
    lum = lum * ~((AY < top + 0.05) & (AY > bot - 0.03) & (np.abs(AX) < 1.02))
    return col, lum


def blow(pos, lum, idx, t):
    j, p = JIT[idx], PICK[idx]
    tau = np.maximum(0, t - DISSOLVE - 0.25 * (pos[:, 0] + 1.1) - 0.2 * p)
    pos = pos + (0.35 * j + np.array([0.6, 0.15, 0.2])) * (tau ** 1.5)[:, None]
    keep = (tau == 0) | (p < 0.25)
    return pos, lum * keep * np.clip(1 - tau / 1.0, 0, 1), tau > 0


def scene(t):
    if t < 1.1 or t > 9.9:
        return []
    out = float(ss(1.1, 1.7, t))
    b = opened(t)
    wake = float(ss(WAKE, WAKE + 1.0, t))
    burst = float(ss(BLINK2 - 0.08, BLINK2 + 0.06, t))
    spin = -float(np.interp(t, TS, SPIN)) * 2 * math.pi
    grown = [float(ss(WAKE + 0.25 * k, WAKE + 0.25 * k + 0.9, t)) for k in range(ARMS)]
    parts = []
    kick = math.exp(-max(0, t - BURST) / 0.3) * ss(BURST - 0.05, BURST + 0.05, t)

    look_x = 0.10 * math.sin(t * 0.6) - 0.16 * ss(5.4, 5.7, t) * (1 - ss(6.2, 6.6, t))
    look_y = 0.04 * math.sin(t * 0.8)
    top, bot = lids(BALL[:, 0], b)
    idx = np.nonzero((BALL[:, 1] < top) & (BALL[:, 1] > bot) & (np.abs(BALL[:, 0]) < HALF))[0]
    pos, top = BALL[idx], top[idx]
    c, s = math.cos(look_x), math.sin(look_x)
    turn = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    c, s = math.cos(look_y), math.sin(look_y)
    turn = np.array([[1, 0, 0], [0, c, -s], [0, s, c]]) @ turn
    local = pos @ turn
    px, py = local[:, 0], local[:, 1]
    rho, ph = np.hypot(px, py), np.arctan2(py, px)
    iris = (rho < IRIS_R) & (local[:, 2] > 0)
    pupil = np.clip((PUPIL_R * (1.3 - 0.35 * wake - 0.3 * kick) - rho) / SOFT + 0.5, 0, 1)
    blur = spin_speed(t) * 2 * math.pi / 30
    frost = np.mean([crystal(px, py, spin + blur * i / 4, grown, burst) for i in range(3)], 0) * iris
    hot = ss(PUPIL_R + 0.14, PUPIL_R, rho)
    col = np.where(iris[:, None], np.array(IRIS) + hot[:, None] * (np.array(IRIS_HOT) - IRIS), SCLERA)
    col = col * (1 - frost[:, None]) + np.array(FROST) * frost[:, None]
    pulse = 1 + 0.1 * math.sin(t * 2.0) * wake
    lum = LIGHT_B[idx]
    fibres = 0.82 + 0.18 * np.cos(ph * 30 + 2 * np.sin(ph * 6 + rho * 9)) ** 2
    edge = ss(IRIS_R - 0.07, IRIS_R, rho)
    lum = np.where(iris, lum * fibres * (0.7 - 0.4 * edge) * pulse,
                   lum * 0.42 * (1 - 0.5 * ss(0.5, 1.0, rho)))
    lum = np.minimum(lum, 0.72)
    lum = np.maximum(lum, frost * (0.62 + 0.3 * burst))
    lum = lum * (1 - pupil)
    lum = lum * (0.35 + 0.65 * ss(0, 0.16, top - pos[:, 1]))
    pos, lum, let = blow(pos, lum * out, idx, t)
    parts.append(part(pos, col, lum, letters=let))

    top, bot = lids(LS, b)
    up = np.stack(np.broadcast_arrays(LS, top + LW * 0.02 * TAPER + 0.02, 1.15 + 0 * LW), -1)
    lo = np.stack(np.broadcast_arrays(LS, bot - LW * 0.012 * TAPER - 0.01, 1.15 + 0 * LW), -1)
    crease = np.stack(np.broadcast_arrays(LS * 0.92, 0.12 + 0.56 * np.clip(1 - (LS / HALF) ** 2, 0, 1) ** 0.6
                                          - 0.06 * LS + LW * 0.006 + 0.08 * b, 1.1 + 0 * LW), -1)
    lp = np.concatenate([up.reshape(-1, 3), lo.reshape(-1, 3), crease.reshape(-1, 3)])
    ll = np.concatenate([np.broadcast_to(0.4 + 0.3 * TAPER, up.shape[:2]).reshape(-1),
                         np.broadcast_to(0.15 + 0.15 * TAPER, lo.shape[:2]).reshape(-1),
                         np.broadcast_to(0.18 * TAPER * (0.3 + 0.7 * b), crease.shape[:2]).reshape(-1)])
    for x0, length, bend in FLICKS:
        y0 = lids(np.array(x0), b)[0]
        fs = FLICK_S
        fx = x0 + fs * length * (0.9 - 0.3 * b)
        fy = y0 + 0.02 + fs * length * (bend * b + 0.15) - 0.05 * fs ** 2
        fl = np.stack(np.broadcast_arrays(fx, fy + LW[:, :3] * 0.008 * (1 - fs), 1.15 + 0 * fs), -1)
        lp = np.concatenate([lp, fl.reshape(-1, 3)])
        ll = np.concatenate([ll, np.broadcast_to(0.7 * (1 - fs) ** 0.7, fl.shape[:2]).reshape(-1)])
    lp, ll, let = blow(lp, ll * out, NB + np.arange(len(lp)), t)
    parts.append(part(lp, LID, ll, letters=let))

    flare = wake * b * (0.35 + 0.9 * ss(SPIN_UP, BLINK2 - 0.3, t) * (1 - ss(BLINK2, BLINK2 + 1.0, t)))
    flare *= 1 - ss(DISSOLVE - 0.4, DISSOLVE, t)
    gx, gy = GR * np.cos(GA) + 0.9 * look_x, GR * np.sin(GA)
    top, bot = lids(gx, b)
    gp = np.stack(np.broadcast_arrays(gx, gy, 1.0 + 0 * gx), -1).reshape(-1, 3)
    gl = (flare * 0.03 * np.exp(-((GR - IRIS_R) / 0.08) ** 2) * ((gy < top) & (gy > bot))).reshape(-1)
    parts.append(part(gp, GLOW, gl, glow=True))

    a = aura(t, b)
    if a is not None:
        parts.append(part(A_POS, a[0], a[1], glow=True))
    return parts


if __name__ == "__main__":
    run(scene, TYPED, MESSAGE, "frost", scale=SCALE, glitch_until=0, ramp=" .:-~+*oxO#@")
