import * as T from '../vendor/three.module.js';

// A small, toroidally tiled field is shared by the membrane, the suspended
// material, the striations in the irises and the entrained air bubbles.
function makeCells() {
  const n = 256, m = n - 1, field = new Float32Array(n * n);
  const signal = new Uint8Array(n * n * 4);
  let seed = 1783631;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function idx(x, y) { return (x & m) + n * (y & m); }
  const byte = v => Math.max(0, Math.min(255, v));
  for (let pitch = 32; pitch >= 1; pitch >>= 1) {
    const scale = Math.pow(pitch, 0.51) * 0.093;
    for (let y = 0; y < n; y += pitch) {
      for (let x = 0; x < n; x += pitch) field[idx(x,y)] += (random() - .5) * scale;
    }
    if (pitch === 1) break;
    for (let y = 0; y < n; y += pitch) {
      for (let x = 0; x < n; x += pitch) {
        const a = field[idx(x,y)], b = field[idx(x+pitch,y)];
        const c = field[idx(x,y+pitch)], d = field[idx(x+pitch,y+pitch)];
        field[idx(x+pitch/2,y)] = (a+b)*.5;
        field[idx(x,y+pitch/2)] = (a+c)*.5;
        field[idx(x+pitch/2,y+pitch/2)] = (a+b+c+d)*.25;
      }
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = idx(x, y)*4;
      const h = field[idx(x,y)];
      signal[i] = byte(128 + (field[idx(x-3,y)] - field[idx(x+3,y)]) * 320);
      signal[i+1] = byte(128 + (field[idx(x,y-3)] - field[idx(x,y+3)]) * 320);
      signal[i+2] = byte(128 + h * 260);
      signal[i+3] = 128;
    }
  }
  for (let j = 0; j < 490; j++) {
    const x0 = random()*n, y0 = random()*n, r = .72 + Math.pow(random(), 8)*5.25;
    for (let y = Math.floor(y0-r); y <= y0+r; y++) {
      for (let x = Math.floor(x0-r); x <= x0+r; x++) {
        const u = (x-x0)/r, v = (y-y0)/r, q = u*u+v*v;
        if (q > 1) continue;
        const i = idx(x,y)*4;
        const edge = Math.min(1, 4*(1-q));
        const glint = Math.max(0, 1 - 8*((u+.3)**2+(v-.38)**2));
        signal[i+3] = byte(128 + edge * (-24 - 85*v + glint*185 + q*q*48));
      }
    }
  }
  const tex = new T.DataTexture(signal, n, n);
  tex.name = 'Pelagic / membrane field';
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Premultiplied contrast and caustic intensity of tiny bubbles in suspension.
// Mips let them collapse into a faint haze at street-block distances.
function makeFoam() {
  const n = 512, m = n - 1, data = new Uint8Array(n*n*2);
  let state = 1532727;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  function disk(x0,y0,r) {
    for (let y = Math.floor(y0-r); y <= y0+r; y++) {
      for (let x = Math.floor(x0-r); x <= x0+r; x++) {
        const u = (x-x0)/r, v = (y-y0)/r, q = u*u+v*v;
        if (q > 1) continue;
        const i = 2*((x & m) + (y & m)*n);
        const edge = Math.min(1,r*(1-q));
        const fade = Math.min(1,.68*r);
        const spot = Math.max(0,1 - 14*(u+.27)**2 - 39*(v-.45)**2);
        const glint = Math.max(0,1 - 40*((u-.11)**2+(v-.55)**2));
        const rim = Math.exp(-85*(q-.63)**2)*Math.max(0,.49-.42*v+.16*u)**4;
        data[i] = Math.min(255,(48+240*q)*edge*fade);
        data[i+1] = Math.min(255,(179*rim + spot*250 + glint*67 + 16*q*q)*edge*fade);
      }
    }
  }
  for (let i = 0; i < 305; i++) {
    const x = random()*n, y = random()*n;
    const r = .74 + 3.34*Math.pow(random(),3) + (i%19 === 0 ? 3+random()*4 : 0);
    disk(x,y,r);
    const count = 2 + Math.floor(8*random());
    for (let j = 0; j < count; j++) {
      const a = Math.PI*2*random();
      const length = r*1.3 + 21*random();
      disk(x+Math.cos(a)*length,y+Math.sin(a)*length,.6+1.77*random()**4);
    }
  }
  const tex = new T.DataTexture(data, n, n, T.RGFormat);
  tex.name = 'Pelagic / air pockets';
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const shared = /* glsl */ `
  uniform float uTime, uStride, uClose, uHit;
  varying vec3 vWorld, vNormal, vRest, vToLens;
  const float PI2 = 6.28318530718;
  const vec3 eyeA = vec3(.008, .247, .969);
  const vec3 eyeB = vec3(-.463, .069, .884);
  const vec3 eyeC = vec3(.446, .027, .895);
  float sat(float x) { return clamp(x, 0., 1.); }
  float sq(float x) { return x*x; }
  float crouch(){ return smoothstep(.57,1.,uClose); }
  vec3 faceFrame(vec3 p) {
    float a = crouch()*.226;
    return vec3(p.x,p.y*cos(a)+p.z*sin(a),p.z*cos(a)-p.y*sin(a));
  }
`;

const mantle = shared + /* glsl */ `
  float socket(vec3 v, float radius) {
    float s = dot(v,v) / (radius*radius);
    return .081*exp(-1.34*s) - .032*exp(-2.2*sq(s-1.43));
  }

  // The wave travels through the foot first, then up through the bell.
  // Retain the undeformed sphere for evaluating the interior optics.
  vec3 hull(vec3 p) {
    float t = uTime;
    float a = atan(p.x, p.z+.000001);
    float foot = smoothstep(.09,.78,-p.y);
    float hem = smoothstep(.539,.785,-p.y);
    float h = (p.y+.68)*4.44;
    float stroke = 4.17*t + p.y*2.19 - p.z*.92;
    float pump = (.035+.052*uStride)*sin(stroke) + .016*sin(2.73*t + p.x*3.3);
    float ripple = sin(p.x*5.1 + p.z*3.8 + t*2.3) * sin(p.y*6.3 - t*1.2);
    float roll = sin(a*8. + .77*sin(3.*a - t*.8) + p.y*3.7 - .6*sin(t*3.9));
    float toes = .5+.5*roll;
    float flow = sin(p.z*5. + p.x*2.6 + 5.2*t);
    float front = smoothstep(.27,.91,p.z);
    vec3 face = faceFrame(p);
    float bulge = socket(face-eyeA,.248) + .63*socket(face-eyeB,.157) + .58*socket(face-eyeC,.136);
    float folds = .014*sin(15.*a+1.1*sin(4.*a+2.5*p.y-t)+2.*p.y+t*.42);
    float mass = 1. - .112*p.y - .48*pump + .021*ripple + bulge;
    mass += (.051*roll+1.27*folds)*(1.-front*.85)*sq(1.-p.y*p.y);
    float ankle = exp(-sq((p.y+.31+.034*flow)/.17));
    float plinth = exp(-sq((p.y+.545+.055*flow)/.162));
    mass += foot*(.035+.067*toes) - .106*ankle;
    mass += plinth*(.135+.162*toes+.05*flow);
    mass -= .13*smoothstep(.56,.8,-p.y);
    mass -= uHit*.063;
    vec2 r = p.xz * mass * vec2(3.77,3.61);
    h *= 1. + pump*(.74-.24*p.y) + uHit*.14;
    h += .12*ripple + foot*(.21*flow - .25*toes+.195);
    h += .061*sin(p.z*7.+p.y*10.-t*3.7)*foot;
    float crown = smoothstep(.05, 1., p.y);
    r.x += .17*sin(1.83*t + p.y*2.3) + crown*.23*sin(t*2.28);
    r.y += .26*sin(stroke) + .36*crown + uStride*(.69+.49*sin(stroke-.4))*p.y;
    r.y += uClose*.52*(p.y+.38);
    // Stalk low as the player approaches so the eyes retain contact with
    // a camera held at human eye height.
    h -= crouch()*front*(1.1 + .085*sin(3.7*t)) * smoothstep(-.56,.12,p.y);
    r.y -= crouch()*.52*smoothstep(3.35,4.78,r.y);
    // The last few rings of the bell spread into a thin wet lip against
    // the pavement. Keep it in the same mesh in the mirror pass as well.
    vec2 radial = vec2(sin(a),cos(a));
    float lip = 3.931+.29*roll + .23*flow + .22*sin(4.*a-1.48*t) + .109*sin(17.*a+2.*t);
    float sink = 1.-smoothstep(.809,.862,-p.y);
    r = mix(r,radial*lip*sink,hem);
    h = mix(h, (.819+p.y)*1.29, min(1.,hem*1.25));
    return vec3(r.x,max(-.04,h),r.y);
  }
`;

const vertex = mantle + /* glsl */ `
  void main(){
    vec3 p = normalize(position);
    vec3 side = normalize(cross(p, abs(p.y) > .96 ? vec3(0,0,1) : vec3(0,1,0)));
    vec3 top = cross(p,side);
    vec3 q = hull(p);
    vec3 e1 = hull(normalize(p+side*.004))-q;
    vec3 e2 = hull(normalize(p+top*.004))-q;
    vNormal = mat3(modelMatrix)*normalize(cross(e1,e2) + p*.00000001);
    vRest = p;
    vec4 wp = modelMatrix*vec4(q,1.);
    vWorld = wp.xyz;
    vToLens = (cameraPosition-wp.xyz)*mat3(modelMatrix);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Strands cling to the deformed surface and leave small droplets behind.
// Rows share an identical anchor, clock and phase with their detached tips.
const dripping = mantle + /* glsl */ `
  float hash(float x) { return fract(sin(x*127.51 + .53)*172.391); }
  void main(){
    float index = float(gl_InstanceID);
    float id = mod(index, 18.);
    float seed = hash(id+.3), variation = hash(id+4.1);
    float a = (mod(id,2.)*2.-1.)*(.785+floor(id*.5)*.277+.28*(seed-.5));
    float cycle = 2.0 + 1.82*seed;
    float phase = fract(uTime/cycle + variation);
    float t = uTime*2.75 + id*1.7;
    vec2 radial = vec2(sin(a),cos(a));
    vec2 tangent = vec2(radial.y,-radial.x);
    float lat = -.12+.2*variation;
    vec2 band = radial*sqrt(1.-lat*lat);
    vec3 anchor = hull(vec3(band.x,lat,band.y));
    float hang = (.66+1.03*seed)*(.85+.22*sin(t*.73));
    float width = .051+.078*variation;
    float w = .5-.5*position.y;
    float v = index<18. ? w : 1.;
    float extension = smoothstep(.05,.63,phase)*(1.-smoothstep(.71,.86,phase));
    float drop = .4*extension;
    float taper = .17 + 2.6*exp(-10.*v) + (.82+.47*extension)*exp(-sq((v-.918)/.084));
    taper += .32 * exp(-sq((v-.8*phase-.22)/.092));
    vec2 sway = radial*(-.124+.228*sin(v*2.2)+.046*v*sin(t));
    sway += tangent*(.105*v*v*sin(t+v));
    sway.y -= v*v*.22*uStride;
    vec3 q = anchor + vec3(sway.x, .018-(hang+drop)*v, sway.y);
    vec3 n = position;
    if(index < 18.) {
      q.xz += position.xz * width * taper;
      n.y = position.y*.19 - .46*exp(-v*7.) + .72*smoothstep(.92,.99,v);
      n.y -= .22*exp(-sq((v-.83)/.052));
    } else if(index < 36.) {
      float age = (phase-.69)*cycle;
      if(age < 0. || age > .86){ gl_Position = vec4(2.,2.,2.,1.); return; }
      q.y += drop-.33-4.905*age*age;
      q.z -= age*.43*uStride;
      q.xz += radial*age*.18;
      float size = width*.48*smoothstep(0.,.084,age);
      q += size*position*vec3(1.,1.38,1.);
      n.y *= .72;
    } else {
      float k = index-36.;
      float life = .28 + .39*hash(k+1.7);
      float age = mod(uTime + k*1.83, .81+hash(k+11.2)*1.22);
      if(age>life){ gl_Position = vec4(2.,2.,2.,1.); return; }
      float az = k*2.41 + .2*sin(t);
      float r = 3.67 + age*(1.53+.83*seed);
      float h = .04 + 4.905*age*(life-age)*(.19+.81*uStride);
      q = vec3(r*sin(az),h,r*cos(az)-1.23*age*uStride);
      float size = (.016+.072*variation*variation)*smoothstep(0.,.07,age)*smoothstep(0.,.08,life-age);
      q += position*size*vec3(1.,.84+.57*abs(.5-age/life),1.);
    }
    vNormal = mat3(modelMatrix)*normalize(n);
    vRest = position;
    vec4 wp = modelMatrix*vec4(q,1.);
    vWorld = wp.xyz;
    vToLens = cameraPosition-wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const environment = shared + /* glsl */ `
  uniform sampler2D cells;
  uniform sampler2D foam;
  uniform vec3 blockCenter, blockEnergy;
  #ifdef GEL_ENV
    uniform sampler2D city;
  #endif

  vec3 cityLights(vec3 r) {
    // Small broad-spectrum sources are mixed with the surroundings so the
    // membrane still catches rim light in the darkest streets.
    vec3 sky = vec3(.022,.036,.09) + vec3(.055,.22,.46)*sat(r.y);
    #ifdef GEL_ENV
      vec2 uv = vec2(.5 + atan(r.z,r.x)/PI2, .5 + asin(clamp(r.y,-1.,1.))*2./PI2);
      vec3 local = texture2D(city, uv, .88).rgb;
      sky += local * (1.55 + 4.1*local);
    #endif
    float strip = exp(-95.*sq(r.x+.48) - 1200.*sq(r.y-.63));
    float edge = exp(-1340.*sq(r.z+.18) - 3.6*sq(r.y-.42));
    float pin = pow(max(0.,dot(r,vec3(.466,.675,.572))),98.);
    float fill = pow(max(0.,dot(r,vec3(-.725,.505,-.468))),36.);
    sky += vec3(12.,21.,31.)*strip + vec3(1.9,7.,16.)*edge;
    sky += vec3(14.,9.,5.)*pin + vec3(2.3,3.,7.2)*fill;
    return sky;
  }

  // Approximate the nearest luminous volume with a soft box, including
  // wet highlights, red-filtered scattering and a little rim transmission.
  vec3 blockLight(vec3 n, vec3 V) {
    if (dot(blockEnergy,blockEnergy) < .000001) return vec3(0.);
    vec3 delta = blockCenter-vWorld;
    float d2 = max(.001,dot(delta,delta));
    vec3 L = delta*inversesqrt(d2);
    vec3 R = reflect(-V,n);
    float d = dot(R,delta);
    vec3 miss = abs(delta-R*max(0.,d));
    float edge = max(miss.x,max(miss.y,miss.z));
    float blur = .46 + .025*sqrt(d2);
    float box = 1.-smoothstep(3.82-blur,3.82+blur,edge);
    float specular = smoothstep(.04,.41,d*inversesqrt(d2))*(box+.23*exp(-.019*dot(miss,miss)));
    float grazing = sq(1.-sat(dot(n,V)));
    float wrap = smoothstep(-.53,1.,dot(n,L));
    float back = sat(-dot(V,L))*grazing;
    vec3 scatter = vec3(.093,.022,.042)*wrap + vec3(.27,.036,.17)*back;
    float falloff = pow(117./(17.+d2),.81);
    return blockEnergy * falloff * (scatter + (.247+.94*grazing)*specular);
  }

  vec3 finishGel(vec3 color) {
    color *= smoothstep(-.06,.65,vWorld.y)*.77+.23;
    float range = length(vToLens);
    float haze = 1.-exp(-.0035*max(0.,range-14.));
    return mix(color,vec3(.018,.045,.085),haze);
  }
`;

const beads = environment + /* glsl */ `
  void main(){
    vec3 V = normalize(vToLens);
    vec3 n = normalize(vNormal);
    float nv = sat(dot(n,V));
    vec3 color = vec3(.34,.004,.054) + vec3(.39,.023,.13)*sq(1.-nv);
    color += vec3(.46,.027,.081)*sq(sat(-n.y));
    vec3 refl = reflect(-V,n);
    float streak = exp(-380.*sq(refl.x-.68)) * sat(.5+.5*refl.y);
    color += cityLights(refl)*(.111+.53*pow(1.-nv,3.));
    color += vec3(1.09,1.79,1.98)*streak;
    color += blockLight(n,V);
    float alpha = sat(.31+.53*sq(1.-nv)+.42*streak+.16*color.g);
    gl_FragColor = vec4(finishGel(color),alpha);
  }
`;

const fragment = environment + /* glsl */ `
  // The three vitreous eyes are separate spheres just inside the body.
  // Evaluate the closest surface along the refracted ray through the skin.
  vec3 eye(vec3 skin, vec3 o, vec3 d, vec3 axis, float radius, float id) {
    vec3 rel = o-axis*(.945-radius);
    float b = dot(rel,d);
    float disc = b*b-dot(rel,rel)+radius*radius;
    if(disc <= 0. || b > 0. || dot(o,axis)<.68) return skin;
    float travel = -b-sqrt(disc);
    vec3 n = normalize(rel + travel*d);
    float t = uTime + .13*id;
    float twitch = .072*sin(2.5*floor(t*1.05)) * pow(.5-.5*cos(PI2*t*1.05),4.);
    float strike = crouch();
    vec3 gaze = normalize(vec3(-(.15+.75*strike)*axis.x+twitch,
      -.19-.345*uClose-.14*axis.y+.04*sin(t*2.)+strike*(.58-.86*axis.y),1.));
    vec3 right = normalize(cross(vec3(0.,1.,0.),gaze));
    vec3 up = cross(gaze,right);
    vec2 q = vec2(dot(n,right),dot(n,up));
    float r = length(q);
    float theta = atan(q.y,q.x+.000001)/PI2 + .17*id;
    q.x += q.y*(.07*sin(.86*t) - .22*axis.x);
    float align = dot(n,gaze);
    float blink = pow(.5+.5*cos(1.72*t+1.13+.05*sin(t*2.)),130.)*(1.-.86*strike);
    float open = (.863+.038*sin(2.28*t))*(1.-blink);
    float aperture = abs(q.y-.52*q.x*axis.x+.14-.18*abs(q.x))+.39*q.x*q.x;
    float lid = 1.-smoothstep(open-.09,open+.01,aperture);
    float iris = smoothstep(.65,.74,align);
    float veins = texture2D(cells,vec2(2.*theta,r*.24)).b;
    float lines = texture2D(cells,vec2(3.*theta+.09*veins,r*.11)).r;
    float grain = texture2D(cells,vec2(7.*theta+.055*lines,r*.09+t*.013)).g;
    float fiber = .061 + .43*sq(lines) + 1.56*grain*grain;
    float slit = .186+.06*sin(1.43*t) - uHit*.04;
    float pupil = abs(q.x)/slit+2.51*pow(abs(q.y),1.65)+.135*lines;
    vec3 pigment = mix(vec3(.17,.008,.002),vec3(3.38,.76,.091),sat(1.52-r*1.83));
    pigment *= fiber*(.33+1.3*veins) + .12*exp(-95.*sq(r-.65));
    pigment += vec3(5.9,2.19,.55)*exp(-77.*sq(pupil-1.08))*(.13+veins);
    pigment *= smoothstep(.97,1.04,pupil);
    pigment += vec3(1.75,.3,.026)*exp(-390.*sq(r-.66-.051*veins))*(.04+veins);
    vec3 sclera = vec3(.007,.0015,.006) + vec3(.24,.002,.014)*pow(1.-sat(-dot(n,d)),2.);
    vec3 color = mix(sclera,pigment,iris);
    vec3 refl = reflect(d,n);
    color += vec3(2.35,2.58,2.91)*pow(max(0.,dot(refl,vec3(-.365,.608,.705))),164.);
    color += vec3(.25,.31,.59)*pow(max(0.,dot(refl,vec3(.688,.702,.183))),21.);
    float rim = 1.-smoothstep(.04,.4,sqrt(disc)/radius);
    color *= vec3(.92,.97,.99) * (1.-rim*.72);
    color *= exp(-travel*vec3(1.1,2.6,2.9));
    color += vec3(.15,.003,.009)*rim;
    color *= .22+.78*smoothstep(-.015,.31,open-aperture);
    float coverage = smoothstep(.0,.065,disc/(radius*radius)) * smoothstep(.04,.48,dot(faceFrame(normalize(vToLens)),axis));
    return mix(skin,color,coverage*lid);
  }

  void main(){
    vec3 p = normalize(vRest);
    vec3 V = normalize(cameraPosition-vWorld);
    vec3 n = normalize(vNormal);
    float t = uTime;
    float twist = atan(p.x,p.z+.000001);
    vec2 surface = vec2(p.x+.64*p.z, p.y-.3*p.z);
    vec2 side = vec2(p.z-.44*p.x, p.y+.28*p.x);
    vec4 cell = texture2D(cells, surface*.43 + vec2(.013*sin(t*.53),-.014*t));
    vec4 vein = texture2D(cells, side*.69+.046*cell.rg+vec2(.005*t,.009*t));
    vec4 fine = texture2D(cells, surface*2.31+.12*vein.rg);
    vec3 ripple = vec3(cell.r,vein.r,cell.g)-.5;
    n = normalize(n + .194*ripple + .033*(fine.rgb-.5));
    float nv = sat(dot(n,V));
    float grazing = pow(1.-nv,3.2);
    vec3 env = cityLights(reflect(-V,n));
    vec3 rd = refract(-normalize(vToLens*vec3(1.,.9,1.05)),p,.79);
    vec3 mid = p + rd*.26;
    vec3 deep = p + rd*.59;
    vec4 mist = texture2D(cells, mid.xy*.64 + mid.z*.23 + .063*vein.rg + vec2(0.,-.014*t));
    vec4 core = texture2D(cells, deep.xy*.76 - deep.z*.3 + .08*mist.rg - vec2(0.,.036*t));
    float thick = sat(.7*nv+.3*dot(p,normalize(vToLens)));
    float arc = .5+.5*sin(p.y*7.6 - t*3.1 + p.z*1.6 + mist.b*2.);
    float fold = 21.*twist+1.7*sin(6.*twist+p.y*4.-.8*t) + p.y*2.3+cell.b*1.57;
    float nerve = exp(-8.*(1.-cos(fold)));
    float pulse = .8 + .2*sin(t*4.86-p.y*4.7);
    float network = sat(.95-.9*p.z + .48*abs(p.y));
    float glow = (.095 + 1.15*core.b*mist.b) * (1. + .65*arc + .62*vein.b);
    vec3 face = faceFrame(p);
    float socketAO = min(1., min(length(face-eyeA)*2.45, min(length(face-eyeB),length(face-eyeC))*3.9));
    vec3 color = vec3(.027,.0005,.009)*(.45+.65*cell.b);
    color += vec3(.31,.001,.019) * pow(glow,2.85) * (.18+.81*network) * pulse;
    color += vec3(.75,.002,.024) * pow(1.-thick,2.7);
    color += vec3(.93,.009,.061) * nerve*network*(.046+arc*arc*arc);
    color += vec3(.19,.009,.12)*sq(1.-nv)*(.13+.82*vein.b);
    color *= .125+.88*sq(socketAO);
    float air = (mist.a-.502)*.43 + (fine.a-.502)*.31 + (core.a-.502)*.24;
    color = color * max(.1,1.+air*4.) + vec3(1.12,.21,.36)*sat(air)*1.34;
    vec3 shallow = p + rd*.083;
    vec2 nearAir = texture2D(foam, shallow.xy*.69 + .154*shallow.z + vec2(.004*sin(t),-.015*t)).rg;
    vec2 farAir = texture2D(foam, mid.zy*.84 + mid.x*.52 + vec2(.014*t,-.03*t)).rg;
    vec2 trapped = nearAir + .45*farAir;
    color *= 1.-sat(.85*trapped.r);
    color += vec3(2.3,.62,.66) * trapped.g;
    color *= 1.+uHit*1.37;
    vec3 line = faceFrame(rd);
    color = eye(color,face,line,eyeA,.244,0.);
    color = eye(color,face,line,eyeB,.143,1.);
    color = eye(color,face,line,eyeC,.128,2.);
    float fresnel = .046 + .64*grazing;
    color += env*fresnel + blockLight(n,V);
    gl_FragColor = vec4(finishGel(color),1.);
  }
`;

export function createGel(scene, envMap) {
  const root = new T.Group();
  root.name = 'Pelagic';
  const uniforms = {
    uTime: { value: 0 }, uStride: { value: 0 }, uClose: { value: 0 }, uHit: { value: 0 },
    blockCenter: { value: new T.Vector3() }, blockEnergy: { value: new T.Vector3() },
    cells: { value: makeCells() }, foam: { value: makeFoam() }, city: { value: envMap || null }
  };
  const material = new T.ShaderMaterial({
    name: 'Pelagic / refractive mantle',
    uniforms, defines: envMap ? { GEL_ENV: 1 } : {},
    vertexShader: vertex, fragmentShader: fragment
  });
  const geometry = new T.SphereGeometry(1, 176, 108);
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0,3.9,0),6.3);
  root.add(new T.Mesh(geometry, material));
  const beadMaterial = new T.ShaderMaterial({
    name: 'Pelagic / strands',
    transparent: true, depthWrite: false,
    uniforms, defines: envMap ? { GEL_ENV: 1 } : {},
    vertexShader: dripping, fragmentShader: beads
  });
  const threads = new T.InstancedMesh(new T.SphereGeometry(1,9,16),beadMaterial,102);
  threads.boundingSphere = new T.Sphere(new T.Vector3(0,1.8,0),6.2);
  root.add(threads);
  scene.add(root);
  function update(timeSeconds, move01 = 1, proximity01 = 0, impact01 = 0, lightCenter, colorIntensity) {
    uniforms.uTime.value = timeSeconds;
    uniforms.uStride.value = move01;
    uniforms.uClose.value = proximity01;
    uniforms.uHit.value = impact01;
    if (lightCenter && colorIntensity) {
      uniforms.blockCenter.value.copy(lightCenter);
      uniforms.blockEnergy.value.copy(colorIntensity);
    } else {
      uniforms.blockEnergy.value.set(0, 0, 0);
    }
  }
  return { root, update };
}
