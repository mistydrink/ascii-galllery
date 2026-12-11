import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import numpy as np

from engine import ss, part, run

TYPED = "rose()"
MESSAGE = "for you "
ELEV = math.radians(50)
LIGHT = np.array([-0.45, -0.75, 0.9])
BLOW_START = 7.6
LIFT = -0.17

LAYERS = [
    (7, 1.00, 0.40, 84, 2.0, 5.0, 0.85, 0.00, 1.00),
    (6, 0.86, 0.38, 66, 2.3, 5.3, 0.65, math.pi / 7, 0.97),
    (6, 0.72, 0.36, 48, 2.6, 5.6, 0.45, 0.25, 0.93),
    (5, 0.58, 0.34, 32, 2.9, 5.9, 0.28, 0.80, 0.90),
    (5, 0.46, 0.32, 19, 3.1, 6.1, 0.12, 1.30, 0.86),
    (4, 0.34, 0.30, 9, 3.3, 6.3, 0.02, 0.40, 0.82),
    (3, 0.24, 0.28, 3, 3.5, 6.5, 0.00, 1.90, 0.78),
]

rng = np.random.default_rng(23)
U, V = 60, 41
uu = np.linspace(0, 1, U)[None, :, None]
vv = np.linspace(-1, 1, V)[None, None, :]

pet = {k: [] for k in ("theta", "L", "W", "open", "t0", "t1", "curl", "tint", "delay")}
for li, (n, L, Wd, op, t0, t1, curl, az, tint) in enumerate(LAYERS):
    for k in range(n):
        pet["theta"].append(az + 2 * math.pi * k / n + rng.uniform(-0.1, 0.1))
        pet["L"].append(L * rng.uniform(0.94, 1.06))
        pet["W"].append(Wd)
        pet["open"].append(math.radians(op))
        pet["t0"].append(t0 + rng.uniform(-0.1, 0.1))
        pet["t1"].append(t1)
        pet["curl"].append(curl)
        pet["tint"].append(tint * rng.uniform(0.85, 1.08))
        pet["delay"].append(BLOW_START + 0.2 * li + rng.uniform(0, 0.35))
pet = {k: np.array(v) for k, v in pet.items()}
P = len(pet["theta"])
NPET = P * U * V

JIT = rng.normal(size=(NPET, 3)) * np.array([0.6, 0.6, 0.9])
PID = rng.integers(0, 10_000, NPET)

STOPS = np.array([[0.40, 0.01, 0.05], [0.80, 0.03, 0.10], [0.98, 0.10, 0.16], [1.00, 0.34, 0.36]])
cu = np.linspace(0, 1, U) * (len(STOPS) - 1)
i0 = np.minimum(cu.astype(int), len(STOPS) - 2)
fr = (cu - i0)[:, None]
UCOL = STOPS[i0] * (1 - fr) + STOPS[i0 + 1] * fr
PCOL = (UCOL[None, :, None, :] * pet["tint"][:, None, None, None] * np.ones((1, 1, V, 1))).reshape(-1, 3)

AO = ((0.22 + 0.78 * np.linspace(0, 1, U) ** 0.9)[None, :, None]
      * (1 - 0.35 * np.abs(np.linspace(-1, 1, V)) ** 3)[None, None, :]
      * np.ones((P, 1, 1))).reshape(-1)

CAM_D = np.array([0.0, -math.cos(ELEV), math.sin(ELEV)])
CAM_UP = np.array([0.0, math.sin(ELEV), math.cos(ELEV)])
LIGHT_N = LIGHT / np.linalg.norm(LIGHT)
HALF = (LIGHT_N + CAM_D) / np.linalg.norm(LIGHT_N + CAM_D)
WIND = np.array([1.7, 0.0, 0.75])


def petals(t):
    prog = ss(pet["t0"], pet["t1"], t)
    alpha = np.radians(4) + (pet["open"] - np.radians(4)) * prog
    phi = alpha[:, None, None] * (0.25 + 0.75 * uu) + (pet["curl"] * prog)[:, None, None] * uu ** 2
    du = 1 / (U - 1)
    Lr = pet["L"][:, None, None]
    rho = np.cumsum(np.sin(phi), axis=1) * du * Lr
    z = np.cumsum(np.cos(phi), axis=1) * du * Lr
    w = pet["W"][:, None, None] * np.sin(np.pi * uu ** 1.3) ** 0.6
    off_t = vv * w
    off_n = 0.75 * vv ** 2 * w
    R = 0.03 + rho - off_n * np.cos(phi)
    Z = z + off_n * np.sin(phi)
    th = pet["theta"][:, None, None]
    x = R * np.cos(th) - off_t * np.sin(th)
    y = R * np.sin(th) + off_t * np.cos(th)
    pts = np.stack(np.broadcast_arrays(x, y, Z), axis=-1)
    n = np.cross(np.gradient(pts, axis=1), np.gradient(pts, axis=2))
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
    return pts.reshape(-1, 3), n.reshape(-1, 3)


def scene(t):
    s = ss(0.9, 2.6, t) * (1 + 0.02 * math.sin(2 * math.pi * (t - 6) / 2.4) * ss(6, 6.8, t))
    if s <= 0 or t > 9.9:
        return []
    pos, nrm = petals(t)
    pos = pos * s
    yaw = 0.4 + 0.3 * t
    cy_, sy_ = math.cos(yaw), math.sin(yaw)
    rot = np.array([[cy_, -sy_, 0], [sy_, cy_, 0], [0, 0, 1]])
    pos = pos @ rot.T
    nrm = nrm @ rot.T
    delay = np.repeat(pet["delay"], U * V)
    tau = np.maximum(0.0, t - delay)
    brk = np.maximum(0.0, tau - 0.3)
    pos = pos + WIND * (tau ** 2)[:, None] * 1.5 + JIT * (brk ** 1.5 * 0.9)[:, None]
    pos[:, 2] += 0.1 * np.sin(tau * 5 + PID % 7) * brk
    keep = (brk == 0) | (PID % 9 == 0)
    fade = np.clip(1 - tau / 1.5, 0, 1) * keep
    flying = brk > 0
    nd = nrm @ CAM_D
    nrm = np.where((nd < 0)[:, None], -nrm, nrm)
    nd = np.abs(nd)
    diff = np.maximum(nrm @ LIGHT_N, 0)
    spec = np.maximum(nrm @ HALF, 0) ** 24
    lum = (0.22 + 0.95 * diff + 0.3 * (1 - nd) ** 2) * (0.3 + 0.7 * AO)
    col = np.clip(PCOL * 1.2 + 0.4 * spec[:, None], 0, 1)
    lum = np.clip((lum * 0.72 + 0.5 * spec) * fade, 0, 0.95)
    view = np.stack([pos[:, 0], pos @ CAM_UP + LIFT, pos @ CAM_D], -1)
    return [part(view, col, lum, letters=flying, outline=True)]


if __name__ == "__main__":
    run(scene, TYPED, MESSAGE, "rose", scale=1.0, glitch_until=5.5)
