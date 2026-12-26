#!/bin/bash
# runT.sh "sets" start step spp : the passages at full size (after seq.py)
for K in $1; do N=$(py -3.12 -c "import edit; print(edit.T[$K]['n'])"); "/c/Program Files/Blender Foundation/Blender 4.1/blender.exe" -b --factory-startup -P shotT.py -- --set $K --frames $2:$N:$3 --spp ${4:-40} 2>&1 | grep "DONE\|Error\|line "; done
