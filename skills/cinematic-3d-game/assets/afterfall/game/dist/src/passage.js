import {material as mat,lit,mul,M,PI,TAU} from './mesh.js';

// Copper clock bridge, spanning Lexington above the two shop canopies.
const verdigris=mat(0x396957,.342,.728,M.metal),rim=mat(0xbb8e58,.269,.752,M.metal);
const steel=mat(0x263436,.437,.672,M.metal),iron=mat(0x111a1c,.379,.5,M.metal);
const brass=mat(0x986a28,.247,.693,M.metal),cream=mat(0xd3c395,.458,.196,M.stone);
const face=lit(0xffdc8c,1.91),glass=mat(0x29686d,.109,.481,M.bridgePane,mul(0x7ac6bf,.057));
const amber=lit(0xffb256,5.43),glassTubing=lit(0x7fffd8,2.47);
const key='clockBridge';
function clock(f){
  const disc=(r,z,d,m)=>f.rod([0,0,z],[0,0,z+d],r,m,64,r,true);
  disc(2.318,0,.47,verdigris);
  disc(2.262,.47,.077,rim);
  disc(2.108,.536,.112,iron);
  disc(2.047,.642,.06,brass);
  disc(1.951,.696,.07,face);
  const tick=(t,r,z)=>[Math.sin(t)*r,Math.cos(t)*r,z];
  for(let j=0;j<60;j++){
    let t=j*TAU/60;
    const hour=j%5===0;
    f.rod(tick(t,hour?1.466:1.798,.778),tick(t,1.892,.778),hour?.061:.024,iron,5);
    if(hour)f.rod(tick(t,2.19,.536),tick(t,2.19,.625),.066,amber,7,.052,true);
  }
  for(let [a,l,r] of [[11.72*TAU/12,1.084,.092],[.717*TAU,1.611,.064]]){
    f.rod(tick(a,-.229,.798),tick(a,l,.808),r,iron,6,r*.56);
    f.rod(tick(a,l-.237,.798),tick(a,l,.807),r*1.32,iron,6,.009);
  }
  disc(.159,.788,.112,iron);
  disc(.081,.894,.036,rim);
  f.light(0,.29,1.11,0xffbd63,43,2.76);
  f.halo(0,0,.888,0xffb853,.16,7.33);
}
export function passage(b){
  const g=b.frame(72,14.68,36.72);
  b.overhangs.push({x:72,z:36.72,c:1,s:0,w:32.1,d:7.29});
  b.group(key);
  g.box(0,-.394,0,32.16,.773,5.737,verdigris);
  g.box(0,4.38,0,32.17,.466,6.16,verdigris);
  g.box(0,4.04,0,32.17,.243,5.93,cream);
  const arch=(t,z,k=0)=>[15.94*Math.sin(t),-4.661+3.728*Math.cos(t)+k,z];
  for(let s of [1,-1]){
    const f=g.sub(0,0,0,s>0?0:PI);
    for(let i=0;i<32;i++){
      const a=PI*(i/32-.5),d=a+PI/32;
      f.rod(arch(a,2.64),arch(d,2.64),.193,steel,7);
      f.rod(arch(a,2.816,-.029),arch(d,2.816,-.029),.059,rim,6);
      if(i%2===0)f.rod(arch(a,2.563),[arch(a,2.6)[0],-.53,2.563],.111,verdigris,6);
    }
    for(let y of [-.702,-.17,.219,3.58,4.14,4.65]){
       f.box(0,y,2.939,32,.101,.165,rim);
       f.box(0,y-.112,2.919,32,.091,.138,steel);
    }
    f.box(0,4.484,3.142,32,.048,.052,glassTubing);
    f.box(0,.123,2.746,32,.373,.281,iron);
    f.box(0,3.877,2.752,32,.469,.328,verdigris);
    f.box(0,1.27,2.797,32,.041,.064,rim);
    f.box(0,3.09,2.797,32,.057,.077,rim);
    for(let x=-15.438;x<=15.7;x+=1.188){
      f.box(x,1.949,2.72,.093,3.62,.14,iron);
      f.box(x,1.96,2.794,.036,3.61,.051,rim);
    }
    for(let k=-5;k<=5;k++){
      const x=k*2.967;
      f.box(x,1.923,2.911,.199,4.878,.373,verdigris);
      f.box(x,4.161,2.937,.382,.526,.469,brass);
      f.box(x,.249,2.967,.392,.484,.452,brass);
      f.box(x,-.392,2.916,.336,.738,.56,verdigris);
      for(let h of [-.54,-.28,.16,4.19])f.box(x,h,3.202,.095,.095,.061,rim);
      if(k!==0){
        f.box(x,2.77,3.177,.174,.621,.256,amber);
        f.box(x,3.099,3.179,.323,.107,.317,iron);
        f.box(x,2.449,3.159,.263,.091,.279,brass);
        f.halo(x,2.78,3.339,0xffb46c,.316,1.65);
      }
    }
    clock(f.sub(0,2.083,3.022));
    // Mullions and interior pendants remain visible through the continuous outer panes.
    if(!b.baking){
      b.group('bridgeGlass');f.face(0,1.97,2.732,31.989,3.505,glass);b.group(key);
    }
    for(let x of [-14,-10,-6,-2,2,6,10,14]){
      f.box(x,-.902,1.49,1.697,.153,.317,iron);
      f.box(x,-.991,1.483,1.54,.05,.199,glassTubing);
      f.light(x,-1.297,1.479,0x7ffff0,25,1.163,1);
      f.beam(x,-1.219,1.518,0x9cffe6,.045,14.04,4.99);
    }
    for(let x of [-15.32,15.32])f.box(x,-2.349,2.461,1.613,3.487,.963,steel);
  }
  for(let i=-7;i<=7;i++){
    const x=i*2.112;
    g.box(x,-.884,0,.142,.213,5.67,iron);
    g.box(x,3.917,0,.137,.153,5.573,brass);
    g.box(x,3.154,0,.036,1.612,.036,iron);
    g.rod([x,2.28,0],[x,2.89,0],.362,amber,8,.142,true);
    g.halo(x,2.54,0,0xffb450,.276,2.183);
    if(i%2===0)g.light(x,2.62,0,0xffad49,18,.881);
  }
  for(let i=-1;i<=1;i++)g.rod([-15.93,-1.16,i*.49],[15.93,-1.16,i*.49],.113,i?iron:rim,8);
}

