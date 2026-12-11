import math
import os
import sys
import time

os.environ["PYGAME_HIDE_SUPPORT_PROMPT"] = "1"

import numpy as np
import pygame

W, H = int(os.environ.get("ASCII_W", 960)), int(os.environ.get("ASCII_H", 760))
FONT_SIZE = int(os.environ.get("ASCII_FONT", 10))
FPS = 30
CAM = 5.0
GLITCH = "01<>{}[]#$%&*+=?!ABXZ"
RECORD = "--record" in sys.argv

LIGHT = np.array([-0.5, 0.6, 0.75])
LIGHT = LIGHT / np.linalg.norm(LIGHT)
HALF_V = LIGHT + np.array([0.0, 0.0, 1.0])
HALF_V = HALF_V / np.linalg.norm(HALF_V)

pygame.init()
screen = pygame.display.set_mode((W, H))
font = pygame.font.SysFont("consolas,menlo,dejavusansmono,liberationmono,couriernew", FONT_SIZE, bold=True)
cw, ch = font.size("M")
COLS, ROWS = W // cw, H // ch


def ss(a, b, x):
    k = np.clip((x - a) / (b - a), 0.0, 1.0)
    return k * k * (3 - 2 * k)


def shade(n, ambient=0.18, rim=0.3, spec=0.3):
    nz = np.abs(n[..., 2])
    n = np.where(n[..., 2:] < 0, -n, n)
    return (ambient + 0.8 * np.maximum(n @ LIGHT, 0) + rim * (1 - nz) ** 2
            + spec * np.maximum(n @ HALF_V, 0) ** 24)


def fog(z):
    return 0.4 + 0.6 * np.clip((z + 1.1) / 1.7, 0, 1)


def part(pos, col, lum=1.0, glow=False, letters=False, outline=False):
    pos = np.asarray(pos, float).reshape(-1, 3)
    n = len(pos)
    col = np.broadcast_to(np.asarray(col, float).reshape(-1, 3), (n, 3))
    lum = np.broadcast_to(np.asarray(lum, float).reshape(-1), (n,))
    letters = np.broadcast_to(np.asarray(letters, bool).reshape(-1), (n,))
    return pos, col, lum * fog(pos[:, 2]), glow, letters, outline


def rasterize(parts, scale):
    n = ROWS * COLS
    L, C = np.zeros(n), np.zeros((n, 3))
    F, P, Z = np.zeros(n, bool), np.zeros(n, int), np.full(n, -np.inf)
    O = np.zeros(n, bool)
    AL, AC = np.zeros(n), np.zeros((n, 3))
    px = min(W, H) * 0.35 * scale
    for pos, col, lum, glow, letters, outline in parts:
        d = CAM - pos[:, 2]
        i = np.nonzero((d > 0.15) & (lum > 0.02))[0]
        k = CAM / d[i]
        c = np.floor((W / 2 + pos[i, 0] * k * px) / cw).astype(int)
        r = np.floor((H / 2 - pos[i, 1] * k * px) / ch).astype(int)
        inside = (c >= 0) & (c < COLS) & (r >= 0) & (r < ROWS)
        i, ids = i[inside], (r * COLS + c)[inside]
        if len(i) == 0:
            continue
        if glow:
            w = lum[i]
            AL += np.bincount(ids, w, n)
            for a in range(3):
                AC[:, a] += np.bincount(ids, w * col[i, a], n)
            continue
        order = np.argsort(-pos[i, 2], kind="stable")
        ids, first = np.unique(ids[order], return_index=True)
        i = i[order[first]]
        front = pos[i, 2] > Z[ids]
        i, ids = i[front], ids[front]
        Z[ids], L[ids], F[ids], P[ids] = pos[i, 2], lum[i], letters[i], i
        C[ids] = col[i] * lum[i, None]
        O[ids] = outline & ~letters[i]
    add = 1 - np.exp(-AL)
    C += AC / np.maximum(AL, 1e-9)[:, None] * add[:, None]
    return L + add, C, F, P, Z, O


def edges(Z, O):
    D = np.maximum(Z, -3.0).reshape(ROWS, COLS)
    q = np.pad(D, 1, constant_values=-3.0)
    rt, lf, dn, up = q[1:-1, 2:], q[1:-1, :-2], q[2:, 1:-1], q[:-2, 1:-1]
    near = [rt, lf, dn, up]
    edge = (D - np.min(near, axis=0) > 0.3) & (D >= np.max(near, axis=0) - 0.15)
    a = np.degrees(np.arctan2(-(rt - lf) / cw, -(dn - up) / ch)) % 180
    line = np.select([(a < 22.5) | (a >= 157.5), a < 67.5, a < 112.5], ["-", "/", "|"], "\\")
    return edge.reshape(-1) & O, line.reshape(-1)


def intro(t, typed, gen):
    row, c0, out = ROWS // 2, COLS // 2 - len(typed) // 2, []
    tint = (220, 230, 255)
    if t < 0.3:
        if (t * 2.2) % 1 < 0.55:
            out.append(("_", COLS // 2, row, tint))
    elif t < 1.0:
        for i, c in enumerate(typed[:int((t - 0.3) / 0.6 * len(typed)) + 1] + "_"):
            out.append((c, c0 + i, row, tint))
    elif t < 1.4:
        f = 1 - (t - 1.0) / 0.4
        for i, c in enumerate(typed):
            if gen.random() < f:
                g = GLITCH[gen.integers(len(GLITCH))] if gen.random() < 0.6 else c
                out.append((g, c0 + i, row, tuple(int(v * f) for v in tint)))
    return out


_glyphs = {}


def glyph(c, rgb):
    s = _glyphs.get((c, rgb))
    if s is None:
        s = _glyphs[(c, rgb)] = font.render(c, True, rgb)
    return s


def draw(t, parts, opts, born, gen):
    L, C, F, P, Z, O = rasterize(parts, opts["scale"])
    edge, line = edges(Z, O)
    ramp, msg = np.array(list(opts["ramp"])), opts["message"]
    letters = np.array([c for c in msg if c != " "])
    grid = np.array(list(msg))[np.arange(ROWS * COLS) % len(msg)]
    filled = L > 0.02
    chars = ramp[np.minimum((np.clip(L, 0, 1) * len(ramp)).astype(int), len(ramp) - 1)]
    chars = np.where(L > 0.8, grid, chars)
    chars = np.where(edge, line, chars)
    C = np.where(edge[:, None], C * 1.25 + 0.06, C)
    chars = np.where(F, letters[P % len(letters)], chars)
    born[filled & np.isinf(born)] = t
    born[~filled] = np.inf
    glitching = filled & ~F & (t < opts["glitch_until"]) & (born > t - opts["settle"])
    C = np.where(glitching[:, None], C * 0.6 + 0.3, C)
    C = (np.clip(C * 1.15, 0, 1) * 255 // 10 * 10).astype(int)
    blits = []
    for j in np.nonzero(filled & (C.max(1) > 0))[0].tolist():
        c = GLITCH[gen.integers(len(GLITCH))] if glitching[j] else str(chars[j])
        if c != " ":
            blits.append((glyph(c, tuple(C[j].tolist())), (j % COLS * cw, j // COLS * ch)))
    for c, cc, rr, rgb in intro(t, opts["typed"], gen):
        blits.append((glyph(c, rgb), (cc * cw, rr * ch)))
    screen.fill(opts["bg"])
    screen.blits(blits, doreturn=False)
    for div in (5, 18):
        small = pygame.transform.smoothscale(screen, (W // div, H // div))
        screen.blit(pygame.transform.smoothscale(small, (W, H)), (0, 0),
                    special_flags=pygame.BLEND_ADD)


def run(scene, typed, message, name, duration=10.0, scale=1.0, bg=(0, 0, 0),
        ramp=".:;=+*xo%#&@", glitch_until=3.0):
    pygame.display.set_caption(name)
    opts = dict(typed=typed, message=message, scale=scale, bg=bg, ramp=ramp,
                glitch_until=glitch_until,
                settle=0.1 + np.random.default_rng(1).random(ROWS * COLS) * 0.45)
    gen = np.random.default_rng(5)
    born = np.full(ROWS * COLS, np.inf)
    if RECORD:
        out = os.path.join("frames", name)
        os.makedirs(out, exist_ok=True)
        total = int(duration * FPS)
        for f in range(total):
            pygame.event.pump()
            draw(f / FPS, scene(f / FPS), opts, born, gen)
            pygame.display.flip()
            pygame.image.save(screen, os.path.join(out, f"f_{f:04d}.png"))
        print(f"saved {total} frames to {out}/")
        pygame.quit()
        return
    clock, start = pygame.time.Clock(), time.perf_counter()
    while True:
        t = time.perf_counter() - start
        restart = t > duration + 0.8
        for e in pygame.event.get():
            if e.type == pygame.QUIT or (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE):
                pygame.quit()
                return
            if e.type == pygame.KEYDOWN and e.key == pygame.K_SPACE:
                restart = True
        if restart:
            start, t = time.perf_counter(), 0.0
            born[:] = np.inf
        draw(t, scene(t), opts, born, gen)
        pygame.display.flip()
        clock.tick(60)
