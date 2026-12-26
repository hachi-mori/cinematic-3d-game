// AFTERFALL static radiance-field baker. All units metres, scene linear.
// cl /O2 /openmp /std:c++17 /fp:fast /EHsc bake.cpp
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <cstdio>
#include <cstdint>
#include <cassert>
#include <chrono>
#include <vector>
#include <string>
#include <omp.h>
using namespace std;
constexpr float PI=3.14159265359f;
struct V{
  float x,y,z;
  V(float f=0):x(f),y(f),z(f){} V(float a,float b,float c):x(a),y(b),z(c){}
  float& operator[](int i){return (&x)[i];}
  V operator +(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator -(V b)const{return {x-b.x,y-b.y,z-b.z};}
  V operator *(V b)const{return {x*b.x,y*b.y,z*b.z};}
  V operator *(float b)const{return {x*b,y*b,z*b};}
  V operator /(float b)const{return *this*(1.f/b);}
  V operator -()const{return {-x,-y,-z};}
  V& operator +=(V b){*this=*this+b;return *this;}
};
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float len(V a){return sqrtf(dot(a,a));}
inline V unit(V a){return a/max(.000001f,len(a));}
inline V lo(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
inline V hi(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
inline float maxc(V c){return max(c.x,max(c.y,c.z));}
inline float sat(float a){return min(1.f,max(0.f,a));}
inline float sq(float a){return a*a;}
inline float lum(V a){return dot(a,V(.27f,.56f,.17f));}
inline V mix(V a,V b,float t){return a+(b-a)*t;}
struct Rng{
  uint32_t s;Rng(uint32_t n){s=n*17942797u+1983372217u;}
  float step(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)*(1.f/16777216.f);}
  V sphere(){float z=step()*2-1,u=step()*2*PI,r=sqrtf(max(0.f,1-z*z));return V(cosf(u)*r,z,sinf(u)*r);}
};
struct Surface{ V refl,emit; };
struct Tri{ V o,d,e,c; Surface mat; };
struct Bounds{
 V a=1e8f,b=-1e8f;
 void add(V v){a=lo(a,v);b=hi(b,v);}
 void add(const Tri &t){add(t.o);add(t.o+t.d);add(t.o+t.e);}
 void add(const Bounds &other){a=lo(a,other.a);b=hi(b,other.b);}
 float area(){V d=b-a;return d.x*d.y+d.y*d.z+d.z*d.x;}
};
struct Node { Bounds box; int offset=0,count=0; };
struct Light { V p,flux;float r,down; };
vector<Tri> tris;
vector<Node> nodes;
vector<Light> lights;
constexpr int NX=176,NZ=240,NY=12;
constexpr float X0=-52,Z0=-120;
constexpr float layer[NY]={.26f,.96f,1.97f,3.53f,5.66f,8.6f,12.5f,17.9f,25.7f,35.f,50.1f,75.f};
const V sky(.079f,.147f,.246f);
void split(int node,int first,int last,int depth=0){
  Bounds box,cb;
  for(int i=first;i<last;i++){box.add(tris[i]);cb.add(tris[i].c);}
  nodes[node].box=box;const int n=last-first;
  if(n<7||depth>=44){nodes[node].offset=first;nodes[node].count=n;return;}
  V diag=cb.b-cb.a; int a=diag.x>diag.y?(diag.x>diag.z?0:2):(diag.y>diag.z?1:2);
  if(diag[a]<.00005f){nodes[node].offset=first;nodes[node].count=n;return;}
  constexpr int NB=12;
  Bounds bins[NB];int num[NB]={};
  auto bucket=[&](Tri const &t){return min(NB-1,int(((&t.c.x)[a]-cb.a[a])*(NB/diag[a])));};
  for(int i=first;i<last;i++){int b=bucket(tris[i]);bins[b].add(tris[i]);num[b]++;}
  float costs[NB-1];Bounds l,r;int nl=0,nr=0;
  for(int j=0;j<NB-1;j++){l.add(bins[j]);nl+=num[j];costs[j]=l.area()*nl;}
  int cut=0; float best=1e34f;
  for(int j=NB-1;j>0;j--){r.add(bins[j]);nr+=num[j];float c=costs[j-1]+r.area()*nr;if(c<best){best=c;cut=j;}}
  int k=(int)(partition(tris.begin()+first,tris.begin()+last,[&](Tri const&t){return bucket(t)<cut;})-tris.begin());
  if(k==first||k==last)k=(first+last)/2;
  int off=int(nodes.size());nodes.resize(off+2);nodes[node].offset=off;
  split(off,first,k,depth+1);split(off+1,k,last,depth+1);
}
inline float slab(const Bounds& b,V inv,V p,float farT){
  V nearS=(b.a-p)*inv,farS=(b.b-p)*inv;
  V l=lo(nearS,farS),r=hi(nearS,farS);
  float a=max(0.f,max(l.x,max(l.y,l.z))),d=min(farT,min(r.x,min(r.y,r.z)));
  return a<=d?a:1e20f;
}
inline float inv1(float v){return fabsf(v)<1e-9f?1e12f:1/v;}
template<bool shadow> inline int trace(V o,V d,float& t) {
  V inv(inv1(d.x),inv1(d.y),inv1(d.z));
  int stack[64],sp=1,best=-1;stack[0]=0;
  while(sp){
    const Node& n=nodes[stack[--sp]];
    if(n.count){
      for(int j=n.offset;j<n.offset+n.count;j++){
        const Tri& b=tris[j];V pv=cross(d,b.e);float det=dot(pv,b.d);
        if(fabsf(det)<1e-8f)continue;
        float r=1/det;V tv=o-b.o;float u=r*dot(tv,pv);
        if(u<0||u>1)continue;V q=cross(tv,b.d);float v=r*dot(d,q);
        if(v<0||v+u>1)continue;
        float z=r*dot(b.e,q);if(z>.008f&&z<t){if constexpr(shadow)return j;t=z;best=j;}
      }
    }else{
      int p=n.offset;
      float a=slab(nodes[p].box,inv,o,t),b=slab(nodes[p+1].box,inv,o,t);
      if(a<b){if(b<t)stack[sp++]=p+1;if(a<t)stack[sp++]=p;}
      else{if(a<t)stack[sp++]=p;if(b<t)stack[sp++]=p+1;}
    }
  }
  return best;
}
void readScene(const char* file){
  FILE* fp=fopen(file,"rb");if(!fp){perror(file);exit(1);}
  auto count=[fp](){int a=0;fread(&a,4,1,fp);return a;};
  int ng=count(),nl=count();lights.resize(nl);fread(lights.data(),sizeof(Light),nl,fp);
  tris.reserve(2200000);
  for(int k=0;k<ng;k++){
    int nv=count(),ni=count();
    struct Pt{V pos;float u,v;};struct Attr{unsigned char p[12];};
    vector<Pt> pts(nv);vector<Attr> prm(nv);vector<int> ind(ni);
    fread(pts.data(),sizeof(Pt),nv,fp);fread(prm.data(),12,nv,fp);fread(ind.data(),4,ni,fp);
    for(int i=0;i<ni;i+=3) {
      int j=ind[i]; V a=pts[j].pos,b=pts[ind[i+1]].pos,c=pts[ind[i+2]].pos;
      if(min(a.y,min(b.y,c.y))>86||max(a.x,max(b.x,c.x))<-72||min(a.x,min(b.x,c.x))>144)continue;
      if(dot(cross(b-a,c-a),cross(b-a,c-a))<1e-12f)continue;
      auto m=prm[j].p;
      auto rgb=[&](int q){V v(m[q]/255.f,m[q+1]/255.f,m[q+2]/255.f);return v*v;};
      V albedo=rgb(4)*(1.f-.64f*m[11]/255),emission=rgb(8)*16;
      int kind=m[3];
      if(kind==1)albedo=albedo*V(.38f,.219f,.173f);
      if(kind==2)albedo=albedo*.52f;
      if(kind==5||kind==6||kind==7||kind==11)emission=emission*.14f;
      if(kind==8)emission=emission*.22f;
      if(kind==9)emission=emission*.057f;
      tris.push_back({a,b-a,c-a,(a+b+c)/3,{lo(albedo,.823f),emission}});
    }
  }
  fclose(fp);nodes.reserve(tris.size()/2+2);
  nodes.emplace_back();split(0,0,int(tris.size()));
}


const int GX=28,GZ=36;
vector<int> grid[GZ][GX];
void sortLights(){
  for(int v=0;v<GZ;v++)for(int u=0;u<GX;u++){
    V p((u-GX/2+.5f)*8+36,0,(v-GZ/2+.5f)*8);
    for(int i=0;i<(int)lights.size();i++){
      Light L=lights[i];V d=L.p-p;d.y=0;float R=6+min(52.f,5+sqrtf(maxc(L.flux))*4.8f);
      if(dot(d,d)<R*R)grid[v][u].push_back(i);
    }
  }
}
inline const vector<int>& nearby(V p){
  return grid[clamp(int(p.z*.125f+GZ/2),0,GZ-1)][clamp(int((p.x-36)*.125f+GX/2),0,GX-1)];
}
inline V sampleLight(V p,V n,const Light& L,V& d,float& mag,bool omni) {
 d=L.p-p;float d2=dot(d,d);
 float r2=25.f*maxc(L.flux)+48.f;
 if(d2>r2*1.45f)return 0;
 mag=sqrtf(d2+.00001f); d=d/mag;
 float diffuse=omni?1.f:max(0.f,dot(d,n));
 float w=diffuse*sq(sat(1.f-sq(d2/(1.45f*r2))))/(d2+L.r*L.r);
 if(L.down>0)w*=.032f+1.56f*sq(sat(d.y));
 return L.flux*w;
}
struct Field { V light=0,dir=0,sky=0,bounce=0; };
vector<Field> probes(NX*NZ*NY);
inline int index(int i,int k,int j){return (j*NZ+k)*NX+i;}
inline bool interior(V p){
  return min(fabsf(p.x),fabsf(p.x-72))>16.1f&&min(fabsf(p.z),fabsf(fabsf(p.z)-72))>14.1f&&p.y<21.f;
}
inline bool sidewalk(V p){
  return min(fabsf(p.x),fabsf(p.x-72))>11.5f&&min(fabsf(p.z),fabsf(fabsf(p.z)-72))>9.5f;
}
inline V groundRefl(V p){return sidewalk(p)?V(.233f,.212f,.198f):V(.069f,.074f,.084f);}
inline Field direct(V p,V n,bool omni,Rng& r,int samples){
  Field s;
  float total=.0001f;
  for(int i:nearby(p)){
    const Light &L=lights[i];V d;float mag=0;
    V f=sampleLight(p,n,L,d,mag,omni);
    if(maxc(f)<.0014f)continue;
    int count=1;
    if(maxc(f)>.016f)count=samples;
    float vis=0;
    for(int j=0;j<count;j++){
      V q=L.p+r.sphere()*(.42f*L.r)-p;float dist=len(q),t=dist-max(.295f*L.r,.085f);
      if(t<=.13f||trace<true>(p,q/dist,t)<0)vis+=1.f;
    }
    f=f*(vis/count);
    s.light+=f;s.dir+=d*lum(f);total+=lum(f);
  }
  s.dir=s.dir/total;return s;
}
// One shadow ray drawn from a power- and cosine-weighted reservoir of local lights.
inline V once(V p,V n,Rng& r) {
  float sum=0;int best=-1;V gain;
  for(int i:nearby(p)) {
    V d;float mag;V c=sampleLight(p,n,lights[i],d,mag,false);
    float w=lum(c);if(w<.0005f)continue;
    sum+=w;
    if(r.step()*sum<w){best=i;gain=c/w;}
  }
  V amb=sky*(.12f+.39f*sat(n.y));
  if(best<0)return amb;
  const auto& L=lights[best];V d=L.p+r.sphere()*(L.r*.37f)-p;float dist=len(d),t=dist-.284f*L.r;
  return (t>.02f&&trace<true>(p,d/dist,t)>=0)?amb:amb+gain*sum;
}
V bounce(V p,Rng& rng,float& exposure,int depth) {
  V d=rng.sphere();float t=52;
  V acc=0,through=1;
  for(int j=0;j<depth;j++){
    float floorT=d.y<-.0001f?-p.y/d.y:1e9f;
    t=min(47.f,floorT);
    int hit=trace<false>(p,d,t); V n; Surface surf;
    if(hit<0){
      if(floorT>47){
        float exposed=sat(.1f+.98f*d.y);
        if(j==0)exposure+=exposed;
        else acc+=through*sky*exposed;
        break;
      }
      p=p+d*t;n=V(0,1,0);
      if(sidewalk(p))p.y=.15f;
      surf={groundRefl(p),0};
    }else{
      const auto& tri=tris[hit];
      p=p+d*t; n=unit(cross(tri.d,tri.e));if(dot(n,d)>0)n=-n;
      surf=tri.mat;
    }
    p+=n*.016f;acc+=through*surf.emit;
    through=through*surf.refl;
    acc+=through*once(p,n,rng);
    if(maxc(through)<.035f||j+1>=depth)break;
    d=unit(n+rng.sphere());
  }
  return lo(acc,3.5f);
}
void fieldPass(int ns,int depth){
 #pragma omp parallel for schedule(dynamic,2)
 for(int l=0;l<NY*NZ;l++){
  const int k=l%NZ,j=l/NZ;
  for(int i=0;i<NX;i++){
    int a=index(i,k,j);V p(X0+i+.5f,layer[j],Z0+k+.5f); Rng r(a+28797);
    if(interior(p))continue;
    Field f=direct(p,0,true,r,ns>24?5:2);
    float exposure=0;
    for(int h=0;h<ns;h++)f.bounce+=bounce(p,r,exposure,depth);
    f.sky=sky*(.138f+1.68f*exposure/ns);f.bounce=f.bounce/float(ns);
    probes[a]=f;
  }
 }
 // Surface-aware filtering of low-frequency multiply scattered radiance only.
 for(int k=0;k<NY;k++){
   vector<Field> dst(NX*NZ);
   for(int z=0;z<NZ;z++)for(int x=0;x<NX;x++){
     Field f=probes[index(x,z,k)],s;float n=0;
     for(int b=max(z-1,0);b<=min(z+1,NZ-1);b++)for(int a=max(x-1,0);a<=min(x+1,NX-1);a++){
       Field q=probes[index(a,b,k)];if(q.sky.x<=0)continue;
       float w=(x==a?2.f:1.f)*(z==b?2.f:1.f);
       n+=w;s.bounce+=q.bounce*w;s.sky+=q.sky*w;s.dir+=q.dir*w;s.light+=q.light*w;
     }
     if(n>0){
       f.bounce=s.bounce/n;f.sky=s.sky/n;
       if(maxc(f.light)==0){f.light=s.light/n;f.dir=s.dir/n;}
     }
     dst[z*NX+x]=f;
   }
   copy(dst.begin(),dst.end(),probes.begin()+k*NX*NZ);
 }
}
inline unsigned char range(float a){return (unsigned char)(sat(a)*255+.5f);}
inline void encode(unsigned char* out,V c,float m){
 for(int i=0;i<3;i++)out[i]=range(sqrtf(max(c[i],0.f)/m));
}
void fieldsOut() {
 vector<unsigned char> buff(NX*NZ*NY*3);
 for(int k=0;k<3;k++){
   for(size_t i=0;i<probes.size();i++){
    Field& p=probes[i];auto a=buff.data()+i*3;
    if(k==0)encode(a,p.light,6.f);
    else if(k==1)for(int j=0;j<3;j++)a[j]=range(.5f+.5f*p.dir[j]);
    else encode(a,p.sky+p.bounce,.9f);
   }
   auto f=fopen(k==0?"direct.raw":k==1?"dir.raw":"indirect.raw","wb");fwrite(buff.data(),1,buff.size(),f);fclose(f);
 }
}
void floorPass(int scale,int aoSamples,int penumbra) {
 int w=NX*scale,h=NZ*scale;
 vector<unsigned char> buff(w*h*3);
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<h;y++){
   for(int x=0;x<w;x++){
     V p(X0+(x+.5f)/scale,0,Z0+(y+.5f)/scale);int id=y*w+x;Rng r(id+127);
     if(interior(p))continue;
     p.y=sidewalk(p)?.163f:.012f;
     Field f=direct(p,V(0,1,0),false,r,penumbra);
     float ao=0;
     for(int j=0;j<aoSamples;j++){
       V d=unit(V(0,1,0)+r.sphere());float t=2.16f;
       if(trace<false>(p,d,t)>=0)ao+=sq(1-t/2.16f);
     }
     float unoccluded=sq(sat(1-.92f*ao/aoSamples));
     int k=index(x/scale,y/scale,0);
     const auto& probe=probes[k];
     V ambient=probe.sky*1.33f+probe.bounce;
     V c=f.light*(.39f+.61f*unoccluded)+ambient*unoccluded;
     encode(buff.data()+3*id,c,3.f);
   }
 }
 auto f=fopen("ground.raw","wb");fwrite(buff.data(),1,buff.size(),f);fclose(f);
}
int main(int argc,char**argv) {
 int quality=argc>=2?atoi(argv[1]):0;
 omp_set_num_threads(argc>=3?atoi(argv[2]):8);
 double t=omp_get_wtime();
 readScene("tri.bin");sortLights();
 printf("%zu triangles, %zu shadow casters tree nodes, %zu lights, %.2fs\n",tris.size(),nodes.size(),lights.size(),omp_get_wtime()-t);fflush(stdout);
 fieldPass(quality==0?7:quality==1?40:112,quality==0?1:2);fieldsOut();
 printf("Probe array complete %.2fs\n",omp_get_wtime()-t);fflush(stdout);
 floorPass(quality==0?4:quality==1?9:12,quality==0?3:quality==1?10:24,quality==0?1:quality==1?2:4);
 printf("Street lighting complete %.2fs\n",omp_get_wtime()-t);
}

