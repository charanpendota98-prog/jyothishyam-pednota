#!/bin/bash
set -e
cd /home/user/jyothishyam-pednota
for spec in "A 1-12" "B 13-24" "C 25-36" "D 37-46"; do
  set -- $spec
  BATCH=$1 PAGES=$2 node shoot-batch.mjs >> pdf-out/reexport.log 2>&1
  echo "batch $1 done $(date +%T)" >> pdf-out/reexport.log
done
echo EXPORT_DONE >> pdf-out/reexport.log
