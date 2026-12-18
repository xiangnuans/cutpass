#!/bin/bash
set -eu
ff=${FFMPEG:-ffmpeg}
dir=$(mktemp -d)
trap 'rm -f "$dir/score.wav"; rmdir "$dir"' EXIT
python3 scripts/score.py "$dir/score.wav"
"$ff" -loglevel error -i "$1" -i "$dir/score.wav" -filter_complex "[0:v]split=3[a][b][c];[a]trim=start=0:end=2.6,setpts=(PTS-STARTPTS)*1.55,scale=1536:864,crop=1536:702,fps=24,setsar=1[x];[b]trim=start=1.72:end=4.6,setpts=(PTS-STARTPTS)*1.5,crop=1040:540:530:300,scale=1536:702:force_original_aspect_ratio=increase,crop=1536:702,fps=24,setsar=1[y];[c]trim=start=3.2:end=7.76,setpts=(PTS-STARTPTS)*1.55,scale=1536:864,crop=1536:702,fps=24,setsar=1[z];[x][y][z]concat=n=3:v=1:a=0,eq=saturation=1.19:contrast=1.055,colorbalance=rs=-0.045:bs=0.04:rh=0.08:bh=-0.055,fade=t=out:st=14.15:d=0.84[film]" -map "[film]" -map 1:a -t 15 -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 160k -y web/afterglow.mp4
"$ff" -loglevel error -i web/afterglow.mp4 -vf "fps=0.8,scale=144:66,tile=12x1" -frames:v 1 -q:v 3 -y web/strip.jpg
"$ff" -loglevel error -ss 2.65 -i web/afterglow.mp4 -frames:v 1 -q:v 2 -y web/first.jpg
