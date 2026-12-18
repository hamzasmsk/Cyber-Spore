#!/usr/bin/env python3
"""Sprites for the store screenshot frames (tools/store_shots.js), cut from the game's own atlas with the game's ink
outline and enlarged with hard pixels (whole-number scales only, so no art pixel is ever split).
Usage: python3 tools/store_sprites.py <out dir>
"""
import os
import sys

from build_store_art import outline, spr

# name: (atlas frame, scale)
SPRITES = {
    'captain': ('h_NinjaBlue_d0', 11),
    'red': ('h_NinjaRed_d0', 10),
    'master': ('h_Master_d0', 10),
    'gold': ('h_KnightGold_d0', 11),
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
