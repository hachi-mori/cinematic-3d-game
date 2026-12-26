import {M,material as mat,lit,PI,TAU} from './mesh.js';
import {letters} from './avenue.js';

const grey=mat(0x727574,.35,.64,M.metal),alloy=mat(0x96968d,.311,.71,M.metal);
const oxide=mat(0x423d38,.468,.59,M.metal),steel=mat(0x1b2831,.524,.492,M.metal);
const black=mat(0x0d1214,.675),white=mat(0xd9cdba,.41,.117);
const orange=mat(0xe45318,.396,.181,M.metal),green=mat(0x155348,.662,.144,M.metal);
const led=lit(0xd9f6f1,3.16),bulb=lit(0xff7519,3.72);

function steamStack(b,x,z,r,high){
  const g=b.frame(x,0,z,r),height=high?3.08:2.21,base=.369;
  g.rect(0,0,.921,.921);
  g.rod([0,.003,0],[0,.068,0],.61,oxide,27,.59,true);
  g.rod([0,.07,0],[0,.129,0],.544,black,22,.471,true);
  g.rod([0,.119,0],[0,base,0],.456,orange,21,.348,true);
  const stages=high?9:7;
  for(let i=0;i<stages;i++){
    const y=base+(height-base)*i/stages;
    g.rod([0,y,0],[0,base+(height-base)*(i+1)/stages,0],.31,i%2===0?orange:white,22);
    if(i%2===0)g.rod([0,y,0],[0,y+.036,0],.326,orange,22);
  }
  g.rod([0,height-.028,0],[0,height+.013,0],.334,steel,22,.351,true);
  g.rod([0,height+.013,0],[0,height+.021,0],.314,black,24,.314,true);
  for(let i=0;i<10;i++){
    const t=TAU*i/10;
    g.box(.538*Math.sin(t),.074,.538*Math.cos(t),.053,.057,.054,grey);
  }
  for(let j of [-1,1]){
    let q=g.sub(j*.749,0,.649,j*.262);
    q.box(0,.048,0,.467,.094,.461,black);
    q.rod([0,.095,0],[0,.364,0],.183,orange,12,.119);
    q.rod([0,.364,0],[0,.55,0],.119,white,12,.081);
    q.rod([0,.55,0],[0,.697,0],.081,orange,12,.044,true);
  }
  b.vapor.push([x,height-.227,z,high?6.984:4.96]);
  g.light(0,1.684,.672,0xff7726,2.44,.982);
}
function scaffold(b,x,z,r,width,n){
  const g=b.frame(x,0,z,r),step=width/n;
  const front=3.28,rear=.633;
  g.box(0,4.882,1.94,width,.129,2.824,oxide);
  for(const a of [rear,front]){
     for(let h of [4.41,4.533,5.031,6.687])g.box(0,h,a,width,.123,.123,steel);
     g.box(0,4.48,a,width,.333,.043,grey);
  }
  for(let i=0;i<=n;i++){
    const u=-width*.5+step*i;
    for(const a of [rear,front]){
      g.rod([u,.218,a],[u,6.71,a],.079,alloy,8);
      g.box(u,.208,a,.381,.1,.341,oxide);
      g.rod([u,.236,a],[u,.572,a],.113,steel,7);
      g.rect(u,a,.242,.242);
      for(let h of [2.59,3.79,4.349,4.851,6.59])g.box(u,h,a,.198,.118,.194,grey);
      g.rod([u,3.02,a],[u,4.42,a===front?a-1.16:a+1.14],.04,grey,6);
      if(a===front&&i<n&&i%2===0){
        g.rod([u,.936,a],[u+step,4.326,a],.062,alloy,7);
        g.rect(u+.156*step,a,step*.311,.164);
      }
    }
    g.box(u,4.71,1.963,.136,.292,2.939,grey);
    if(i===n)continue;
    const cx=u+.5*step;
    g.box(cx,5.868,3.334,step-.017,1.718,.118,green);
    g.box(cx,5.868,3.386,.046,1.72,.036,steel);
    for(let y of [5.161,6.486])for(let k of [-.47,-.23,.23,.47])g.box(cx+step*k,y,3.401,.044,.046,.029,alloy);
    g.box(cx,4.672,1.935,1.673,.194,.19,steel);
    g.box(cx,4.568,1.935,1.539,.071,.134,led);
    g.light(cx,4.32,1.915,0xcefff6,22,.734,1);
    if(i===1||i===n-2){
       g.box(cx,5.858,3.414,2.282,.754,.063,steel);
       letters(g,cx,5.853,3.456,2.137,.66,'CAUTION',.689);
       g.box(cx,5.433,3.484,2.234,.049,.136,bulb);
    }
  }
}
export function cityWorks(b){
  b.group('repair');
  for(const entry of [[10.46,-32.87,-PI/2,true],[-10.81,13.69,PI/2,false],
   [26.342,8.37,PI,false],[80.973,55.831,-PI/2,true],[62.512,-74.97,PI/2,false],
   [45.913,-79.725,0,true]])steamStack(b,...entry);
  b.group('supportN',113);
  scaffold(b,16,-97.553,-PI/2,19.667,6);
  b.group('supportW',106);
  scaffold(b,-30.666,14,PI,17.72,6);
}

