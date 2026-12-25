#!/bin/bash
B="/c/Program Files/Blender Foundation/Blender 4.1/blender.exe"; A=${1:-0}; C=${2:-2}; SPP=${3:-56}
for K in 0 1 2 3; do "$B" -b --factory-startup -P shotG.py -- --set $K --frames $A:48:$C --spp $SPP 2>&1 | grep "DONE\|Error\|line "; done
./run.sh "H K I" $A:$C $SPP
