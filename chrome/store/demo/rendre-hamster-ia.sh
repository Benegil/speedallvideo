#!/bin/bash
# 10/12/2026 : hamster.webm à partir des clips LTX-2.5 (ComfyUI) au lieu de l'animation hamster.html.
#   0-8 s   : hamster calme (lent_i2v_s42, image-vers-vidéo partie de la 1re image de l'essai),
#             4 s aller puis 4 s retour : la boucle revient pile sur la 1re image de l'essai.
#   8-23,1 s : essai_ltx25 (hamster agité) RALENTI 3x, pour qu'en 3x (la vraie extension) il
#             s'affiche à sa vitesse d'origine.
# hamster-fin.png (carte de fin) reste produit par rendre-hamster.mjs.
set -euo pipefail
cd "$(dirname "$0")"
LENT=${LENT:-$HOME/ComfyUI/output/video/lent_i2v_s42_00001_.mp4}
VITE=${VITE:-$HOME/ComfyUI/output/video/essai_ltx25_00001_.mp4}
ffmpeg -y -loglevel error -i "$LENT" -i "$VITE" -filter_complex \
 "[0:v]trim=0:4,setpts=PTS-STARTPTS,scale=960:-2,fps=30,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[lent];\
  [1:v]setpts=3*PTS,scale=960:-2,fps=30[vite];[lent][vite]concat=n=2:v=1,format=yuv420p[v]" \
 -map "[v]" -an -c:v libvpx-vp9 -b:v 0 -crf 24 -g 15 hamster.webm
ffprobe -v error -show_entries format=duration -of csv=p=0 hamster.webm
