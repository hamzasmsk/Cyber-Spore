#!/bin/bash
# lookT.sh SET frames res spp cols : a contact sheet of a passage
K=$1; rm -rf ../look/T$K; "/c/Program Files/Blender Foundation/Blender 4.1/blender.exe" -b --factory-startup -P shotT.py -- --set $K --look $2 --res ${3:-34} --spp ${4:-32} 2>&1 | grep "Error\|line \|DONE" | head -8; py -3.12 -W ignore post.py ../look/T$K ../out/T$K.png T ${5:-8}
