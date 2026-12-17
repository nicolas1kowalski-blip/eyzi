// LES QUATRE PORTES DE L'ACCUEIL : le personnage d'Eyzi dans chaque monde (il joue, il lit, il peint, il parle),
// et les mêmes objets, seuls, pour les onglets de la barre du haut.
// Même moteur que les humeurs (rig.js + scene.js) ; les images sont fabriquées par fabrique-portes.js.
// À t = 0 : la pose au repos, c'est l'image fixe de la porte. Ensuite il s'anime : c'est ce qui se joue quand
// l'enfant regarde la porte. La dernière image rejoint la première, pour que l'animation tourne en boucle.
const mel=(a,b,u)=>({x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),plie:lerp(a.plie??.4,b.plie??.4,u),devant:u>.5?b.devant:a.devant,main:u>.5?(b.main??23):(a.main??23),pouce:u>.5?b.pouce:a.pouce});
const R=BRAS.repos;
const T=(d,f,w=7)=>`<path d="${d}" fill="${f}" stroke="${N}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const O=(cx,cy,r,f,w=7)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" stroke="${N}" stroke-width="${w}"/>`;
const L=(d,c,w=8)=>`<path d="${d}" fill="none" stroke="${N}" stroke-width="${w+8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const cl=(t,a,b)=>Math.sin(Math.PI*seg(t,a,b));
const reflet=(d,w=6,op=.75)=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
// un tracé (commandes absolues M, L, C, Z) agrandi de k autour de (cx, cy), puis ramené à l'origine
const ech=(d,k,cx,cy)=>d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g,(m,x,y)=>`${+((x-cx)*k).toFixed(1)},${+((y-cy)*k).toFixed(1)}`);
const DUREE=2.6;
const ETOILE5=(c='#FFE066')=>`<path d="M0,-30 L8,-10 L30,-9 L13,5 L19,27 L0,14 L-19,27 L-13,5 L-30,-9 L-8,-10 Z" fill="${c}" stroke="${N}" stroke-width="7" stroke-linejoin="round"/>`;
const CONFETTI=c=>`<rect x="-15" y="-9" width="30" height="18" rx="6" fill="${c}" stroke="${N}" stroke-width="6"/>`;
const GOUTTE=c=>`<path d="M0,-26 C-18,2 -20,22 0,26 C20,22 18,2 0,-26 Z" fill="${c}" stroke="${N}" stroke-width="7" stroke-linejoin="round"/>${reflet('M-7,6 q-2,8 4,12',4,.7)}`;
const BALLON=`${O(0,0,44,'#fff',7)}${['#FF4F7B','#5CC8FF','#FFE066'].map((c,i)=>`<path d="M0,0 L0,-44 A44,44 0 0 1 38.1,-22 Z" fill="${c}" stroke="${N}" stroke-width="4" stroke-linejoin="round" transform="rotate(${i*120})"/>`).join('')}${O(0,0,8,'#fff',4)}<path d="M-26,-22 q6,-12 20,-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`;
// des autocollants posés autour du personnage : [nom, dessin, x (depuis le personnage), y (depuis le sol), angle, taille] ; ils se balancent doucement, et sautent pendant l'action
function autour(S,t,x0,liste,saute=[1.4,2.0]){ liste.forEach((a,i)=>{ S.objet(a[0],a[1]); const v=Math.sin(t*2*Math.PI/DUREE*2+i*1.9), h=cl(t,saute[0]+i*.05,saute[1]+i*.05);
  S.poser(a[0],x0+a[2],SOL+a[3]+6*v-24*h,{rot:a[4]+5*v+16*h*(i%2?1:-1),sx:a[5]*(1+.14*h)}); }); }

const DECOR={
  jouer:()=>[['ballon',BALLON,214,-292,14,.66],['etoileJ',ETOILE5(),-208,-282,-12,1.0],['cfA',CONFETTI('#FF4F7B'),-236,-170,28,1],['cfB',CONFETTI('#5CC8FF'),232,-166,-24,1]],
  creer:()=>[['vague',L('M-62,0 C-42,-34 -22,34 0,0 C20,-34 40,34 62,0','#FFE066',15),204,-176,-10,.86],['gtA',GOUTTE('#5CC8FF'),236,-300,14,1],['gtB',GOUTTE('#6EDC8C'),-214,-306,-16,.9]],
  parler:()=>[['pbulle',PETITE_BULLE,-150,-300,-8,.46],['coeurP',COEUR,-176,-176,-14,.42]] };
// ── La manette ──
const MANETTE_D=ech('M30,25 L66,25 C78,25 84.5,34 86.5,47 L89.5,65 C91,74 85,80.5 78,78.5 C73,77 70,72 66,68 L62,64 L34,64 L30,68 C26,72 23,77 18,78.5 C11,80.5 5,74 6.5,65 L9.5,47 C11.5,34 18,25 30,25 Z',2.5,48,52);
const MANETTE=`${T(MANETTE_D,'#fff',8)}
  <path d="${ech('M11.5,62 L10.5,66 C9.5,73 13,77 18,75.5 C22,74.5 25,71 28,68 L33,61 L63,61 L68,68 C71,71 74,74.5 78,75.5 C83,77 86.5,73 85.5,66 L84.5,62',2.5,48,52)}" fill="none" stroke="#DCD5EF" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${MANETTE_D}" fill="none" stroke="${N}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M-64,-26 h14 v-14 h15 v14 h14 v15 h-14 v14 h-15 v-14 h-14 Z" fill="#7E3FF2" stroke="${N}" stroke-width="6" stroke-linejoin="round"/>
  ${O(24,-8,11.5,'#5CC8FF',6)}${O(50,-30,11.5,'#FF4F7B',6)}${O(50,6,0,'#6EDC8C',0)}
  ${reflet('M-62,-52 q30,-11 62,-11',7,.95)}
`;
const MANETTE_TENUE=MANETTE+`<ellipse cx="-76" cy="34" rx="15" ry="19" fill="#FFD24A" stroke="${N}" stroke-width="7" transform="rotate(24 -76 34)"/><ellipse cx="76" cy="34" rx="15" ry="19" fill="#FFD24A" stroke="${N}" stroke-width="7" transform="rotate(-24 76 34)"/>
  ${reflet('M-82,27 q3,-6 9,-7',4,.7)}${reflet('M70,27 q3,-6 9,-7',4,.7)}`;
scene('jouer',{titre:'',dit:'',cat:'porte',duree:DUREE,vignette:0,x:600},(t,o,S)=>{
  const joue=fen(t,.2,1.35,.15), gagne=fen(t,1.4,2.4,.16), w=Math.sin(t*26), h=cl(t,1.4,1.85);
  o.angle=3.5*Math.sin(t*10)*joue; o.saut=-12*h; o.sy=1+.06*h-.06*cl(t,1.3,1.42); o.tsy=1-.05*cl(t,1.3,1.42); o.tAngle=-3*Math.sin(t*10)*joue+4*gagne;
  o.px=.1*joue; o.py=lerp(.1,.85,joue)*(1-gagne); o.grand=1.06+.1*gagne; o.lid=.1*joue; o.brillant=gagne;
  o.oeil=gagne>.55?'heureux':'normal'; o.bouche=gagne>.35?'rire':joue>.4?'petit':'rire'; o.ouvre=gagne>.35?.85:.4; o.k=1.15; o.joues=.55+.3*gagne; o.sourcilY=5+8*gagne; o.sourcilTilt=-5*joue;
  const hy=-104-10*gagne, e=4*w*joue;
  o.g={x:-84,y:hy+e,plie:.7,devant:true,main:20,pouce:null}; o.d={x:84,y:hy-e,plie:-.7,devant:true,main:20,pouce:null};
  S.objet('manette',MANETTE_TENUE,true);
  return ()=>{ const [x,y]=P.monde(0,hy-22);
    S.poser('manette',x,y,{rot:-4+5*w*joue+3*Math.sin(t*12)*gagne,sx:.9*(1+.08*gagne)});
    autour(S,t,o.x,DECOR.jouer());
    S.particules('touches',t,.3,1.3,{n:4,forme:'rond',x:x,y:y-8,dx:230,vx:0,vy:-190,ex:420,ey:60,g:520,vie:.55,taille:.8,cadence:.24,couleurs:['#5CC8FF','#FF4F7B','#6EDC8C','#FFE066']});
    S.particules('etoiles',t,1.45,2.3,{n:8,forme:'etoile',x:x,y:y-150,dx:420,dy:150,vx:0,vy:-110,ex:460,ey:160,g:320,vie:.8,taille:1.2,rot:240,cadence:.09}); };
});

// ── Le livre (le même que dans l'humeur « Je lis ») et les lettres ──
const LIVRE=`${T('M-96,-60 L0,-70 L96,-60 L96,-52 L0,-62 L-96,-52 Z','#fff',5)}${T('M-96,-52 L-4,-62 L-4,58 L-96,50 Z','#7E3FF2',7)}${T('M96,-52 L4,-62 L4,58 L96,50 Z','#7E3FF2',7)}
  <path d="M-82,-38 L-18,-45 M-82,34 L-18,41" stroke="#B58BFF" stroke-width="5" stroke-linecap="round"/>${reflet('M-84,-22 L-84,18',5,.35)}
  <g transform="translate(50,-4) scale(1.7)"><path d="M0,-16 L4,-5 L16,-5 L6,3 L10,15 L0,8 L-10,15 L-6,3 L-16,-5 L-4,-5 Z" fill="#FFE066" stroke="${N}" stroke-width="4" stroke-linejoin="round"/></g>
`;
const LIVRE_TENU=LIVRE+`${O(-86,30,15,'#FFD24A',6)}${O(86,30,15,'#FFD24A',6)}${reflet('M-92,24 q3,-6 9,-7',4,.7)}${reflet('M80,24 q3,-6 9,-7',4,.7)}`;
const LETTRE=(m,c)=>`<text font-family="Fredoka One" font-size="74" text-anchor="middle" dominant-baseline="central" fill="${c}" stroke="${N}" stroke-width="13" paint-order="stroke" stroke-linejoin="round">${m}</text><text font-family="Fredoka One" font-size="74" text-anchor="middle" dominant-baseline="central" fill="${c}">${m}</text>`;
const LETTRES=[['A','#FF4F7B',-196,-268,-12],['B','#5CC8FF',188,-300,10],['C','#FFE066',226,-176,16],['1','#FFFFFF',-236,-150,-8]];
scene('apprendre',{titre:'',dit:'',cat:'porte',duree:DUREE,vignette:0,x:600},(t,o,S)=>{
  const lit=fen(t,.2,1.3,.18), ooh=fen(t,1.4,2.4,.18), u=seg(t,.2,1.3);
  o.px=lerp(0,lerp(-.6,.6,(u*2.2)%1),lit); o.py=lerp(.15,.85,lit)*(1-ooh)-.25*ooh; o.tAngle=3*lit-5*ooh; o.tdy=6*lit; o.lid=.16*lit;
  o.grand=1.06+.2*ooh; o.brillant=ooh; o.sourcilY=5+12*ooh; o.bouche=ooh>.4?'o':'rire'; o.ouvre=ooh>.4?.7:.4; o.k=1.0; o.joues=.55+.3*ooh; o.saut=-10*cl(t,1.4,1.7);
  const by=-112+5*Math.sin(t*5)*lit-8*ooh;
  o.g={x:-84,y:by+22,plie:.7,devant:true,main:20,pouce:null}; o.d={x:84,y:by+22,plie:-.7,devant:true,main:20,pouce:null};
  S.objet('livre',LIVRE_TENU,true); LETTRES.forEach(l=>S.objet('l'+l[0],LETTRE(l[0],l[1])));
  return ()=>{ const [x,y]=P.monde(0,by);
    S.poser('livre',x,y,{rot:2*Math.sin(t*5)*lit,sx:.96});
    LETTRES.forEach((l,i)=>{ const v=Math.sin(t*2*Math.PI/DUREE*2+i*1.7), saut=cl(t,1.4+i*.06,1.9+i*.06);
      S.poser('l'+l[0],o.x+l[2],SOL+l[3]+6*v-26*saut,{rot:l[4]+5*v+14*saut,sx:.82+.14*saut}); });
    S.particules('magie',t,1.45,2.3,{n:7,forme:'etoile',x:x,y:y-150,dx:300,vx:0,vy:-130,ex:380,ey:120,g:300,vie:.8,taille:1.0,rot:220,cadence:.1}); };
});

// ── La palette, le pinceau et le béret ──
const PALETTE_D=ech('M48,13 C71,13 89,28 89,48 C89,62 79,66.5 69,64.5 C62,63 56.5,66.5 57.5,72.5 C58.5,79.5 54,84 46,84 C24,84 7,68 7,48 C7,28 25,13 48,13 Z',1.5,48,48);
const PALETTE=`${T(PALETTE_D,'#F6D7A8',7)}${reflet('M-42,-32 q14,-14 36,-16',6,.7)}
  ${O(-30,-15,11,'#FF4F7B',5)}${O(-3,-29,11,'#FFE066',5)}${O(26,-20,11,'#5CC8FF',5)}${O(-36,13,11,'#6EDC8C',5)}${O(-14,34,10,'#B58BFF',5)}
  ${O(26,22,9,'#F26B8A',5)}`;
const PINCEAU=`${L('M0,26 L0,96','#E0A85E',10)}<rect x="-11" y="6" width="22" height="24" rx="4" fill="#C9CFDD" stroke="${N}" stroke-width="6"/>
  ${T('M-11,8 C-16,-14 -8,-34 0,-46 C8,-34 16,-14 11,8 Z','#7E3FF2',6)}${reflet('M-4,-22 q1,-8 4,-13',4,.7)}`;
const BERET=`${T('M-78,-58 C-96,-104 -52,-140 6,-138 C56,-136 92,-112 84,-80 C80,-64 56,-58 30,-64 C-4,-72 -44,-52 -78,-58 Z','#F0483E',8)}${reflet('M-58,-92 q14,-26 50,-32',8,.55)}${L('M10,-138 q4,-16 14,-20','#F0483E',5)}`;
const TRAIT=(c)=>`<path d="M-150,10 C-110,-52 -50,-78 0,-78 C50,-78 110,-52 150,10" fill="none" stroke="${N}" stroke-width="34" stroke-linecap="round"/><path d="M-150,10 C-110,-52 -50,-78 0,-78 C50,-78 110,-52 150,10" fill="none" stroke="${c}" stroke-width="20" stroke-linecap="round"/>`;
scene('creer',{titre:'',dit:'',cat:'porte',duree:DUREE,vignette:0,x:560},(t,o,S)=>{
  const peint=fen(t,.2,2.4,.2), u=seg(t,.3,2.2), bal=Math.sin(u*Math.PI*2);
  o.sol=SOL+18;
  o.angle=2.5*bal*peint; o.tAngle=5*bal*peint+3; o.px=lerp(.25,.75*Math.cos(u*Math.PI*2),peint); o.py=lerp(-.05,-.55-.2*Math.abs(bal),peint); o.grand=1.06; o.brillant=.6*peint;
  o.bouche=peint>.5?'rire':'sourire'; o.ouvre=.55; o.k=1.15; o.joues=.6; o.saut=-12*cl(t,2.0,2.4);
  o.g={x:-92,y:-150,plie:.5,devant:true,main:22,pouce:null};
  const bx=lerp(132,132+56*bal,peint), by=lerp(-262,-300-50*Math.cos(u*Math.PI*2),peint);
  o.d={x:bx,y:by,plie:-.35,main:24,pouce:-120};
  S.objet('beret',BERET,P.surTete); S.poser('beret',0,0,{rot:-6});
  S.objet('palette',PALETTE,P.surCorps); S.poser('palette',-104,-158,{rot:-14+3*bal*peint,sx:.92});
  ['#FF4F7B','#FFE066','#5CC8FF'].forEach((c,i)=>S.objet('arc'+i,TRAIT(c)));
  return ()=>{ const [mx,my]=P.main('d');
    S.objet('pinceau',PINCEAU,true); S.poser('pinceau',mx+6,my-34,{rot:22+14*bal*peint,sx:.95});
    const [x,y]=P.monde(60,-380);
    ['#FF4F7B','#FFE066','#5CC8FF'].forEach((c,i)=>{ const a=clamp((u-.08-i*.2)*3.2); S.poser('arc'+i,x+10,y+64+i*30,{op:peint>.05?clamp(a*3)*(1-seg(t,2.25,2.5)):0,sx:(.62-.1*i)*(.4+.6*out(a)),rot:6}); });
    autour(S,t,o.x,DECOR.creer());
    S.particules('gouttes',t,.5,2.2,{n:6,forme:'goutte',x:mx,y:my-70,dx:60,vx:0,vy:-40,ex:200,ey:60,g:420,vie:.7,taille:1.1,cadence:.26,couleurs:['#FF4F7B','#FFE066','#5CC8FF','#6EDC8C','#B58BFF']}); };
});

// ── La bulle ──
const BULLE=`${T('M-62,-56 L62,-56 C88,-56 104,-40 104,-14 L104,14 C104,40 88,56 62,56 L-14,56 L-58,92 C-63,96 -69,91 -67,85 L-56,56 L-62,56 C-88,56 -104,40 -104,14 L-104,-14 C-104,-40 -88,-56 -62,-56 Z','#fff',8)}${reflet('M-80,-30 q8,-16 30,-16',6,.0)}`;
const PETITE_BULLE=`<g transform="scale(-1,1)">${T('M-62,-56 L62,-56 C88,-56 104,-40 104,-14 L104,14 C104,40 88,56 62,56 L-14,56 L-58,92 C-63,96 -69,91 -67,85 L-56,56 L-62,56 C-88,56 -104,40 -104,14 L-104,-14 C-104,-40 -88,-56 -62,-56 Z','#fff',13)}</g>${O(-46,0,17,'#FF9F43',9)}${O(0,0,17,'#2EB88A',9)}${O(46,0,17,'#F26B8A',9)}`;
const COEUR=`<path d="${coeurD(0,0,2.5)}" fill="url(#gCoeur)" stroke="${N}" stroke-width="7" stroke-linejoin="round"/>${reflet('M-22,-18 q4,-12 16,-14',6,.8)}`;
scene('parler',{titre:'',dit:'',cat:'porte',duree:DUREE,vignette:0,x:532},(t,o,S)=>{
  const dit=fen(t,.2,2.4,.18), bla=Math.sin(t*15), pop=cl(t,.25,.7);
  o.angle=-2+2*Math.sin(t*5)*dit; o.tAngle=4+3*Math.sin(t*5)*dit; o.px=.35; o.py=-.1; o.grand=1.08; o.brillant=.7;
  o.bouche=dit>.4?(bla>0?'rire':'o'):'rire'; o.ouvre=dit>.4?.45+.4*Math.abs(bla):.55; o.k=1.15; o.joues=.6; o.sourcilY=6+3*dit; o.saut=-8*Math.abs(Math.sin(t*5))*dit;
  o.g=mel(BRAS.hancheG,BRAS.hancheG,0);
  o.d={x:118+10*Math.sin(t*11)*dit,y:-196-8*Math.cos(t*11)*dit,plie:-.55,main:25,pouce:-100};
  S.objet('bulle',BULLE,true); S.objet('coeur',COEUR,true);
  return ()=>{ const [x,y]=P.monde(196,-318);
    const k=1+.14*pop+.03*Math.sin(t*10)*dit;
    S.poser('bulle',x,y,{sx:.9*k,rot:4+2*Math.sin(t*5)*dit}); S.poser('coeur',x+2,y-2,{sx:.9*k*(1+.12*Math.abs(Math.sin(t*7.5))*dit),rot:4});
    autour(S,t,o.x,DECOR.parler(),[.3,.9]);
    S.particules('coeurs',t,.45,2.2,{n:5,forme:'coeur',x:x-150,y:y+60,dx:120,dy:60,vx:-30,vy:-70,ex:120,ey:40,vie:.9,taille:1.25,cadence:.3,onde:6});
    S.particules('ondes',t,.3,2.3,{n:3,forme:'trait',x:x-150,y:y+92,dx:10,dy:30,vx:34,vy:-10,ex:10,ey:10,vie:.4,taille:.7,cadence:.22,couleur:'#fff',incline:0}); };
});

// ── Les objets seuls (pour les onglets de la barre, et pour une variante des portes sans le personnage) ──
const MAISON=`${T('M-58,-8 L-58,62 C-58,68 -54,72 -48,72 L48,72 C54,72 58,68 58,62 L58,-8 Z','#fff',8)}${T('M-16,72 L-16,34 C-16,14 16,14 16,34 L16,72 Z','#7E3FF2',7)}
  ${T('M-80,-2 L-6,-70 C-2,-74 2,-74 6,-70 L80,-2 C86,4 82,12 74,12 L-74,12 C-82,12 -86,4 -80,-2 Z','#F0483E',8)}${reflet('M-52,-14 L-12,-50',7,.45)}`;
const OBJETS={ jouer:()=>[['o1',MANETTE,0,0,-6,1.0]], apprendre:()=>[['o1',LIVRE,0,6,-3,1.04]],
  creer:()=>[['o2',PINCEAU,46,-32,32,1.18],['o1',PALETTE,-12,10,-10,1.34]], parler:()=>[['o1',BULLE,0,-10,0,.98],['o2',COEUR,2,-12,0,.98]], accueil:()=>[['o1',MAISON,0,2,0,1.24]] };
for(const cle of Object.keys(OBJETS)) scene('objet-'+cle,{titre:'',dit:'',cat:'objet',duree:DUREE,vignette:0,x:600},(t,o,S)=>{
  const h=cl(t,.3,.9)+cl(t,1.3,1.9);
  return ()=>{ OBJETS[cle]().forEach(a=>{ S.objet(a[0],a[1],true); S.poser(a[0],600+a[2],400+a[3]-18*h,{rot:a[4]+6*Math.sin(t*2*Math.PI/DUREE*2),sx:a[5]*(1+.06*h)}); }); };
});

// ── Variante des portes sans le personnage : l'objet en grand, les mêmes petits autocollants autour ──
const SEULS={ jouer:[[['s1',MANETTE,0,-200,-7,1.5]],()=>DECOR.jouer(),600], apprendre:[[['s1',LIVRE,0,-196,-4,1.5]],()=>LETTRES.map(l=>['l'+l[0],LETTRE(l[0],l[1]),l[2],l[3],l[4],.82]),600],
  creer:[[['s2',PINCEAU,92,-262,36,1.7],['s1',PALETTE,-24,-190,-10,1.85]],()=>DECOR.creer().map(a=>a[0]==='vague'?[a[0],a[1],232,-140,a[4],.78]:a),560],
  parler:[[['s1',BULLE,40,-208,0,1.42],['s2',COEUR,43,-211,0,1.42]],()=>DECOR.parler().map(a=>a[0]==='pbulle'?[a[0],a[1],-166,-300,a[4],.5]:[a[0],a[1],-196,-160,a[4],a[5]]),532] };
for(const cle of Object.keys(SEULS)) scene('seul-'+cle,{titre:'',dit:'',cat:'objet',duree:DUREE,vignette:0,x:SEULS[cle][2]},(t,o,S)=>{
  const h=cl(t,.25,.8)+cl(t,1.3,1.85);
  return ()=>{ SEULS[cle][0].forEach(a=>{ S.objet(a[0],a[1],true); S.poser(a[0],o.x+a[2],SOL+a[3]-20*h,{rot:a[4]+7*Math.sin(t*2*Math.PI/DUREE*2),sx:a[5]*(1+.07*h)}); }); autour(S,t,o.x,SEULS[cle][1]()); };
});

// ═════════════════ L'ACCUEIL : LES RENDEZ-VOUS DU JOUR ═════════════════
// L'accueil ne montre plus les portes des mondes (ils sont dans la barre du haut) mais les rendez-vous du jour :
// dire bonjour, l'ami du jour, et selon la saison le calendrier de l'Avent et la lettre au Père Noël, ou la surprise.
// Eyzi est en pied dans une porte haute et arrondie ; même principe : t = 0 au repos, puis l'animation quand on le regarde.
const POUCES=`<ellipse cx="-76" cy="34" rx="15" ry="19" fill="#FFD24A" stroke="${N}" stroke-width="7" transform="rotate(24 -76 34)"/><ellipse cx="76" cy="34" rx="15" ry="19" fill="#FFD24A" stroke="${N}" stroke-width="7" transform="rotate(-24 76 34)"/>`;
const CADEAU=`${T('M-72,-36 L72,-36 L66,62 Q66,68 60,68 L-60,68 Q-66,68 -66,62 Z','#F0483E',8)}${T('M-15,-36 L15,-36 L14,68 L-14,68 Z','#FFE066',6)}
  ${T('M-80,-62 L80,-62 Q86,-62 86,-56 L86,-40 Q86,-34 80,-34 L-80,-34 Q-86,-34 -86,-40 L-86,-56 Q-86,-62 -80,-62 Z','#FF6B5E',8)}${T('M-16,-62 L16,-62 L16,-34 L-16,-34 Z','#FFE066',6)}
  ${T('M0,-64 C-14,-104 -62,-104 -56,-76 C-52,-60 -22,-60 0,-64 Z','#FFE066',7)}${T('M0,-64 C14,-104 62,-104 56,-76 C52,-60 22,-60 0,-64 Z','#FFE066',7)}${O(0,-66,11,'#FFC83D',6)}${reflet('M-56,-16 L-56,30',6,.4)}`;
const CADEAU_BLEU=CADEAU.replace(/#F0483E/g,'#4F8DF5').replace(/#FF6B5E/g,'#6FA8FF');
const BONNET=`${T('M-70,-70 C-56,-140 30,-168 78,-126 C104,-104 116,-66 110,-30 C104,-52 92,-62 84,-58 C50,-92 -30,-92 -70,-70 Z','#F0483E',8)}${reflet('M-40,-104 q22,-30 60,-28',8,.5)}
  ${T('M-88,-58 C-60,-92 44,-100 90,-62 C98,-54 94,-40 84,-40 C44,-68 -42,-62 -78,-38 C-90,-34 -96,-48 -88,-58 Z','#fff',8)}${O(112,-22,18,'#fff',8)}`;
const ENVELOPPE=`${T('M-84,-54 L84,-54 Q94,-54 94,-44 L94,46 Q94,56 84,56 L-84,56 Q-94,56 -94,46 L-94,-44 Q-94,-54 -84,-54 Z','#FFF4E2',8)}<path d="M-90,-48 L0,10 L90,-48" fill="none" stroke="${N}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${coeurD(0,18,1.5)}" fill="#F0483E" stroke="${N}" stroke-width="6" stroke-linejoin="round"/>`;
const tient=(o,hy,ecart,dy=0)=>{ o.g={x:-ecart,y:hy+dy,plie:.7,devant:true,main:20,pouce:null}; o.d={x:ecart,y:hy-dy,plie:-.7,devant:true,main:20,pouce:null}; };

// Eyzi dit bonjour : il fait coucou.
scene('bonjour',{titre:'',dit:'',cat:'accueil',duree:DUREE,vignette:0,x:600},(t,o,S)=>{
  const a=fen(t,.15,2.4,.2), w=Math.sin(t*11), k=.3+.7*a;
  o.angle=-2+2.5*Math.sin(t*5.5)*a; o.tAngle=5+4*Math.sin(t*5.5)*a; o.px=.05; o.py=.05; o.grand=1.1; o.brillant=.8;
  o.bouche='rire'; o.ouvre=.6+.25*a*Math.abs(Math.sin(t*5.5)); o.k=1.2; o.joues=.65; o.sourcilY=7; o.saut=-14*Math.abs(Math.sin(t*5.5))*a;
  o.g=BRAS.hancheG; o.d={x:132+16*w*k,y:-236-10*Math.cos(t*11)*k,plie:-.45,main:27,pouce:-105};
  return ()=>{ S.particules('coeursB',t,.5,2.2,{n:4,forme:'coeur',x:o.x+10,y:SOL-380,dx:260,vx:0,vy:-60,ex:120,ey:30,vie:.9,taille:.8,cadence:.4,onde:6}); };
});
// Le calendrier de l'Avent : le bonnet du Père Noël, et un cadeau qu'il secoue.
function cadeau(avecBonnet){ return (t,o,S)=>{
  const secoue=fen(t,.2,1.3,.15), joie=fen(t,1.4,2.4,.16), w=Math.sin(t*24), h=cl(t,1.4,1.85);
  o.px=.05; o.py=lerp(.15,.8,secoue)*(1-joie); o.grand=1.08+.08*joie; o.brillant=.8; o.lid=.08*secoue;
  o.oeil=joie>.55?'heureux':'normal'; o.bouche=joie>.35?'rire':secoue>.4?'o':'rire'; o.ouvre=secoue>.4&&joie<.35?.5:.6; o.k=1.15; o.joues=.65+.2*joie; o.sourcilY=avecBonnet?-40:6+6*joie;
  o.angle=2.5*Math.sin(t*10)*secoue; o.saut=-12*h; o.sy=1+.05*h; tient(o,-92-8*joie,78,4*w*secoue);
  if(avecBonnet){ S.objet('bonnet',BONNET,P.surTete); S.poser('bonnet',0,0,{rot:-4+3*Math.sin(t*10)*secoue}); }
  S.objet('cadeau',(avecBonnet?CADEAU:CADEAU_BLEU)+`<g transform="translate(0,12)">${POUCES}</g>`,true);
  return ()=>{ const [x,y]=P.monde(0,-112-8*joie); S.poser('cadeau',x,y,{rot:-3+9*w*secoue,sx:.9*(1+.06*joie)});
    S.particules('etoilesC',t,1.45,2.3,{n:8,forme:'etoile',x:x,y:y-160,dx:300,dy:120,vx:0,vy:-110,ex:380,ey:150,g:320,vie:.8,taille:1.1,rot:240,cadence:.09}); }; }; }
scene('avent',{titre:'',dit:'',cat:'accueil',duree:DUREE,vignette:0,x:600},cadeau(true));
// La surprise (hors saison) : le même cadeau, sans le bonnet.
scene('surprise',{titre:'',dit:'',cat:'accueil',duree:DUREE,vignette:0,x:600},cadeau(false));
// La lettre au Père Noël : il la serre contre lui, des cœurs s'envolent.
scene('lettre',{titre:'',dit:'',cat:'accueil',duree:DUREE,vignette:0,x:600},(t,o,S)=>{
  const a=fen(t,.2,2.4,.2), bal=Math.sin(t*4.8);
  o.px=0; o.py=lerp(.5,.1,a); o.grand=1.06; o.lid=.1*(1-a); o.oeil=a>.6&&bal>0?'heureux':'normal'; o.bouche=a>.5?'rire':'sourire'; o.ouvre=.5; o.k=1.2; o.joues=.75; o.sourcilY=6+4*a;
  o.tAngle=3+4*bal*a; o.angle=2*bal*a; o.saut=-8*Math.abs(bal)*a; tient(o,-112-10*a,90);
  S.objet('enveloppe',ENVELOPPE+`<g transform="translate(0,6) scale(1.16,1)">${POUCES}</g>`,true);
  return ()=>{ const [x,y]=P.monde(0,-136-10*a); S.poser('enveloppe',x,y,{rot:4+5*bal*a,sx:1.02*(1+.05*a)});
    autour(S,t,o.x,[['c1',COEUR,134,-316,12,.36],['c2',COEUR,-132,-296,-14,.26]],[.3,.9]);
    S.particules('coeursL',t,.4,2.2,{n:5,forme:'coeur',x:x,y:y-110,dx:220,vx:0,vy:-80,ex:140,ey:30,vie:.9,taille:.9,cadence:.3,onde:6}); };
});
// Eyzi présente son ami du jour (qui est à sa droite, posé par l'application).
scene('presente',{titre:'',dit:'',cat:'accueil',duree:DUREE,vignette:0,x:600},(t,o,S)=>{
  const a=fen(t,.15,2.4,.2), b=Math.sin(t*5.5), vers=.5+.5*Math.cos(t*2.42);      // il regarde son ami, puis l'enfant, puis son ami
  o.px=lerp(.85,lerp(.05,.85,vers),a); o.py=.1; o.grand=1.08; o.brillant=.7; o.bouche='rire'; o.ouvre=.6+.2*a*Math.abs(b); o.k=1.2; o.joues=.65; o.sourcilY=7+3*a;
  o.tAngle=6+3*b*a; o.angle=2+2*b*a; o.saut=-12*Math.abs(b)*a;
  o.g=BRAS.hancheG; o.d={x:150+8*b*a,y:-150-16*Math.abs(b)*a,plie:-.25,main:26,pouce:-60};
});
