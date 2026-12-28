#!/bin/bash
# look.sh SHOT frames res spp cols : a contact sheet of a few pictures of a shot
S=$1; rm -rf ../look/$S; "/c/Program Files/Blender Foundation/Blender 4.1/blender.exe" -b --factory-startup -P shot$S.py -- --look $2 --res ${3:-45} --spp ${4:-64} 2>&1 | grep -v "^Fra:\|^Saved\|^Blender\|^$\|Read prefs\|quit" | head -${6:-14}; py -3.12 -W ignore post.py ../look/$S ../out/$S.png $S ${5:-4}
