#!/bin/bash
# runU.sh "U0 U1" start:step spp : the passages of the short films at full size (after useq.py)
IFS=: read A C <<< "$2"; for K in $1; do N=$(py -3.12 -c "import ads; print(ads.U['$K']['n'])"); "/c/Program Files/Blender Foundation/Blender 4.1/blender.exe" -b --factory-startup -P shotU.py -- --set $K --frames $A:$N:$C --spp ${3:-40} 2>&1 | grep "DONE\|Error\|line "; done
