#!/usr/bin/env python3
"""Sprites for the store screenshot frames (tools/store_shots.js), cut from the game's own atlas with the game's ink
outline and enlarged with hard pixels (whole-number scales only, so no art pixel is ever split).
Usage: python3 tools/store_sprites.py <out dir>
"""
import os
import sys

import json

from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ATL = Image.open(os.path.join(ROOT, 'assets', 'atlas.png')).convert('RGBA')
with open(os.path.join(ROOT, 'assets', 'atlas.js')) as f:
    FR = json.loads(f.read()[len('window.ATLAS='):].rstrip().rstrip(';'))['frames']
INK = (11, 19, 34, 255)


def spr(name):
    x, y, w, h = FR[name]
    return ATL.crop((x, y, x + w, y + h))


def outline(im, col=INK):   # an ink line around the sprite's own pixels, inside its frame
    out = im.copy(); s = im.load(); p = out.load()
    for y in range(im.height):
        for x in range(im.width):
            if not s[x, y][3] and any(0 <= x + a < im.width and 0 <= y + b < im.height and s[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                p[x, y] = col
    return out


# name: (atlas frame, scale)
SPRITES = {
    'captain': ('h_NinjaBlue_d0', 9),
    'red': ('h_NinjaRed_d0', 9),
    'master': ('h_Master_d0', 10),
    'gold': ('h_KnightGold_d0', 11),
    'fox': ('h_FoxMask_d0', 9),
    'panda': ('h_Panda_d0', 9),
    'raiden': ('b_Raiden_0', 3),
    'tengu_red': ('b_TenguRed_0', 4),
    'tengu_blue': ('b_TenguBlue_0', 5),
    'racoon': ('b_GiantRacoonGold_0', 5),
    'flam': ('b_GiantFlam_0', 5),
    'spirit': ('b_GiantSpirit_0', 5),
    'shuriken': ('p_BigShuriken_0', 7),
    'plasma': ('p_Plasma_0', 9),
    'burst_gold': ('vx_burst_gold_2', 5),
    'burst_sakura': ('vx_burst_sakura_3', 5),
    'burst_dragon': ('vx_burst_dragon_3', 5),
    'burst_lotus': ('vx_burst_lotus_3', 5),
    'coin': ('coin_0', 7),
}


def main(out):
    os.makedirs(out, exist_ok=True)
    for name, (frame, k) in SPRITES.items():
        im = spr(frame)
        if not frame.startswith('vx_'):   # effects glow on their own; everything else gets the ink outline
            im = outline(im)
        im.resize((im.width * k, im.height * k), 0).save(os.path.join(out, name + '.png'))
    print('sprites', len(SPRITES))


if __name__ == '__main__':
    main(sys.argv[1])
