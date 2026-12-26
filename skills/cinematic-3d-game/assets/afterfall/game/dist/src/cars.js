/* Vehicles for AFTERFALL. All meshes, lettering, and paint schemes are generated
   here, in metres. +Z is the nose. Static draws are indexed by finish so a street
   batcher can ingest just positions, normals, and PBR material constants. */
import * as T from '../vendor/three.module.js';

const PI = Math.PI, TAU = PI * 2;
const { abs, max, min, sin, cos, sqrt } = Math;
const clamp = (x, a=0, b=1) => max(a, min(b, x));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = t => (t=clamp(t),t*t*(3-2*t));
const lerp3 = (a,b,t) => a.map((x,i)=>mix(x,b[i],t));
const add = (a,b,s=1) => [a[0]+b[0]*s, a[1]+b[1]*s, a[2]+b[2]*s];
const sub = (a,b) => add(a,b,-1);
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit = v => { const d=1/(Math.hypot(...v)||1); return [v[0]*d,v[1]*d,v[2]*d] };
const range = (a,b,n) => Array.from({length:n+1}, (_,i)=>mix(a,b,i/n));
const unique = a => [...new Set(a.map(v=>Math.round(v*1e5)*1e-5))].sort((a,b)=>a-b);
const X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
const axis = (i,s) => {const v=[0,0,0]; v[i]=s; return v };
const curve = pts => {
  // Monotonic cubic interpolation. Controlled creases remain possible without
  // introducing the overshoots of a uniform spline near the hood and the sill.
  const slope = pts.slice(1).map(([x,y],i)=>(y-pts[i][1])/(x-pts[i][0]));
  const tang = pts.map((_,i)=>{
    if(!i) return slope[0];
    if(i===slope.length) return slope[i-1];
    const a=slope[i-1],b=slope[i];
    return a*b>0 ? 2*a*b/(a+b) : 0;
  });
  return x=>{
    if (x<=pts[0][0]) return pts[0][1];
    let i=0;
    for (;i<slope.length;i++) if (x<=pts[i+1][0]) break;
    if (i===slope.length) return pts[i][1];
    const [a,h]=pts[i], [b,k]=pts[i+1],t=(x-a)/(b-a);
    return mix(h,k,t*t*(3-2*t))+(b-a)*t*(1-t)*((1-t)*tang[i]-t*tang[i+1]);
  };
};

function builder(){
  const groups=new Map();
  function buf(m){
    let b=groups.get(m);
    if(!b) groups.set(m,b={p:[],i:[]});
    return b;
  }
  // Outward-facing surface. The two seam flags knit periodic directions into
  // one smooth surface, especially useful for the revolved tire sidewalls.
  function grid(m,us,vs,fn,out,wrapU=false,wrapV=false){
    const b=buf(m),base=b.p.length/3;
    if(typeof us==='number') us=range(0,1,us);
    if(typeof vs==='number') vs=range(0,1,vs);
    const nu=us.length-(wrapU?1:0),nv=vs.length-(wrapV?1:0);
    const u0=us.length>>1,v0=vs.length>>1;
    const diagA=sub(fn(us[u0],vs[v0]),fn(us[u0-1],vs[v0-1]));
    const diagB=sub(fn(us[u0-1],vs[v0]),fn(us[u0],vs[v0-1]));
    const inv=typeof out==='boolean'?out:dot(cross(diagA,diagB),out)<0;
    for(let j=0;j<nv;j++){
      for(let i=0;i<nu;i++) b.p.push(...fn(us[i],vs[j]));
    }
    for(let j=0;j<vs.length-1;j++) for(let i=0;i<us.length-1;i++){
      const l=(j+1)%nv,r=(i+1)%nu;
      const a=base+j*nu+i,c=base+j*nu+r,d=base+l*nu+r,e=base+l*nu+i;
      if(inv) b.i.push(a,e,c,c,e,d);
      else b.i.push(a,c,e,c,d,e);
    }
  }
  function tri(m,p,q,r,n){
    const b=buf(m), k=b.p.length/3;
    b.p.push(...p,...q,...r);
    if(dot(cross(sub(q,p),sub(r,p)),n)<0) b.i.push(k,k+2,k+1);
    else b.i.push(k,k+1,k+2);
  }
  function quad(m,p,q,r,s,n){
    const b=buf(m),k=b.p.length/3;
    b.p.push(...p,...q,...r,...s);
    if(dot(cross(sub(q,p),sub(s,p)),n)<0) b.i.push(k,k+3,k+1,k+1,k+3,k+2);
    else b.i.push(k,k+1,k+3,k+1,k+2,k+3);
  }
  function box(m,c,size){
    for(let a=0;a<3;a++) for(const s of [-1,1]){
      const h=(a+1)%3,v=(a+2)%3;
      const p=(x,y)=>{
        const pos=c.slice();
        pos[a]+=s*size[a]*.5; pos[h]+=x*size[h]*.5; pos[v]+=y*size[v]*.5;
        return pos;
      };
      quad(m,p(-1,-1),p(1,-1),p(1,1),p(-1,1),axis(a,s));
    }
  }
  // Seam lines and tubes along arbitrary 3D paths. The normal frame is
  // transported along the curve to prevent twists on bent window mouldings.
  function tube(m,points,r,seg=5,closed=false){
    const n=points.length;
    let bx;
    const path=points.map((p,i)=>{
      const a=points[i?i-1:closed?n-1:0],b=points[i===n-1?closed?0:n-1:i+1], t=unit(sub(b,a));
      if(!bx) bx=unit(cross(t,abs(t[1])>.92?X:Y));
      const by=unit(cross(t,bx));
      bx=unit(cross(by,t));
      return [p,bx,by];
    });
    const b=buf(m),q=b.p.length/3;
    for(let i=0;i<n;i++){
      const [p,u,v]=path[i];
      const rad=typeof r==='function'?r(i/(n-1)):r;
      for(let j=0;j<seg;j++){
        const a=j*TAU/seg; b.p.push(...add(add(p,u,rad*cos(a)),v,rad*sin(a)));
      }
    }
    for(let i=0;i<n-(closed?0:1);i++) for(let j=0;j<seg;j++){
      const a=q+i*seg,b2=q+((i+1)%n)*seg,k=(j+1)%seg;
      b.i.push(a+j,a+k,b2+j,b2+j,a+k,b2+k);
    }
  }
  function round(m,c,r,seg=12,rows=7,spin=0){
    const f=(u,v)=>{
      const a=u*TAU,h=(v-.5)*PI;
      const x=r[0]*cos(a)*cos(h),z=r[2]*sin(a)*cos(h);
      return [c[0]+x*cos(spin)+z*sin(spin),c[1]+r[1]*sin(h),c[2]+z*cos(spin)-x*sin(spin)];
    };
    grid(m,seg,rows,f,true,true);
  }
  function finish(){
    const group=new T.Group();
    for(const [m,b] of groups){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      // Revolutions close at a point or a pole. Discard their collapsed faces,
      // which otherwise cost work in the street and in every reflection pass.
      let count=0;
      const p=geo.attributes.position.array;
      for(let j=0;j<b.i.length;j+=3){
        const a=b.i[j]*3,c=b.i[j+1]*3,d=b.i[j+2]*3;
        if((p[a]===p[c]&&p[a+1]===p[c+1]&&p[a+2]===p[c+2])||
           (p[a]===p[d]&&p[a+1]===p[d+1]&&p[a+2]===p[d+2])||
           (p[c]===p[d]&&p[c+1]===p[d+1]&&p[c+2]===p[d+2])) continue;
        b.i[count++]=b.i[j];b.i[count++]=b.i[j+1];b.i[count++]=b.i[j+2];
      }
      b.i.length=count;
      geo.setIndex(b.i);
      geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,m);
      mesh.name=m.name;
      group.add(mesh);
    }
    return group;
  }
  return {grid,quad,tri,box,tube,round,finish};
}

// Dedicated vector outlines. Lettering can be mapped onto the actual changing
// curvature of the doors and hood without a texture atlas or external font.
const loop=(cx,cy,rx,ry,n=12)=>range(0,TAU,n).slice(0,n).map(t=>[cx+rx*cos(t),cy+ry*sin(t)]);
const oval=(rx,ry)=>loop(.5,.5,rx,ry,16);
const glyphs = {
  A:[[[0,0],[.34,1],[.66,1],[1,0],[.74,0],[.676,.2],[.324,.2],[.26,0]],[[.38,.395],[.5,.785],[.62,.395]]],
  B:[[[0,0],[0,1],[.68,1],[.85,.96],[.94,.87],[.96,.72],[.91,.6],[.81,.54],[.93,.48],[1,.35],[1,.22],[.94,.10],[.84,.04],[.68,0]],[[.265,.578],[.265,.811],[.57,.811],[.67,.785],[.7,.7],[.67,.612],[.57,.578]],[[.265,.19],[.265,.401],[.61,.401],[.71,.38],[.74,.30],[.71,.224],[.61,.19]]],
  C:[[[1,.66],[.74,.66],[.7,.748],[.60,.802],[.46,.816],[.34,.773],[.274,.67],[.245,.49],[.274,.326],[.34,.227],[.46,.184],[.60,.198],[.7,.252],[.74,.351],[1,.351],[.967,.20],[.878,.089],[.72,.022],[.5,-.012],[.302,.015],[.14,.095],[.035,.257],[-.003,.5],[.035,.743],[.14,.905],[.302,.985],[.5,1.012],[.72,.978],[.878,.911],[.967,.8]]],
  D:[[[0,0],[0,1],[.51,1],[.73,.97],[.878,.89],[.967,.736],[1,.5],[.967,.264],[.878,.11],[.73,.03],[.51,0]],[[.27,.198],[.27,.802],[.50,.802],[.64,.777],[.71,.684],[.738,.5],[.71,.316],[.64,.223],[.50,.198]]],
  E:[[[0,0],[0,1],[1,1],[1,.795],[.276,.795],[.276,.604],[.928,.604],[.928,.412],[.276,.412],[.276,.205],[1,.205],[1,0]]],
  F:[[[0,0],[0,1],[1,1],[1,.79],[.276,.79],[.276,.568],[.913,.568],[.913,.37],[.276,.37],[.276,0]]],
  H:[[[0,0],[0,1],[.27,1],[.27,.615],[.73,.615],[.73,1],[1,1],[1,0],[.73,0],[.73,.396],[.27,.396],[.27,0]]],
  I:[[[.316,0],[.316,1],[.684,1],[.684,0]]],
  K:[[[0,0],[0,1],[.26,1],[.26,.58],[.672,1],[1,1],[.572,.555],[1,0],[.652,0],[.385,.389],[.26,.276],[.26,0]]],
  L:[[[0,0],[0,1],[.264,1],[.264,.207],[1,.207],[1,0]]],
  M:[[[0,0],[0,1],[.315,1],[.5,.398],[.685,1],[1,1],[1,0],[.772,0],[.772,.598],[.6,0],[.4,0],[.228,.598],[.228,0]]],
  N:[[[0,0],[0,1],[.277,1],[.744,.385],[.744,1],[1,1],[1,0],[.727,0],[.256,.603],[.256,0]]],
  O:[oval(.505,.511),oval(.243,.312)],
  P:[[[0,0],[0,1],[.65,1],[.826,.971],[.950,.882],[1,.717],[.983,.551],[.912,.428],[.763,.359],[.65,.34],[.277,.34],[.277,0]],[[.277,.544],[.277,.801],[.577,.801],[.674,.776],[.713,.66],[.674,.576],[.577,.544]]],
  R:[[[0,0],[0,1],[.65,1],[.826,.971],[.950,.882],[1,.717],[.983,.551],[.912,.428],[.763,.359],[1,0],[.69,0],[.487,.34],[.277,.34],[.277,0]],[[.277,.544],[.277,.801],[.577,.801],[.674,.776],[.713,.66],[.674,.576],[.577,.544]]],
  S:[[[.023,.73],[.041,.837],[.127,.93],[.27,.99],[.505,1.011],[.732,.989],[.89,.92],[.974,.809],[.992,.705],[.738,.705],[.69,.782],[.576,.827],[.414,.827],[.307,.793],[.277,.727],[.309,.659],[.435,.623],[.732,.571],[.90,.514],[.975,.424],[1,.279],[.955,.14],[.872,.06],[.74,.01],[.482,-.011],[.257,.008],[.113,.067],[.022,.19],[0,.31],[.267,.31],[.297,.233],[.42,.187],[.585,.187],[.706,.212],[.74,.291],[.72,.35],[.625,.391],[.292,.445],[.124,.51],[.048,.61]]],
  T:[[[.362,0],[.362,.781],[0,.781],[0,1],[1,1],[1,.781],[.638,.781],[.638,0]]],
  U:[[[0,1],[.273,1],[.273,.34],[.298,.246],[.38,.2],[.5,.18],[.62,.2],[.702,.246],[.727,.34],[.727,1],[1,1],[1,.324],[.978,.196],[.906,.104],[.77,.026],[.5,-.015],[.23,.026],[.094,.104],[.022,.196],[0,.324]]],
  V:[[[0,1],[.297,1],[.5,.287],[.703,1],[1,1],[.66,0],[.34,0]]],
  W:[[[0,1],[.218,1],[.282,.41],[.391,1],[.609,1],[.718,.41],[.782,1],[1,1],[.852,0],[.62,0],[.5,.593],[.38,0],[.148,0]]],
  X:[[[0,1],[.314,1],[.5,.674],[.686,1],[1,1],[.674,.505],[1,0],[.68,0],[.5,.325],[.32,0],[0,0],[.326,.505]]],
  Y:[[[0,1],[.303,1],[.5,.604],[.697,1],[1,1],[.635,.382],[.635,0],[.365,0],[.365,.382]]],
  '1':[[[.359,0],[.359,.674],[.085,.674],[.085,.847],[.31,.897],[.399,1],[.677,1],[.677,0]]],
  '2':[[[0,0],[.028,.189],[.102,.316],[.281,.453],[.559,.577],[.698,.665],[.713,.75],[.656,.807],[.515,.829],[.36,.795],[.293,.709],[.293,.65],[.033,.65],[.038,.793],[.112,.904],[.26,.98],[.503,1.014],[.745,.984],[.901,.917],[.977,.803],[.977,.656],[.93,.539],[.777,.439],[.45,.302],[.336,.198],[1,.198],[1,0]]],
  '4':[[[.534,0],[.534,.22],[0,.22],[0,.416],[.515,1],[.808,1],[.808,.419],[1,.419],[1,.22],[.808,.22],[.808,0]],[[.265,.419],[.534,.419],[.534,.74]]],
  '5':[[[.013,.282],[.296,.282],[.334,.221],[.491,.186],[.651,.215],[.729,.327],[.705,.454],[.574,.516],[.429,.516],[.286,.46],[.032,.46],[.131,1],[.933,1],[.933,.801],[.34,.801],[.313,.656],[.525,.701],[.754,.684],[.904,.61],[.99,.47],[1,.3],[.94,.14],[.807,.032],[.53,-.013],[.276,.004],[.116,.064],[.031,.159]]],
  '7':[[[.152,0],[.214,.289],[.354,.542],[.622,.767],[0,.767],[0,1],[1,1],[1,.814],[.747,.56],[.54,.289],[.449,0]]],
  '8':[[[.21,.52],[.089,.598],[.037,.745],[.09,.875],[.223,.972],[.5,1.012],[.777,.972],[.91,.875],[.963,.745],[.911,.598],[.79,.52],[.931,.443],[1,.294],[.95,.135],[.79,.025],[.5,-.014],[.21,.025],[.05,.135],[0,.294],[.069,.443]],loop(.5,.72,.19,.114,8),loop(.5,.29,.212,.13,8)],
  '-':[[[.1,.414],[.1,.58],[.9,.58],[.9,.414]]]
};
glyphs['0']=glyphs.O;
const typeCache = new Map();
function text(b,m,fn,normal,str,cx,cy,w,h,tracking=.105,shear=0){
  const weight=c=>c==='I'?.68:c===' '?.555:c==='M'||c==='W'?1.22:1;
  const scale=w/([...str].reduce((v,c)=>v+weight(c)+tracking,0)-tracking);
  let x=cx-w*.5;
  for(const c of str){
    const gw=weight(c)*scale;
    const glyph=glyphs[c];
    if(glyph){
      if(!typeCache.has(c)){
        const pts=glyph.map(line=>line.map(p=>new T.Vector2(...p)));
        const faces=T.ShapeUtils.triangulateShape(pts[0],pts.slice(1));
        typeCache.set(c,{faces,pts:pts.flat()});
      }
      const shape=typeCache.get(c);
      const vs=shape.pts.map(v=>fn(x+gw*v.x+(v.y-.5)*shear,cy+(v.y-.5)*h));
      for(const [i,j,k] of shape.faces) b.tri(m,vs[i],vs[j],vs[k],normal);
    }
    x+=gw+tracking*scale;
  }
}

function finishes(kind,on){
  const mat=(name,color,roughness=.35,metalness=.06,emissive=0,emissiveIntensity=1)=>{
    const m=new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity});
    m.name=name;
    return m;
  };
  const lamp=(name,color,emission,gain=1)=>mat(name,color,.135,.16,emission,on?gain:0);
  const paint=mat('Enamel',({taxi:0xffa907,black:0x181c26,police:0x14203a,van:0xd5d8d4})[kind],.191,kind==='black'?.47:.22);
  return {
    paint,
    door:kind==='police'?mat('White door',0xe4e9e8,.189,.21):paint,
    shadow:mat('Underside',0x090b0f,.78),
    black:mat('Seals',0x111316,.52),
    tire:mat('Rubber',0x222427,.54),
    tread:mat('Raised rubber',0x2d3034,.49),
    glass:mat('Deep smoked glass',0x0f2030,.079,.674),
    piano:mat('Black gloss',0x0e1118,.128,.4),
    steel:mat('Satin graphite',0x414955,.34,.68),
    silver:mat('Brushed alloy',0xabb4bf,.265,.71),
    chrome:mat('Brightwork',0xd6dce6,.114,.89),
    white:mat('Reflective white',0xedece6,.28,.1),
    ink:mat('Ink',0x11141a,.30,.06),
    cyan:mat('Petrol blue',0x0d4662,.256,.14),
    amber:mat('Amber enamel',0xffb532,.275,.18),
    red:mat('Vermilion enamel',0xe44420,.278,.18),
    redGlass:mat('Red lens',0x850b0a,.138,.21,on?0xff1104:0,.21),
    stop:lamp('Running lights',0xcd240b,0xff0f01,3.25),
    low:lamp('Parking lights',0x8c99a3,0xffe6b6,1.13),
    high:lamp('Xenon',0x49576b,kind==='taxi'?0xffe7b0:0xd8f0ff,4.82),
    marker:lamp('Amber lamps',0xcf5102,0xff7003,1.39),
    taxi:mat('Cab lightbox',0xffd85b,.239,.12,0xffb31e,on?2.36:.21),
    blue:mat('Beacon blue',0x2275db,.11,.12,0x035dff,5),
    beacon:mat('Beacon red',0xe5280c,.11,.12,0xff0c04,4.7)
  };
}

function profile(van,low){
  const L=van?2.67:2.345, axle=van?[-1.745,1.722]:[-1.475,1.51];
  const radius=van?.363:.344, arch=radius+.039;
  const W=curve(van?[
    [-L,.938],[-2.61,.987],[-2.46,1.006],[-1.8,1.012],[-.6,1.009],[.7,1.003],[1.68,1.001],[2.30,.993],[2.50,.966],[2.61,.937],[L,.895]
  ]:[
    [-L,.862],[-2.281,.906],[-2.14,.936],[-1.74,.959],[-1.483,.968],[-1.24,.957],[-1,.95],[-.22,.946],[.61,.95],
    [1.18,.959],[1.54,.969],[1.79,.961],[2.09,.937],[2.24,.911],[2.31,.889],[L,.856]
  ]);
  const H=curve(van?[
    [-L,2.201],[-2.60,2.278],[-2.49,2.313],[-2.37,2.32],[.657,2.316],[.824,2.291],[1.012,2.198],[1.78,1.342],[1.889,1.235],
    [2.01,1.193],[2.34,1.102],[2.53,1.04],[2.61,.98],[L,.905]
  ]:[
    [-L,.882],[-2.283,.951],[-2.157,.975],[-1.85,.983],[-1.55,.984],[-1.21,.974],[-.6,.966],[.06,.953],
    [.604,.939],[1.099,.923],[1.56,.905],[1.86,.887],[2.146,.854],[2.26,.822],[L,.784]
  ]);
  const waist=curve(van?[
    [.16,.051],[.228,.019],[.29,.01],[.39,.009],[.51,.003],[.769,.001],[.81,0],[.878,.006],[1.14,.018],
    [1.244,.037],[1.34,.039],[1.89,.063],[2.176,.086],[2.318,.109]
  ]:[
    [.16,.055],[.197,.046],[.223,.021],[.26,.019],[.323,.011],[.364,.004],[.39,0],[.467,.004],[.596,.007],[.725,.002],[.754,0],[.785,.004],[.809,.005],[.887,.018],[1.017,.057]
  ]);
  const bumper=curve(van?[
    [.177,-.073],[.235,-.038],[.32,-.006],[.415,0],[.535,-.003],[.593,-.016],[.682,-.018],[.95,-.031],[1.05,-.038],[2.29,-.079]
  ]:[
    [.155,-.066],[.192,-.019],[.254,-.008],[.396,0],[.45,0],[.506,-.013],[.56,-.021],[.742,-.043],[.836,-.063],[.90,-.091]
  ]);
  const end=(z,y)=>mix(van?.214:.161,van?.253:.217,smooth((abs(z)-L+.3)/.3));
  const y0=z=>{
    let y=end(z);
    for(const hub of axle){
      const d=abs(z-hub);
      if(d<=arch) y=max(y,radius+sqrt(max(0,arch*arch-d*d)));
      else if(d<arch+.018) y=max(y,mix(radius,end(z),(d-arch)/.018));
    }
    return y;
  };
  const shoulder=(z,y)=>W(z)-waist(y)-(van?.021:.033)*smooth((y-H(z)+.054)/.054);
  const Zat=(z,t,y)=>{
    const k=smooth((abs(z)-L+.465)/.465);
    const bow=.165-.064*t*t-.101*t**10;
    return z+Math.sign(z)*k*(bow+bumper(y));
  };
  const side=(s,z,y,d=0)=>[s*(shoulder(z,y)+d),y,Zat(z,1,y)];
  const cap=(s,u,y,d=0)=>{
    const t=u**8;
    return [u*(shoulder(s*L,y)+t*d),y,Zat(s*L,u,y)+s*(1-t)*d];
  };
  const deck=(z,u,d=0)=>{
    const edge=H(z);
    const up=((van?.055:.037)*(1-u*u)+.027*(1-u**10))*(.018+.982*smooth((L-abs(z))/.315));
    return [shoulder(z,edge)*u,edge+up+d,Zat(z,u,edge)];
  };
  const stations=low?[-L,-L+.116,L-.116,L]:[-L,-L+.05,-L+.121,-L+.206,-L+.292,L-.292,L-.206,L-.121,L-.05,L];
  for(const h of axle){
    stations.push(h-arch-.018,h+arch+.018);
    if(!low) stations.push(h-arch-.059,h+arch+.059);
    for(const a of range(-PI*.50,PI*.5,low?8:20)) stations.push(h+arch*sin(a));
  }
  if(low){
    stations.push(...(van?[-2.368,.64,.824,1.012,1.105,1.861,2.016,2.33]:[-2.113,-1.995,-.75,.039,.802,1.967,2.093]));
  }else if(van){
    stations.push(...range(-2.3,.7,16),.862,1.016,1.075,1.137,1.758,1.839,1.902,2.02,2.155);
  }else stations.push(...range(-1.032,1.058,14),-2.03,-1.924,1.958,2.03);
  const zs=unique(stations).filter(z=>z>=-L-1e-6&&z<=L+1e-6);
  return {van,low,L,axle,arch,radius,W,H,shoulder,y0,side,cap,deck,zs};
}

function shell(b,m,p){
  const {van,low,L,axle,arch,radius,H,side,cap,deck,zs,y0}=p;
  const mid=z=>min(H(z)-.038,van?.833:.773);
  const row=(z,v)=>v<=1?mix(y0(z),mid(z),v):mix(mid(z),H(z),v-1);
  const rows=low?[0,.37,1,1.76,2]:[0,.039,.088,.147,.234,.358,.414,.650,.893,.963,1,1.28,1.61,1.83,1.94,2];
  for(const s of [-1,1]){
    const norm=axis(0,s),face=axis(2,s);
    b.grid(m.paint,zs,rows,(z,v)=>side(s,z,row(z,v)),norm);
    const capRows=low?[y0(s*L),.406,.583,H(s*L)]:unique([...rows.map(v=>row(s*L,v)),...(van?[.326,.417,.525,.591,.698,.813,.874]:[.282,.36,.422,.451,.489,.52,.596,.724])]);
    const cx=low?[-1,-.935,-.8,-.57,0,.57,.8,.935,1]:[-1,-.974,-.936,-.882,-.824,-.752,-.66,-.54,-.38,-.183,0,.183,.38,.54,.66,.752,.824,.882,.936,.974,1];
    b.grid(van&&s<0?m.door:m.paint,cx,capRows,(u,y)=>cap(s,u,y),face);
    b.grid(m.paint,cx,1,(u,v)=>lerp3(cap(s,u,H(s*L)),deck(s*L,u),v),face);
    // Wheel cut-outs are real openings through the flared shell. The return
    // and the wheelwell are separate surfaces; no part of the door crosses a tire.
    for(const h of axle){
      const zz=zs.filter(z=>abs(z-h)<arch+.019);
      const archPt=(z,t)=>{
        const y=y0(z),a=Math.atan2(z-h,max(0,y-radius));
        return side(s,z+sin(a)*.029*t,y+cos(a)*.029*t,.002+.008*sin(PI*t));
      };
      if(!low) b.grid(van?m.black:m.paint,zz,[0,.53,1],archPt,norm);
      b.grid(m.shadow,zz,1,(z,t)=>add(archPt(z,0),norm,-t*.297),s<0);
      b.grid(m.shadow,zz,1,(z,t)=>side(s,z,mix(.147,y0(z),t),-.273),norm);
    }
    if(low) continue;
    const broad=van?1.24:1.043;
    const strip=range(-broad,broad,11);
    b.grid(m.black,strip,1,(z,v)=>side(s,z,y0(z)+v*.042,.007),norm);
    b.grid(m.paint,strip,1,(z,v)=>side(s,z,y0(z)+.04+v*.036,.009-v*.008),norm);
    b.grid(m.steel,strip,1,(z,v)=>side(s,z,y0(z)+.043+v*.009,.012),norm);
    for(const h of [-1,1]){
      const path=range(h*(L-.289),h*L,6);
      b.grid(m.black,path,1,(z,v)=>side(s,z,y0(z)+v*.032,.005),norm);
    }
  }
  const xs=low?[-1,-.81,0,.81,1]:[-1,-.969,-.9,-.774,-.625,-.432,-.211,0,.211,.432,.625,.774,.9,.969,1];
  b.grid(m.paint,zs,xs,(z,u)=>deck(z,u),Y);
  b.box(m.shadow,[0,.232,0],[van?1.531:1.346,.132,L*1.806]);
  b.box(m.shadow,[0,.211,0],[van?1.92:1.83,.096,van?2.60:2.17]);
}

function wheel(b,m,p,s,z,kind){
  const r=p.radius,k=r/.344,cx=p.van?.883:.828;
  const n=axis(0,s);
  const aPt=(a,d,h)=>[s*(cx+k*d),r+k*h*cos(a),z+k*h*sin(a)];
  const lathe=(mat,prof,N=32)=>{
    b.grid(mat,N,prof.map((_,i)=>i),(u,j)=>aPt(u*TAU,...prof[j]),s<0,true);
  };
  if(p.low){
    lathe(m.tire,[[-.084,.328],[.079,.344],[.108,.304],[.102,.196]],14);
    lathe(p.van||kind==='police'?m.steel:m.silver,[[.101,.217],[.092,0]],14);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      b.tri(m.shadow,aPt(a,.103,.048),aPt(a-.19,.104,.19),aPt(a+.19,.104,.19),n);
    }
    return;
  }
  lathe(m.tire,[[-.084,.205],[-.113,.264],[-.107,.307],[-.085,.337],[-.073,.344],[.074,.344],[.091,.336],[.106,.304],[.114,.257],[.109,.221],[.098,.207]]);
  lathe(m.tread,[[.106,.306],[.11,.3],[.11,.297]]);
  lathe(m.tread,[[.112,.271],[.115,.266],[.113,.263]]);
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    b.quad(m.black,aPt(a,.092,.336),aPt(a+.042,.092,.336),aPt(a+.103,.075,.344),aPt(a+.056,.075,.344),n);
    b.quad(m.tread,aPt(a+.105,.11,.294),aPt(a+.154,.11,.294),aPt(a+.154,.114,.276),aPt(a+.105,.114,.276),n);
  }
  const rim=kind==='police'||p.van?m.steel:m.silver;
  lathe(m.shadow,[[-.065,.194],[-.065,0]],24);
  lathe(m.shadow,[[.089,.213],[-.065,.194]],24);
  lathe(rim,[[.084,.21],[.108,.219],[.108,.213],[.094,.2],[.065,.19],[.038,.19]]);
  lathe(m.chrome,[[.109,.218],[.109,.206]],32);
  lathe(m.steel,[[.016,.178],[.021,.173],[.021,.04]],20);
  lathe(m.shadow,[[.024,.13],[.025,.095]],18);
  lathe(rim,[[.079,.081],[.092,.07],[.103,.047],[.104,.024]],20);
  lathe(m.chrome,[[.105,.034],[.11,.028],[.11,.017]],14);
  lathe(m.piano,[[.111,.021],[.111,0]],12);
  const count=kind==='taxi'?9:kind==='black'?12:7;
  for(let i=0;i<count;i++){
    const a=(i+.5)*TAU/count;
    const f=(x,y,d=0)=>aPt(a+x*mix(.236,.116,y)+y*.078,mix(.094,.073,y)+d,mix(.061,.2,y));
    const face=(u,v)=>f(u,v,0);
    b.grid(rim,[-1,-.75,.75,1],[0,.53,1],(u,v)=>f(u,v,(abs(u)<1?.007:0)+sin(v*PI)*.016),n);
    for(const j of [-1,1]){
      b.quad(rim,face(j,0),face(j,1),f(j,1,-.031),f(j,0,-.031),[0,-sin(a)*j,cos(a)*j]);
    }
  }
  for(let i=0;i<5;i++){
    const a=TAU*i/5;
    const c=aPt(a,.103,.052);
    const pt=t=>add(c,[0,cos(t),sin(t)],.009);
    for(let j=0;j<6;j++) b.tri(m.chrome,c,pt(j*PI/3),pt((j+1)*PI/3),n);
  }
}

function patch(b,mat,surface,outline,normal,bands=2){
  const n=outline.length,c=[0,0];
  for(const v of outline){c[0]+=v[0]/n;c[1]+=v[1]/n}
  b.grid(mat,range(0,n,n),bands,(k,v)=>{
    const q=outline[Math.round(k)%n];
    return surface(mix(c[0],q[0],v),mix(c[1],q[1],v));
  }, typeof normal==='boolean'?normal:dot(cross(sub(surface(...outline[1]),surface(...outline[0])),sub(surface(...outline[0]),surface(...c))),normal)<0,true);
}
function windscreen(b,m,top,lo,hi,rear=false,low=false){
  const face=[0,1,rear?-1:1];
  const at=(t,v,d=0)=>{
    const radius=(v<.5?.074:.104),q=clamp((abs(v-.5)-.432)/.068);
    const u=t*(.965-q*q*radius);
    return top(mix(lo,hi,v),u,d);
  };
  if(low){
    b.grid(m.glass,range(-1,1,8),[0,.12,.82,1],(u,v)=>at(u,v,.027),face);
    if(rear) b.grid(m.redGlass,[-.14,.14],[.046,.119],(u,v)=>at(u,v,.039),face);
    return;
  }
  const uu=range(-1,1,18),vv=[0,.024,.052,.091,...range(.17,.84,7),.931,.967,.99,1];
  b.grid(m.piano,uu,vv,(u,v)=>at(u,v,.008),face);
  b.grid(m.glass,uu,vv,(u,v)=>at(.961*u,.042+v*.918,.0135),face);
  for(const s of [-1,1]){
    b.tube(m.black,vv.map(v=>at(s,v,.008)),.008,5);
    b.tube(m.piano,uu.map(u=>at(u,s>0?0:1,.008)),.007,4);
  }
  if(rear){
    for(let i=0;i<6;i++){
      const v=.187+i*.118;
      b.tube(m.steel,range(-.93,.93,8).map(u=>at(u,v,.016)),.001,3);
    }
    b.grid(m.redGlass,range(-.145,.145,6),[.054,.115],(u,v)=>at(u,v,.016),face);
  }else{
    b.grid(m.piano,uu,[-.047,.049],(u,v)=>at(u*.95,v,.011),face);
    for(const s of [-1,1]){
      const base=s<0?-.662:.193;
      const pt=(u,v,d)=>at(u,v,d);
      b.tube(m.black,range(0,1,5).map(v=>pt(base+v*.378,.038+.082*v,.032)),.011,5);
      b.tube(m.black,range(0,1,10).map(v=>pt(base-.076+v*.735,.104+v*.045,.026)),u=>.007+.009*sin(u*PI),5);
      b.round(m.black,pt(base,.033,.026),[.028,.011,.023],6,3);
    }
  }
}

function mirror(b,m,p,s){
  const van=p.van,cy=van?1.442:1.067,z=van?1.425:.728,x=van?1.125:1.041;
  const c=[s*x,cy,z];
  if(p.low){
    b.box(m.black,[s*(x-.126),cy-.039,z],[.182,.043,.068]);
    b.round(van?m.black:m.paint,c,[.145,van?.165:.072,.103],6,3,-s*.235);
    return;
  }
  b.tube(m.black,[[s*(x-.225),cy-.069,z-.046],[s*(x-.127),cy-.060,z-.044],[s*(x-.066),cy-.028,z-.026]],.036,7);
  const rx=van?.131:.119,ry=van?.167:.071,rz=van?.099:.086;
  const at=(u,v,d=0)=>{
    const a=u*TAU;
    const xx=rx*cos(a)*v,yy=ry*sin(a)*v;
    return [c[0]+xx,cy+yy,z+d-xx*s*.305];
  };
  b.grid(m.black,14,1,(u,v)=>at(u,1,mix(-.043,.019,v)),false,true);
  b.grid(van?m.black:m.paint,14,5,(u,v)=>at(u,cos(v*PI*.5),.019+sin(v*PI*.5)*rz),false,true);
  b.grid(m.black,14,1,(u,v)=>at(u,v,-.044),false,true);
  b.grid(m.chrome,14,2,(u,v)=>at(u,v*.849,-.051-.005*(1-v*v)),false,true);
  if(!van){
    b.tube(m.low,range(-1,1,6).map(t=>[c[0]+t*rx*.86,cy-.013,z+rz*sqrt(max(0,1-t*t*.74))+.022-t*rx*s*.26]),.006,4);
  }
}

function cabin(b,m,p){
  const height=curve([[-1.84,.896],[-1.713,.996],[-1.45,1.187],[-1.18,1.354],[-1.011,1.427],[-.855,1.454],[-.592,1.467],[-.303,1.471],[-.106,1.465],[.077,1.447],[.226,1.392],[.43,1.272],[.999,.978],[1.194,.849]]);
  const sag=curve([[-1.84,.153],[-1.50,.137],[-1.14,.094],[-.9,.032],[-.6,0],[-.24,0],[.02,-.016],[.32,-.063],[.75,-.115],[1.194,-.151]]);
  const width=(z,y)=>.874-.252*(y-.96)-.171*(y-.96)**2-.014*z*z;
  const side=(s,z,y,d=0)=>[s*(width(z,y)+d),y,z+sag(z)];
  const top=(z,u,d=0)=>{
    const h=height(z);
    return [u*width(z,h),h+.038*(1-u*u)+.041*(1-u**12)+d,z+sag(z)*u*u];
  };
  const zz=p.low?[-1.84,-1.624,-1.262,-1.011,-.846,-.301,.046,.216,.43,.998,1.194]:unique([-1.84,-1.796,...range(-1.713,-1.18,7),-1.102,-1.048,-1.011,-.955,-.9,-.855,-.75,-.592,-.43,-.303,-.18,-.106,-.033,.023,.077,.139,.185,.226,.309,.43,...range(.518,1.194,10)]);
  const xx=p.low?[-1,-.874,-.5,0,.5,.874,1]:[-1,-.977,-.946,-.899,-.846,-.744,-.616,-.462,-.308,-.154,0,.154,.308,.462,.616,.744,.846,.899,.946,.977,1];
  b.grid(m.paint,zz,xx,(z,u)=>top(z,u),Y);
  for(const s of [-1,1]){
    const n=axis(0,s);
    b.grid(m.paint,zz,p.low?2:6,(z,v)=>side(s,z,mix(.837,height(z),v)),n);
    const window=[
      [-1.344,1.053],[-1.33,1.116],[-1.218,1.236],[-1.078,1.338],[-.954,1.388],[-.85,1.404],[-.642,1.422],[-.373,1.426],[-.149,1.42],
      [.018,1.405],[.143,1.36],[.282,1.288],[.553,1.146],[.783,1.025],[.815,.996],[.796,.972],[.656,.967],[.322,.972],[-.153,.985],
      [-.646,1.003],[-1.101,1.018],[-1.297,1.023],[-1.33,1.034]
    ];
    if(p.low){
      patch(b,m.glass,(z,y)=>side(s,z,y,.023),window,n,2);
      b.grid(m.piano,[-.267,-.153],range(.981,1.423,2),(z,y)=>side(s,z,y,.029),n);
      mirror(b,m,p,s);
      continue;
    }
    patch(b,m.glass,(z,y)=>side(s,z,y,.009),window,n,4);
    b.tube(m.black,window.map(([z,y])=>side(s,z,y,.012)),.019,6,true);
    b.tube(m.chrome,window.map(([z,y])=>side(s,z,y,.029)),.0078,5,true);
    b.grid(m.piano,[-.267,-.153],range(.981,1.423,7),(z,y)=>side(s,z+.026*(y-1),y,.016),n);
    b.tube(m.black,range(.985,1.425,6).map(y=>side(s,-.213+.026*(y-1),y,.017)),.0047,4);
    b.tube(m.black,range(0,1,7).map(t=>side(s,-1.161+t*.128,1.027+.324*t,.017)),.0124,5);
    b.tube(m.piano,range(-1.044,.148,10).map(z=>top(z,s*.906,.003)),.006,4);
    const bPillar=[side(s,-.202,1.424,.019),side(s,-.202,height(-.202),.003),top(-.202,s*.975,.003),top(-.202,s*.906,.003)];
    b.tube(m.black,bPillar,.0036,4);
    // Door cutlines are continued up to the swept B-pillar and rain rail.
    for(const q of [-1.23,-.212,.899]){
      const z=q<-1?q+.107:q===.899?.855:q;
      const h=q<-1?1.02:q===.899?.983:.985;
      b.tube(m.black,[p.side(s,z,p.H(z),.002),side(s,q===.899?.805:q,h,.016)],.0045,4);
    }
    mirror(b,m,p,s);
  }
  windscreen(b,m,top,.997,.133,false,p.low);
  windscreen(b,m,top,-1.619,-1.093,true,p.low);
  if(p.low) return;
  b.round(m.piano,[0,1.532,-.771],[.036,.057,.092],9,5);
  b.tube(m.black,[[0,1.555,-.77],[0,1.674,-.867],[0,1.69,-.883]],u=>.006-.003*u,5);
}

function sign(b,m,kind,low){
  if(kind==='police'){
    for(const s of [-1,1]){
      b.box(m.black,[s*.459,1.567,-.229],[.108,.145,.137]);
      b.box(m.steel,[s*.322,1.622,-.229],[.642,.044,.251]);
      b.box(m.piano,[s*.316,1.728,-.229],[.629,.029,.235]);
      b.box(s>0?m.beacon:m.blue,[s*.332,1.677,-.229],[.586,.079,.223]);
      if(!low) for(let i=0;i<7;i++) b.box(m.black,[s*(.037+i*.084),1.676,-.229],[.013,.087,.235]);
    }
    b.box(m.low,[0,1.677,-.229],[.119,.065,.232]);
    return;
  }
  if(kind!=='taxi') return;
  const z=-.229;
  for(const s of [-1,1]){
    b.box(m.black,[s*.291,1.573,z],[.094,.109,.259]);
    b.box(m.steel,[s*.291,1.59,z],[.129,.032,.251]);
    b.box(m.black,[s*.291,1.548,z],[.126,.038,.285]);
  }
  b.box(m.piano,[0,1.612,z],[.783,.044,.338]);
  const w=v=>.379-.031*v,h=v=>1.632+.190*v;
  for(const s of [-1,1]){
    const f=(u,v,d=0)=>[s*u*w(v),h(v),z+s*(.149-.039*v+d)];
    const n=axis(2,s);
    b.grid(m.taxi,1,1,(u,v)=>f(u*2-1,v),n);
    const panel=(u,v,d)=>[s*(w(v)+d),h(v),z-s*u];
    b.grid(m.amber,1,1,(u,v)=>panel((u*2-1)*(.149-.039*v),v,0),axis(0,s));
    if(low){
      text(b,m.ink,(u,v)=>f(u,v,.009),n,'TAXI',0,.5,1.222,.673,.135);
      continue;
    }
    b.grid(m.ink,[-.104,.104],[.276,.731],(u,v)=>panel(u,v,.002),axis(0,s));
    text(b,m.taxi,(u,v)=>panel(u,v,.004),axis(0,s),'2K47',0,.507,.174,.288,.157);
    b.tube(m.black,[f(-1,0),f(-1,1),f(1,1),f(1,0)],.011,6,true);
    text(b,m.ink,(u,v)=>f(u,v,.003),n,'TAXI',0,.5,1.222,.673,.135);
    for(const j of [-1,1]) for(let i=0;i<3;i++){
      const center=.791+.079*(i%2),cy=.291+.179*i;
      b.grid(m.ink,1,1,(u,v)=>f(j*(center+(u-.5)*.080),cy+(v-.5)*.181,.003),n);
    }
  }
  b.box(m.amber,[0,1.824,z],[.695,.012,.207]);
}

function handle(b,m,side,s,z,y,chrome=true){
  const n=axis(0,s),c=side(s,z,y,.005);
  b.round(m.black,c,[.008,.027,.104],15,6);
  const points=range(-1,1,6).map(t=>side(s,z+t*.098,y+.006,.014+.014*(1-t*t)));
  b.tube(chrome?m.chrome:m.tire,points,.0145,6);
  for(const k of [-1,1]) b.round(chrome?m.silver:m.black,side(s,z+k*.087,y+.007,.013),[.014,.015,.019],6,3);
}
function sedanFlanks(b,m,p,kind){
  const {side,deck,H}=p;
  for(const s of [-1,1]){
    const n=axis(0,s);
    const edge=(z,y,d=.004)=>side(s,z,y,d);
    const put=(z,y,d=.007)=>edge(-s*z,y,d);
    // Front door, rear door, each shaped around the swept arch.
    const door=[
      [[-1.124,H(-1.124)],[-1.147,.874],[-1.13,.716],[-1.077,.532],[-1.045,.404],[-.984,.311],[-.941,.285]],
      [[-.212,H(-.212)],[-.227,.81],[-.234,.611],[-.24,.403],[-.231,.287]],
      [[.855,H(.855)],[.921,.856],[.975,.675],[1.006,.536],[1.027,.421],[1.01,.316],[.965,.285]]
    ];
    if(kind==='police'){
      b.grid(m.door,range(-1.046,.954,13),range(.293,.922,15),(z,y)=>edge(z,y,.004),n);
    }
    for(const path of door){
      const pts=[];
      for(let i=1;i<path.length;i++) for(const v of range(0,1,4).slice(0,-1)){
        const [z,y]=lerp3(path[i-1],path[i],v); pts.push(edge(z,y,.006));
      }
      const end=path[path.length-1]; pts.push(edge(...end,.006));
      b.tube(m.piano,pts,.0041,4);
    }
    b.tube(m.piano,range(-.94,.967,17).map(z=>edge(z,.285,.006)),.0041,4);
    b.grid(m.black,range(-1.065,1.062,16),[.385,.422],(z,y)=>edge(z,y,.008),n);
    b.grid(m.chrome,range(-1.065,1.062,16),[.402,.416],(z,y)=>edge(z,y,.01),n);
    const profile=range(-1.872,1.674,34);
    b.tube(m.chrome,profile.map(z=>edge(z,H(z)-.041,.002)),u=>.0068*clamp(min(14*u,14*(1-u)),.14,1),5);
    handle(b,m,side,s,-.912,.884);
    handle(b,m,side,s,-.022,.874);
    b.round(m.chrome,edge(-.142,.873,.005),[.008,.011,.011],7,4);
    if(s<0){
      b.tube(m.black,loop(-1.74,.847,.108,.092,15).map(([z,y])=>edge(z,y,.004)),.003,4,true);
    }
    if(kind==='taxi'){
      b.grid(m.ink,range(-1.941,2.015,36),[.748,.757],(z,y)=>edge(z,y,.005),n);
      b.grid(m.ink,range(-1.941,2.015,36),[.84,.849],(z,y)=>edge(z,y,.005),n);
      for(let i=0;i<92;i++){
        const z=-1.941+.043*i,y=.757+.0415*(i%2);
        b.grid(m.ink,[z,z+.043],[y,y+.0415],(z,y)=>edge(z,y,.0053),n);
      }
      const emblem=s<0?.086:-.613, center=s<0?.546:-.126;
      patch(b,m.ink,put,loop(emblem,.585,.127,.127,28),n,3);
      text(b,m.paint,(u,v)=>put(u,v,.011),n,'T',emblem,.585,.143,.153,.01);
      text(b,m.ink,put,n,'METRO',center,.628,.542,.11,.14);
      text(b,m.ink,put,n,'TAXI',center,.521,.384,.067,.535);
      text(b,m.ink,put,n,'2K47',s*.651,.604,.378,.112,.119);
      text(b,m.ink,put,n,'CITY CAB',s*.651,.497,.378,.042,.194);
    }
    if(kind==='police'){
      b.grid(m.cyan,range(-1.071,.982,12),[.716,.816],(z,y)=>edge(z,y,.011),n);
      b.grid(m.amber,range(-1.071,.982,12),[.686,.705],(z,y)=>edge(z,y,.011),n);
      text(b,m.cyan,(z,y)=>put(z,y,.015),n,'POLICE',-s*.351,.557,.951,.192,.052,.054);
      text(b,m.cyan,(z,y)=>put(z,y,.015),n,'CITY',s*.638,.552,.464,.151,.126,.047);
      text(b,m.white,(z,y)=>put(z,y,.015),n,'742',-s*1.535,.811,.295,.079,.123);
    }
    // Hood seams, trunk shut line, side reflectors.
    for(const r of [-1,1]){
      const path=range(r*(r>0?1.037:1.67),r*2.345,r>0?18:10);
      b.tube(m.piano,path.map(z=>deck(z,s*mix(.756,.6,(abs(z)-1)/1.345),.003)),.0039,4);
    }
    b.grid(m.redGlass,range(-2.337,-2.201,5),[.344,.391],(z,y)=>edge(z,y,.006),n);
  }
}

function plate(b,m,p,s,y,id,van=false){
  const n=axis(2,s),z=p.cap(s,0,y)[2]+s*.027;
  const pt=(u,v,d=0)=>[u*s,y+v,z+s*d];
  b.box(m.piano,pt(0,0,0),[.351,.191,.039]);
  b.box(m.chrome,pt(0,0,.018),[.327,.169,.009]);
  b.box(van?m.white:m.amber,pt(0,0,.025),[.314,.155,.009]);
  b.box(m.ink,pt(0,-.060,.03),[.315,.016,.004]);
  text(b,m.ink,(u,v)=>pt(u,v,.0315),n,id,0,-.006,.264,.076,.14);
  text(b,m.ink,(u,v)=>pt(u,v,.032),n,'CITY',0,.051,.125,.019,.565);
  for(const j of [-1,1]) b.round(m.steel,pt(j*.108,.055,.031),[.008,.008,.004],6,3);
}

function face(b,m,p,kind){
  const van=p.van;
  const f=(u,y,d=.007)=>p.cap(1,u,y,d),n=Z;
  const bar=(mat,half,y,h,d,res=12)=>{
    b.grid(mat,range(-half,half,res),range(y,y+h,max(1,Math.ceil(h/.052))),(u,v)=>f(u,v,d),n);
  };
  const frame=(mat,half,y,h,d,round=.035,slope=0,dy=.019)=>{
    const pts=[[-half+round,y],[-half,y+dy],[-half-slope,y+h-dy],[-half-slope+round,y+h],[half+slope-round,y+h],[half+slope,y+h-dy],[half,y+dy],[half-round,y]];
    const path=[];
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b2=pts[(i+1)%pts.length];
      for(const v of range(0,1,max(1,Math.floor(abs(b2[0]-a[0])*14))).slice(0,-1)) path.push(f(mix(a[0],b2[0],v),mix(a[1],b2[1],v),d));
    }
    b.tube(mat,path,.0095,5,true);
  };
  if(van) bar(m.tire,1,.255,.329,.010,26);
  else bar(m.black,1,.217,.034,.007,23);
  const grilleY=van?.45:.531,grilleH=van?.406:.237,gw=van?.405:.441;
  const grille=(u,v,d)=>f(u*(gw+.064*v-.035*clamp(1-min(v,1-v)*grilleH/.024)),grilleY+v*grilleH,d);
  b.grid(m.shadow,range(-1,1,13),[0,.024/grilleH,.22,.355,.486,.642,.781,1-.024/grilleH,1],(u,v)=>grille(u,v,.018),n);
  frame(van?m.steel:m.chrome,gw,grilleY,grilleH,.022,.042,.064,.026);
  const bars=van?6:kind==='black'?7:5;
  for(let j=1;j<=bars;j++){
    const y=j/(bars+1),h=(van?.041:.046);
    b.grid(kind==='police'?m.steel:m.silver,range(-.97,.97,10),[y-h*.6,y+h*.4],(u,v)=>grille(u,v,.026),n);
  }
  for(let j=-5;j<=5;j++) b.grid(m.steel,[j*.161-.009,j*.161+.009],range(.025,.975,4),(u,v)=>grille(u,v,.02),n);
  // Original lozenge badge and satin wing.
  const badgeY=grilleY+grilleH*.57;
  patch(b,m.chrome,(x,y)=>f(x,y,.033),[[0,badgeY+.051],[.118,badgeY],[0,badgeY-.051],[-.118,badgeY]],n);
  patch(b,m.piano,(x,y)=>f(x,y,.037),[[0,badgeY+.037],[.093,badgeY],[0,badgeY-.037],[-.093,badgeY]],n);
  patch(b,m.silver,(x,y)=>f(x,y,.041),[[-.05,badgeY],[0,badgeY+.019],[.05,badgeY],[0,badgeY-.019]],n,1);
  const lowerY=van?.29:.267, lowerH=van?.105:.111;
  bar(m.shadow,.554,lowerY,lowerH,.013);
  for(let j=1;j<=3;j++) bar(m.steel,.534,lowerY+j*lowerH*.229,.009,.017);
  frame(m.black,.546,lowerY,lowerH,.017);
  for(const s of [-1,1]){
    const lens=(u,v,d=.018)=>{
      const x=mix(van?.504:.517,1,u)-.044*(1-v)*(1-u);
      const bottom=van?.611+.068*u:.554+.014*u;
      const top=van?.866+.02*u:.752-.002*u;
      return f(s*x,mix(bottom,top,v),d);
    };
    b.grid(m.piano,14,4,(u,v)=>lens(u,v,.009),n);
    b.grid(m.steel,range(.035,.916,11),range(.12,.906,4),(u,v)=>lens(u,v,.015),n);
    b.grid(m.marker,range(.899,1,5),range(.162,.832,3),(u,v)=>lens(u,v,.020),n);
    for(const [y,k] of [[.015,m.chrome],[.965,m.piano]]) b.tube(k,range(.018,.994,10).map(t=>lens(t,y,.019)),.0075,4);
    b.tube(m.low,range(.055,.851,9).map(t=>lens(t,.146,.026)),.0128,5);
    // Recessed metal reflector, annular light guide and a convex projector.
    for(const [u,r] of [[.234,.166],[.637,.188]]){
      const point=(a,t,d)=>lens(u+r*t*cos(a),.548+r*(van?1.74:2.046)*t*sin(a),d);
      const annulus=(mat,t1,t2,d1,d2)=>{
        b.grid(mat,range(0,TAU,16),1,(a,v)=>point(a,mix(t1,t2,v),mix(d1,d2,v)),n,true);
      };
      annulus(m.chrome,1,.852,.021,.031);
      annulus(m.piano,.852,.769,.031,.032);
      annulus(m.low,.769,.669,.032,.033);
      annulus(m.silver,.669,.539,.033,.028);
      annulus(m.high,.539,.318,.028,.042);
      annulus(m.high,.318,0,.042,.047);
    }
    const side=(z,y,d)=>p.side(s,z,y,d);
    const start=van?2.449:2.108;
    const B=van?.677:.565,T2=van?.886:.752;
    b.grid(m.piano,range(start,p.L,7),3,(z,v)=>side(z,mix(B+.097*(p.L-z),T2-.179*(p.L-z),v),.009),axis(0,s));
    b.grid(m.marker,range(start+.035,p.L,6),3,(z,v)=>side(z,mix(B+.034+.163*(p.L-z),T2-.027-.253*(p.L-z),v),.020),axis(0,s));
    for(let i=0;i<7;i++){
      const a=start+.044+(p.L-start-.051)*i/7;
      b.grid(m.amber,[a,a+.004],[0,1],(z,v)=>side(z,mix(B+.037+.163*(p.L-z),T2-.03-.253*(p.L-z),v),.021),axis(0,s));
    }
    const fog=(u,v,d=.021)=>f(s*(.756+u),lowerY+lowerH*.511+v,d);
    b.grid(m.shadow,range(-.116,.132,6),[-.056,.059],(u,v)=>fog(u,v),n);
    for(const [mat,r,d] of [[m.chrome,.054,.024],[m.glass,.043,.027],[m.low,.033,.031]]){
      patch(b,mat,(u,v)=>fog(u,v,d),loop(0,0,r*1.146,r,12),n,1);
    }
    if(!van){
      const zone=range(2.037,p.L,8);
      b.grid(m.black,zone,[.432,.468],(z,y)=>side(z,y,.007),axis(0,s));
      b.grid(m.chrome,zone,[.453,.462],(z,y)=>side(z,y,.01),axis(0,s));
    }
  }
  if(!van){
    bar(m.black,1,.432,.036,.007,28);
    bar(m.chrome,1,.453,.009,.010,28);
  }
  const id=kind==='taxi'?'2K-47':van?'P-728':kind==='police'?'P-742':'T-185';
  if(kind==='police') for(const s of [-1,1]){
    b.tube(m.tire,[[.327*s,.237,2.468],[.327*s,.265,2.558],[.327*s,.755,2.544],[.327*s,.802,2.48]],.034,7);
    b.tube(m.steel,[[.327*s,.269,2.557],[0,.269,2.557]],.026,6);
    b.tube(m.steel,[[.327*s,.533,2.541],[0,.533,2.541]],.026,6);
    b.box(m.black,[s*.195,.628,2.524],[.147,.059,.077]);
    b.box(s>0?m.beacon:m.blue,[s*.195,.628,2.562],[.13,.036,.011]);
  }
  plate(b,m,p,1,van?.492:.437,id,van);
}

function rear(b,m,p,kind){
  const n=axis(2,-1);
  const f=(u,v,d=.008)=>p.cap(-1,u,v,d);
  const bar=(mat,w,y,h,d,res=16)=>b.grid(mat,range(-w,w,res),[y,y+h],(u,v)=>f(u,v,d),n);
  bar(m.black,1,.217,.078,.019,24);
  bar(m.piano,1,.421,.032,.01,24);
  bar(m.chrome,1,.431,.011,.014,24);
  bar(m.black,.593,.529,.009,.011);
  bar(m.chrome,.676,.765,.032,.017);
  bar(m.piano,.282,.723,.035,.023);
  bar(m.low,.146,.72,.013,.026);
  b.round(m.chrome,f(0,.839,.02),[.075,.029,.013],12,5);
  b.round(m.piano,f(0,.84,.029),[.055,.019,.008],11,4);
  for(const s of [-1,1]){
    const tail=(u,v,d)=>f(s*(.457+.543*u+.042*(1-v)*(1-u)),mix(.586-.016*u,.792+.044*u,v),d);
    b.grid(m.piano,12,5,(u,v)=>tail(u,v,.013),n);
    b.grid(m.redGlass,range(.024,1,13),range(.061,.936,5),(u,v)=>tail(u,v,.018),n);
    b.grid(m.white,[.069,.179,.303],[.205,.345,.508],(u,v)=>tail(u,v,.023),n);
    for(const y of [.19,.382,.702,.825]){
      const u0=y<.5?.354:.072;
      b.grid(m.stop,range(u0,.993,12),[y,y+.078],(u,v)=>tail(u,v,.024),n);
    }
    b.grid(m.piano,[.417,.436],range(.04,.99,6),(u,v)=>tail(u,v,.029),n);
    b.tube(m.piano,range(0,1,11).map(t=>f(s*.6,mix(.53,.884,t),.005)),.0048,4);
    const side=(z,v,d)=>p.side(s,z,mix(.57+.238*(z+p.L),.835-.026*(z+p.L),v),d);
    b.grid(m.piano,range(-p.L,-1.983,9),5,(z,v)=>side(z,v,.013),axis(0,s));
    b.grid(m.redGlass,range(-p.L,-2.008,8),range(.061,.936,5),(z,v)=>side(z,v,.018),axis(0,s));
    for(const y of [.19,.382,.702,.825]) b.grid(m.stop,range(-p.L,-2.045,7),[y,y+.078],(z,v)=>side(z,v,.024),axis(0,s));
    b.grid(m.redGlass,range(.664,.854,6),[.342,.373],(u,v)=>f(s*u,v,.009),n);
    b.grid(m.piano,range(-p.L,-2.011,8),[.421,.453],(z,y)=>p.side(s,z,y,.010),axis(0,s));
    b.grid(m.chrome,range(-p.L,-2.011,8),[.431,.442],(z,y)=>p.side(s,z,y,.014),axis(0,s));
    const c=f(s*.716,.227,.017);
    const pipe=(a,t)=>[c[0]+.063*cos(a),c[1]+.036*sin(a),c[2]-t*.061];
    b.grid(m.chrome,range(0,TAU,14),1,pipe,true,true);
    b.grid(m.shadow,range(0,TAU,14),1,(a,t)=>[c[0]+t*.055*cos(a),c[1]+t*.03*sin(a),c[2]-.062],false,true);
  }
  plate(b,m,p,-1,.627,kind==='taxi'?'2K-47':kind==='police'?'P-742':'T-185');
}

function cargo(b,m,p){
  const {L,cap,side,deck}=p;
  windscreen(b,m,deck,1.818,1.047,false,p.low);
  for(let i=-3;i<=3;i++){
    b.tube(m.paint,range(-2.451,.469,12).map(z=>deck(z,i*.213,.002)),.027,6);
  }
  for(const s of [-1,1]){
    const n=axis(0,s);
    const edge=(z,y,d=.011)=>side(s,z,y,d);
    const paint=(u,v,d=.017)=>edge(-s*u,v,d);
    const glass=[
      [.589,1.267],[.579,1.348],[.579,2.047],[.609,2.119],[.681,2.145],[.86,2.141],[.958,2.077],
      [1.191,1.846],[1.394,1.631],[1.559,1.432],[1.613,1.326],[1.591,1.255],[1.523,1.233],[.676,1.228]
    ];
    patch(b,m.glass,edge,glass,n,4);
    b.tube(m.piano,glass.map(([z,y])=>edge(z,y,.014)),.024,6,true);
    b.tube(m.black,range(0,1,7).map(v=>edge(1.34,1.25+v*.411,.022)),.019,5);
    mirror(b,m,p,s);
    const borders=[
      [[.45,.358],[.45,.902],[.45,1.33],[.45,1.91],[.45,2.173],[.51,2.23],[.85,2.23],[.908,2.194],[1.223,1.883],[1.66,1.356],[1.71,1.132],[1.744,.893],[1.389,.816],[1.3,.63],[1.237,.345],[.45,.358]],
      [[.339,.358],[.339,.902],[.339,1.33],[.339,1.91],[.339,2.173],[.273,2.22],[-1.074,2.22],[-1.115,2.182],[-1.115,1.867],[-1.115,1.467],[-1.115,1.122],[-1.115,.713],[-1.115,.361],[.339,.358]]
    ];
    for(let j=0;j<(s<0?2:1);j++){
      const path=borders[j],pts=[];
      for(let i=1;i<path.length;i++) for(const v of [0,.333,.667]){
        const [z,y]=lerp3(path[i-1],path[i],v);
        pts.push(edge(z,y,.014));
      }
      b.tube(m.black,pts,.0055,4,true);
    }
    const trimRows=[.462,.501,.572,.671];
    for(const [u,v] of [[-1.283,1.258],[-2.661,-2.176],[2.173,2.662]]){
      b.grid(m.tire,range(u,v,15),trimRows,(z,y)=>edge(z,y,.016),n);
      b.grid(m.steel,range(u,v,12),[.622,.642],(z,y)=>edge(z,y,.019),n);
    }
    b.grid(m.cyan,range(-2.598,1.697,22),[.829,.989],(z,y)=>edge(z,y,.009),n);
    b.grid(m.red,range(-2.598,1.697,22),[.785,.821],(z,y)=>edge(z,y,.009),n);
    for(const h of [s<0?.198:null,.682]) if(h!==null) handle(b,m,side,s,h,1.094,false);
    const o=s*1.091;
    const path=[[-1.328,1.107],[-1.409,1.198],[-1.409,1.991],[-1.336,2.083],[1.324,2.083],[1.419,1.981],[1.419,1.195],[1.337,1.107]];
    b.tube(m.silver,path.map(([u,v])=>paint(o+u,v,.011)),.009,5,true);
    // A long split-stripe courier livery, drawn directly on both panels.
    for(let i=0;i<3;i++){
      const x=o-1.29+i*.138;
      b.grid(i===2?m.red:m.cyan,[0,.096],6,(u,v)=>paint(x+u+.192*v,1.297+v*.598,.018),n);
    }
    text(b,m.cyan,paint,n,'CITY',o+.023,1.724,1.258,.355,.057,.087);
    text(b,m.cyan,paint,n,'PARCEL',o+.259,1.374,1.853,.177,.364,.048);
    b.grid(m.red,1,2,(u,v)=>paint(o+.714+u*.454+v*.085,1.728+v*.148,.019),n);
    text(b,m.cyan,paint,n,'P-728',-s*1.33,1.117,.398,.085,.092);
    b.grid(m.marker,range(-2.417,-2.261,5),[.55,.594],(z,y)=>edge(z,y,.019),n);
    b.grid(m.marker,range(2.225,2.449,5),[.55,.594],(z,y)=>edge(z,y,.019),n);
    b.grid(m.redGlass,range(-L,-2.555,5),range(.683,1.389,7),(z,y)=>edge(z,y,.021),n);
    b.grid(m.stop,range(-L,-2.587,4),[.977,1.168],(z,y)=>edge(z,y,.026),n);
    b.grid(m.tire,range(L-.444,L,8),range(.255,.583,5),(z,y)=>edge(z,y,.010),n);
    b.grid(m.tire,range(-L,-L+.396,8),range(.247,.558,5),(z,y)=>edge(z,y,.016),n);
  }
  const n=[0,0,-1], f=(u,y,d=.011)=>cap(-1,-u,y,d);
  const bar=(mat,x1,x2,y1,y2,d=.016,steps=12)=>{
    b.grid(mat,range(x1,x2,steps),range(y1,y2,max(1,Math.ceil((y2-y1)/.083))),(u,v)=>f(u,v,d),n);
  };
  bar(m.tire,-1,1,.247,.558,.016,26);
  bar(m.steel,-.801,.801,.442,.496,.022,18);
  bar(m.black,-.008,.008,.561,2.189,.017,1);
  bar(m.black,-.874,.874,.559,.574,.019,22);
  bar(m.black,-.871,.871,2.14,2.153,.019,22);
  for(const s of [-1,1]){
    bar(m.black,s*.813,s*.837,.562,2.151,.017,3);
    bar(m.redGlass,s*.846,s,.683,1.389,.021,5);
    bar(m.white,s*.859,s*.976,.785,.919,.025,4);
    bar(m.marker,s*.859,s*.976,1.244,1.322,.025,4);
    bar(m.stop,s*.878,s,.977,1.168,.026,4);
    bar(m.redGlass,s*.697,s*.88,.329,.378,.022,6);
    bar(m.cyan,s*.018,s*.797,.833,.978,.015,11);
    bar(m.red,s*.018,s*.797,.782,.817,.015,11);
    for(const y of [.637,1.91]) b.box(m.black,f(s*.808,y,.017),[.104,.076,.062]);
    bar(m.steel,s*.057,s*.761,1.31,1.354,.014,12);
    bar(m.piano,s*.057,s*.761,1.89,1.922,.014,12);
    b.round(m.black,f(s*.488,2.211,.013),[.097,.034,.044],8,4);
    b.round(m.redGlass,f(s*.488,2.222,.045),[.08,.025,.027],8,4);
  }
  text(b,m.cyan,(u,v)=>f(u,v,.019),n,'CITY',-.414,1.636,.635,.184,.068,.044);
  text(b,m.cyan,(u,v)=>f(u,v,.019),n,'PARCEL',.412,1.63,.637,.13,.066,.033);
  bar(m.stop,-.24,.24,2.171,2.206,.018);
  bar(m.black,-.27,.27,1.206,1.244,.025);
  plate(b,m,p,-1,1.106,'P-728',true);
}

// Reflection / distance proxy. Match the high model at the silhouette and
// at each emitted light, replacing wheel, lamp, gasket and type detail by
// larger facets which survive a subpixel footprint.
function farDetails(b,m,p,kind){
  const {van,L,side,deck,cap}=p;
  if(van) windscreen(b,m,deck,1.818,1.047,false,true);
  const rearN=[0,0,-1],nose=(x,y,d=.024)=>cap(1,x,y,d),tail=(x,y,d=.024)=>cap(-1,x,y,d);
  const face=(mat,x,y,d=.024)=>b.grid(mat,x,y,(u,v)=>nose(u,v,d),Z);
  const aft=(mat,x,y,d=.024)=>b.grid(mat,x,y,(u,v)=>tail(u,v,d),rearN);
  const grilleY=van?.45:.531,top=van?.856:.768;
  if(van){
    face(m.tire,range(-1,1,18),[.257,.42,.582],.023);
    aft(m.tire,range(-1,1,18),[.248,.41,.556],.023);
    aft(m.piano,[-.009,.009],[.558,1,2.164],.025);
    aft(m.cyan,range(-.8,.8,6),[.825,.978]);
    aft(m.stop,[-.243,.243],[2.173,2.207]);
    aft(m.white,[-.176,.176],[1.027,1.181]);
  }else{
    face(m.black,range(-1,1,18),[.426,.466],.021);
    aft(m.piano,range(-1,1,18),[.422,.452],.021);
    aft(m.chrome,range(-.676,.676,6),[.767,.796],.016);
    aft(m.amber,[-.174,.174],[.547,.709]);
  }
  face(m.steel,[-.509,0,.509],[grilleY,top],.031);
  face(m.shadow,[-.476,0,.476],[grilleY,top-.016],.042);
  for(const t of [.176,.4,.625,.847]) face(m.silver,[-.47,0,.47],[mix(grilleY,top,t),mix(grilleY,top,t+.048)],.048);
  face(m.piano,[-.55,0,.55],[.277,.391],.032);
  face(van?m.white:m.amber,[-.176,.176],van?[.411,.569]:[.353,.519],.059);
  for(const s of [-1,1]){
    const n=axis(0,s),edge=(z,y,d=.022)=>side(s,z,y,d);
    const paint=(u,v,d=.024)=>edge(-s*u,v,d);
    if(van){
      const glass=[[.581,1.242],[.581,2.101],[.698,2.15],[.888,2.138],[1.32,1.724],[1.627,1.323],[1.582,1.229]];
      patch(b,m.glass,edge,glass,n,2);
      mirror(b,m,p,s);
      b.grid(m.cyan,range(-2.567,1.712,8),[.831,.989],edge,n);
      b.grid(m.red,range(-2.567,1.712,8),[.785,.824],edge,n);
      b.grid(m.black,[-1.26,0,1.259],[.461,.666],edge,n);
      b.grid(m.redGlass,[-L,-2.556],[.685,1.345],edge,n);
      b.grid(m.cyan,1,1,(u,v)=>paint(s*1.091-1.29+u*.211+v*.191,1.291+.613*v),n);
      b.grid(m.red,1,1,(u,v)=>paint(s*1.091-1.038+u*.105+v*.191,1.291+.613*v),n);
      text(b,m.cyan,paint,n,'CITY',s*1.091+.023,1.724,1.258,.355,.057,.087);
      text(b,m.cyan,paint,n,'PARCEL',s*1.091+.259,1.374,1.853,.177,.364,.048);
      aft(m.redGlass,range(.841*s,1*s,3),[.685,.929,1.389]);
      aft(m.stop,range(.863*s,.997*s,3),[.97,1.169],.035);
      aft(m.marker,range(.863*s,.997*s,3),[1.244,1.322],.035);
    }else{
      if(kind==='taxi'){
        for(let i=0;i<69;i++){
          const z=-1.941+.05732*i,y=.748+.048*(i%2);
          b.grid(m.ink,[z,z+.05733],[y,y+.0482],edge,n);
        }
        const badge=s<0?.086:-.613,center=s<0?.546:-.126;
        patch(b,m.ink,paint,loop(badge,.585,.128,.128,10),n,1);
        text(b,m.paint,(u,v)=>paint(u,v,.034),n,'T',badge,.585,.144,.151);
        text(b,m.ink,paint,n,'METRO',center,.62,.542,.122,.14);
        text(b,m.ink,paint,n,'2K47',s*.651,.604,.381,.116,.119);
      }
      if(kind==='police'){
        b.grid(m.door,[-1.046,0,.954],[.291,.409,.916],(z,y)=>edge(z,y,.012),n);
        b.grid(m.cyan,[-1.071,0,.982],[.709,.824],edge,n);
        text(b,m.cyan,paint,n,'POLICE',-s*.351,.557,.951,.192,.052,.054);
        text(b,m.cyan,paint,n,'CITY',s*.638,.552,.464,.151,.126,.047);
      }
      b.grid(m.black,[-1.061,0,1.061],[.387,.422],edge,n);
      for(const z of [-.912,-.022]) b.grid(m.silver,[z-.096,z+.096],[.858,.889],edge,n);
      aft(m.redGlass,range(.475*s,1*s,5),[.58,.692,.805]);
      for(const y of [.625,.74]) aft(m.stop,range(.504*s,1*s,5),[y,y+.032],.034);
      b.grid(m.redGlass,range(-L,-2.018,3),[.619,.814],edge,n);
      b.grid(m.stop,range(-L,-2.045,3),[.707,.784],(z,y)=>edge(z,y,.033),n);
    }
    const ly=van?.758:.66;
    face(m.steel,range(s*.507,s,5),[ly-.105,ly+.095]);
    for(const center of [.612,.814]){
      patch(b,m.high,(u,v)=>nose(u,v,.039),loop(s*center,ly,.059,.046,8),Z,1);
    }
    face(m.low,range(s*.55,s*.885,4),[ly-.081,ly-.055],.038);
    face(m.marker,[s*.934,s],[ly-.076,ly+.077],.041);
    b.grid(m.marker,range(L-.192,L,2),[ly-.046,ly+.049],edge,n);
    if(van){
      b.grid(m.tire,range(L-.444,L,3),[.257,.42,.582],(z,y)=>edge(z,y,.023),n);
      b.grid(m.tire,range(-L,-L+.396,3),[.248,.41,.556],(z,y)=>edge(z,y,.023),n);
    }
    if(kind==='police'){
      b.box(m.tire,[s*.33,.518,2.538],[.076,.538,.067]);
      b.box(s>0?m.beacon:m.blue,[s*.195,.628,2.562],[.13,.036,.011]);
    }
  }
}

function bakeOcclusion(car,m,p,kind){
  // Low-frequency contact and road-spray attenuation on the paint, wheels and
  // trim. This travels with a model after flattening; emissive HDR is untouched.
  for(const mesh of car.children){
    const mat=mesh.material;
    if(mat!==m.paint&&mat!==m.door&&mat!==m.tire&&mat!==m.tread&&mat!==m.silver&&mat!==m.steel) continue;
    const attr=mesh.geometry.attributes.position;
    const col=new Uint8Array(attr.count*3);
    for(let i=0;i<attr.count;i++){
      const x=abs(attr.getX(i)),y=attr.getY(i),z=attr.getZ(i);
      const grime=1-smooth((y-.014)/.491);
      let shade=1-.64*grime;
      if(y<.836){
        const dz=min(abs(z-p.axle[0]),abs(z-p.axle[1]));
        const rim=smooth((y-.382)/.345)*(1-smooth((y-.677)/.127));
        const behind=smooth((.944-x)/.15);
        shade*=1-(1-smooth((dz-.251)/.181))*min(.81,.34*rim+.51*behind);
      }
      if(y>1.387&&y<1.558&&(kind==='taxi'||kind==='police')){
        const d=max(x-(kind==='taxi'?.322:.49),abs(z+.229)-.126);
        shade*=.43+.57*smooth((d+.018)/.196);
      }
      if(y>.864&&y<1.132&&!p.van){
        const cowl=min(abs(z-1.105+.178*x*x),abs(z+1.68-.162*x*x));
        shade*=1-.33*(1-smooth(cowl/.232))*(1-smooth((x-.668)/.214));
      }
      if(y<.54) shade*=1-(.052+.055*sin(z*24+x*53+y*4))*grime;
      col[i*3]=255*shade;col[i*3+1]=255*shade*(1-.049*grime);col[i*3+2]=255*shade*(1-.084*grime);
    }
    mesh.geometry.setAttribute('color',new T.BufferAttribute(col,3,true));
    mat.vertexColors=true;
  }
}

function assemble(kind,lights,low){
  const b=builder(),m=finishes(kind,lights),p=profile(kind==='van',low);
  shell(b,m,p);
  for(const s of [-1,1]) for(const z of p.axle) wheel(b,m,p,s,z,kind);
  if(!p.van){
    cabin(b,m,p);
    sign(b,m,kind,low);
  }
  if(low) farDetails(b,m,p,kind);
  else {
    if(p.van) cargo(b,m,p);
    else {
      sedanFlanks(b,m,p,kind);
      rear(b,m,p,kind);
    }
    face(b,m,p,kind);
  }
  const car=b.finish();
  bakeOcclusion(car,m,p,kind);
  car.name=kind;
  return car;
}

export async function createCars(){
  const cache=new Map();
  return function factory(kind='taxi', lights=true, low=false){
    if(!['taxi','black','police','van'].includes(kind)) kind='black';
    const key=kind+(lights?'L':'D')+(low?'_proxy':'');
    if(!cache.has(key)) cache.set(key,assemble(kind,lights,low));
    return cache.get(key).clone();
  };
}
