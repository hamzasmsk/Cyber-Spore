#!/bin/bash
# runS.sh SHOT "sets" start:step spp : whole sets, one after the other; pictures that exist are kept
S=$1; IFS=: read A C <<< "$3"; for K in $2; do "/c/Program Files/Blender Foundation/Blender 4.1/blender.exe" -b --factory-startup -P shot$S.py -- --set $K --frames $A:9999:$C --spp ${4:-48} 2>&1 | grep "DONE\|Error\|line "; done
