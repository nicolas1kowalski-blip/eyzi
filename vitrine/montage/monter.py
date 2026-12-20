#!/usr/bin/env python3
# monter.py <plan.json> <sortie.mp4> [--musique] : monte la vidéo du site à partir des films de la vitrine.
# --musique : ajoute en fond la petite musique de musique.py, qui se fait discrète quand l'application parle.
# Chaque plan : {"carton": "titre", "d": 3} ou {"morceaux": [[film, début, fin], ...], "legende": "id"} (+ "plein": true
# pour un plan plein cadre, sans fond ni légende : l'ouverture) ;
# l'application est réduite dans le cadre (fond.png + masque.png), la légende s'affiche dessous.
# Le son : si le dossier d'un film a sa piste.wav (refaite par son.py), chaque morceau en prend le même passage ;
# les cartons sont muets ; les fondus enchaînent aussi le son ; le tout est mis au niveau habituel (-16 LUFS).
# --refaire 7,9 : ne refait que ces plans (numéros dans plan.json, à partir de 0) et reprend les autres dans segments/
# tels qu'ils sont (utile quand on ne remplace qu'un passage et que les films des autres ne sont plus là).
import json, subprocess, sys, os
V = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(V, 'cartons'); T = os.path.join(V, 'segments')
os.makedirs(T, exist_ok=True)
plan = json.load(open(sys.argv[1])); sortie = sys.argv[2]; FONDU = 0.4
def run(cmd): subprocess.run(cmd, check=True)
refaire = None
if '--refaire' in sys.argv: refaire = {int(x) for x in sys.argv[sys.argv.index('--refaire') + 1].split(',')}
segs, durees, sons = [], [], []
for i, p in enumerate(plan):
    out = os.path.join(T, f'{i:02d}.mp4'); son = os.path.join(T, f'{i:02d}.wav')
    if refaire is not None and i not in refaire and os.path.exists(out) and os.path.exists(son):
        sons.append(son); segs.append(out)
        durees.append(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout))
        print(f'{i:02d} {durees[-1]:.2f}s (repris)', flush=True); continue
    if 'carton' in p:
        d = p['d']
        run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-t', str(d), '-i', os.path.join(C, p['carton'] + '.png'),
             '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', out])
    else:
        ins, parts = [], []
        for k, m in enumerate(p['morceaux']):
            film, a, b = m[:3]; rogne = f'crop={m[3]},' if len(m) > 3 else ''  # 4e champ : recadrage (ex. barre des tâches)
            ins += ['-ss', str(a), '-to', str(b), '-i', film]
            parts.append(f'[{k}:v]fps=30,setpts=PTS-STARTPTS,{rogne}scale=1088:612:flags=lanczos[m{k}]')
        n = len(p['morceaux']); d = sum(m[2] - m[1] for m in p['morceaux'])
        f = ';'.join(parts) + ';' + ''.join(f'[m{k}]' for k in range(n)) + f'concat=n={n}:v=1:a=0,format=rgba[app]'
        if p.get('plein'):  # plein cadre (l'ouverture) : l'application occupe toute l'image, sans le fond ni le cadre
            f = f.replace('scale=1088:612', 'scale=1280:720') + ';[app]null[base]'
        else:
            ins += ['-loop', '1', '-t', str(d), '-i', os.path.join(C, 'fond.png'), '-loop', '1', '-t', str(d), '-i', os.path.join(C, 'masque.png')]
            f += f';[{n+1}:v]crop=1088:612:96:14,format=gray[mq];[app][mq]alphamerge[appr];[{n}:v]format=rgba[fd];[fd][appr]overlay=96:14[base]'
        if p.get('legende'):
            ins += ['-loop', '1', '-t', str(d), '-i', os.path.join(C, p['legende'] + '.png')]
            f += f';[{n+2}:v]format=rgba,fade=t=in:st=0.3:d=0.35:alpha=1,fade=t=out:st={d-0.75:.2f}:d=0.35:alpha=1[lg];[base][lg]overlay=0:0[v]'
        else:
            f += ';[base]null[v]'
        f += ';[v]format=yuv420p[o]'
        run(['ffmpeg', '-v', 'error', '-y'] + ins + ['-filter_complex', f, '-map', '[o]', '-t', f'{d:.3f}', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', out])
    # le son du segment, de la même durée que l'image
    if 'carton' in p:
        run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'anullsrc=r=48000:cl=stereo', '-t', str(p['d']), son])
    else:
        ains, af = [], []
        for k, m in enumerate(p['morceaux']):
            film, a, b = m[:3]; piste = os.path.join(os.path.dirname(os.path.abspath(film)), 'piste.wav'); dk = b - a
            if os.path.exists(piste): ains += ['-ss', str(a), '-to', str(b), '-i', piste]
            else: ains += ['-f', 'lavfi', '-t', str(dk), '-i', 'anullsrc=r=48000:cl=stereo']
            af.append(f'[{k}:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:{dk:.3f},afade=t=in:d=0.04,afade=t=out:st={max(0, dk - 0.08):.3f}:d=0.08[a{k}]')
        n = len(p['morceaux']); d = sum(m[2] - m[1] for m in p['morceaux'])
        f = ';'.join(af) + ';' + ''.join(f'[a{k}]' for k in range(n)) + f'concat=n={n}:v=0:a=1,apad,atrim=0:{d:.3f}[o]'
        run(['ffmpeg', '-v', 'error', '-y'] + ains + ['-filter_complex', f, '-map', '[o]', son])
    sons.append(son)
    segs.append(out); durees.append(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout))
    print(f'{i:02d} {durees[-1]:.2f}s', flush=True)
# fondus enchaînés : l'image d'un côté, le son de l'autre, puis le son mis au niveau habituel (-16 LUFS, gain fixe)
n = len(segs)
ins = []; [ins.extend(['-i', x]) for x in segs]
f = [f'[{k}:v]settb=AVTB,setpts=PTS-STARTPTS,fps=30,format=yuv420p[s{k}]' for k in range(n)]
prec, t = '[s0]', durees[0]
for k in range(1, n):
    t -= FONDU
    lab = f'[x{k}]' if k < n - 1 else '[o]'
    f.append(f'{prec}[s{k}]xfade=transition=fade:duration={FONDU}:offset={t:.3f}{lab}')
    prec = lab; t += durees[k]
image = os.path.join(T, 'image.mp4')
run(['ffmpeg', '-v', 'error', '-y'] + ins + ['-filter_complex', ';'.join(f), '-map', '[o]', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '23',
     '-pix_fmt', 'yuv420p', image])
ins = []; [ins.extend(['-i', x]) for x in sons]
f = [f'[{k}:a]asetpts=PTS-STARTPTS[b{k}]' for k in range(n)]
prec = '[b0]'
for k in range(1, n):
    lab = f'[y{k}]' if k < n - 1 else '[ao]'
    f.append(f'{prec}[b{k}]acrossfade=d={FONDU}:c1=tri:c2=tri{lab}')
    prec = lab
if '--musique' in sys.argv:
    musique = os.path.join(T, 'musique.wav')
    run([sys.executable, os.path.join(V, 'musique.py'), f'{t:.3f}', musique])
    ins += ['-i', musique]
    f.append(f'[ao]asplit=2[app][sc];[{n}:a]volume=0.45[mu];[mu][sc]sidechaincompress=threshold=0.05:ratio=4:attack=30:release=600[mud];'
             '[app][mud]amix=inputs=2:normalize=0:duration=first[am]')
else:
    f.append('[ao]anull[am]')
melange = os.path.join(T, 'son.wav')
run(['ffmpeg', '-v', 'error', '-y'] + ins + ['-filter_complex', ';'.join(f), '-map', '[am]', '-c:a', 'pcm_s16le', melange])
mesure = subprocess.run(['ffmpeg', '-hide_banner', '-i', melange, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
niveau = float([l for l in mesure.splitlines() if l.strip().startswith('I:')][-1].split()[1])
gain = -16 - niveau
run(['ffmpeg', '-v', 'error', '-y', '-i', image, '-i', melange, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
     '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', sortie])
print('total', round(t, 2), 's ; son', round(niveau, 1), 'LUFS, gain', round(gain, 1), 'dB')
