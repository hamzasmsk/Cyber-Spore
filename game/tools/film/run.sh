#!/bin/bash
# run.sh "shots" a:b:c spp : the pictures of whole shots, one after the other; frames that exist are kept
STEP=$2; SPP=${3:-56}
for S in $1; do N=$(grep -o "Film('$S', [0-9]*" shot$S.py | grep -o "[0-9]*$"); IFS=: read A C <<< "$STEP"; "/c/Program Files/Blender Foundation/Blender 4.1/blender.exe" -b --factory-startup -P shot$S.py -- --frames $A:$N:$C --spp $SPP 2>&1 | grep "DONE\|Error\|line "; done
