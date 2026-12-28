#!/bin/bash
# lookS.sh SHOT SET frames res spp cols : a contact sheet of a few pictures of one set of a shot
S=$1; K=$2; rm -rf ../look/$S$K; "/c/Program Files/Blender Foundation/Blender 4.1/blender.exe" -b --factory-startup -P shot$S.py -- --set $K --look $3 --res ${4:-34} --spp ${5:-32} 2>&1 | grep "Error\|line \|DONE\|error" | head -8; py -3.12 -W ignore post.py ../look/$S$K ../out/$S$K.png $S$K ${6:-6}
