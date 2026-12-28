# The film

An animated film of the game, 47.6 seconds, 1080 x 1920, 60 pictures a second. The figures are the game's own sprites, turned into blocks (one pixel is one cube) and filmed in Blender; between the scenes the picture turns into the real game and back.

What it needs: Blender 4.1 with an RTX card, Python 3.12 with numpy, Pillow, opencv-python and numba, ffmpeg, Node with the game's playwright. Memory: about 6 GB for one render, so run one at a time.

Work in a folder of its own outside the repository, because the rendered pictures take several gigabytes: copy this folder to `<work>/src`. Everything below runs in `<work>/src`.

1. Models: with `GAME=<game>` set, `py dragon.py`, `py world.py <job>` and `py actors.py <job>` for every job in their `JOBS` make `../m/*.npz` (figures, bosses, weapons, islands, trees, letters).
2. The real game's part: `node <game>/tools/clips.js g1 g2 g3 g4 boss --plan <work>/src/game.plan.js --out <work>/g --crf 10`, then `py cut.py x --games`.
3. A look at a scene before the long render: `./look.sh K 20,60,120,170 34 48 4` (scene, pictures, size in percent, samples, columns), for a passage `./lookT.sh 0 0,8,20,32 34 24 4`. The sheet lands in `../out`.
4. The scenes: `./run.sh "A B C D E" 0:2 56` and `./run2.sh 0 2 56` (every second picture; `1:2` and `1 2 56` add the ones between). Pictures that exist are kept.
5. The passages: `py seq.py 0,1,2,3,4,5 2`, then `./runT.sh "0 1 2 3 4 5" 0 2 40`.
6. Words: `GAME=<game> NODE_PATH=<game>/node_modules node words.js tr ../txt`. The words of another language are another entry in `W`.
7. Sound: `py score.py ../snd/film.wav`; `py hear.py ../snd/film.wav ../out/snd.png` draws it. One melody on a guitar, a bass, a drum and soft strings, with woodwinds in the last song, and three things from the picture: the lantern breaking, the flint, the star landing on the name. The instruments are recordings that come with FL Studio 2025. `band.py` reads them where it is installed (`FLPACKS=<its Data/Patches/ folder>`); they are not part of this repository.
8. The film: `py cut.py film.mp4 --step 2` for 30 pictures a second, without `--step` for 60. `--sheet out.png 24` lays pictures out instead.

`edit.py` holds the cut: which scene is on the screen at every picture. A beat of the music is 24 pictures, so every cut and every blow sits on the beat. The song is heard three times: on one guitar at night, in the minor over the real game, and in full when the lantern burns again.

## Three short films and the store page's video

The same workshop makes three upright ads (14 to 18 seconds) and a 34-second cut for the top of the store page. `ads.py` holds their time lines, words and passages: `L` one star through ten lands (it loops), `P` the same Daruma at stage 1, 10 and 100, `N` a night on the bedside table, `S` the store page's video. The store page's video is mostly the real game; the other scenes in it are the film's, so the film has to be rendered first.

1. Models: `py shards.py Daruma 70 t1`, `py shards.py GiantFrog 46 0` (a boss in pieces) and `py extra.py <job>` for every job in its list `J` (four more roads, an arch of rock, the coin) and once with `numbers` (needs fonttools).
2. The real game: `node <game>/tools/clips.js lg pg ne no --plan <work>/src/ads.plan.js --out <work>/g --crf 10`, the same with `store.plan.js` for `s1 s2 s3 bk bl bh pk up ws tm sk vl ld`, then `py seqclip.py ne no` (what the telephone shows) and `py adcut.py L x --games` for each film.
3. Scenes: `./runS.sh L "0 1 2 3 4 5 6 7 8 9 10" 0:1 48`, `./runS.sh N "0 1 2 3" 0:1 48`, `./run.sh P 0:1 48`; a look before: `./lookS.sh N 1 36,150 40 20 2`.
4. Passages: `py useq.py U0,U1`, then `./runU.sh "U0 U1" 0:1 40` (`U0` to `U8`, see `ads.py`).
5. Words: `py ads.py tr > ../words.json`, then `WORDS=../words.json node words.js tr ../txta`.
6. Sound: `py adsong.py L ../snd/L.wav` (also `P`, `N`, `S`), with the players of `band.py` and the loudness of `level.py`.
7. The film: `py missing.py L P N S` lists pictures that are not rendered yet (the cutter shows the one before instead, so nothing else tells), then `py adcut.py L out.mp4`, or `--sheet out.png 12` for a page of pictures.
