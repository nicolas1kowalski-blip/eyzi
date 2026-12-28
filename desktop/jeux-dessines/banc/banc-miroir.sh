#!/bin/bash
# Le miroir magique sur une vraie vidéo (un adulte, une vidéo libre de droits), sans Windows ni caméra : voir BancMiroir.cs.
#   CSC=/chemin/csc.exe ./banc-miroir.sh <dossier> <vidéo.mp4> "0.5 c:0|2 f:3|2.3 c:1"        une planche toutes les secondes
#   CSC=/chemin/csc.exe ./banc-miroir.sh <dossier> <vidéo.mp4> "essaie yeux 8"                 toutes les pièces d'une famille sur l'image n° 8
# (yeux, nez, bouche, oreilles, chapeau, cou, magie). Le suivi du visage est lent sous mono : il est gardé à côté de la vidéo.
ICI="$(cd "$(dirname "$0")" && pwd)"; APP="$ICI/../../MesPremiersJeux"; JEU="$APP/Games"; D="$1"; mkdir -p "$D/jpg"
mono "${CSC:?indiquer CSC=/chemin/vers/csc.exe}" -nologo -unsafe+ -langversion:9.0 -warn:0 -optimize+ -main:BancMiroir -out:"$D/banc-miroir.exe" -r:/usr/lib/mono/4.5/System.Numerics.dll "$ICI/BancMiroir.cs" "$ICI/Banc.cs" "$APP"/Lib/Visage/*.cs $(grep -o '"$JEU"/[A-Za-z*]*[.]cs' "$ICI/banc.sh" | sort -u | sed "s#\"[$]JEU\"#$JEU#") || exit 1
[ -f "$D/video.raw" ] || ffmpeg -y -loglevel error -i "$2" -vf "fps=10,scale=640:480:force_original_aspect_ratio=increase,crop=640:480" -t 6 -pix_fmt bgra -f rawvideo "$D/video.raw"
ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgra -s 640x480 -i "$D/video.raw" -q:v 3 "$D/jpg/%04d.jpg"
rm -rf "$D/images"; EYZI_VISAGE="$APP/Visage/visage.bin" mono -O=all "$D/banc-miroir.exe" "$D/images" "$D/video.raw" 640 480 10 "$(cd "$D" && pwd)/jpg" "$3" 10 && node "$ICI/images.js" "$D/images" --planche 3
