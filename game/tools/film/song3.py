# The waltz of the star: which step of which bar strikes (6 steps of .2 s a bar); every strike is one monster (or two side by side) and one note of the song
STEP = .2
#        steps that strike, and the notes of the song on them (a pair of monsters = two notes together)
BARS = [ {0: 'D5', 2: 'A4', 3: 'D5', 4: 'E5'},            # 0 Bambu Vadisi
         {0: 'F#5', 2: 'E5', 3: 'D5'},                    # 1 Kiraz Bahcesi
         {0: 'G5', 2: 'F#5', 3: 'G5', 4: 'A5'},           # 2 Kara Orman
         {0: 'E5', 2: 'C#5', 3: 'E5 G5'},                 # 3 Mercan Kiyisi
         {0: 'F#5', 2: 'D5', 3: 'F#5', 4: 'A5'},          # 4 Kizil Kanyon
         {0: 'B5', 2: 'A5', 3: 'F#5'},                    # 5 Fener Sehri
         {0: 'G5', 2: 'B4', 3: 'D5', 4: 'G5'},            # 6 Buz Gecidi
         {0: 'E5', 2: 'F#5', 3: 'G5 B5'},                 # 7 Zehirli Bataklik
         {0: 'A5', 2: 'G5', 3: 'E5', 4: 'C#5'},           # 8 Kul Diyari
         {0: 'F#5', 2: 'E5', 3: 'D5'} ]                   # 9 Bulut Tapinagi
COUNT = sum(len(n.split()) for b in BARS for n in b.values())
if __name__ == '__main__': print('monsters struck:', COUNT)
