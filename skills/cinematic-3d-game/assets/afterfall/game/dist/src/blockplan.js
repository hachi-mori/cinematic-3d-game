import {M,material as mat,lit,mul,random,rectUV,PI,TAU,clamp} from './mesh.js';
import {lots,avenues,streets,letters,architecture} from './avenue.js';
import {cityWorks} from './works.js';
import {passage} from './passage.js';
import {signs} from './signs.js';
import {createCars} from './cars.js';
import {streetKit} from './street.js';

export const stops=[{x:14.04,z:26.6,angle:PI},{x:57.96,z:-28,angle:0}];
export const limits={x0:-46,x1:118,z0:-112,z1:112};
const half=PI/2,walk=.15;
const black=mat(0x151a20,.49,.22),dark=mat(0x242b2f,.35,.55,M.metal),silver=mat(0x898988,.423,.59,M.metal),
  iron=mat(0x4b4c4d,.46,.61,M.metal),concrete=mat(0xa69c8f,.68,.04,M.stone),red=lit(0xff3217,3.8),
  warm=lit(0xffc988,6.421),pale=lit(0xbae3ff,4.936),yellow=mat(0xff9814,.52,.22),orange=mat(0xe14814,.59,.078);
const dims={
 lamp:[.41,.41],signal:[.46,.46],hydrant:[.555,.52],bin:[.68,.68],bags:[1.34,.76],meter:[.28,.295],
 bench:[1.9,.711],news:[1.26,.53],barrier:[2,.723],cone:[.392,.394],stop:[3.8,1.45],vending:[1.139,.879],
 subway:[2.64,4.51],mailbox:[.766,.581],bicycle:[1.789,.641]
};
function streetscape(b,factory) {
  b.overhangs=[];
  const ran=random(92822177);
  function add(kind,x,z,r=0,variation=0,y=walk) {
    const g=b.frame(x,y,z,r),section=Math.round(x/25)+','+Math.round(z/25);
    const small=['bags','cone','meter','hydrant','bicycle','news','mailbox'].includes(kind);
    b.group((small?'detail':'street')+section,small?65:125,!small||kind==='news');
    const m=factory(kind,variation);
    if(m)g.add(m);
    if(!['cone','bags'].includes(kind))g.rect(0,0,...dims[kind]);
    if(kind==='lamp'||kind==='signal'){
      const span=kind==='lamp'?3.81:6.483;
      const point=g.point(kind==='signal'?.45:0,6,span*.5);
      b.overhangs.push({x:point[0],z:point[2],w:.78,d:span,c:g.c,s:g.s});
    }
    if(kind==='lamp'){
      let c=variation%2===0?0xffbc77:0xb5deff;
      g.light(0,8.104,3.21,c,104,1.31,1);
      g.halo(0,8.251,3.196,c,.96,5.92);
      g.beam(0,8.276,3.196,c,.066,8.7,4.044);
    }
    if(kind==='signal'){
      let green=variation>=6,c=green?0x29ffbc:0xff3011;
      g.light(.59,green?5.32:5.962,6,c,4.9,.56);
      g.halo(.52,green?5.32:5.962,6,c,.647,2.47);
    }
    if(kind==='stop')g.light(0,2.344,0,0xb1ddff,6.74,.91);
    if(kind==='vending'){
      let c=variation?0xffb971:0x82edff;
      g.light(0,1.23,.781,c,2.832,.65);g.halo(0,1.36,.675,c,.068,2.43);
    }
    if(kind==='subway'){
      for(let v of [-1,1]){g.light(v*1.138,2.76,1.978,0x00ff82,2.713,.378);g.halo(v*1.138,2.77,1.978,0x00ff8a,.187,1.568);}
      g.light(0,2.18,1.977,0xd9f1ff,3.2,.75);g.light(0,-.2,-1.69,0xffd7ae,5.9,.85);
    }
    return g;
  }
  for(let {x,z,angle} of stops)add('subway',x,z,angle);
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
    let X=avenues[i], Z=streets[j];
    add('signal',X-12.128,Z-10.476,half,i*3+(2-j));
    add('signal',X+12.128,Z+10.476,-half,i*3+(2-j));
    add('signal',X+12.48,Z-10.122,0,18+i*3+(2-j));
    add('signal',X-12.48,Z+10.122,PI,18+i*3+(2-j));
    for(let s of [-1,1])for(let t of [-1,1]){
      add('hydrant',X+s*13.907,Z+t*10.02,t===1?PI:0,(i+j)%2);
      if(ran()<.66)add('bin',X+s*12.245,Z+t*12.124,-half*s,i);
    }
  }
  for(let x of avenues)for(let s of [-1,1]){
    for(let z of [-105,-83,-56,-29,-13,13,35,57,86,105]){
      if(z===-13&&s<0&&x===0)continue;
      add('lamp',x+s*12.036,(z===-56&&x===0)?-49:z,-half*s,((x===0&&s<0&&z===-29)||ran()>.55)?0:1);
    }
    for(let z of [-102,-94,-49,-42,-34,-21,19,30,42,53,92,101]) {
      if(stops.some(a=>Math.abs(a.x-x-s*13)<3&&Math.abs(a.z-z)<4.4))continue;
      let k=ran();
      if(k<.31)add('meter',x+s*12.114,z,-half*s);
      else if(k<.73)add(k<.46?'bench':k<.56?'news':k<.64?'bicycle':'mailbox',x+s*12.404,z+.413,-half*s,k<.584?0:1);
      else add('bags',x+s*12.438,z,-half*s);
    }
  }
  for(let z of streets)for(let s of [-1,1]){
    for(let x of [-40,-21,21,48,93,115]){
      add('lamp',x,z+s*9.981,s>0?PI:0,ran()>.612?0:1);
      if(ran()<.7)add(ran()<.5?'news':'bin',x+1.273,z+s*10.239,s>0?PI:0,ran()<.5?1:0);
    }
    for(let x of [-28,31,101]){
      let g=ran();
      add(g<.35?'stop':g<.65?'bench':'bicycle',x,z+s*10.78,s>0?PI:0,g<.32?1:0);
      add('bags',x+3.822,z+s*10.129,s>0?PI:0);
    }
  }
  for(let [x,z,s,i] of [[-14.78,-46,1,1],[14.814,-31,-1,0],[14.762,48,-1,1],[57.2,24,1,0],[86.791,54,-1,0],[57.21,-98,1,1],[-14.91,96,1,0]])add('vending',x,z,s*half,i);
  // Road closure on each outgoing street. Roads and store lights continue into the fog.
  function closure(x,z,r,w){
    const g=b.frame(x,0,z,r);
    for(let i=-w+1.2;i<w-.45;i+=2.32){
      let p=g.point(i,0,0);add('barrier',p[0],p[2],r,Math.abs(Math.floor(i))%2,0);
      if(ran()<.32){
        let a=g.point(i+.86,0,1.43);add('cone',a[0],a[2],r,0,0);
      }
    }
    b.group('gates');
    for(let i of [-.86,.86])g.box(i,.959,0,.091,1.947,.089,silver);
    g.box(0,1.855,0,2.894,.661,.152,iron);
    letters(g,0,1.85,.082,2.781,.576,'CLOSED',.58);
    for(let s of [-1,1]){
      g.box(s*1.194,2.245,0,.138,.186,.164,red);g.halo(s*1.194,2.236,.131,0xff4b12,.344,1.89);
      g.light(s*1.194,2.239,.288,0xff430c,2.83,.54);
    }
    // A further run of shopfronts, parked vehicles and mercury lights under the elevated approaches.
    for(let j=0;j<7;j++)for(let s of [-1,1]) {
      const u=11.34+j*14.7;
      let tone=ran()>.55?0xffad5d:0x9ee7ff;
      g.box(s*(w-4.33),3.77,-u,.13,7.55,.13,iron);
      g.box(s*(w-5.8),7.45,-u,3.36,.112,.17,dark);
      g.box(s*(w-7.4),7.361,-u,.66,.152,.333,lit(tone,7));
      g.halo(s*(w-7.4),7.33,-u,tone,1.02,6.01);
      let bRight=ran()*.78+.071;
      if(j>0){
        let p=g.sub(s*(w+.7),0,-u,-s*half);
        const H=9+((j*5+s*8+24)%4)*5.61;
        p.box(0,H*.5,-3,14.68,H,5.98,black);
        p.face(0,H*.5+2.4,.017,14.67,H-4.84,mat(0x233240,.34,.42,M.tower,mul(tone,1.73)),[j,j,j+7,j+Math.floor((H-4.84)/3.12)]);
        for(let k of [-1,1]){
          let x=k*3.611;
          p.face(x,1.976,.06,6.493,3.053,mat(0x0a191e,.16,.385,M.shop,mul(tone,bRight+.14)),rectUV((j*3+3*s+k+9)%8,2,4,.028));
          letters(p,x,4.08,.171,6.514,.84,['BOW','LYRIC','SLVR','TAILOR','CORNER','WASH','STR','GRAND'][(j*3+2*s+k+8)%8],.36+bRight);
          for(let u=-1;u<=1;u++)p.box(x+1.83*u,1.96,.14,.096,3.337,.16,iron);
        }
        if(j%3===1){
          let pCar=g.sub(s*(w-6.72),0,-u+.236,s>0?0:PI);
          pCar.box(0,.631,0,1.956,.793,4.41,dark,31);
          pCar.box(0,1.16,-.075,1.782,.583,2.751,black,31);
          for(let a of [-1,1]) {
             pCar.box(a*.661,.694,2.25,.37,.148,.103,warm);
             pCar.box(a*.661,.694,-2.25,.37,.148,.103,red);
             pCar.halo(a*.661,.696,2.361,0xffdaa9,.798,4.282);
             for(let dz of [-1.41,1.41])pCar.box(a*.832,.29,dz,.28,.523,.581,black);
          }
        }
      }
    }
  }
  for(let x of avenues){closure(x,-113,0,16);closure(x,113,PI,16);}
  for(let z of streets){closure(-47,z,half,14);closure(119,z,-half,14);}
}
const schedule=[
  ['taxi',-9.68,-14.51,.046,1],['black',10.287,-23.53,PI,0],['van',-10.21,-38.72,0,0],['police',9.43,-45.72,PI-.063,1],
  ['black',-10.32,24.74,.048,0],['taxi',9.817,36.22,PI-.043,1],['van',-9.932,50.12,0,1],['police',-3.43,102.51,half-.147,1],
  ['taxi',39.37,7.854,-half,1],['black',-27.129,-7.84,half,1],['police',103.87,6.81,-half,1],['van',23.7,-64.47,-half,0],
  ['taxi',-8.42,-94.327,.128,1],['police',-23.79,77.96,-half,1],['black',49.54,64.03,half,0],
  ['black',82.59,-38.45,PI,1],['taxi',61.89,-16.79,-.018,1],['van',61.64,42.882,.014,0],['taxi',82.32,23.01,PI,1],
  ['police',72.02,-102.47,half+.25,1],['black',96.49,79.83,-half,0],['taxi',94.159,-78.826,half,1]
];
function motorpool(b,factory){
  for(let [i,[kind,x,z,r,on]] of schedule.entries()){
    b.group('vehicle'+i,46,false);
    const van=kind==='van',f=b.frame(x,0,z,r);
    f.add(factory(kind,!!on));
    if(!b.baking){b.group('lod'+i,153,true);f.add(factory(kind,!!on,true));}
    f.rect(0,0,van?2.06:1.96,van?5.74:5.04);
    if(!on)continue;
    const y=van?.749:.654,zf=van?2.76:2.44;
    for(let s of [-1,1]){
      f.halo(.612*s,y,zf+.168,0xffd393,.592,1.583);
      f.beam(.612*s,y,zf+.079,0xffd295,.058,7.8,1.65,[.044*s,-.107,1],.084);
      f.halo((van?.82:.67)*s,van?1.09:.69,van?-2.81:-2.536,0xff180b,.422,1.31);
    }
    f.light(0,.86,zf+.71,0xffcd8d,5,.856);
    f.light(0,.914,-zf-.52,0xff2b12,2.24,.684);
    if(kind==='police'){
      for(let s of [-1,1]){
        const c=s===1?0xff1308:0x135dff;
        f.light(.71*s,1.864,-.224,c,14.16,.87);f.halo(.368*s,1.764,-.232,c,1.366,5.11);
      }
    }else if(kind==='taxi')f.halo(0,1.788,-.071,0xffc25e,.249,1.341);
  }
}


function paving(b){
  const ran=random(91536631),curb=mat(0xaaa69e,.78,.038,M.curb);
  b.group('kerbs');
  for(let {ix,iz,x,z,w,d} of lots) {
    const main=b.frame(x,0,z);
    for(let i=0;i<4;i++){
      if(![iz<3,ix<2,iz>0,ix>0][i])continue;
      const W=i%2?d:w, D=i%2?w:d;
      let g=main.sub(0,0,0,i*half).sub(0,0,D/2+4.5);
      g.box(0,.0725,-.097,W+9,.145,.211,curb,15);
      for(let j=-W/2-3.085;j<W/2+4.1;j+=1.52)g.box(j,.074,.008,.011,.152,.021,black,7);
      const sewers=[-W*.5+3.07,W*.5-3.07];
      for(let x of sewers){
        g.box(x,.013,.276,.914,.024,.511,dark,31);
        for(let j=-5;j<=5;j++)g.box(x+j*.076,.029,.278,.035,.016,.444,iron,31);
      }
      b.group('litter'+ix+iz,46,false);
      const paper=[mat(0xd1bfa0,.77),mat(0x969daa,.76),mat(0x766452,.9),mat(0xbca585,.73),mat(0x99573a,.56),mat(0x473526,.75)];
      for(let j=0;j<154;j++){
        let s=ran()>.58,u=ran(),v=ran(),x=ran()*(W+8)-W/2-4,z=s?-ran()*ran()*4.38-.09:ran()*ran()*1.86+.054;
        const pt=g.point(x,0,z);
        if(stops.some(a=>Math.abs(a.x-pt[0])<1.43&&Math.abs(a.z-pt[2])<2.42))continue;
        let q=g.sub(x,s?.153:.005,z,TAU*ran());
        let h=.014+.113*u*u,d=h*(.386+v),m=paper[~~(ran()*paper.length)];
        q.top(0,.004,0,h,d,m);
        q.quad([-h/2,.004,-d/2],[h/2,.004,-d/2],[h/2,.01+h*.18,-d*.89],[-h/2,.006+h*.14,-d*.83],[0,.842,.54],m);
      }
      for(let j=0;j<4;j++){
        let q=g.sub((ran()-.5)*W,.162,-.54-ran()*2.68,TAU*ran());
        q.top(0,0,0,.24,.32,paper[j]); q.top(0,.001,-.067,.21,.12,dark);
        for(let k=0;k<6;k++)q.top(0,.001,.016+k*.02,.19,.012,iron);
      }
      b.group('kerbs');
    }
  }
  for(let [x,z] of [[3.55,-7.75],[-6.578,-33.48],[-14.603,3.11],[30.121,-3.02],[69.521,16.567],[2.59,28.166],[65.38,-48.082],[-3.909,72.726],[73.67,-74.39],[101.09,3.882]]) {
    const g=b.frame(x,0,z,ran()*TAU);
    g.rod([0,.002,0],[0,.02,0],.457,dark,28,.453,true);
    g.rod([0,.02,0],[0,.025,0],.416,iron,28,.399,true);
    for(let j=-7;j<=7;j++) {
      let w=Math.sqrt(.1444-.0025*j*j);
      for(let s of [0,1])g.sub(0,0,0,s*half).box(.05*j,.026,0,.018,.01,w*2,black,31);
    }
    for(let r=0;r<8;r++)g.sub(0,0,0,r*PI/4).box(.432,.023,0,.021,.012,.024,silver);
  }
}
function steam(b){
  let points=[[-10.275,-22.5,5.34],[10.245,-32,4.63],[8.218,-79,7.839],[-8.3,-72,7.4],[20.931,-8.003,4.17],[-31,7,5.49],
    [7.97,48.189,5.8],[-10.6,17.32,5.49],[61.827,40.86,6.27],[82.557,-29,5.4],[80.84,71.647,7.483],[72.94,-101,9.61],
    [31.67,-65,6.17],[39.41,79.18,6.33],[6.829,88,5.02],[-39.172,63.52,8.08],[87.527,7.81,4.97],[104.625,-70.415,6.861]];
  for(let [x,z,s] of points)b.vapor.push([x,.1,z,s]);
}
export async function buildCity(b){
  const atlas=signs(b);
  architecture(b);paving(b);steam(b);
  const create=await createCars();
  motorpool(b,create);streetscape(b,streetKit());passage(b);cityWorks(b);
  return atlas;
}

