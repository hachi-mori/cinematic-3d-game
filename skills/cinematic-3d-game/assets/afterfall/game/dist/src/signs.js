import * as T from '../vendor/three.module.js';
import {random} from './mesh.js';

// Lettering is drawn once, before any geometry is uploaded.
export const titles=[
  ['BAKERY','BELL & FLOUR','#ffc88f','Georgia','pastries  •  breads  •  cake'],
  ['DELI','MERCER   DELI','#a1ffcb','Arial','GROCERIES     •     COLD DRINKS     •     OPEN 24H'],
  ['BAR','Blue Hour','#ff4459','script','COCKTAILS    &    JAZZ'],
  ['HOTEL','THE   MARLOWE','#ffdb98','Times New Roman','HOTEL      •      NEW YORK'],
  ['BOOKS','KENDALL  BOOKS','#ffba7a','Georgia','NEW     •     USED     •     RARE'],
  ['WASH','LAUNDRY','#6adeff','Arial','SELF SERVICE     /     OPEN 24 HOURS'],
  ['DINER','Parkway','#ff493e','script','AMERICAN     D I N E R'],
  ['MODA','A  T  E  L  I  E  R','#eeebff','Times New Roman','MAISON    DE    COUTURE'],
  ['PIE','CORTO    PIZZA','#ff583e','Arial','DELICIOUS NEW YORK PIZZA'],
  ['DRUG','PHARMACY','#64ffce','Arial','PRESCRIPTIONS   +   OPEN LATE'],
  ['MUSE','R E V E R B','#d58bff','Arial','RECORDS     &     TAPES'],
  ['GRAND','CENTRAL   TOWER','#ccedff','Arial','Nº  4 7 8'],
  ['BOW','EAST • WEST','#ffe1b2','Georgia','WINE    &    SPIRITS'],
  ['TAILOR','B E N N E T T','#ffeaac','Times New Roman','G E N T L E M E N'],
  ['CINEMA','O R P H E U M','#ffcf87','Georgia','THEATRE'],
  ['NOCT','N O C T U R N E','#392b21','Georgia','LAST SHOW   11.45 PM'],
  ['EXIT','E  X  I  T','#ff513d','Arial'],
  ['OPEN','O P E N','#ff4036','Arial'],
  ['SUB','48 St Station','#faf8e4','Arial'],
  ['GARAGE','P    PARKING','#83ccff','Arial'],
  ['CLOSED','ROAD  CLOSED','#1f1513','Arial'],
  ['PRK','NO    STANDING','#f04e42','Arial','ANYTIME'],
  ['KEEP','KEEP   CLEAR','#e2d2ad','Arial'],
  ['CASH','ATM  •  24H','#94f5ff','Arial'],
  ['LYRIC','THE  LYRIC','#ffdfab','Times New Roman','FROM  DUSK  TO  DAWN'],
  ['GATE','LOADING   ONLY','#e4d2aa','Arial'],
  ['MARKET','GREEN    MARKET','#9eff65','Arial','FRUIT       •       VEGETABLES       •       DELI'],
  ['CORNER','CORNER   CAFE','#ffd795','Georgia','BREWED IN THE CITY'],
  ['MOTEL','RIVERSIDE','#9be0ff','Georgia','H O T E L'],
  ['HARD','HARDWARE','#ff733d','Arial','TOOLS    •    SUPPLIES    •    REPAIR'],
  ['WEST','W 49 St  /  Uptown','#ffffff','Arial'],['EAST','W 47 St  /  Downtown','#ffffff','Arial'],
  ['WAY','ONE  WAY','#17181a','Arial'],['TRNS','SUBWAY','#f0f6ee','Arial'],
  ['NEWS','WEEKLY   NEWS','#ffe600','Georgia'],
  ['OLD','ORPHEUM  •  1927','#fedd86','Georgia'],
  ['SLVR','S  I  L  V  E  R','#d9f4ff','Arial','D I A M O N D S'],
  ['BEER','COLD  BEER','#fba946','Georgia'],
  ['COFFEE','ESPRESSO','#ffd8b6','Georgia'],['SHOES','RUN    CLUB','#ff4235','Arial','OPEN  EVERY  DAY'],
  ['GAR','ENTER    HERE','#fdbf42','Arial'],
  ['STR','STEREO','#ff626c','Arial','A U D I O       /       V I D E O'],
  ['LOFT','LOFT   49','#ffeebb','Georgia','PRIVATE    MEMBERS    CLUB'],
  ['MIX','NIGHT  SERVICE','#03dfff','Arial'],
  ['TIX','BOX    OFFICE','#ffefd2','Georgia'],
  ['ARCADE','STAR  ARCADE','#ffa1fe','Arial','GAMES    •    BOWLING   •   POOL'],
  ['CAUTION','CITY   WORKS','#161415','Arial'],
  ['KIOSK','MAGAZINES','#ffed95','Arial','NEWSPAPERS  &  BOOKS']
];
const verticals=[
  ['ORPHEUM','#ff4022','#42100d','#ffcc68'],
  ['HOTEL','#beeaff','#073044','#57c5ff'],
  ['PARK','#fff8ca','#072169','#67b8ff'],
  ['JAZZ','#ff6498','#290822','#ff2564'],
  ['DINER','#ffc99a','#981713','#ecfffa'],
  ['VINYL','#ffefa8','#3a0b39','#db64ff'],
  ['MOTEL','#ff402b','#400a19','#ffba6d'],
  ['ARCADE','#ffcb31','#130b4a','#f24fff']
];
export function signs(b) {
  const W=4096,H=2048,cv=typeof document!=='undefined'?document.createElement('canvas'):null;
  if(cv){cv.width=W;cv.height=H;}
  let ctx=cv?.getContext('2d',{alpha:false});
  function cell(key,x,y,w,h,pad=3) {
    b.signUV[key]=[(x+pad)/W,1-(y+h-pad)/H,(x+w-pad)/W,1-(y+pad)/H];
    if(!ctx)return;
    ctx.restore();ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  }
  if(ctx){ctx.fillStyle='#080909';ctx.fillRect(0,0,W,H);ctx.save();}
  titles.forEach(([key,name,col,font,sub],i)=>{
    let w=1024,h=128;cell(key,(i%3)*w,Math.floor(i/3)*h,w,h);
    if(!ctx)return;
    let white=['NOCT','CLOSED','WAY','PRK'].includes(key),classic=font!=='Arial';
    ctx.fillStyle=white?'#fff6e3':key==='CAUTION'?'#ff9426':classic?'#211818':'#0e171d';ctx.fillRect(0,0,w,h);
    const script=font==='script',neon=script||['OPEN','DRUG','MUSE','CASH','DINER','DELI','PIE','BEER','STR','ARCADE'].includes(key);
    const family=script?'Georgia':font;
    ctx.fillStyle=col;ctx.strokeStyle=col;
    ctx.font=(script?'italic bold ':classic?'':'bold ')+(sub?98:110)+'px '+family;
    let tw=ctx.measureText(name).width,amp=Math.min(2.4,(w-85)/tw);
    const ty=sub?57:70;
    ctx.save();ctx.translate(w/2,ty);ctx.scale(amp,1);
    if(neon) {
      ctx.shadowColor=col;ctx.shadowBlur=11;ctx.lineWidth=3;ctx.strokeText(name,0,0);ctx.strokeText(name,0,0);
      ctx.shadowBlur=0;ctx.strokeStyle='#ffebce';ctx.lineWidth=1.2;ctx.strokeText(name,0,0);
    }else ctx.fillText(name,0,0);
    ctx.restore();
    if(sub){ctx.font='bold 22px Arial';ctx.fillText(sub,w/2,108,940);}
    ctx.lineWidth=2;
    if(classic||white||key==='CAUTION'||key==='OPEN')ctx.strokeRect(10,7,w-20,h-14);
    if(classic&&!white)for(const s of [-1,1])for(let r of [0,1,2]){
      let len=(w-tw*amp-60)/2;
      if(len>1)ctx.fillRect(w/2+s*(tw*amp/2+12),54+8*r,s*len,2);
    }
  });
  verticals.forEach(([name,col,bg,edge],i)=>{
    let w=256,h=1024;
    cell('V'+name,3072+(i%4)*w,Math.floor(i/4)*h,w,h);
    if(!ctx)return;
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=edge;
    ctx.shadowColor=edge;ctx.shadowBlur=8;
    ctx.lineWidth=6;ctx.strokeRect(12,16,w-24,h-32);
    ctx.lineWidth=2;ctx.strokeRect(24,27,w-48,h-54);
    ctx.fillStyle=edge;
    for(let j=40;j<h-20;j+=25)for(let x of [12,w-12]){ctx.beginPath();ctx.arc(x,j,4,0,Math.PI*2);ctx.fill();}
    const dy=(h-90)/name.length;
    ctx.font='bold '+Math.round(dy*1.03)+'px '+(i===0||i===3?'Georgia':'Arial');
    for(let j=0;j<name.length;j++){
      let y=52+dy*(j+.51);
      ctx.fillStyle='rgba(0,0,0,.65)';ctx.shadowBlur=0;ctx.fillText(name[j],w/2+2,y,178);
      ctx.shadowColor=col;ctx.shadowBlur=16;ctx.strokeStyle=col;ctx.lineWidth=i===0?8:6;
      for(let q=0;q<3;q++)ctx.strokeText(name[j],w/2,y,178);
      ctx.shadowBlur=0;ctx.strokeStyle=i===0?'#ffab65':'#fff9d8';ctx.lineWidth=2;ctx.strokeText(name[j],w/2,y,178);
    }
  });
  if(!ctx)return null;
  ctx.restore();
  const seed=random(833);
  for(let i=0;i<62000;i++){
    ctx.fillStyle=i%3?'#00000035':'#ffffff13';ctx.fillRect(seed()*W,seed()*H,seed()*2.5,seed()*2);
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

