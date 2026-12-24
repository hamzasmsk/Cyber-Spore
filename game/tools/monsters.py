# The small monsters of the later regions, drawn by hand on a 16 x 16 grid. One letter is one pixel: k ink, a b c d the
# body's ramp from dark to light, the rest as each palette says. The front is drawn as its left half; the right half is its
# mirror one tone darker, because the light comes from the upper left. The back is the front with the face painted over
# (`back` says with what). A gait makes the four pictures of the walk.
#   py tools/monsters.py --preview out.png
import sys
import numpy as np
from PIL import Image
DARK = {'d': 'c', 'c': 'b', 'b': 'a'}


def M(pal, front, side, gait='hop', over=(), back='', alt=None, salt=None): return dict(pal=dict(p.split('=') for p in pal.split()), front=front.split(), side=side.split(), gait=gait, over=over, back=dict(zip(back[::2], back[1::2])), alt=alt, salt=salt)


MON = {
 # ------------------------------------------------ the New Year event: it runs across the field in place of the treasure racoon
 'Kardan': M('a=8ea4cc b=b8cbe8 c=dfeaf8 d=ffffff r=e0394c R=a02440 o=ffb04a O=e07a22 t=5a3a2e T=8a5c40', '''
........ .....kkk ...kkddd ..kddddd ..krrrrr ..kRRRRR ..kddkkd .kkddkkd .kcddddo ..kkcccO tkkkkddd kTtkdddd .kkddddd ..kddccc ..kkcccc ....kkkk''', '''
................ .....kkkkkk..... ...kkdddddckk... ..kddddddcccbk.. ..krrrrrrrrrRk.. ..kRRRRRRRRRRk.. ..kdkkdddcccbbk. .kkdkkdddcccbbk. kooddddddccbbk.. .kOkkccccbbbk... ..k.kkkddcckkkk. ...kddddcccctTk. ..kddddddccctkk. ..kdddddccccbbk. ..kkcccccccbbkk. ....kkkkkkkkk...''', 'hop', (), 'kdod'),
 # ------------------------------------------------ Kiraz Bahçesi
 'Kasa': M('a=3b2a66 b=5c41a4 c=8264d6 d=b7a4f4 w=fdf6ea r=e0394c R=a02440 t=f0b48a g=8a5a3a', '''
........ .......k ......kd .....kdd .....kdc ....kddc ....kdcc ...kddcw ...kdcww ..kddcww ..kdccww .kddcccw .kdccccc .kckkckk ..k..kkt .....kgg''', '''
................ ........k....... .......kdk...... .......kdck..... ......kddcbk.... ......kdccbk.... .....kddccbbk... ....kwwddccbk... ...kwwwwdccbbk.. ...kkkwwdcccbk.. ..kwkkwwdccbbk.. ..kwwwwddcccbbk. .kkrrddcccccbak. .krrkckkckkckbk. .krk.k.kttk..k.. ..k...kggk......''', 'hop', ((7, 8, ['kk', 'kk']), (8, 12, ['rr', 'rr', 'RR', '.R'])), 'wcrdRb'),
 'Daru': M('a=74182f b=b32c40 c=e24350 d=ff8a76 w=fff0d8 s=dcb898 g=f6c04a', '''
........ .....kkk ...kkddd ..kddccc .kddcwww .kdcwwww kddwkkww kdcwwkkw kdcwwwww kdcwkkww kccwkkww kccswwwk .kccsswk .kccggcc ..kbccgg ...kkkkk''', '''
................ .....kkkkkk..... ...kkddccccbk... ..kddcccccccbk.. .kwwwwdcccccbbk. kwwwwwwdccccbbk. kkkwwwwdccccbbk. kwkkwwwdccccbbk. kwwwwwwdccccbbk. kwkkwwwdccccbak. kwkkwwwdccccbak. kkwwwwdccccbbak. .kkwwdccccbbbak. .kggccgcccbbak.. ..kbbggcbbbak... ...kkkkkkkkk....''', 'hop', (), 'wcscgckc'),
 'Kitsu': M('a=8a3a28 b=c9612e c=f08c40 d=ffbf74 w=fff6ea s=e2c4b0 p=5a2438', '''
.kk..... kddk.... kdpdk... kdpcdkkk kdcccccd kdcccccc kcccccdc kckkcccc kwwkwccc kwwwwwwk .kwwwwwk ..kkkwww ...kdcww ..kdccww ..kckkww ..kkk.kk''', '''
................ ..kk........kk.. .kddk......kwwk. .kdpdkkk..kwwwwk kddcccdck.kwwwck kdcccccck.kcwcck kckkccccbkkcccbk kwwkccccbkkccbbk kwwwwcccbkkccbk. .kkwwccccccccbk. ...kkcccccccbbk. ....kdccccccbk.. ....kdwwccccbk.. ....kckkkkcckk.. ....kck..kckk... ....kkk..kkk....''', 'walk', ((14, 6, ['.kk.', 'kwwk', 'kwwk', 'kcwk', 'kccb', 'kcbk', 'kbk.', 'kk..'][:7]),), 'wcsckcpc'),
 'Koi': M('a=b8bccc b=dfe0e6 c=fbf7f0 d=ffffff o=f2702c O=b8451e y=ffd36b', '''
........ ........ ......kk ....kkoo ...koooo ..kddooo .kdcccoo .kckkcco .kckkcco kkcccccc ko.kccck k...kccc ......kk ........ ........ ........''', '''
................ ......kkk....... .....koook...kk. ...kkkooOkk.kook ..kddccoooOkkook .kdcccccoooccook .kdkkcccccoocook kccckccccccccook kcccccccooccbook .kccccccoooobkbk ..kkccccoooOk.kk ....kkkkkkkk.... .....kook....... ......kk........ ................ ................''', 'swim', (), 'kcoo'),
 'Cicek': M('a=b03f70 b=dc6494 c=f79aba d=ffd4e0 y=ffcf4a Y=e89a2e n=7a3a1a g=4ba062', '''
........ ....kkk. ...kddck ...kdcck .kkkdcbk kddckbyy kdccbyyy kdccynyy kccbynyy .kkbyyyy ..kkbyyn ..kddkyy ..kdcckk ...kccbk ....kkk. ........''', '''
................ .....kkkk....... ....kddcbk...... ...kkdccbkkk.... ..kyykcbkcccbk.. .kyyyybkcccbbk.. .kynyyybbcccbak. kyynyyybbbccbak. kyyyyyybcccbbak. .kyyyyykccccbak. .kynyyykcccbbk.. ..kyyykdccbkk... ...kkkddccbk.... .....kdccbk..... ......kkkk...... ................''', 'hop', (), 'ycncYb'),
 # ------------------------------------------------ Mercan Kıyısı
 'Yengec': M('a=7c1f38 b=b8343f c=ee5b4c d=ffa07c w=ffffff', '''
.kkk.... kdddk... kdkdk... kckckk.. kcccbkkw .kkcckkk ...kkckk ...kkddd ..kddccc .kddcccc .kdckkcc .kcccckc ..kcbccc .kckbbbb kck.kkkk .k......''', '''
................ ..kkk........... .kdddk..kk...... .kdkck.kwwk..... .kckck.kkwk..... .kcccbk.kck..... ..kkccbkkckk.... ....kkcdddccbk.. ...kddcccccccbk. ..kdcccccccccbbk ..kckkcccccccbak ..kcccccccccbbak ...kkcccccbbaak. ....kkckckckkk.. ...kck.kck.kck.. ....k...k...k...''', 'walk', (), ''),
 'Denizana': M('a=5a3aa8 b=8a63e0 c=b99af8 d=ebdcff w=ffffff p=ff9ad0', '''
........ .....kkk ...kkddd ..kdddcc .kddwdcc .kdwdccc .kddcccc .kcckccc .kcckccc .kbcpccc ..kkbkbk ...kcckb ...kbkkc ....kckb ....kbk. .....k..''', '''
................ .....kkkkkk..... ...kkddddcckk... ..kdddccccccbk.. .kddwdccccccbbk. .kdwdcccccccbbk. .kddccccccccbbk. .kckcccccccbbak. .kckcccccccbbak. .kpccccccbbbaak. ..kkbkbkbkbkkk.. ...kcckbbkcbk... ....kbkkcbkbk... .....kckbk.kk... .....kbk.k...... ......k.........''', 'puff', (), 'kcpc'),
 'Balon': M('a=a8641e b=e0962e c=ffc94e d=fff09a w=ffffff e=fff6e0 f=3aa0b8', '''
.......k ...k..kd ..kdkkdd ...kdddd .kkddccc .kdccccc kdcwwkcc kccwkkcc kccwwwcc kccccccc .kcceeek kkceeeee ..kkeeee ..kbkkee ...k..kk ........''', '''
.......k........ ...k..kdk..k.... ..kdkkdddkkbk... ...kddddccccbk.. .kkddcccccccbk.. .kdwwcccccccbbkk kdkwwccccccccbfk kckkwccccccccffk kcwwwcccccccbffk kkcccccccccccbfk .keeecccccccbbkk ..keeeeecccbbk.. ...kkeeeeebkk... ..kbkkeeekkbk... ...k..kkk..k.... ................''', 'puff', (), 'wckcec'),
 'Kaplumba': M('a=2a5a3a b=3f8a48 c=76bf5a d=c0ea88 s=8a5a36 S=c08a50 T=eec27e w=ffffff', '''
........ ........ .....kkk ...kkTTT ..kTTSSS .kTSkSSS .kSSSkSS kTSSSSkk kSSkkdcc kssdccc. .kkdckcc .kkcckcc kdckcccc kcck.kkk .kk..... ........''', '''
................ ................ ......kkkkk..... ....kkTTTTSkk... ...kTTSSkSSSsk.. ..kTSSkSSSkSSsk. .kkSSSSkSSSkSsk. kddkSSkSSSkSSSsk kdccksssssssssk. kkccccccccccbkk. kkcccccccccccbbk kccbkkcckkkkccbk .kkk.kcbk..kcbk. .....kkk...kkk.. ................ ................''', 'walk', ((7, 9, ['cb']),), 'kc'),
 'Yildiz': M('a=b04a1e b=e8762c c=ffa548 d=ffdc96 w=ffffff p=ff7a8a', '''
.......k ......kd ......kd .....kdd .....kdc .kkkkdcc kddddccc .kdccccc ..kckkcc ...kwkcc ...kpccc ..kdcckk ..kccccc .kdcckkb .kcck... ..kk....''', '''
.......kk....... ......kddk...... ......kdck...... .....kddcbk..... .....kdccbk..... .kkkkdcccckkkk.. kdddccccccccbbk. .kkcccccccccbk.. ..kkkccccccbk... ..kwkcccccbbk... ..kpccccccbbk... ..kkkccccccbbk.. ..kccccccccbbk.. .kdcckk.kkcbbk.. .kcck.....kbbk.. ..kk.......kk...''', 'spin', (), 'wckcpc'),
 # ------------------------------------------------ Fener Şehri
 'Kedi': M('a=31286a b=5647a0 c=8c7ade d=cdc2ff y=ffe14a w=ffffff p=ff9ab8', '''
........ .k...... kdk..... kcdkkkkk kcpcdddd kcccdccc kdcccccc kcyykccc kcyykccc .kccccpp .kkccwkk ...kkbcc ...kdccc ..kdcccc ..kcckcc ..kkk.kk''', '''
................ ..k...........kk .kdk........kdck .kcdkkkk....kck. kdccddck....kck. kdccccck....kck. kyykcccck..kcbk. kyykccccbk.kcbk. kpcccccbbkkccbk. .kwkkccccccccbk. ..kkkcccccccbbk. ....kdccccccbk.. ....kdccccccbk.. ....kckkkkkcbk.. ....kck...kcbk.. ....kkk...kkkk..''', 'walk', ((14, 5, ['.kk', 'kck', 'kck', '.kck', '.kck', 'kcbk', 'kbk.', 'kk..']),), 'ycpbwbkc'),
 'Kagit': M('a=9a9cc0 b=c9cbe2 c=ececf6 d=ffffff r=e0394c R=a02440', '''
........ ......kk .....kdd .....kdc .....kck ..kkkkcc .kddkkcr kddcckdr kddccccr .kkkkdcr ....kdcr ....kdcc ...kddcc ...kdcck ...kcck. ....kk..''', '''
................ .......kkk...... ......kddck..... ......kdccbk.... ......kkccbk.... ......kccbk..... ..kkkkkdrckk.... .kddddccrccck... ..kkkkdcrcbkk... .....kddrcbk.... .....kdcccbk.... ....kddcccbk.... ....kdcckccbk... ....kcck.kcbk... .....kk...kk.... ................''', 'sway', (), 'kcrc'),
 'Cayd': M('a=5a2a1c b=9a4a2a c=d57a40 d=ffbe86 g=ffe08a G=b87a28 o=ffe14a w=ffffff t=6a4432 T=a8744a', '''
.......k ......kg .....kkk ...kkgGG ..kddccc .kddcccc kkdccccc dkccwkcc ckcckkcc bkcccccc kkbccooo ..kbcoww ..kkbboo ..ktkkkk .kttk... ..kk....''', '''
........k....... .......kgk...... .....kkkkkkk.... ....kgGGGGGGk... .kkkddcccccbbk.. kdckdccccccbbbk. kccdccccccccbbkk .kkwkcccccccbkck ..kkkcccccccbkck ..kccccccccbbkbk ..kooccccccbbkk. ..kwoccccccbk.kk ...kobccccbbkkTk ....kkkkkkkkkTtk ...ktk..kttkkkk. ....k....kk.....''', 'walk', (), 'wckcoc'),
 'Fare': M('a=4a4666 b=78749a c=aca8c8 d=e6e2f4 w=ffffff p=f2a0ae r=e0394c R=a02440 s=d09a60 S=8a5e3e', '''
........ .kkk.... kddck... kdppk.kk kcppkkdd .kckrrrr .kkrwkrr ..krwkRr ..kdcccc ..kkcccp ...kkccc ...kdccc ..kdcccc ..kcckcc ..kppkcc ...kk.kk''', '''
................ ...kkk....kkk... ..kddck..ksSSk.. ..kdpck.ksssSSk. ..kcpckkksssSSk. .kkrrrrrkssssSk. .krwkrRRkkssSk.. kkrkkrRk.kkkk... kpccccck.kk..... .kkkccccccck..kk ...kkcccccbbk..k ....kdcccccbk..k ....kdcccccbbkk. ....kckkkkcbkk.. ....kpk..kppk... .....k....kk....''', 'walk', (), 'wrkcpcRr'),
 'Karga': M('a=1d2f5e b=2f5596 c=5590d8 d=b0d8ff y=ffb83a Y=c87a20 w=ffffff e=ff5a4a', '''
........ kk....kk kdk..kdd kdckkdcc kcdcccec kccdcccc .kccccck .kbccccy ..kbcccy ...kccck ...kcccc ....kccc .....kbb ......ky .....ky. ........''', '''
................ ....kkk......... ...kddck........ ..kdecckk....... kkkdccccck.kkkk. yyyccccccckdddck kkkkcccccccdcck. ...kccccccccck.. ...kcccccccbkk.. ....kbccccbbbbk. .....kkbbbkkbbbk .......kykk..kk. ......kyk....... ................ ................ ................''', 'flap', (), 'ececyc', '''
........ ......kk .....kdd ....kdcc ....kcec .kkkkccc kddcccck kdcccccy kcccbccy kccbkcck kcbk.kcc .kk..kcc .....kbb ......ky .....ky. ........''', '''
................ ....kkk......... ...kddck........ ..kdecck........ kkkdcccckk...... yyyccccccckk.... kkkkccccccccckk. ...kcccddcccbbbk ...kccdccccbkkk. ....kcdcccbbk... .....kdccbkk.... ......kcbkk..... ......kkk....... ................ ................ ................'''),
 # ------------------------------------------------ Zehirli Bataklık
 'Zehirk': M('a=431a5c b=7430a0 c=a855d8 d=dba0ff y=ffe14a Y=d8921e w=ffffff e=f4d8ff', '''
........ ..kkk... .kddck.. .kwwkkkk .kwkkddd kkccdccc kdcccycc kdycccck kccckkkc kccckkkk .kcccccc ..keeeee .kdkeeee kdcckeee kccckkkk .kkk....''', '''
................ ...kkk.......... ..kddck......... ..kwwckk........ .kkkwkcckkk..... kdcckcccccckk... kcccccccyycccbk. kkkkkcccyyccccbk kccccccccccyccbk .kkkccccccccccbk ..keeeeccccccbbk ...keeeeeccbbbk. ..kdckeeeckccbk. .kdcck.kkkkccbk. .kccck...kcccbk. ..kkk....kkkkk..''', 'hop', (), 'wckcecyy'),
 'Sinek': M('a=1f2a3a b=3a4f5e c=5f8a86 d=a8d8b8 v=d8f0f8 V=9ac0d8 r=ff5a6a R=a82848 y=c8d84a w=ffffff', '''
........ .kkk.... kvvvk... kvvvvkkk .kVvvkcd ..kVkrrc ...krrrR ..kkrrRk ....kkcc .k..kycc ..k.kbbb ...kkyyy ....kbbb ...k.kyy ..k...kk ........''', '''
................ ......kkk....... .....kvvvk...... ......kvvvk..... ..kkk.kVvvk..... .krrrkkkVkk..... krrwrkcdccckk... krrrRkbcccbbykk. .kRRkbkbbybbybyk kk.kk.k.kkybkbk. k....k.k..kkkkk. ....k..k.....k.. ....k...k....... ................ ................ ................''', 'flap', (), 'rcRb', '''
........ ........ ........ ..kkkkkk .kvvvkcd kvvvkrrc .kkkrrrR ..kkrrRk .kVkkkcc kVVk.ycc .kk.kbbb ...kkyyy ....kbbb ...k.kyy ..k...kk ........''', '''
................ ................ ................ ................ ..kkk...kkkk.... .krrrkkkvvvvk... krrwrkcVvvvkk... krrrRkbVVvkbykk. .kRRkbkbbkbbybyk kk.kk.k.kkybkbk. k....k.k..kkkkk. ....k..k.....k.. ....k...k....... ................ ................ ................'''),
 'Isirgan': M('a=4a1a5e b=8232a0 c=bb5cd6 d=f0a8ff w=ffffff m=3a0a2c g=3f8a48 G=2a5a3a l=8ac85a y=d8ff5a', '''
........ .....kkk ...kkddd ..kddccc .kdcyycc .kcykycc kdcyyccc kccccccc kwkwkwkw kmmmmmmm kwkwkwkw .kbbbbbb ..kkkkgg .kllkkgk kglk.klk .kk...kk''', '''
................ ....kkkkk....... ..kkddddckk..... .kddccccccbk.... kdcyyccccccbk... kckyycccccccbk.. kcccccccccccbbk. kkwkwkwccccbbbk. kmmmmmmkccbbbak. kwkwkwkkbbbbbk.. .kbbbbbbbbbbk... ..kkkkkgkkkk.... .kllk.kgk..kk... kglk..klgkkllk.. .kk..klkkllkgk.. .....kk..kk.kk..''', 'chomp', (), 'yckcwcmc'),
 'Salya': M('a=6a2a4a b=b04a72 c=ea82a0 d=ffc4d0 g=7a8a4a G=b4c46a L=e0ec9a w=ffffff', '''
........ .....kkk ...kkddd ..kddccc .kdcckkk .kckkddk kdckdcck kcckckkc kcckcckk .kbckkkc ..kbbccc .k.kkkkk kGk.kLLL .kkkGLLL ..kGGGGG ...kkkkk''', '''
................ .......kkkkk.... .....kkddcckk... ....kddckkkccbk. ....kdckddckcbk. .k.kdckdckkckbbk kwkkcckckccckbbk .kkkcckkcckkcbbk kGLkbcckkkkccbk. kGLLkbbccccbbak. kGkLGkkbbbbaak.. kGGGGGGkkkkkkkk. .kGGGGGGGGGGGgk. ..kggGGGGGGGgggk ...kkkkkkkkkkkk. ................''', 'crawl', ((3, 10, ['w']), (12, 10, ['w'])), 'wckc'),
 'Camur': M('a=4a3020 b=8a5c3a c=d09c66 d=fbdca8 y=d8ff5a w=ffffff m=2a1610 v=7ab85e', '''
........ .....kkk .k..kkdd kdkkddcc kdckdccc .kckcyyc .kcccywc kkccccck .kcccccm .kccmmmm ..kccmmm ..kbcccc .kbbvccb kabbbbbb .kaabbaa ..kkkkkk''', '''
................ .....kkkk....... ....kddcckk..... .kk.kdccccbk.... kdckdcccccbbk... kccckyyccccbk... .kkccywccccbbk.. ..kccccccccbbk.. .kmmmcccccbbbk.. .kmmmmccccbbak.. ..kmmccccvbbak.. ..kccccccbbbak.. .kbbvcccbbbaak.. kabbbbbbbbbaaak. .kaaabbaaaaaak.. ..kkkkkkkkkkk...''', 'crawl', (), 'ycwcmc'),
 # ------------------------------------------------ Bulut Tapınağı
 'Bulutcuk': M('a=5a5f9a b=8a92cc c=bcc6ee d=eef2ff y=ffd83a Y=e8981e w=ffffff', '''
........ .....kkk ....kddd ..kkdddc .kddddcc kdddcccc kddkkccc kdcckkcc kccwkccc kcccccck .kbbcckk ..kkbbbb ....kkky .....kyy ......ky .......k''', '''
................ ......kkkk...... ...kkkddddk..... ..kdddddccckk... .kdddddcccccbk.. kddddccccccccbk. kkkddcccccccccbk kckkccccccccccbk kcwkcccccccccbbk kcccccccccccbbk. kkccccccbbbbbk.. .kkkbbbkkkkkk... ....kkkyyk...... .....kyyk....... ......kyk....... .......k........''', 'puff', (), 'wckc'),
 'Gelin': M('a=6a4a3a b=a87a58 c=dcb488 d=fbe6c4 w=ffffff s=9aa6bc S=e2e8f2 r=e0394c', '''
.kk..... kdck.... kdcckkkk .kddcccc .kdkkccc .kckkccc .kwwwwwk ..kkwwwk kSkkwwww kSSkkwww .kSSkccw ..kSkccw ...kdcww ...kccww ...kcckk ....kk..''', '''
................ .kk............. kdckkk......kk.. kddccck....kcck. kkkcccbk...kccbk kkkcccbk..kccbbk wwwwccbk..kccbk. .kkwwcck.kccbk.. SSk.kcccckccbk.. .SSkwccccccbbk.. ..SSkwcccccbk... ...kSkcccccbk... ....kwwccccbk... ....kcckkkccbk.. ....kck...kcck.. .....k.....kk...''', 'walk', (), 'kcwc'),
 'Turna': M('a=8a90b4 b=c0c6dc c=eceff6 d=ffffff r=e0394c R=a02440 y=e8a83a Y=8a5a1e i=2a2c48', '''
......kk .....krr .....kdc .....kik .....kcy ......ky kk..kkcc kdkkddcc kiddcccc .kidcccc ..kkcccc ....kccc .....kcb .....kyk .....yk. .....kk.''', '''
...kkk.......... ..krrRk......... .kddckk......... kkickck......... yykcck.....kkk.. .kkkck...kkiik.. ...kck.kkddcik.. ...kcckddddciik. ...kdccdddccik.. ....kccccccccik. ....kbccccccckk. .....kkbccbbk... .......kkkkk.... .......yky...... ......yky....... ......kkkk......''', 'flap', (), 'rdRcickyyk', '''
......kk .....krr .....kdc .....kik .....kcy ......ky ....kkcc .kkkddcc kddddccc kidckccc kiik.kcc .kk..kcc .....kcb .....kyk .....yk. .....kk.''', '''
...kkk.......... ..krrRk......... .kddckk......... kkickck......... yykcck.......... .kkkck....kkk... ...kck..kkcciikk ...kcckkddddccik ...kdccdddccckk. ....kccciiicck.. ....kbcccccbk... .....kkbcbbk.... .......kkkk..... .......yky...... ......yky....... ......kkkk......'''),
 'Can': M('a=2a7a98 b=4fb4cc c=9ae4ea d=e8ffff r=e0394c R=a02440 y=f6c04a w=ffffff p=fff0d8 P=d8b898', '''
.......k .......k .....kkk ...kkddd ..kdddcc .kddccrr .kdccrrr .kdkkccc .kckwccc .kcccccc .krryyrr ..kkkkkk .......P .....kpp .....kpr .....kpp''', '''
.......k........ .......k........ .....kkkkk...... ...kkddddckk.... ..kdddccccccbk.. .kddccrrccccbbk. .kkkcrrrrcccbbk. .kkwccrrccccbbk. .kcccccccccbbbk. .kccccccccbbbak. .krryyrryyrryrk. ..kkkkkkkkkkkk.. .......Pk....... ......kpPk...... ......krPk...... ......kpPk......''', 'swing', (), 'kcwcrbRb'),
 'Aslan': M('a=2a6a78 b=3f9a9c c=7ed0c0 d=c8f6dc h=fff6e0 H=e0c8a8 w=ffffff y=ffd83a r=e0394c', '''
........ ..kkkkkk .kccdccd kccdcccd kcchhhhc kchhhhhh kchkkhhh kchkyhhh kchhhhhk kcHhhhkk .kcHwkwk .kkcHrrr ..kdkHHH ..kdcckb ..kcck.. ..kkkk..''', '''
................ ...kkkkk........ ..kcdcdck....kk. .kcdcdcccck.kcdk khhhcdcdccckcdck khhhhcdcdcckccck kkkhhccdccckcck. kkyhhhccdccbkck. khhhhhcdcccccbk. kkhhhhccccccccbk .kwkwHccccccccbk ..krrHkccccccbbk ...kkkdccccccbk. ....kdcckkkccbk. ....kcck..kcck.. ....kkkk..kkkk..''', 'walk', (), 'hckcycrbHbwc'),
}


def grid(rows, w):
    out = []
    for r in rows:
        r = (r + '.' * w)[:w]; out.append(list(r))
    while len(out) < 16: out.append(['.'] * w)
    return np.array(out[:16])


def front(m, rows, over=True):
    L = grid(rows, 8); R = np.vectorize(lambda c: DARK.get(c, c))(L[:, ::-1]); g = np.full((18, 22), '.'); g[2:18, 3:11] = L; g[2:18, 11:19] = R
    if over:
        for x, y, art in m['over']:
            for j, r in enumerate(art):
                for i, ch in enumerate(r):
                    if ch != '.' and 0 <= x + i + 3 < 22 and 0 <= y + j + 2 < 18 and (g[y + j + 2, x + i + 3] == '.' or len(m['over']) > 0 and (x < 12 or g[y + j + 2, x + i + 3] == '.')): g[y + j + 2, x + i + 3] = ch
    return g


def side(rows): g = np.full((18, 22), '.'); g[2:18, 3:19] = grid(rows, 16); return g


def rear(m, g):   # the back: the face gone, its ink too (ink that touches the outside stays)
    b = g.copy(); mp = m['back']; h, w = g.shape
    out = np.zeros((h, w), bool); st = [(0, 0)]; seen = {(0, 0)}
    while st:
        y, x = st.pop(); out[y, x] = True
        for a, c in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= a < h and 0 <= c < w and (a, c) not in seen and g[a, c] == '.': seen.add((a, c)); st.append((a, c))
    for y in range(h):
        for x in range(w):
            ch = g[y, x]
            if ch in mp and ch != 'k': b[y, x] = mp[ch]
            elif ch == 'k' and 'k' in mp:
                near = any(0 <= y + a < h and 0 <= x + c < w and g[y + a, x + c] == '.' for a in (-1, 0, 1) for c in (-1, 0, 1)); row = y > 14
                if not near and not row: b[y, x] = mp['k'] if x < 11 else DARK.get(mp['k'], mp['k'])
    return b


def move(g, dy=0): out = np.full_like(g, '.'); h = g.shape[0]; out[max(0, dy):h + min(0, dy)] = g[max(0, -dy):h - max(0, dy)]; return out
def squash(g):   # one row lower, the feet stay
    out = g.copy(); rows = [y for y in range(18) if (g[y] != '.').any()]
    if len(rows) < 6: return g
    k = rows[len(rows) * 5 // 8]; out[rows[0] + 1:k + 1] = g[rows[0]:k]; out[rows[0]] = '.'; return out
def stretch(g):
    rows = [y for y in range(18) if (g[y] != '.').any()]; k = rows[len(rows) * 5 // 8]; out = g.copy(); out[rows[0] - 1:k] = g[rows[0]:k + 1]; return out if rows[0] > 0 else g
def shear(g, a):   # leans: rows slide, the more the lower they hang
    out = np.full_like(g, '.')
    for y in range(18):
        o = int(round(a * max(0, y - 11) / 6)); r = np.roll(g[y], o); out[y] = r
    return out
def tail(g, a, left=True):   # the rear half of a fish swings
    out = np.full_like(g, '.'); w = g.shape[1]
    for x in range(w): o = int(round(a * max(0, (x - 12) / 6))) if left else 0; out[:, x] = np.roll(g[:, x], o)
    return out
def step(g, foot):   # one foot lifted, the body a pixel up
    out = move(g, -1); rows = [y for y in range(18) if (g[y] != '.').any()]; last = rows[-1]; xs = [x for x in range(22) if g[last, x] != '.']
    if not xs: return out
    mid = (min(xs) + max(xs)) / 2
    for x in range(22):
        if (x < mid) != (foot == 0): out[last, x] = g[last, x]; out[last - 1, x] = g[last - 1, x]
    return out


def pictures(name):
    m = MON[name]; F0, S0 = front(m, m['front']), side(m['side']); ga = m['gait']; out = {}
    F1 = front(m, m['alt'].split()) if m['alt'] else None; S1 = side(m['salt'].split()) if m['salt'] else None
    for d, g, alt in (('d', F0, F1), ('u', rear(m, F0), rear(m, F1) if F1 is not None else None), ('l', S0, S1)):
        if ga == 'hop': fr = [g, squash(g), move(stretch(g), -1), g]
        elif ga == 'walk': fr = [g, step(g, 0), g, step(g, 1)]
        elif ga == 'puff': fr = [g, squash(g), g, stretch(g)]
        elif ga == 'swim': fr = [g, tail(g, 1.4) if d == 'l' else move(g, -1), g, tail(g, -1.4) if d == 'l' else g] if True else None
        elif ga == 'sway': fr = [g, shear(g, 1.2), move(g, -1), shear(g, -1.2)]
        elif ga == 'swing': fr = [g, shear(g, 1.6), g, shear(g, -1.6)]
        elif ga == 'spin': fr = [g, squash(g), move(stretch(g), -1), squash(g)]
        elif ga == 'chomp': fr = [g, squash(g), stretch(g), g]
        elif ga == 'crawl': fr = [g, squash(g), g, stretch(g)]
        elif ga == 'flap': fr = [g, move(alt, -1), alt, move(g, 0)]
        for i, q in enumerate(fr): out[f'{d}{i}'] = q
    for i in range(4): out[f'r{i}'] = out[f'l{i}'][:, ::-1]
    pal = {'k': (0x14, 0x1b, 0x1b), **{k: tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) for k, v in m['pal'].items()}}; ims = {}
    for k, q in out.items():
        a = np.zeros((18, 22, 4), np.uint8)
        for y in range(18):
            for x in range(22):
                if q[y, x] != '.':
                    if q[y, x] not in pal: raise SystemExit(f'{name} {k}: letter {q[y, x]} has no colour')
                    a[y, x, :3] = pal[q[y, x]]; a[y, x, 3] = 255
        ims[k] = Image.fromarray(a, 'RGBA')
    bb = [i.getbbox() for i in ims.values()]; hw = max(max(11 - b[0], b[2] - 11) for b in bb); top = min(b[1] for b in bb)
    return {k: i.crop((11 - hw, top, 11 + hw, 18)) for k, i in ims.items()}


if __name__ == '__main__':
    out = sys.argv[sys.argv.index('--preview') + 1]; K = 5; names = list(MON); cw, ch = 24, 20; per = 7; cols = 2
    W = Image.new('RGBA', (cols * per * cw * K, ((len(names) + cols - 1) // cols) * ch * K), (104, 132, 112, 255))
    for i, n in enumerate(names):
        p = pictures(n)
        for j, k in enumerate(('d0', 'd1', 'd2', 'l0', 'l1', 'l2', 'u0')): im = p[k]; W.alpha_composite(im.resize((im.width * K, im.height * K), 0), (((i % cols) * per + j) * cw * K + (cw - im.width) * K // 2, (i // cols) * ch * K + (ch - im.height) * K))
    W.convert('RGB').save(out); print(len(names), W.size)
