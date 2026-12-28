# Download CC0 sound packs from OpenGameArt for tools/audio/score.py. Only packs whose page lists CC0 (and nothing
# else) are fetched; archives are unpacked with path checks and only audio files are kept.
#   python3 -I tools/audio/fetch_packs.py <library dir>
import os, re, sys, zipfile, urllib.request
LIB = sys.argv[1]; os.makedirs(LIB, exist_ok=True)
PACKS = ['37-hitspunches', '75-cc0-breaking-falling-hit-sfx', '100-cc0-sfx', '100-cc0-sfx-2', '100-cc0-metal-and-wood-sfx',
         '20-sword-sound-effects-attacks-and-clashes', 'medieval-sound-effects-weapon-impacts', 'swishes-sound-pack', 'rpg-sound-pack',
         '50-rpg-sound-effects', 'sfx-the-ultimate-2017-16-bit-mini-pack', 'interface-sounds', '3-pop-sounds', 'pop-sounds', 'bubbles-pop',
         '10-8bit-coin-sounds', 'gem-collect-sfx', 'air-whoosh', '8-wet-squish-slurp-impacts', 'punch', '10-impactshield-blocks', 'metal-impact-sounds']
AUDIO = ('.wav', '.ogg', '.mp3', '.flac')
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'asset-fetch'}), timeout=120).read()
listing = []
for p in PACKS:
    html = get(f'https://opengameart.org/content/{p}').decode('utf8', 'replace')
    block = html[html.find('field-name-field-art-licenses'):][:3000]
    lic = sorted(set(re.findall(r'CC0|CC-BY-SA [0-9.]+|CC-BY [0-9.]+|GPL [0-9.]+|OGA-BY [0-9.]+', block)))
    if lic != ['CC0']: print('skip', p, lic); continue
    os.makedirs(os.path.join(LIB, p), exist_ok=True)
    for u in sorted(set(re.findall(r'https://opengameart\.org/sites/default/files/[^"\' ]+\.(?:zip|wav|ogg|mp3|flac)', html))):
        if '/styles/' in u or 'audio_preview' in u: continue
        dst = os.path.join(LIB, p, os.path.basename(u)); open(dst, 'wb').write(get(u))
        if dst.endswith('.zip'):
            with zipfile.ZipFile(dst) as z:
                for m in z.infolist():
                    n = os.path.normpath(m.filename)
                    if m.is_dir() or n.startswith('..') or os.path.isabs(n) or not n.lower().endswith(AUDIO): continue
                    out = os.path.join(dst[:-4] + '_x', n); os.makedirs(os.path.dirname(out), exist_ok=True)
                    open(out, 'wb').write(z.read(m))
    print('ok', p)
for root, _, files in os.walk(LIB):
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), LIB)
        if f.lower().endswith(AUDIO) and 'prev' not in f.lower() and 'montage' not in f.lower(): listing.append(rel)
open(os.path.join(LIB, 'list.txt'), 'w').write('\n'.join(sorted(listing)))
print(len(listing), 'sounds')
