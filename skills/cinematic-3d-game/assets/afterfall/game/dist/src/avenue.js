import {M,material as mat,lit,mul,random,rectUV,PI,TAU,clamp} from './mesh.js';
import {titles} from './signs.js';

const black=mat(0x12171c,.55,.32),dark=mat(0x27282a,.49,.54,M.metal),
  iron=mat(0x363739,.41,.78,M.metal),copper=mat(0xae673d,.36,.8,M.metal),
  frame=mat(0x74634b,.31,.65,M.metal), brass=mat(0xcb9357,.28,.81,M.metal),
  slate=mat(0x45505b,.73,.08,M.stone), stone=mat(0xbdb5a6,.68,.04,M.stone),
  marble=mat(0xeedec4,.58,.1,M.stone), paint=mat(0x484440,.61,.09,M.stone),
  glass=mat(0x121920,.16,.57,M.glass),rust=mat(0x533c36,.63,.59,M.metal),
  lamp=lit(0xffb061,8), strip=lit(0xffb060,2.1),led=lit(0xa7e0ff,3.1),red=lit(0xff2514,3),panel=mat(0x242729,.74,.34,M.shutter),
  bevel=mat(0x524943,.54,.43,M.metal), groove=mat(0x141514,.76,.17),white=mat(0xdbd5c8,.47,.35,M.metal);
const wrm=0xffad63, icy=0x89dfff;
const art=[0,1,2,3].map(i=>mat(i>1?0xd7bd98:0xfff1db,.47,i>1?.51:.08,M.ornament));
const relief=[[.003,.755,.997,.993],[.003,.447,.997,.744],[.003,.235,.997,.439],[.003,.005,.997,.215]];
const lightSign=(k=1)=>mat(0x21201e,.31,.21,M.sign,[k,k,k]);
export function letters(f,x,y,z,w,h,id,k=1) {
  f.face(x,y,z,w,h,lightSign(k),f.b.signUV[id]);
}
const sliced=(a,t0,t1)=>[a[0]+t0*(a[2]-a[0]),a[1],a[0]+t1*(a[2]-a[0]),a[3]];

function trim(f,x,y,z,w,h,type=0,scale=4){
  const n=Math.max(1,Math.round(w/(h*scale)));
  for(let i=0;i<n;i++)f.face(x+((i+.5)/n-.5)*w,y,z,w/n,h,art[type],relief[type]);
}
function cornice(f,y,w,classic=false) {
  f.box(0,y-.16,.09,w,.24,.25,classic?stone:paint,59);
  f.box(0,y,.21,w+.16,.12,.52,classic?marble:slate,59);
  f.box(0,y+.12,.15,w,.09,.36,classic?stone:iron,59);
  f.box(0,y+.27,.04,w,.19,.14,classic?stone:slate,59);
  if(classic){
    trim(f,0,y-.48,.016,w,.43,0);
    for(let x=-w*.5+.25;x<w*.5;x+=.56)f.box(x,y-.19,.25,.19,.21,.16,marble,59);
  }
}
function vertical(f,x,z,base,w,h,key,brightness=1,hero=false) {
  let y=base+h/2;
  const edge=key==='HOTEL'||key==='PARK'?led:strip;
  let c=key==='HOTEL'||key==='PARK'?0x4cafff:key==='JAZZ'?0xff386b:key==='VINYL'?0xbd60ff:0xff4d23;
  for(let i of [-.4,0,.4]){
    f.box(x,y+i*h,z*.5,.22,.28,z,iron);
    f.rod([x,y+i*h,z-.3],[x,y+i*h+.87,.04],.062,dark,5);
  }
  const g=f.sub(x,y,z,PI/2);
  g.box(0,0,0,w+.18,h+.2,.44,hero?brass:iron);
  for(let s of [-1,1]){
    const q=g.sub(0,0,0,s>0?0:PI);
    letters(q,0,0,.229,w,h,'V'+key,brightness);
    for(let i of [-1,1]) {
      q.box(i*(w/2+.04),0,.233,.055,h+.08,.062,edge,59);
      if(hero){
        q.box(i*(w/2+.13),0,.03,.16,h+.18,.45,brass);
        for(let j=-h/2+.1;j<h/2;j+=.23)q.box(i*(w/2+.13),j,.303,.083,.096,.085,lamp,59);
      }
      q.box(0,i*(h/2+.04),.241,w+.08,.05,.071,edge,59);
    }
    if(hero){
      for(let k of [-1,1]){
        for(let j=0;j<5;j++){
          const yy=k*(h/2+.16+j*.156),ww=(w+.35)*(1-j*.2);
          q.box(0,yy,.09,ww,.15,.4,j%2===0?brass:copper);
          for(let i=-ww/2+.13;i<ww/2;i+=.21)q.box(i,yy,.295,.09,.084,.07,lamp,59);
        }
      }
    }
  }
  for(let d of [-.35,0,.35])f.light(x,y+d*h,z,c,hero?54:17,hero?1.6:1.2);
  f.halo(x,y,z+w/2+.2,c,.12,h*.75,1);
}
function billboard(f,x,y,w,h,which,k=1,z=.36){
  const g=f.sub(x,y,z);
  g.box(0,0,-.145,w+.38,h+.37,.28,black);
  const uv=rectUV(which,2,3,.007);
  const sign=mat(0x23262a,.33,.16,M.ad,[k,k,k]);
  g.face(0,0,.018,w,h,sign,uv);
  for(let i of [-1,1]){
    g.box(i*(w*.5+.097),0,.04,.1,h+.12,.14,iron);
    g.box(0,i*(h*.5+.073),.03,w+.3,.086,.09,bevel);
  }
  const steps=Math.max(2,Math.round(w/4));
  for(let j=0;j<steps;j++){
    const dx=-w*.5+w*(j+.5)/steps;
    g.box(dx,h/2+.16,.35,.072,.063,.86,iron);
    g.box(dx,h/2+.08,.75,.72,.18,.3,black);
    g.box(dx,h/2-.017,.75,.6,.044,.21,which%2===1?strip:led);
  }
  const tone=[0x46bcff,0xff5931,0xffdfd1,0xff9d4c,0x38eee5,0xffc082][which];
  g.light(0,-h*.34,.68,tone,w*h*.37*k,3.6);g.halo(0,-h*.25,.7,tone,.034*k,w);
}
function awning(f,w,cream,baseY=3.25,depth=1.21) {
  const c=mat(cream,.64,.04), n=2*Math.round(w/.72)+1;
  const q=Math.sqrt(depth*depth+.72*.72);
  for(let i=0;i<n;i++){
    let x=w*(i/n-.5),r=x+w/n,m=i%2===0?c:white;
    const a=[x,baseY,.15],b=[r,baseY,.15],u=[r,baseY-.72,depth+.15],v=[x,baseY-.72,depth+.15];
    f.quad(v,u,b,a,[0,depth/q,.72/q],m);f.quad(a,b,u,v,[0,-depth/q,-.72/q],m);
    f.box((r+x)*.5,baseY-.84,depth+.13,w/n,.24,.045,m,53);
  }
  for(let x of [-.47*w,.47*w])f.rod([x,2.18,.14],[x,baseY-.75,depth+.14],.024,iron,6);
}
const businesses=[
  ['BAKERY',0,0xffb169],['DELI',1,0x89ffcb],['BAR',2,0xff613b],['HOTEL',3,0xffbd7c],['BOOKS',4,0xfba464],['WASH',5,0x88e2ff],
  ['DINER',6,0xfe573f],['MODA',7,0xeacce5],['PIE',6,0xff5c3d],['DRUG',1,0x50ffba],['MUSE',4,0xc374ff],['GRAND',3,0xa7dfff],
  ['BOW',2,0xffcba1],['TAILOR',7,0xffc67d],['CORNER',0,0xfebd78],['MARKET',1,0xa7f89b],['MOTEL',3,0xa1e2ff],['HARD',1,0xff6936],
  ['SLVR',7,0xa1ecff],['LYRIC',2,0xffc668],['SHOES',7,0xff4922],['LOFT',3,0xe5c599],['STR',4,0xff424a],['ARCADE',2,0xd982ff]
];
function retail(f,w,index,ran,simple=false) {
  const [key,img,tint]=businesses[index%businesses.length];
  const isHotel=img===3,fr=isHotel?brass:ran()<.25?white:iron, side=ran()>.5?1:-1;
  const recess=ran()*.07;
  f.box(0,2.33,.036,w-.042,4.64,.11,black,59);
  f.box(0,.4,.18,w,.54,.32,paint,27);
  const neon=[1,2,5,6,8,9,10,15,23].includes(index);
  const k=(img===5?.34:img===1?.5:img===3?.86:.79)*(.75+ran()*.56);
  const shop=mat(0x131a1f,.135,.25,M.shop,[k,k,k]);
  const uv=rectUV(img,2,4,.012);
  const uw=w-.54;
  f.face(0,1.9,.127+recess,uw,2.91,shop,uv);
  for(let s of [-1,1]){
    f.box(s*(w*.5-.14),2.42,.22,.29,4.63,.52,isHotel?stone:slate,59);
    f.box(s*(uw/2-.015),1.86,.255,.092,3.0,.18,fr,59);
  }
  for(let y of [.51,2.76,3.36])f.box(0,y,.253,uw,.085,.18,fr,59);
  let panes=Math.max(3,Math.round(uw/1.48));
  let door=side<0?0:panes-1;
  for(let j=1;j<panes;j++)f.box(uw*(j/panes-.5),1.93,.252,.073,2.89,.166,fr,59);
  let dx=uw*((door+.5)/panes-.5),dw=uw/panes;
  f.box(dx,.363,.247,dw-.038,.41,.19,fr,59);
  f.box(dx,.226,.395,dw+.095,.115,.39,stone,27);
  const handle=dx-side*dw*.33;
  f.box(handle,1.33,.413,.036,.57,.053,brass);
  for(let y of [1.07,1.6])f.box(handle,y,.356,.04,.04,.14,brass);
  f.box(0,4.02,.243,w-.22,1.17,.5,fr,59);
  letters(f,0,4.02,.507,w-.38,.97,key,neon?2.1:isHotel?1.15:.87);
  if(!simple) {
    if(ran()<.34)awning(f,w-.46,[0x842b2a,0x16323c,0x903225,0x423531][index%4]);
    else {
      f.box(0,3.47,.49,w-.19,.13,.75,fr);
      f.box(0,3.393,.713,w-.41,.043,.097,neon?lit(tint,2):strip);
      for(let j of [-.31,0,.31])f.box(w*j,3.387,.568,.27,.051,.236,strip);
    }
    if(ran()<.54){
      const tag=(img===1?'CASH':img===2?'BEER':'OPEN');
      f.box(-dx,2.24,.326,.97,.349,.059,black);letters(f,-dx,2.24,.359,.91,.302,tag,2.8);
    }
    if(ran()<.63){
      const p=side*uw*.255,t=ran()<.5?3:1;
      f.box(p,1.274,.286,.758,1.093,.055,dark);f.face(p,1.274,.317,.722,1.067,mat(0x393737,.36,.097,M.poster,[.484,.484,.484]),rectUV(img===2?5:img===6||img===0?4:t,3,2,.012));
    }
    if(ran()<.4){
      let g=f.sub(-dx,0,.96);
      g.box(0,.729,0,.68,1.12,.055,frame);g.box(0,.73,.04,.578,.986,.036,black);
      letters(g,0,.96,.064,.49,.15,img===0?'COFFEE':img===2?'BEER':'OPEN',.69);
      for(let j=0;j<8;j++)g.box(0,.82-j*.057,.064,.17+ran()*.28,.012,.014,white);
      for(let i of [-1,1])g.rod([i*.28,.15,-.41],[i*.28,1.26,0],.025,frame,5);
      g.rect(0,-.13,.68,.41);
    }
  }
  const pl=img===5||img===1?0xc0e5ff:img===7?0xffdec3:img===3?0xffc980:0xff9e5b;
  f.light(0,2.05,.73,pl,w*(simple?1.2:2.23)*k,1.7);
  f.light(0,3.81,.81,tint,w*(neon?1.39:.75),1.33);
  if(neon)f.halo(0,3.96,.84,tint,.053,w*.83,1);
}


function palace(f,w,ran){
  const amber=lit(0xff9e51,6.85), enamel=mat(0x451516,.45,.47,M.metal);
  f.face(0,10.7,.038,w,21.36,stone);
  // Deep brass-framed lobby bays, ticket booth, pilasters and fanlight windows.
  const cells=5,dx=w/cells;
  for(let i=0;i<cells;i++){
    const p=dx*(i+.5)-w/2,g=f.sub(p,0,0),sw=dx-.68;
    g.box(0,2.36,.159,sw+.13,4.33,.32,brass,59);
    g.face(0,2.16,.331,sw,3.78,mat(0x231b13,.15,.39,M.shop,[1.21,1.05,.9]),rectUV(3,2,4,.01));
    if(i===0||i===4){
      g.box(0,2.01,.396,2.37,3.39,.19,dark,59);
      g.box(0,2.01,.456,2.15,3.2,.16,brass,59);
      g.face(0,2.01,.541,2.04,3.07,mat(0x332a24,.22,.19,M.poster,[1.39,1.25,1.1]),rectUV(i===0?0:2,3,2,.009));
      letters(g,0,.655,.552,1.96,.28,i?'LYRIC':'NOCT',1.4);
      g.box(0,3.74,.69,1.71,.095,.18,lamp);
    }else if(i===2){
      g.box(0,.741,.707,2.92,1.23,1.2,enamel,59);
      trim(g,0,.756,1.314,2.89,.92,3);
      for(let y of [.23,1.3,3.36,3.81])g.box(0,y,.83,3.12,.115,1.39,brass);
      for(let x of [-1.4,-.54,.54,1.4])g.box(x,2.39,1.405,.058,2.23,.083,brass);
      g.box(0,3.59,1.283,3.08,.462,.376,enamel);letters(g,0,3.59,1.485,2.88,.42,'TIX',1.67);
      g.rect(0,.777,3.07,1.38);
    }else{
      for(let x of [-.34,0,.34]){
        g.box(x*sw,2.19,.407,.078,3.88,.139,brass);
        for(let y of [1.013,1.63])g.box(x*sw+.15,y,.491,.045,.066,.146,frame);
        g.box(x*sw+.15,1.32,.58,.043,.672,.053,brass);
      }
      for(let y of [.32,.46,2.95,3.91])g.box(0,y,.443,sw,.078,.093,brass);
      g.box(0,.187,.561,sw,.09,.836,stone);
    }
    g.box(0,9.33,.04,sw-.23,6.15,.193,enamel);
    g.face(0,9.35,.147,sw-.53,6.1,mat(0x29262b,.15,.29,M.office,[.31,.17,.084]),rectUV(3+i,12,6,.03));
    g.box(0,9.22,.178,.11,6.32,.085,brass);
    for(let j=0;j<3;j++)g.box(0,7.24+2.14*j,.171,sw-.35,.12,.12,brass);
    const rad=(sw-.19)*.5,hh=12.38;
    for(let j=0;j<17;j++){
      const t=j*PI/17,u=t+PI/17;
      const P=(a,r,z)=>[Math.cos(a)*r,hh+Math.sin(a)*r,z];
      g.quad([0,hh,.12],P(t,rad,.12),P(u,rad,.12),[0,hh,.12],[0,0,1],glass);
      g.rod(P(t,rad,.236),P(u,rad,.236),.162,marble,6);
      g.rod(P(t,rad-.19,.217),P(u,rad-.19,.217),.045,brass,5);
      if(j%3===1)g.rod(P(t,0,.187),P(t,rad-.08,.187),.036,brass,6);
    }
    g.box(0,hh+rad,.396,.27,.5,.33,stone);
    g.light(0,6.48,1.04,wrm,14,.97);g.light(0,13.27,.95,0xff9d4e,18,1.1);
    g.light(0,3.5,1.58,0xffb473,20,1);
  }
  for(let j=0;j<=cells;j++){
    const x=dx*j-w/2,g=f.sub(x,0,.23);
    g.box(0,7.49,0,.56,14.96,.42,marble,59);
    g.rod([0,5.9,.163],[0,12.12,.163],.327,marble,12,.286);
    for(let y of [.51,3.94,5.96,6.22,11.93,12.12,12.41,14.63])g.box(0,y,.16,.865,.193,.72,stone);
    trim(g,0,12.36,.55,.76,.72,0,1.25);
  }
  for(let y of [6.14,14.95,20.88])cornice(f,y,w,true);
  trim(f,0,15.69,.172,w,.99,3);
  trim(f,0,18.26,.096,w,3.73,1);
  f.box(0,4.916,1.899,w-.2,1.103,3.95,dark);
  for(let y of [4.394,4.533,5.291,5.486,5.667]){
    f.box(0,y,2.018,w+.41,.097,4.081,brass);
    f.box(0,y-.07,4.031,w+.42,.028,.083,strip);
  }
  // The projecting canopy has return graphics facing both approaches.
  for(let face of [0,1,-1]){
    const g=face===0?f.sub(0,4.89,4.053):f.sub(face*(w*.5+.018),4.89,2.08,face*PI/2);
    let span=face===0?w:3.91;
    if(!face){
      letters(g,0,0,.023,w*.51,.678,'CINEMA',1.16);
      for(let s of [-1,1])letters(g,s*w*.375,0,.022,w*.223,.639,'NOCT',.97);
    }else letters(g,0,0,.039,3.89,.67,'NOCT',.91);
    for(let j=0;j<3;j++){
      let y=[-.533,.501,.699][j];
      for(let x=-span/2+.073;x<span/2;x+=.186)g.box(x,y,.116,.072,.083,.082,amber,59);
    }
    for(let s of [-1,1])g.box(s*(span*.5-.075),.038,.108,.072,1.176,.092,lamp);
  }
  for(let k=0;k<6;k++){
    const z=.725+k*.588;
    f.box(0,4.339,z,w,.081,.118,brass);
    for(let x=-w/2+.27;x<w/2;x+=.412)f.box(x,4.262,z,.104,.112,.104,(k+Math.round(x))%4===0?strip:amber,47);
  }
  for(let x=-w*.5+1;x<w/2;x+=3.33){
    f.light(x,4.059,3.193,0xff9c45,41,1.15);f.halo(x,4.25,4.16,0xffae60,.132,3.19);
    f.beam(x,4.18,2.89,wrm,.028,4.32,2.45);
    f.rod([x,5.62,3.91],[x,8.63,.12],.052,iron,5);
  }
  vertical(f,-w*.5+3.14,2.68,6.58,2.56,13.11,'ORPHEUM',1.89,true);
}

function fireEscape(f,x,y,levels,width=4.82) {
  const g=f.sub(x,y,0),W=width*.5;
  for(let i=0;i<levels;i++){
    let a=g.sub(0,3.48*i,0);
    a.box(0,0,.792,width,.11,1.4,dark);
    a.box(0,.066,1.48,width+.14,.137,.101,iron);
    a.box(0,1.092,1.463,width+.15,.052,.069,iron);
    a.box(0,.31,1.463,width+.085,.035,.049,iron);
    for(let j=-W;j<=W;j+=.233)a.box(j,.57,1.465,.022,1.04,.03,dark,47);
    for(let j of [-W,W]){
      a.box(j,.53,1.474,.077,1.18,.072,iron);
      a.box(j,1.091,.775,.058,.057,1.414,iron);
      a.rod([j,-1.17,.05],[j,-.035,1.447],.049,iron,4);
      if(i<levels-1)a.box(j,1.77,.15,.07,3.47,.07,iron);
      for(let k=.27;k<1.467;k+=.294)a.box(j,.51,k,.026,1.075,.03,iron);
    }
    if(i===levels-1)break;
    const n=15;
    for(let j=1;j<n;j++){
      let xx=(j/n-.5)*width*.68;
      a.box(xx,j/n*3.48,.776,.25,.055,.702,iron,61);
    }
    for(let z of [.409,1.146]){
      for(let sy of [0,.736])a.rod([-W*.68,sy,z],[W*.68,3.48+sy,z],sy?.034:.087,iron,4);
      for(let i=0;i<5;i++)a.box(W*.68*(i/2-1),.366+i*.87,z,.031,.762,.031,dark);
    }
  }
  for(let i of [-W+.26,-W+1.02])g.box(i,-1.26,1.659,.052,2.923,.057,iron);
  for(let i=0;i<10;i++)g.box(-W+.64,-i*.294,1.659,.802,.044,.035,dark);
}
function mechanical(f,x,y,ran) {
  let g=f.sub(x,y,.125);
  g.box(0,0,.31,.96,.561,.653,bevel);
  g.box(0,0,.639,.881,.493,.02,black);
  for(let i=-3;i<=3;i++)g.box(0,i*.061,.676,.841,.023,.065,slate,59);
  g.box(.31,-.146,.694,.125,.075,.03,white);
  for(let i of [-.389,.389]){
    g.box(i,-.35,.272,.068,.067,.692,black);g.rod([i,-.723,.061],[i,-.306,.539],.039,dark,4);
  }
}
function wallTop(f,w,floors,style,ran){
  let height=floors*3.48+5;
  const classic=style===2, bronze=style===1;
  const cols=Math.max(3,Math.round(w/(style===3?2.17:3.028))), cw=w/cols;
  const main=classic?stone:bronze?bevel:style===3?iron:paint;
  const win=(classic?.54:bronze?.76:style===3?.955:.565)*cw;
  const h=style===3?2.78:classic?2.39:2.107;
  const palette=[0xffc686,0xffecd8,0xffefe4,0x86d5ff,0xc9eeff,0xffb974];
  for(let i=0;i<floors;i++){
    let y=6.78+i*3.48;
    let tint=palette[Math.floor(ran()*palette.length)],row=Math.floor(ran()*6),start=Math.floor(ran()*12),dim=ran()<.14;
    if(i===0||i===floors-1||classic&&i%3===0||style===3)f.box(0,y-1.616,.074,w,.143,.236,main,59);
    if(style===3)f.box(0,y+1.49,.094,w,.28,.236,dark,59);
    for(let j=0;j<cols;j++){
      let x=-w*.5+(j+.5)*cw;
      if(ran()<.23)tint=palette[~~(ran()*palette.length)];
      let litWindow=ran()<(dim?.11:.52);
      let emit=litWindow?.34+ran()*.69:.009+ran()*.02;
      let idx=row*12+(start+j)%12;
      f.box(x,y,.055,win+.163,h+.16,.129,style===3?iron:dark,59);
      f.face(x,y,.132,win,h,mat(0x131a21,.16,.409,M.office,mul(tint,emit)),rectUV(idx,12,6,.032));
      if(style!==3){
        f.box(x,y-.147,.174,win+.05,.061,.063,dark,59);
        f.box(x,y-h/2-.108,.153,win+.36,.16,.365,main,59);
        if(classic||bronze)f.box(x,y+h/2+.11,.164,win+.437,.183,.361,main,59);
      }
      if(i===0)f.box(x-cw/2,height*.5+2.48,.104,classic?.437:style===3?.078:.17,height-4.96,classic?.55:.279,main,59);
      if(i<4&&ran()<.144&&style===0)mechanical(f,x,y-h/2+.18,ran);
    }
  }
  cornice(f,height,w,classic);
  if(style===0||bronze){
    for(let x of [-w*.5+.38,w*.5-.32]) {
      f.rod([x,4.72,.351],[x,height,.351],.065,rust,6);
      for(let y=5.19;y<height;y+=2.74)f.box(x,y,.272,.194,.12,.225,iron);
    }
  }
}


function metalDoor(f,w,index,ran) {
  f.box(0,2.35,.086,w-.08,4.31,.195,paint,59);
  f.face(0,2.05,.209,w-.76,3.69,panel,[0,0,w-.76,3.69]);
  for(let s of [-1,1])f.box(s*(w/2-.26),2.14,.285,.242,4.24,.204,iron);
  f.box(0,4.171,.272,w-.176,.47,.41,iron);
  letters(f,0,3.379,.251,2.11,.348,index%2?'KEEP':'GATE',.33);
  f.box(0,4.02,.57,1.24,.101,.281,dark);
  f.box(0,3.961,.57,1.19,.052,.272,led);
  f.light(0,3.729,.75,0xbceaff,10,.603);
  if(ran()<.46){
    f.box(-w*.39,1.17,.414,.31,.585,.23,slate);
    f.rod([-w*.39,1.18,.375],[-w*.39,4.45,.375],.026,bevel,6);
  }
}
// Face of an individual building. Different street-level uses follow the plot, not the tower grid.
function frontage(f,w,ran,style,floors,sceneId='',feature=null) {
  if(sceneId==='hall'){palace(f,w,ran);return}
  wallTop(f,w,floors,style,ran);
  const n=Math.max(2,Math.round(w/(6.39+ran()*2.2)));
  let last=-1;
  for(let i=0;i<n;i++){
    let g=f.sub(w*((i+.5)/n-.5),0,0);
    let pref=feature?.[i]??(ran()<.128?-1:~~(ran()*businesses.length));
    if(pref>=0&&pref===last)pref=(pref+7)%businesses.length;
    last=pref;
    if(pref<0)metalDoor(g,w/n,pref,ran);
    else retail(g,w/n,pref,ran,!feature&&ran()<.226);
  }
  cornice(f,4.864,w,style===2);
  let h=floors*3.48+5;
  if(sceneId==='orbit'){
    billboard(f,3.82,8.77,13.09,6.22,0,1.36,.98);
    fireEscape(f,-6.774,5.577,floors,4.58);
    vertical(f,-2.98,1.598,5.54,1.127,5.06,'DINER',1.74);
  }else if(sceneId==='hotel'){
    vertical(f,-w*.5+2.98,1.95,5.18,1.94,11.56,'HOTEL',2.53);
    f.box(0,4.43,1.8,w-.35,.64,3.557,black);f.box(0,4.13,1.8,w-.25,.125,3.663,brass);
    letters(f,0,4.43,3.609,w-.95,.491,'HOTEL',2.19);
    for(let i of [-.423,-.201,.201,.423]){
      const x=i*w;
      f.rod([x,.17,2.98],[x,4.07,2.98],.117,brass,8);f.rect(x,2.98,.25,.25);
      f.light(x,3.83,2.39,0xffbf82,14,1);
      f.box(x,4.047,2.39,.465,.061,.481,lamp);
    }
  }else if(sceneId==='left' || sceneId==='right'){
    billboard(f,0,9.63,w-.997,8.213,sceneId==='left'?3:2,sceneId==='left'?1.87:.79,.759);
  }else if(sceneId==='park'){
    vertical(f,1.83,1.6,4.46,1.381,6.61,'PARK',2.06);
    billboard(f,0,15,w-.93,7.93,5,1.61,1.304);
  }else{
    let r=ran();
    if(r<.33||sceneId==='ad') {
      const ht=Math.min(w*.36,h*.358);
      billboard(f,0,5.6+ht*.5,w*.824,ht,~~(ran()*6),.95+ran()*.493,.724);
      if(ran()<.218)billboard(f,0,6.33+ht*1.5,w*.824,ht,~~(ran()*6),1.008,.681);
    }else if(r<.72&&style!==3){
      fireEscape(f,(ran()-.5)*w*.402,5.45,floors);
      if(w>18&&ran()>.5)fireEscape(f,w*.35,5.56,floors,3.794);
    }
    if(r>.656||sceneId==='neon') {
      let sign=['MOTEL','JAZZ','VINYL','HOTEL','DINER','ARCADE'][~~(ran()*6)];
      vertical(f,(ran()<.5?1:-1)*(w/2-2.66),1.473,4.92,1.22,5.2+ran()*3.52,sign,1.86);
    }
  }
  if(ran()<.5&&style!==3){
    for(let j=0;j<3;j++){
      let x=-w/2+.725+j*.361;
      f.rod([x,.22,.234],[x,4.523,.235],.034+j*.012,iron,6);
      f.box(x,1.094+.293*j,.28,.287,.486,.179,bevel);
    }
  }
}
function roofWater(f,ran) {
  for(let i of [-1,1])for(let j of [-1,1]){
    f.rod([i*1.51,0,j*1.51],[i*1.51,4.4,j*1.51],.11,dark,4);
    f.rod([i*1.51,0,j*1.51],[-i*1.51,3.92,j*1.51],.047,dark,4);
  }
  f.rod([0,3.97,0],[0,9.567,0],2.44,mat(0x694f42,.69,.14,M.metal),16);
  for(let i=0;i<7;i++)f.rod([0,4+i*.862,0],[0,4.088+i*.862,0],2.479,dark,16);
  f.rod([0,9.57,0],[0,10.969,0],2.72,iron,16,.061);
  f.rod([0,0,0],[0,4.02,0],.167,rust,8);
}
const steelColors=[0x313741,0x403f3f,0x273343,0x5a5651,0x242932,0x4e5259,0x202e36,0x55545a];
const towersTint=[0xffe6c7,0xebf8ff,0xffdeaa,0xffe8cb,0x86cef6,0xc8e0e8,0xcfebff,0xffebb9];
function tower(f,w,d,H,ran,detail=0,type=-1){
  if(H<4)return;
  const style=type<0?~~(ran()*5):type;
  const story=3.28+ran()*.87, module=style===2?2.61:style===1?1.56:2.084;
  let steel=mat(steelColors[~~(ran()*8)],.43,.62,M.metal);
  let glassC=mat(0x14222d,.2,.51,M.glass);
  const val=ran()*.89+.68, tint=towersTint[~~(ran()*towersTint.length)];
  const shell=mat(steelColors[~~(ran()*8)],.15+style*.084,.44,M.tower,mul(tint,val));
  f.top(0,H,0,w,d,slate);
  const strips=ran()>.822||type===1;
  const topGlow=lit([0xffcc88,0xff361d,0x66cdff,0xb9e3fd][~~(ran()*4)],ran()*.61+.38);
  for(let i=0;i<4;i++){
    const span=i%2===0?w:d,depth=i%2===0?d:w;
    let g=f.sub(0,0,0,i*PI/2).sub(0,0,depth*.5);
    const nx=Math.max(2,Math.round(span/module)),ny=Math.max(1,Math.round(H/story));
    // UV coordinates count real office bays. The glass shader supplies room occupancy.
    let du=~~(ran()*29),dv=~~(ran()*29);
    g.face(0,H*.5,0,span,H,shell,[du,dv,du+nx,dv+ny]);
    if(strips)g.box(0,H-.29,.113,span,.15,.098,topGlow,59);
    if(detail<1)continue;
    g.box(0,H+.16,-.13,span,.46,.58,steel);
    g.box(0,H-.48,.102,span,.47,.26,steel);
    if(style===1||style===2||style===4){
      let di=style===1?1:style===2?2:4;
      for(let j=0;j<nx;j+=di) {
        let x=(j/nx-.5)*span;
        g.box(x,H*.5,.157,style===2?.54:style===1?.101:.282,H,.346,style===2?stone:steel,59);
        if(strips&&(j===0||j>nx-di-1))g.box(x,H*.5,.357,.061,H,.074,topGlow,59);
      }
    }
    if(detail===2||style===3){
      for(let j=0;j<ny;j+=(style===3?1:4))g.box(0,H*j/ny,.061,span,.192,.16,steel,59);
    }
    if(style===0)g.box(span*.5-.5,H*.5,.167,.83,H,.36,steel);
  }
  if(detail>0){
    f.box(w*.106,H+1.054,-d*.07,w*.51,2.121,d*.35,iron);
    for(let j=0;j<4;j++){
      const x=(ran()-.5)*w*.8,z=(ran()-.5)*d*.81;
      const h=1+ran()*4;
      f.box(x,H+.5*h,z,1.2+ran()*2.1,h,1.47+ran(),steel);
    }
    if(ran()<.416){
      let y=H+6+ran()*15,x=ran()*w*.19;
      f.box(x,(H+y)*.5,0,.247,y-H,.247,dark);f.box(x,y,0,.27,.32,.27,red);
      f.halo(x,y,0,0xff1616,.54,2.82);
    }
  }
}
function beacon(f,h,ran,col=0xffeabe){
  const fl=lit(col,3.4),crest=mat(0xd9c8ad,.32,.57,M.metal,mul(col,.553)),cold=lit(0xb3efff,1.116);
  tower(f,26,26,h*.41,ran,1,2);
  tower(f.sub(0,h*.41,0),19,19,h*.32,ran,1,2);
  tower(f.sub(0,h*.73,0),14,14,h*.27,ran,1,2);
  const g=f.sub(0,h,0);
  for(let i=0;i<4;i++){
    const y=i*1.41, w=14-i*1.73;
    g.box(0,y,0,w,1.43,w,crest);
    g.box(0,y+.74,0,w+.41,.38,w+.41,i%2===0?fl:cold);
  }
  for(let j=0;j<4;j++){
    let q=g.sub(0,0,0,PI*j/2);
    for(let x of [-6.33,-4.79,4.79,6.33]){
      q.box(x,-h*.11,7.17,.22,h*.22,.39,lit(col,1.262));
      q.box(x,-h*.415,9.64,.21,h*.31,.274,lit(col,.432));
    }
    for(let i=-2;i<=2;i++)q.box(i*1.521,-3.39,7.39,.766,6.21,.311,i%2?cold:fl);
  }
  g.rod([0,5,0],[0,9.62,0],4.381,crest,12,2.28);
  g.rod([0,9.55,0],[0,14.67,0],1.912,fl,12,.99);
  g.rod([0,14.66,0],[0,21.36,0],.98,crest,9,.249);
  g.rod([0,21.36,0],[0,24.74,0],.261,red,6,.138);
  g.box(0,24.84,0,.593,.593,.593,red);g.halo(0,24.89,0,0xff3526,.67,5.286);
  g.halo(0,3.77,0,col,.166,25);
}

export const avenues=[0,72],streets=[-72,0,72], PX=16,PZ=14;
export const lots=[];
for(let [ix,[x0,x1]] of [[-68,-16],[16,56],[88,140]].entries()){
  for(let [iz,[z0,z1]] of [[-134,-86],[-58,-14],[14,58],[86,134]].entries()){
    lots.push({ix,iz,x0,x1,z0,z1,x:(x1+x0)*.5,z:(z1+z0)*.5,w:x1-x0,d:z1-z0});
  }
}

const heroFeatures={
  '0,1,1,0':['hall',0], '0,1,0,1':['',2,[4,2,0]], '0,1,1,1':['left',3,[7,3,8]],
  '1,1,3,1':['orbit',0,[14,6,1]], '1,1,3,0':['right',1,[7,11,18]], '1,1,0,0':['neon',0,[1,22,20]],
  '1,1,1,0':['hotel',2,[7,3,7]], '2,1,3,0':['park',3,[-1,-1,10]], '2,2,3,1':['ad',0,[5,1,4]],
  '1,2,2,1':['',1,[9,1,19]], '0,2,1,1':['neon',0,[2,4,5]], '1,2,3,0':['ad',2,[14,10,7]],
  '0,0,1,0':['',2,[7,10,4]], '1,0,3,1':['neon',0,[0,8,9]],'2,0,0,0':['hotel',1,[3,7,3]]
};
export function architecture(b) {
  for(let {ix,iz,x,z,w,d} of lots){
    const main=b.frame(x,0,z),ran=random(673+6413*ix+12983*iz);
    main.rect(0,0,w+.43,d+.43,true);
    let key='parcel'+ix+iz;
    b.group(key);main.box(0,2.46,0,w,4.92,d,paint,31);
    for(let side=0;side<4;side++){
      let width=side%2?d:w, depth=side%2?w:d;
      let isStreet=[iz!==3,ix!==2,iz!==0,ix!==0][side];
      const f=main.sub(0,0,0,side*PI/2).sub(0,0,depth*.5);
      for(let j=0;j<2;j++){
        let g=f.sub((j-.5)*width*.5,0,0),span=width/2;
        const [sceneId,style,feature]=heroFeatures[[ix,iz,side,j].join(',')]||['',~~(ran()*4),null];
        let floors=style===3?6+~~(ran()*6):4+~~(ran()*5);
        if(sceneId==='orbit')floors=7;
        let height=sceneId==='hall'?21.4:5+floors*3.48;
        let wall=[mat(0xffe0c4,.77,.06,M.brick),mat(0xa0908c,.61,.11,M.brick),mat(0xdccfc0,.74,.08,M.stone),mat(0x37424a,.42,.67,M.metal)][style];
        b.group(key);
        g.box(0,height*.5+.031,-2.359,span-.012,height-.062,4.775,wall,31);
        if(!isStreet)continue;
        b.group(key+'face'+side);
        frontage(g,span,ran,style,floors,sceneId,feature);
        if(ran()<.376&&height<32)roofWater(g.sub((ran()-.5)*span*.5,height,-3.886),ran);
        if(style===0||style===2){
          for(let k=0;k<3;k++)g.box((ran()-.5)*span*.868,height+.934,-1.74,1.026,2.458,1.457,wall);
        }
      }
    }
    b.group('sky'+ix+iz);
    for(let a=0;a<2;a++)for(let q=0;q<2;q++){
      let wid=w*.5-.66,dep=d*.5-.76;
      let H=36+Math.pow(ran(),1.53)*88;
      if(ix===0&&iz===1&&a===1)H=q===0?111:24;
      if(ix===1&&iz===1&&a===0)H=q===0?79:34;
      if(ix===0&&iz===0&&a===1)H=q===1?134:68;
      if(ix===1&&iz===0&&a===0)H=q===1?99:147;
      const g=main.sub((a-.5)*w*.5,5,(q-.5)*d*.5);
      const cut=ran()>.7&&H>67;
      tower(g,wid,dep,cut?H*.752:H,ran,2,ix===0&&iz===1&&q===0?1:-1);
      if(cut)tower(g.sub(0,H*.752,0),wid*.79,dep*.834,H*.338,ran,1);
    }
  }
  // Layered skyline continues behind all ten road closures.
  const ran=random(178932);
  for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
    if((i>=-3&&i<=3&&j>=-4&&j<=4)||i*i+j*j>105||ran()<.148)continue;
    let x=36+i*34+(ran()-.5)*12,z=j*34+(ran()-.5)*13;
    if((Math.abs(x)<15||Math.abs(x-72)<15)&&Math.abs(z)<258)continue;
    if(Math.abs(x-8)<36&&z<-130&&z>-278)continue;
    if(Math.abs(x)<22&&z<-275)continue;
    if(Math.abs(z-72*Math.round(z/72))<14&&Math.abs(z)<92&&Math.abs(x-36)<193)continue;
    if(Math.abs(x-36)<21&&z>189&&z<269)continue;
    b.group('horizon'+Math.floor(i/5)+','+Math.floor(j/5));
    let wid=18+ran()*16,dep=18+ran()*15,height=22+Math.pow(ran(),1.47)*151;
    if(Math.abs(x)<30&&z<-189)height*=.48;
    tower(b.frame(x,0,z),wid,dep,height,ran,Math.abs(i)+Math.abs(j)<8&&ran()<.66?1:0);
  }
  b.group('spires');
  // An open sightline down Mercer, with progressively smaller windows behind the fog.
  for(let [x,z,w,d,h] of [
     [-34,-164,22,30,58],[-35,-202,22,24,94],[-28,-243,24,26,49],[-19,-281,23,24,32],
     [32,-174,24,27,38],[32,-211,23,25,66],[41,-254,27,22,103],[37,-294,24,24,91],
     [-28,-323,26,26,78],[-4,-328,19,22,27],[16,-342,17,19,42],[0,-373,23,17,58],
     [-26,-195,14,20,29],[26,-146,16,19,23],[26,-188,15,20,27],
     [51,-176,14,18,50],[92,-164,19,22,45],[55,-217,17,16,49],[89,-198,14,22,42],
     [76,-305,25,18,38],[65,-285,17,21,34],[81,-282,19,22,23]
  ])tower(b.frame(x,0,z),w,d,h,ran,1);
  beacon(b.frame(12.21,0,-262),55.61,ran);
  beacon(b.frame(42,0,237),138,ran,0x98ceff);
  beacon(b.frame(-197,0,58),119,ran,0xff7a4b);
}

