#!/usr/bin/env python3
# monter.py <plan.json> <sortie.mp4> : monte la vidéo du site à partir des films de la vitrine.
# Chaque plan : {"carton": "titre", "d": 3} ou {"morceaux": [[film, début, fin], ...], "legende": "id"} ;
# l'application est réduite dans le cadre (fond.png + masque.png), la légende s'affiche dessous.
import json, subprocess, sys, os
V = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(V, 'cartons'); T = os.path.join(V, 'segments')
os.makedirs(T, exist_ok=True)
plan = json.load(open(sys.argv[1])); sortie = sys.argv[2]; FONDU = 0.4
def run(cmd): subprocess.run(cmd, check=True)
segs, durees = [], []
for i, p in enumerate(plan):
    out = os.path.join(T, f'{i:02d}.mp4')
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
        ins += ['-loop', '1', '-t', str(d), '-i', os.path.join(C, 'fond.png'), '-loop', '1', '-t', str(d), '-i', os.path.join(C, 'masque.png')]
        f += f';[{n+1}:v]crop=1088:612:96:14,format=gray[mq];[app][mq]alphamerge[appr];[{n}:v]format=rgba[fd];[fd][appr]overlay=96:14[base]'
        if p.get('legende'):
            ins += ['-loop', '1', '-t', str(d), '-i', os.path.join(C, p['legende'] + '.png')]
            f += f';[{n+2}:v]format=rgba,fade=t=in:st=0.3:d=0.35:alpha=1,fade=t=out:st={d-0.75:.2f}:d=0.35:alpha=1[lg];[base][lg]overlay=0:0[v]'
        else:
            f += ';[base]null[v]'
        f += ';[v]format=yuv420p[o]'
        run(['ffmpeg', '-v', 'error', '-y'] + ins + ['-filter_complex', f, '-map', '[o]', '-t', f'{d:.3f}', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', out])
    segs.append(out); durees.append(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout))
    print(f'{i:02d} {durees[-1]:.2f}s', flush=True)
# fondus enchaînés
ins = []; [ins.extend(['-i', s]) for s in segs]
f = [f'[{k}:v]settb=AVTB,setpts=PTS-STARTPTS,fps=30,format=yuv420p[s{k}]' for k in range(len(segs))]
prec, t = '[s0]', durees[0]
for k in range(1, len(segs)):
    t -= FONDU
    lab = f'[x{k}]' if k < len(segs) - 1 else '[o]'
    f.append(f'{prec}[s{k}]xfade=transition=fade:duration={FONDU}:offset={t:.3f}{lab}')
    prec = lab; t += durees[k]
run(['ffmpeg', '-v', 'error', '-y'] + ins + ['-filter_complex', ';'.join(f), '-map', '[o]', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '23',
     '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sortie])
print('total', round(t, 2), 's')
